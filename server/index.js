import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { db, initDatabase, hashPassword, verifyPassword } from './db.js';
import {
  getNotificationEmail,
  isSmtpConfigured,
  notifyNewOrder,
  notifyPaymentVerified,
  notifyReturnRequested,
  sendOwnerEmail,
} from './mailer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Lightweight .env loader (no external dependency)
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

initDatabase();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(uploadsDir));

// Helpers
function getSettingsMap() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

function safeParsePalette(raw) {
  if (!raw) return { bg: '#2D4338', accent: '#E2B47A', text: '#F7F2E8', muted: '#B8C8BE', motif: 'arch' };
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return { bg: '#2D4338', accent: '#E2B47A', text: '#F7F2E8', muted: '#B8C8BE', motif: 'arch' };
  }
}

function formatBook(row) {
  if (!row) return null;
  const chapterMeta = db
    .prepare('SELECT COUNT(*) AS total, SUM(CASE WHEN is_preview = 1 THEN 1 ELSE 0 END) AS previews FROM chapters WHERE book_id = ?')
    .get(row.id);

  return {
    ...row,
    cover_palette: safeParsePalette(row.cover_palette),
    featured: Boolean(row.featured),
    physical_available: Boolean(row.physical_available),
    digital_available: Boolean(row.digital_available),
    chapter_count: chapterMeta?.total || 0,
    preview_chapter_count: chapterMeta?.previews || 0,
  };
}

function getSessionUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return null;
  const row = db
    .prepare(`
      SELECT u.id, u.name, u.email, u.role, u.created_at
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token = ? AND s.expires_at > datetime('now')
    `)
    .get(token);
  return row ? { ...row, token } : null;
}

function requireAuth(req, res, next) {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Please sign in to continue.' });
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Please sign in as store owner.' });
  if (user.role !== 'admin') return res.status(403).json({ error: 'Admin access required.' });
  req.user = user;
  next();
}

function getDigitalAccess(userId, bookId) {
  if (!userId) return { hasAccess: false, accessType: null, dueAt: null };
  const owned = db
    .prepare(`
      SELECT oi.id FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE o.user_id = ? AND oi.book_id = ? AND oi.mode = 'buy_digital'
        AND oi.status IN ('owned', 'delivered')
        AND o.payment_status = 'paid'
      LIMIT 1
    `)
    .get(userId, bookId);
  if (owned) return { hasAccess: true, accessType: 'owned', dueAt: null };

  const rental = db
    .prepare(`
      SELECT oi.id, oi.due_at FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE o.user_id = ? AND oi.book_id = ? AND oi.mode = 'rent_digital'
        AND oi.status IN ('active', 'return_requested')
        AND o.payment_status = 'paid'
        AND (oi.due_at IS NULL OR oi.due_at > datetime('now'))
      ORDER BY oi.due_at DESC
      LIMIT 1
    `)
    .get(userId, bookId);
  if (rental) return { hasAccess: true, accessType: 'rented', dueAt: rental.due_at };

  const pending = db
    .prepare(`
      SELECT oi.id FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE o.user_id = ? AND oi.book_id = ? AND oi.mode IN ('buy_digital', 'rent_digital')
        AND oi.status = 'pending_payment'
      LIMIT 1
    `)
    .get(userId, bookId);
  if (pending) return { hasAccess: false, accessType: 'pending_verification', dueAt: null };

  return { hasAccess: false, accessType: null, dueAt: null };
}

function computeUnitPrice(book, mode, rentalDays) {
  if (mode === 'buy_physical') return Number(book.physical_buy_price);
  if (mode === 'buy_digital') return Number(book.digital_buy_price);
  if (mode === 'rent_physical') {
    if (rentalDays === 7) return Number(book.physical_rent_7d);
    if (rentalDays === 14) return Number(book.physical_rent_14d);
    if (rentalDays === 30) return Number(book.physical_rent_30d);
  }
  if (mode === 'rent_digital') {
    if (rentalDays === 7) return Number(book.digital_rent_7d);
    if (rentalDays === 14) return Number(book.digital_rent_14d);
    if (rentalDays === 30) return Number(book.digital_rent_30d);
  }
  return null;
}

// ---------- SEO ----------
app.get('/sitemap.xml', (req, res) => {
  const siteUrl = (process.env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const books = db.prepare('SELECT id, updated_at FROM books ORDER BY id ASC').all();
  const urls = [
    `<url><loc>${siteUrl}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
    ...books.map((b) => {
      const lastmod = (b.updated_at || '').split(' ')[0] || new Date().toISOString().split('T')[0];
      return `<url><loc>${siteUrl}/#/book/${b.id}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`;
    }),
  ];
  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`
  );
});

app.get('/robots.txt', (req, res) => {
  const siteUrl = (process.env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  res.type('text/plain').send(`User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
});

