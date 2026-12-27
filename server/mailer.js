import nodemailer from 'nodemailer';
import { db } from './db.js';

function getSetting(key, fallback = '') {
  try {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
    return row ? row.value : fallback;
  } catch {
    return fallback;
  }
}

export function getNotificationEmail() {
  return process.env.NOTIFICATION_EMAIL || getSetting('notification_email', 'sir69362@outlook.com');
}

export function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function createTransporter() {
  const port = Number(process.env.SMTP_PORT || 587);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

function recordLog({ toEmail, subject, orderNumber = '', bodyText, status, error = '' }) {
  try {
    db.prepare(
      'INSERT INTO email_logs (to_email, subject, order_number, body_text, status, error) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(toEmail, subject, orderNumber, bodyText, status, error);
  } catch (err) {
    console.error('[Mailer] Failed to save email log:', err.message);
  }
}

export async function sendOwnerEmail({ subject, text, html, orderNumber = '' }) {
  const toEmail = getNotificationEmail();

  if (!isSmtpConfigured()) {
    console.log(`[Email Notification - Preview / SMTP not configured]\nTo: ${toEmail}\nSubject: ${subject}\n${text}\n`);
    recordLog({
      toEmail,
      subject,
      orderNumber,
      bodyText: text,
      status: 'logged_no_smtp',
      error: 'SMTP credentials not set in .env yet (saved locally in Notification Log).',
    });
    return { delivered: false, mode: 'logged', toEmail };
  }

  try {
    const transporter = createTransporter();
    const from = process.env.SMTP_FROM || process.env.SMTP_USER;
    await transporter.sendMail({
      from,
      to: toEmail,
      subject,
      text,
      html,
    });
    recordLog({ toEmail, subject, orderNumber, bodyText: text, status: 'sent' });
    return { delivered: true, mode: 'smtp', toEmail };
  } catch (err) {
    console.error('[Mailer] Send failed:', err.message);
    recordLog({
      toEmail,
      subject,
      orderNumber,
      bodyText: text,
      status: 'failed',
      error: err.message,
    });
    return { delivered: false, mode: 'failed', toEmail, error: err.message };
  }
}

export async function notifyNewOrder(order, items) {
  const storeName = getSetting('store_name', 'Folio');
  const lines = items.map(
    (i) =>
      `- ${i.book_title} (${i.mode.replace('_', ' ')}${i.rental_days ? ` · ${i.rental_days} days` : ''}) x${i.quantity} = ₹${Number(i.line_total).toFixed(2)}`
  );

  const subject = `[${storeName}] New UPI Payment / Order ${order.order_number} — ₹${Number(order.total).toFixed(2)}`;
  const text = [
    `New order received on ${storeName}!`,
    ``,
    `Order Number: ${order.order_number}`,
    `Status: ${order.status}`,
    `Payment Method: UPI (${order.payment_status})`,
    `UPI UTR / Reference: ${order.upi_reference || 'Not provided yet'}`,
    `Total Amount: ₹${Number(order.total).toFixed(2)}`,
    ``,
    `Customer: ${order.customer_name} (${order.customer_email})`,
    `Fulfillment: ${order.fulfillment_method}`,
    `Address / Handover: ${order.shipping_address}`,
    order.notes ? `Notes: ${order.notes}` : '',
    ``,
    `Items:`,
    ...lines,
    ``,
    `Please check your UPI app for ₹${Number(order.total).toFixed(2)} matching UTR "${order.upi_reference || '—'}", then click "Verify Payment" inside your Owner Desk to unlock digital access or confirm print handover.`,
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #1F1C18; max-width: 580px; margin: 0 auto; border: 1px solid #E5DCCD; border-radius: 12px; overflow: hidden;">
      <div style="background: #1F1C18; color: #FAF7F2; padding: 18px 24px;">
        <div style="font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; opacity: 0.8;">${storeName} · Owner Alert</div>
        <h2 style="margin: 4px 0 0; font-size: 20px;">New UPI Order ${order.order_number}</h2>
      </div>
      <div style="padding: 22px 24px; background: #FAF7F2;">
        <p style="margin: 0 0 12px; font-size: 15px;"><strong>Amount:</strong> ₹${Number(order.total).toFixed(2)}<br/>
        <strong>Payment Method:</strong> UPI (${order.payment_status})<br/>
        <strong>UTR / Reference ID:</strong> <code style="background: #EAE2D4; padding: 2px 6px; border-radius: 4px;">${order.upi_reference || '—'}</code></p>
        <p style="margin: 0 0 12px; font-size: 14px;"><strong>Buyer:</strong> ${order.customer_name} (${order.customer_email})<br/>
        <strong>Handover:</strong> ${order.fulfillment_method} — ${order.shipping_address}</p>
        <div style="background: #FFFFFF; border: 1px solid #E5DCCD; border-radius: 8px; padding: 12px 16px; margin: 14px 0;">
          <div style="font-size: 12px; text-transform: uppercase; color: #665E52; margin-bottom: 6px;">Books in order</div>
          ${items
            .map(
              (i) =>
                `<div style="font-size: 14px; padding: 4px 0; border-bottom: 1px solid #F2ECE1;">${i.book_title} — ${i.mode.replace('_', ' ')}${i.rental_days ? ` (${i.rental_days}d)` : ''} ×${i.quantity} <strong>₹${Number(i.line_total).toFixed(2)}</strong></div>`
            )
            .join('')}
        </div>
        <p style="font-size: 13px; color: #524A3F; margin: 12px 0 0;">Verify this transfer in your UPI app, then click <strong>Verify Payment & Unlock</strong> in your Owner Desk.</p>
      </div>
    </div>
  `;

  return sendOwnerEmail({ subject, text, html, orderNumber: order.order_number });
}

export async function notifyPaymentVerified(order) {
  const storeName = getSetting('store_name', 'Folio');
  const subject = `[${storeName}] Payment Verified — ${order.order_number} (₹${Number(order.total).toFixed(2)})`;
  const text = `Payment verified for order ${order.order_number} from ${order.customer_name} (${order.customer_email}). Amount: ₹${Number(order.total).toFixed(2)}. UPI UTR: ${order.upi_reference || '—'}. Digital books/passes are now unlocked.`;
  return sendOwnerEmail({ subject, text, orderNumber: order.order_number });
}

export async function notifyReturnRequested(item, customerName, orderNumber) {
  const storeName = getSetting('store_name', 'Folio');
  const subject = `[${storeName}] Return Requested — ${item.book_title} (${orderNumber})`;
  const text = `${customerName} requested to return the physical rental "${item.book_title}" from order ${orderNumber}. Please confirm receipt in your Owner Desk to restore stock.`;
  return sendOwnerEmail({ subject, text, orderNumber });
}
