import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEED_BOOKS } from './seedData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

export const dbPath = path.join(dataDir, 'folio.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function ensureColumn(table, column, definition) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
  if (!cols.includes(column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS email_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      to_email TEXT NOT NULL,
      subject TEXT NOT NULL,
      order_number TEXT DEFAULT '',
      body_text TEXT NOT NULL,
      status TEXT NOT NULL,
      error TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      subtitle TEXT DEFAULT '',
      author TEXT NOT NULL,
      category TEXT NOT NULL,
      isbn TEXT DEFAULT '',
      publisher TEXT DEFAULT '',
      year INTEGER DEFAULT 2025,
      pages INTEGER DEFAULT 200,
      language TEXT DEFAULT 'English',
      condition TEXT DEFAULT 'New',
      featured INTEGER DEFAULT 0,
      rating REAL DEFAULT 4.7,
      cover_palette TEXT NOT NULL,
      cover_url TEXT DEFAULT '',
      description TEXT DEFAULT '',
      physical_available INTEGER DEFAULT 1,
      physical_stock INTEGER DEFAULT 0,
      physical_buy_price REAL DEFAULT 0,
      physical_rent_7d REAL DEFAULT 0,
      physical_rent_14d REAL DEFAULT 0,
      physical_rent_30d REAL DEFAULT 0,
      digital_available INTEGER DEFAULT 1,
      digital_buy_price REAL DEFAULT 0,
      digital_rent_7d REAL DEFAULT 0,
      digital_rent_14d REAL DEFAULT 0,
      digital_rent_30d REAL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS chapters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id INTEGER NOT NULL,
      chapter_order INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      is_preview INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      user_id INTEGER NOT NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      fulfillment_method TEXT DEFAULT 'delivery',
      shipping_address TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      subtotal REAL NOT NULL,
      shipping_fee REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending_verification',
      payment_method TEXT NOT NULL DEFAULT 'upi',
      payment_status TEXT NOT NULL DEFAULT 'pending_verification',
      upi_reference TEXT DEFAULT '',
      verified_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      book_id INTEGER,
      book_title TEXT NOT NULL,
      book_author TEXT NOT NULL,
      cover_palette TEXT NOT NULL,
      cover_url TEXT DEFAULT '',
      mode TEXT NOT NULL, -- buy_physical | rent_physical | buy_digital | rent_digital
      rental_days INTEGER,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL,
      line_total REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending_payment', -- pending_payment | active | owned | delivered | return_requested | returned | expired | cancelled
      due_at TEXT,
      returned_at TEXT,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE SET NULL
    );
  `);

  // Safe migrations for existing DB created in v1
  ensureColumn('orders', 'payment_method', `TEXT NOT NULL DEFAULT 'upi'`);
  ensureColumn('orders', 'upi_reference', `TEXT DEFAULT ''`);
  ensureColumn('orders', 'verified_at', `TEXT`);

  // Seed default store settings
  const defaultSettings = {
    store_name: 'Folio',
    upi_id: 'yourupi@okaxis',
    upi_payee_name: 'Folio Bookstore',
    notification_email: process.env.NOTIFICATION_EMAIL || 'sir69362@outlook.com',
    shipping_fee: '49',
    free_shipping_above: '499',
    currency_symbol: '₹',
  };
  const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }

  // Seed default accounts if absent (can be overridden via ADMIN_EMAIL / ADMIN_PASSWORD env vars)
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@folio.local').trim().toLowerCase();
  const adminPass = process.env.ADMIN_PASSWORD || 'admin123';
  const adminExists = db.prepare(`SELECT id FROM users WHERE role = 'admin' LIMIT 1`).get();
  if (!adminExists) {
    db.prepare(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
    ).run('Store Owner', adminEmail, hashPassword(adminPass), 'admin');
  }

  let reader = db.prepare('SELECT id FROM users WHERE email = ?').get('reader@folio.local');
  if (!reader) {
    const res = db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run('Aarav Mehta', 'reader@folio.local', hashPassword('reader123'), 'customer');
    reader = { id: Number(res.lastInsertRowid) };
  }

  // Seed books if empty
  const bookCount = db.prepare('SELECT COUNT(*) AS cnt FROM books').get().cnt;
  if (bookCount === 0) {
    const insertBook = db.prepare(`
      INSERT INTO books (
        title, subtitle, author, category, isbn, publisher, year, pages,
        language, condition, featured, rating, cover_palette, cover_url, description,
        physical_available, physical_stock, physical_buy_price, physical_rent_7d, physical_rent_14d, physical_rent_30d,
        digital_available, digital_buy_price, digital_rent_7d, digital_rent_14d, digital_rent_30d
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertChapter = db.prepare(`
      INSERT INTO chapters (book_id, chapter_order, title, content, is_preview)
      VALUES (?, ?, ?, ?, ?)
    `);

    for (const b of SEED_BOOKS) {
      const result = insertBook.run(
        b.title,
        b.subtitle,
        b.author,
        b.category,
        b.isbn,
        b.publisher,
        b.year,
        b.pages,
        b.language,
        b.condition,
        b.featured,
        b.rating,
        b.cover_palette,
        b.cover_url,
        b.description,
        b.physical_available,
        b.physical_stock,
        b.physical_buy_price,
        b.physical_rent_7d,
        b.physical_rent_14d,
        b.physical_rent_30d,
        b.digital_available,
        b.digital_buy_price,
        b.digital_rent_7d,
        b.digital_rent_14d,
        b.digital_rent_30d
      );
      const bookId = Number(result.lastInsertRowid);
      b.chapters.forEach((ch, idx) => {
        insertChapter.run(bookId, idx + 1, ch.title, ch.content, ch.is_preview ? 1 : 0);
      });
    }
  } else {
    // Migrate v1 USD seed prices to INR if still low (< 100 for physical_buy_price)
    const updatePrice = db.prepare(`
      UPDATE books SET
        physical_buy_price = ?, physical_rent_7d = ?, physical_rent_14d = ?, physical_rent_30d = ?,
        digital_buy_price = ?, digital_rent_7d = ?, digital_rent_14d = ?, digital_rent_30d = ?
      WHERE title = ? AND physical_buy_price < 100
    `);
    for (const b of SEED_BOOKS) {
      updatePrice.run(
        b.physical_buy_price,
        b.physical_rent_7d,
        b.physical_rent_14d,
        b.physical_rent_30d,
        b.digital_buy_price,
        b.digital_rent_7d,
        b.digital_rent_14d,
        b.digital_rent_30d,
        b.title
      );
    }
  }

  // Note: update existing seeded demo order note & amounts so they match INR and clearly state demo
  const demoOrder1 = db.prepare(`SELECT id, total FROM orders WHERE order_number = 'FL-2026-1001'`).get();
  if (demoOrder1 && demoOrder1.total < 100) {
    const b1 = db.prepare('SELECT * FROM books WHERE id = 1').get();
    const b2 = db.prepare('SELECT * FROM books WHERE id = 2').get();
    const b3 = db.prepare('SELECT * FROM books WHERE id = 3').get();
    if (b1 && b2) {
      const sub1 = b1.digital_buy_price + b2.digital_rent_14d;
      db.prepare(
        `UPDATE orders SET subtotal = ?, total = ?, notes = 'Sample demo order (only for Demo Reader preview)', payment_method = 'upi', upi_reference = 'DEMO412398765432' WHERE order_number = 'FL-2026-1001'`
      ).run(sub1, sub1);
      db.prepare(
        `UPDATE order_items SET unit_price = ?, line_total = ? WHERE order_id = ? AND mode = 'buy_digital'`
      ).run(b1.digital_buy_price, b1.digital_buy_price, demoOrder1.id);
      db.prepare(
        `UPDATE order_items SET unit_price = ?, line_total = ? WHERE order_id = ? AND mode = 'rent_digital'`
      ).run(b2.digital_rent_14d, b2.digital_rent_14d, demoOrder1.id);
    }
    const demoOrder2 = db.prepare(`SELECT id FROM orders WHERE order_number = 'FL-2026-1002'`).get();
    if (demoOrder2 && b3) {
      db.prepare(
        `UPDATE orders SET subtotal = ?, total = ?, notes = 'Sample demo order (only for Demo Reader preview)', payment_method = 'upi', upi_reference = 'DEMO981276345012' WHERE order_number = 'FL-2026-1002'`
      ).run(b3.physical_rent_14d, b3.physical_rent_14d);
      db.prepare(
        `UPDATE order_items SET unit_price = ?, line_total = ? WHERE order_id = ?`
      ).run(b3.physical_rent_14d, b3.physical_rent_14d, demoOrder2.id);
    }
  }
}