function isPlaceholderUpi(upiId) {
  const clean = String(upiId || '').trim().toLowerCase();
  return !clean || clean === 'yourupi@okaxis' || clean.startsWith('yourupi@') || !clean.includes('@');
}

// ---------- PUBLIC STORE CONFIG & UPI QR ----------
app.get('/api/store-config', (req, res) => {
  const s = getSettingsMap();
  const upiId = s.upi_id || '';
  res.json({
    store_name: s.store_name || 'Folio',
    upi_id: isPlaceholderUpi(upiId) ? '' : upiId,
    upi_configured: !isPlaceholderUpi(upiId),
    upi_payee_name: s.upi_payee_name || 'Folio Bookstore',
    shipping_fee: Number(s.shipping_fee || 49),
    free_shipping_above: Number(s.free_shipping_above || 499),
    currency_symbol: s.currency_symbol || '₹',
  });
});

app.post('/api/payments/upi-qr', async (req, res) => {
  const amount = Number(req.body?.amount || 0);
  const note = String(req.body?.note || 'Folio Books').slice(0, 48);
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Invalid payment amount.' });
  }
  const s = getSettingsMap();
  const upiId = (s.upi_id || '').trim();
  if (isPlaceholderUpi(upiId)) {
    return res.status(400).json({
      error: 'Payment blocked for safety: no real UPI ID is configured yet. Please set your own UPI ID in Owner Desk → UPI & Email Alerts first.',
    });
  }
  const payee = (s.upi_payee_name || 'Folio Bookstore').trim();

  const params = new URLSearchParams({
    pa: upiId,
    pn: payee,
    am: amount.toFixed(2),
    cu: 'INR',
    tn: note,
  });
  const upiUri = `upi://pay?${params.toString()}`;

  try {
    const qrDataUrl = await QRCode.toDataURL(upiUri, {
      width: 260,
      margin: 2,
      color: { dark: '#1F1C18', light: '#FFFFFF' },
    });
    res.json({ upiUri, qrDataUrl, upiId, payee, amount: Number(amount.toFixed(2)) });
  } catch (err) {
    res.status(500).json({ error: 'Could not generate UPI QR code.' });
  }
});

// ---------- AUTH ----------
app.post('/api/auth/register', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!name || !email || password.length < 6) {
    return res.status(400).json({ error: 'Enter your name, email, and a password (6+ characters).' });
  }
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  const result = db
    .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(name, email, hashPassword(password), 'customer');
  const userId = Number(result.lastInsertRowid);
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+14 days'))`).run(token, userId);

  res.status(201).json({
    token,
    user: { id: userId, name, email, role: 'customer' },
  });
});

const loginAttempts = new Map();
function isRateLimited(ip) {
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || now > rec.resetAt) return false;
  return rec.count >= 10;
}
function recordLoginFailure(ip) {
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || now > rec.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
  } else {
    rec.count += 1;
  }
}

app.post('/api/auth/login', (req, res) => {
  const ip = req.ip || 'local';
  if (isRateLimited(ip)) {
    return res.status(429).json({ error: 'Too many failed sign-in attempts. Try again in 15 minutes.' });
  }
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    recordLoginFailure(ip);
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  loginAttempts.delete(ip);
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+14 days'))`).run(token, user.id);

  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
});

app.post('/api/auth/change-password', requireAuth, (req, res) => {
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  const newEmail = req.body?.newEmail ? String(req.body.newEmail).trim().toLowerCase() : '';

  if (newPassword && newPassword.length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters.' });
  }

  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!row || !verifyPassword(currentPassword, row.password_hash)) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }

  const targetEmail = newEmail || row.email;
  if (newEmail && newEmail !== row.email) {
    const taken = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(newEmail, row.id);
    if (taken) return res.status(409).json({ error: 'That email is already registered.' });
  }

  const nextHash = newPassword ? hashPassword(newPassword) : row.password_hash;
  db.prepare('UPDATE users SET email = ?, password_hash = ? WHERE id = ?').run(targetEmail, nextHash, row.id);

  // Revoke all other sessions on password change for security
  if (newPassword) {
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND token != ?').run(row.id, req.user.token);
  }

  res.json({
    ok: true,
    user: { id: row.id, name: row.name, email: targetEmail, role: row.role },
  });
});

app.post('/api/auth/logout', (req, res) => {
  const user = getSessionUser(req);
  if (user) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(user.token);
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.json({ user: null });
  res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

// ---------- CATALOG ----------
app.get('/api/books', (req, res) => {
  const { search = '', category = '', format = '', availability = '', sort = 'featured' } = req.query;
  const where = [];
  const params = [];

  if (search.trim()) {
    const like = `%${search.trim().toLowerCase()}%`;
    where.push('(LOWER(title) LIKE ? OR LOWER(author) LIKE ? OR LOWER(subtitle) LIKE ? OR LOWER(category) LIKE ? OR LOWER(isbn) LIKE ?)');
    params.push(like, like, like, like, like);
  }
  if (category && category !== 'All') {
    where.push('category = ?');
    params.push(category);
  }
  if (format === 'physical') {
    where.push('physical_available = 1');
  } else if (format === 'digital') {
    where.push('digital_available = 1');
  } else if (format === 'both') {
    where.push('physical_available = 1 AND digital_available = 1');
  }
  if (availability === 'in_stock') {
    where.push('((physical_available = 1 AND physical_stock > 0) OR digital_available = 1)');
  } else if (availability === 'physical_in_stock') {
    where.push('(physical_available = 1 AND physical_stock > 0)');
  } else if (availability === 'low_stock') {
    where.push('(physical_available = 1 AND physical_stock > 0 AND physical_stock <= 2)');
  }

  let orderBy = 'featured DESC, id DESC';
  if (sort === 'price_asc') {
    orderBy = 'CASE WHEN digital_available = 1 AND digital_rent_7d > 0 THEN digital_rent_7d ELSE physical_buy_price END ASC';
  } else if (sort === 'price_desc') {
    orderBy = 'physical_buy_price DESC';
  } else if (sort === 'rating') {
    orderBy = 'rating DESC, id DESC';
  } else if (sort === 'newest') {
    orderBy = 'year DESC, id DESC';
  } else if (sort === 'title') {
    orderBy = 'title ASC';
  }

  const sql = `SELECT * FROM books ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${orderBy}`;
  const rows = db.prepare(sql).all(...params);
  const categories = db.prepare('SELECT DISTINCT category FROM books ORDER BY category ASC').all().map((c) => c.category);

  res.json({ books: rows.map(formatBook), categories });
});

app.get('/api/books/:id', (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT * FROM books WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Book not found.' });

  const user = getSessionUser(req);
  const access = user
    ? user.role === 'admin'
      ? { hasAccess: true, accessType: 'admin', dueAt: null }
      : getDigitalAccess(user.id, id)
    : { hasAccess: false, accessType: null, dueAt: null };

  const chapterList = db
    .prepare('SELECT id, chapter_order, title, is_preview FROM chapters WHERE book_id = ? ORDER BY chapter_order ASC')
    .all(id)
    .map((ch) => ({
      ...ch,
      is_preview: Boolean(ch.is_preview),
      unlocked: Boolean(ch.is_preview) || access.hasAccess,
    }));

  res.json({
    book: formatBook(row),
    chapters: chapterList,
    digitalAccess: access,
  });
});

app.get('/api/books/:id/read', (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT * FROM books WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Book not found.' });

  const user = getSessionUser(req);
  const access = user
    ? user.role === 'admin'
      ? { hasAccess: true, accessType: 'admin', dueAt: null }
      : getDigitalAccess(user.id, id)
    : { hasAccess: false, accessType: null, dueAt: null };

  const chapters = db
    .prepare('SELECT * FROM chapters WHERE book_id = ? ORDER BY chapter_order ASC')
    .all(id)
    .map((ch) => {
      const unlocked = Boolean(ch.is_preview) || access.hasAccess;
      return {
        id: ch.id,
        chapter_order: ch.chapter_order,
        title: ch.title,
        is_preview: Boolean(ch.is_preview),
        unlocked,
        content: unlocked ? ch.content : '',
      };
    });

  res.json({
    book: formatBook(row),
    digitalAccess: access,
    chapters,
  });
});

// ---------- ORDERS & UPI PAYMENTS ----------
app.post('/api/orders', requireAuth, async (req, res) => {
  const {
    items = [],
    fulfillment_method = 'delivery',
    shipping_address = '',
    notes = '',
    payment_method = 'upi',
    upi_reference = '',
  } = req.body || {};

  if (payment_method !== 'upi') {
    return res.status(400).json({ error: 'Only UPI payments are available right now.' });
  }
  if (isPlaceholderUpi(getSettingsMap().upi_id)) {
    return res.status(400).json({
      error: 'No real UPI ID is configured yet. Set your own UPI ID in Owner Desk → UPI & Email Alerts before taking orders.',
    });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Your bag is empty.' });
  }

  const cleanUtr = String(upi_reference || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{10,22}$/.test(cleanUtr)) {
    return res.status(400).json({
      error: 'Enter the 12-digit UPI UTR / Transaction Reference ID from your payment app.',
    });
  }

  const settings = getSettingsMap();
  const baseShipping = Number(settings.shipping_fee || 49);
  const freeAbove = Number(settings.free_shipping_above || 499);

  const validModes = new Set(['buy_physical', 'rent_physical', 'buy_digital', 'rent_digital']);
  const preparedItems = [];
  let hasPhysical = false;
  let subtotal = 0;

  try {
    db.exec('BEGIN');

    for (const raw of items) {
      const bookId = Number(raw.bookId);
      const mode = String(raw.mode || '');
      const rentalDays = raw.rentalDays ? Number(raw.rentalDays) : null;
      const quantity = mode.includes('digital') ? 1 : Math.max(1, Math.floor(Number(raw.quantity || 1)));

      if (!validModes.has(mode)) throw new Error('Invalid order option selected.');
      const book = db.prepare('SELECT * FROM books WHERE id = ?').get(bookId);
      if (!book) throw new Error('One of the books in your bag is no longer available.');

      if (mode.includes('physical')) {
        hasPhysical = true;
        if (!book.physical_available) throw new Error(`"${book.title}" is not currently available in print.`);
        if (book.physical_stock < quantity) {
          throw new Error(`Only ${book.physical_stock} physical copy(ies) left for "${book.title}".`);
        }
      } else {
        if (!book.digital_available) throw new Error(`"${book.title}" is not currently available digitally.`);
      }

      if (mode.startsWith('rent_') && ![7, 14, 30].includes(rentalDays)) {
        throw new Error('Rental duration must be 7, 14, or 30 days.');
      }

      const unitPrice = computeUnitPrice(book, mode, rentalDays);
      if (unitPrice === null || Number.isNaN(unitPrice) || unitPrice < 0) {
        throw new Error(`Pricing unavailable for "${book.title}".`);
      }

      const lineTotal = Number((unitPrice * quantity).toFixed(2));
      subtotal += lineTotal;
      preparedItems.push({ book, mode, rentalDays, quantity, unitPrice, lineTotal });
    }

    subtotal = Number(subtotal.toFixed(2));
    const shippingFee = hasPhysical && fulfillment_method === 'delivery' && subtotal < freeAbove ? baseShipping : 0;
    const total = Number((subtotal + shippingFee).toFixed(2));

    if (hasPhysical && fulfillment_method === 'delivery' && !String(shipping_address || '').trim()) {
      throw new Error('Please enter a delivery address for physical books.');
    }

    const orderNum = `FL-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const orderResult = db
      .prepare(`
        INSERT INTO orders (
          order_number, user_id, customer_name, customer_email,
          fulfillment_method, shipping_address, notes, subtotal, shipping_fee, total,
          status, payment_method, payment_status, upi_reference
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        orderNum,
        req.user.id,
        req.user.name,
        req.user.email,
        hasPhysical ? fulfillment_method : 'digital',
        hasPhysical
          ? fulfillment_method === 'pickup'
            ? 'Folio Reading Desk — Store Pickup'
            : String(shipping_address).trim()
          : 'Instant Digital Delivery (after UPI check)',
        String(notes || '').trim(),
        subtotal,
        shippingFee,
        total,
        'pending_verification',
        'upi',
        'pending_verification',
        cleanUtr
      );

    const orderId = Number(orderResult.lastInsertRowid);
    const insertItem = db.prepare(`
      INSERT INTO order_items (
        order_id, book_id, book_title, book_author, cover_palette, cover_url,
        mode, rental_days, quantity, unit_price, line_total, status, due_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const decStock = db.prepare(`UPDATE books SET physical_stock = physical_stock - ?, updated_at = datetime('now') WHERE id = ?`);

    for (const item of preparedItems) {
      insertItem.run(
        orderId,
        item.book.id,
        item.book.title,
        item.book.author,
        item.book.cover_palette,
        item.book.cover_url || '',
        item.mode,
        item.rentalDays,
        item.quantity,
        item.unitPrice,
        item.lineTotal,
        'pending_payment',
        null
      );

      if (item.mode.includes('physical')) {
        decStock.run(item.quantity, item.book.id);
      }
    }

    db.exec('COMMIT');

    const created = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    const createdItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId).map((i) => ({
      ...i,
      cover_palette: safeParsePalette(i.cover_palette),
    }));

    // Notify store owner email (sir69362@outlook.com by default)
    const emailResult = await notifyNewOrder(created, createdItems);

    res.status(201).json({
      order: { ...created, items: createdItems },
      notification: emailResult,
    });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(400).json({ error: err.message || 'Unable to place order.' });
  }
});

app.get('/api/my-library', requireAuth, (req, res) => {
  const orders = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user.id);

  const items = db
    .prepare(`
      SELECT oi.*, o.order_number, o.created_at AS ordered_at, o.fulfillment_method,
             o.status AS order_status, o.payment_status, o.upi_reference
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE o.user_id = ?
      ORDER BY oi.id DESC
    `)
    .all(req.user.id)
    .map((item) => ({
      ...item,
      cover_palette: safeParsePalette(item.cover_palette),
    }));

  const ownedDigital = items.filter(
    (i) => i.mode === 'buy_digital' && ['owned', 'delivered'].includes(i.status) && i.payment_status === 'paid'
  );
  const activeRentals = items.filter(
    (i) => i.mode.startsWith('rent_') && ['active', 'return_requested'].includes(i.status) && i.payment_status === 'paid'
  );
  const pendingItems = items.filter((i) => i.status === 'pending_payment');

  const ordersWithItems = orders.map((o) => ({
    ...o,
    items: items.filter((i) => i.order_id === o.id),
  }));

  res.json({ ownedDigital, activeRentals, pendingItems, orders: ordersWithItems });
});

app.post('/api/rentals/:itemId/return', requireAuth, async (req, res) => {
  const itemId = Number(req.params.itemId);
  const item = db
    .prepare(`
      SELECT oi.*, o.user_id, o.order_number, o.customer_name
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE oi.id = ?
    `)
    .get(itemId);

  if (!item || (item.user_id !== req.user.id && req.user.role !== 'admin')) {
    return res.status(404).json({ error: 'Rental not found.' });
  }
  if (!item.mode.startsWith('rent_')) {
    return res.status(400).json({ error: 'Only rented items can be returned.' });
  }
  if (item.status === 'returned') {
    return res.json({ ok: true, status: 'returned' });
  }

  if (item.mode === 'rent_digital') {
    db.prepare(`UPDATE order_items SET status = 'returned', returned_at = datetime('now') WHERE id = ?`).run(itemId);
    return res.json({ ok: true, status: 'returned' });
  }

  db.prepare(`UPDATE order_items SET status = 'return_requested' WHERE id = ?`).run(itemId);
  await notifyReturnRequested(item, item.customer_name, item.order_number);
  res.json({ ok: true, status: 'return_requested' });
});

// ---------- ADMIN ----------
app.get('/api/admin/stats', requireAdmin, (req, res) => {
  const revenue = db.prepare(`SELECT COALESCE(SUM(total), 0) AS total FROM orders WHERE payment_status = 'paid' AND status != 'cancelled'`).get().total;
  const pendingPayments = db.prepare(`SELECT COUNT(*) AS cnt FROM orders WHERE payment_status = 'pending_verification' AND status != 'cancelled'`).get().cnt;
  const orderCount = db.prepare(`SELECT COUNT(*) AS cnt FROM orders`).get().cnt;
  const bookCount = db.prepare(`SELECT COUNT(*) AS cnt FROM books`).get().cnt;
  const physicalCopies = db.prepare(`SELECT COALESCE(SUM(physical_stock), 0) AS cnt FROM books WHERE physical_available = 1`).get().cnt;
  const lowStockCount = db.prepare(`SELECT COUNT(*) AS cnt FROM books WHERE physical_available = 1 AND physical_stock <= 2`).get().cnt;
  const activeRentals = db.prepare(`SELECT COUNT(*) AS cnt FROM order_items WHERE mode LIKE 'rent_%' AND status IN ('active', 'return_requested')`).get().cnt;
  const buyRevenue = db.prepare(`SELECT COALESCE(SUM(oi.line_total), 0) AS total FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.mode LIKE 'buy_%' AND o.payment_status = 'paid' AND o.status != 'cancelled'`).get().total;
  const rentRevenue = db.prepare(`SELECT COALESCE(SUM(oi.line_total), 0) AS total FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.mode LIKE 'rent_%' AND o.payment_status = 'paid' AND o.status != 'cancelled'`).get().total;
  const returnRequests = db.prepare(`SELECT COUNT(*) AS cnt FROM order_items WHERE status = 'return_requested'`).get().cnt;

  res.json({
    revenue: Number(revenue.toFixed(2)),
    buyRevenue: Number(buyRevenue.toFixed(2)),
    rentRevenue: Number(rentRevenue.toFixed(2)),
    pendingPayments,
    orderCount,
    bookCount,
    physicalCopies,
    lowStockCount,
    activeRentals,
    returnRequests,
  });
});

app.get('/api/admin/orders', requireAdmin, (req, res) => {
  const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
  const items = db.prepare('SELECT * FROM order_items ORDER BY id ASC').all().map((i) => ({
    ...i,
    cover_palette: safeParsePalette(i.cover_palette),
  }));

  res.json({
    orders: orders.map((o) => ({
      ...o,
      items: items.filter((i) => i.order_id === o.id),
    })),
  });
});

app.patch('/api/admin/orders/:id/verify-payment', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(id);
  const hasPhysical = items.some((i) => i.mode.includes('physical'));

  db.exec('BEGIN');
  try {
    db.prepare(`
      UPDATE orders
      SET payment_status = 'paid',
          status = ?,
          verified_at = datetime('now')
      WHERE id = ?
    `).run(hasPhysical ? 'confirmed' : 'delivered', id);

    for (const item of items) {
      if (item.mode.startsWith('buy_')) {
        db.prepare(`UPDATE order_items SET status = 'owned' WHERE id = ?`).run(item.id);
      } else {
        const dueAt = db.prepare(`SELECT datetime('now', '+' || ? || ' days') AS dt`).get(item.rental_days || 14).dt;
        db.prepare(`UPDATE order_items SET status = 'active', due_at = ? WHERE id = ?`).run(dueAt, item.id);
      }
    }
    db.exec('COMMIT');

    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    await notifyPaymentVerified(updated);
    res.json({ ok: true, order: updated });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/orders/:id/reject-payment', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (order.status === 'cancelled') return res.json({ ok: true });

  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(id);

  db.exec('BEGIN');
  try {
    db.prepare(`UPDATE orders SET payment_status = 'failed', status = 'cancelled' WHERE id = ?`).run(id);
    for (const item of items) {
      db.prepare(`UPDATE order_items SET status = 'cancelled' WHERE id = ?`).run(item.id);
      if (item.mode.includes('physical') && item.book_id) {
        db.prepare(`UPDATE books SET physical_stock = physical_stock + ?, updated_at = datetime('now') WHERE id = ?`).run(
          item.quantity,
          item.book_id
        );
      }
    }
    db.exec('COMMIT');
    res.json({ ok: true });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const status = String(req.body?.status || '');
  const allowed = new Set(['pending_verification', 'confirmed', 'preparing', 'shipped', 'active', 'delivered', 'returned', 'cancelled']);
  if (!allowed.has(status)) return res.status(400).json({ error: 'Invalid status.' });

  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
  res.json({ ok: true, status });
});

app.patch('/api/admin/order-items/:itemId/return', requireAdmin, (req, res) => {
  const itemId = Number(req.params.itemId);
  const item = db.prepare('SELECT * FROM order_items WHERE id = ?').get(itemId);
  if (!item) return res.status(404).json({ error: 'Order item not found.' });
  if (item.status === 'returned') return res.json({ ok: true, alreadyReturned: true });

  db.exec('BEGIN');
  try {
    db.prepare(`UPDATE order_items SET status = 'returned', returned_at = datetime('now') WHERE id = ?`).run(itemId);
    if (item.mode === 'rent_physical' && item.book_id) {
      db.prepare(`UPDATE books SET physical_stock = physical_stock + ?, updated_at = datetime('now') WHERE id = ?`).run(
        item.quantity,
        item.book_id
      );
    }
    db.exec('COMMIT');
    res.json({ ok: true });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: err.message });
  }
});

// Admin settings & email notification logs
app.get('/api/admin/settings', requireAdmin, (req, res) => {
  const s = getSettingsMap();
  const adminRow = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  const usingDefaultPassword = adminRow ? verifyPassword('admin123', adminRow.password_hash) : false;
  res.json({
    settings: {
      store_name: s.store_name || 'Folio',
      upi_id: s.upi_id || '',
      upi_payee_name: s.upi_payee_name || '',
      notification_email: s.notification_email || getNotificationEmail(),
      shipping_fee: s.shipping_fee || '49',
      free_shipping_above: s.free_shipping_above || '499',
      currency_symbol: s.currency_symbol || '₹',
    },
    smtpConfigured: isSmtpConfigured(),
    activeNotificationEmail: getNotificationEmail(),
    usingDefaultPassword,
  });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const allowed = ['store_name', 'upi_id', 'upi_payee_name', 'notification_email', 'shipping_fee', 'free_shipping_above'];
  const upsert = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  for (const key of allowed) {
    if (req.body?.[key] !== undefined) {
      upsert.run(key, String(req.body[key]).trim());
    }
  }
  res.json({ ok: true, settings: getSettingsMap() });
});

app.get('/api/admin/email-logs', requireAdmin, (req, res) => {
  const logs = db.prepare('SELECT * FROM email_logs ORDER BY id DESC LIMIT 50').all();
  res.json({ logs, smtpConfigured: isSmtpConfigured(), activeNotificationEmail: getNotificationEmail() });
});

app.post('/api/admin/email-test', requireAdmin, async (req, res) => {
  const result = await sendOwnerEmail({
    subject: '[Folio] Test Payment Notification Alert',
    text: `This is a test notification from your Folio bookstore Owner Desk to verify alerts to ${getNotificationEmail()}.`,
    html: `<p>This is a test notification from your <strong>Folio Bookstore</strong> Owner Desk to verify alerts to <code>${getNotificationEmail()}</code>.</p>`,
  });
  res.json(result);
});

app.post('/api/uploads', requireAdmin, (req, res) => {
  const { filename = 'cover.png', dataUrl = '' } = req.body || {};
  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/.exec(dataUrl);
  if (!match) return res.status(400).json({ error: 'Please upload a PNG, JPG, or WEBP image.' });

  const ext = match[1].split('/')[1].replace('jpeg', 'jpg');
  const cleanName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 5 * 1024 * 1024) {
    return res.status(400).json({ error: 'Image must be smaller than 5 MB.' });
  }
  fs.writeFileSync(path.join(uploadsDir, cleanName), buffer);
  res.status(201).json({ url: `/uploads/${cleanName}`, originalName: filename });
});

app.post('/api/books', requireAdmin, (req, res) => {
  const b = req.body || {};
  if (!String(b.title || '').trim() || !String(b.author || '').trim()) {
    return res.status(400).json({ error: 'Title and author are required.' });
  }

  const palette = typeof b.cover_palette === 'string' ? b.cover_palette : JSON.stringify(safeParsePalette(b.cover_palette));

  db.exec('BEGIN');
  try {
    const result = db
      .prepare(`
        INSERT INTO books (
          title, subtitle, author, category, isbn, publisher, year, pages,
          language, condition, featured, rating, cover_palette, cover_url, description,
          physical_available, physical_stock, physical_buy_price, physical_rent_7d, physical_rent_14d, physical_rent_30d,
          digital_available, digital_buy_price, digital_rent_7d, digital_rent_14d, digital_rent_30d
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        String(b.title).trim(),
        String(b.subtitle || '').trim(),
        String(b.author).trim(),
        String(b.category || 'Fiction').trim(),
        String(b.isbn || '').trim(),
        String(b.publisher || '').trim(),
        Number(b.year || new Date().getFullYear()),
        Number(b.pages || 200),
        String(b.language || 'English').trim(),
        String(b.condition || 'New').trim(),
        b.featured ? 1 : 0,
        Number(b.rating || 4.7),
        palette,
        String(b.cover_url || '').trim(),
        String(b.description || '').trim(),
        b.physical_available ? 1 : 0,
        Math.max(0, Number(b.physical_stock || 0)),
        Math.max(0, Number(b.physical_buy_price || 0)),
        Math.max(0, Number(b.physical_rent_7d || 0)),
        Math.max(0, Number(b.physical_rent_14d || 0)),
        Math.max(0, Number(b.physical_rent_30d || 0)),
        b.digital_available ? 1 : 0,
        Math.max(0, Number(b.digital_buy_price || 0)),
        Math.max(0, Number(b.digital_rent_7d || 0)),
        Math.max(0, Number(b.digital_rent_14d || 0)),
        Math.max(0, Number(b.digital_rent_30d || 0))
      );

    const bookId = Number(result.lastInsertRowid);
    if (Array.isArray(b.chapters)) {
      const insertCh = db.prepare(
        'INSERT INTO chapters (book_id, chapter_order, title, content, is_preview) VALUES (?, ?, ?, ?, ?)'
      );
      b.chapters.forEach((ch, idx) => {
        if (String(ch.title || '').trim() && String(ch.content || '').trim()) {
          insertCh.run(bookId, idx + 1, String(ch.title).trim(), String(ch.content), ch.is_preview ? 1 : 0);
        }
      });
    }

    db.exec('COMMIT');
    const created = db.prepare('SELECT * FROM books WHERE id = ?').get(bookId);
    res.status(201).json({ book: formatBook(created) });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/books/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM books WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Book not found.' });

  const b = req.body || {};
  const palette = typeof b.cover_palette === 'string'
    ? b.cover_palette
    : JSON.stringify(safeParsePalette(b.cover_palette || existing.cover_palette));

  db.exec('BEGIN');
  try {
    db.prepare(`
      UPDATE books SET
        title = ?, subtitle = ?, author = ?, category = ?, isbn = ?, publisher = ?,
        year = ?, pages = ?, language = ?, condition = ?, featured = ?, rating = ?,
        cover_palette = ?, cover_url = ?, description = ?,
        physical_available = ?, physical_stock = ?, physical_buy_price = ?, physical_rent_7d = ?, physical_rent_14d = ?, physical_rent_30d = ?,
        digital_available = ?, digital_buy_price = ?, digital_rent_7d = ?, digital_rent_14d = ?, digital_rent_30d = ?,
        updated_at = datetime('now')
      WHERE id = ?
    `).run(
      String(b.title ?? existing.title).trim(),
      String(b.subtitle ?? existing.subtitle).trim(),
      String(b.author ?? existing.author).trim(),
      String(b.category ?? existing.category).trim(),
      String(b.isbn ?? existing.isbn).trim(),
      String(b.publisher ?? existing.publisher).trim(),
      Number(b.year ?? existing.year),
      Number(b.pages ?? existing.pages),
      String(b.language ?? existing.language).trim(),
      String(b.condition ?? existing.condition).trim(),
      (b.featured ?? existing.featured) ? 1 : 0,
      Number(b.rating ?? existing.rating),
      palette,
      String(b.cover_url ?? existing.cover_url).trim(),
      String(b.description ?? existing.description).trim(),
      (b.physical_available ?? existing.physical_available) ? 1 : 0,
      Math.max(0, Number(b.physical_stock ?? existing.physical_stock)),
      Math.max(0, Number(b.physical_buy_price ?? existing.physical_buy_price)),
      Math.max(0, Number(b.physical_rent_7d ?? existing.physical_rent_7d)),
      Math.max(0, Number(b.physical_rent_14d ?? existing.physical_rent_14d)),
      Math.max(0, Number(b.physical_rent_30d ?? existing.physical_rent_30d)),
      (b.digital_available ?? existing.digital_available) ? 1 : 0,
      Math.max(0, Number(b.digital_buy_price ?? existing.digital_buy_price)),
      Math.max(0, Number(b.digital_rent_7d ?? existing.digital_rent_7d)),
      Math.max(0, Number(b.digital_rent_14d ?? existing.digital_rent_14d)),
      Math.max(0, Number(b.digital_rent_30d ?? existing.digital_rent_30d)),
      id
    );

    if (Array.isArray(b.chapters)) {
      db.prepare('DELETE FROM chapters WHERE book_id = ?').run(id);
      const insertCh = db.prepare(
        'INSERT INTO chapters (book_id, chapter_order, title, content, is_preview) VALUES (?, ?, ?, ?, ?)'
      );
      b.chapters.forEach((ch, idx) => {
        if (String(ch.title || '').trim() && String(ch.content || '').trim()) {
          insertCh.run(id, idx + 1, String(ch.title).trim(), String(ch.content), ch.is_preview ? 1 : 0);
        }
      });
    }

    db.exec('COMMIT');
    const updated = db.prepare('SELECT * FROM books WHERE id = ?').get(id);
    res.json({ book: formatBook(updated) });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(400).json({ error: err.message });
  }
});

app.patch('/api/admin/books/:id/stock', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const stock = Math.max(0, Math.floor(Number(req.body?.physical_stock)));
  if (Number.isNaN(stock)) return res.status(400).json({ error: 'Invalid stock value.' });
  db.prepare(`UPDATE books SET physical_stock = ?, updated_at = datetime('now') WHERE id = ?`).run(stock, id);
  const updated = db.prepare('SELECT * FROM books WHERE id = ?').get(id);
  if (!updated) return res.status(404).json({ error: 'Book not found.' });
  res.json({ book: formatBook(updated) });
});

app.delete('/api/books/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const result = db.prepare('DELETE FROM books WHERE id = ?').run(id);
  if (result.changes === 0) return res.status(404).json({ error: 'Book not found.' });
  res.json({ ok: true });
});

// Serve built frontend when present
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Folio Bookstore server running at http://localhost:${PORT}`);
  console.log(`Owner notifications -> ${getNotificationEmail()} (SMTP: ${isSmtpConfigured() ? 'ACTIVE' : 'LOGGED LOCALLY — configure .env to send real emails'})`);
});
