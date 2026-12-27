export function formatPrice(value) {
  const num = Number(value || 0);
  const formatted = Number.isInteger(num) ? num.toString() : num.toFixed(2);
  return `₹${formatted}`;
}

export function formatDate(iso) {
  if (!iso) return '—';
  const normalized = iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z';
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const normalized = iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z';
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function daysUntil(iso) {
  if (!iso) return null;
  const normalized = iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z';
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return null;
  const diffMs = d.getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function modeLabel(mode, rentalDays) {
  if (mode === 'buy_physical') return 'Buy · Print Copy';
  if (mode === 'buy_digital') return 'Buy · eBook (Own Forever)';
  if (mode === 'rent_physical') return `Rent · Print (${rentalDays || 14} days)`;
  if (mode === 'rent_digital') return `Use · Digital Pass (${rentalDays || 14} days)`;
  return mode;
}

export function lowestUsePrice(book) {
  const candidates = [];
  if (book.digital_available && book.digital_rent_7d > 0) candidates.push(book.digital_rent_7d);
  if (book.physical_available && book.physical_stock > 0 && book.physical_rent_7d > 0) {
    candidates.push(book.physical_rent_7d);
  }
  return candidates.length ? Math.min(...candidates) : null;
}

export function lowestBuyPrice(book) {
  const candidates = [];
  if (book.digital_available && book.digital_buy_price > 0) candidates.push(book.digital_buy_price);
  if (book.physical_available && book.physical_stock > 0 && book.physical_buy_price > 0) {
    candidates.push(book.physical_buy_price);
  }
  return candidates.length ? Math.min(...candidates) : null;
}

export const COVER_PRESETS = [
  { name: 'Forest', bg: '#2D4338', accent: '#E2B47A', text: '#F7F2E8', muted: '#B8C8BE', motif: 'arch' },
  { name: 'Midnight', bg: '#1E2D3B', accent: '#E07A5F', text: '#F4F1EC', muted: '#9FB1C0', motif: 'grid' },
  { name: 'Terracotta', bg: '#8C3F32', accent: '#F0D5A8', text: '#FBF6EE', muted: '#E4BDB3', motif: 'wave' },
  { name: 'Espresso', bg: '#4B3D32', accent: '#DFC38C', text: '#F8F4EC', muted: '#C8B9A6', motif: 'circle' },
  { name: 'Plum', bg: '#3B2F4A', accent: '#E8C07D', text: '#F7F3F9', muted: '#C3B5D4', motif: 'diamond' },
  { name: 'Ochre', bg: '#B85D3B', accent: '#F6E7CB', text: '#FFF9F0', muted: '#F0CAB8', motif: 'steps' },
  { name: 'Obsidian', bg: '#1F2421', accent: '#C9A25E', text: '#F5F2EB', muted: '#A8B0A9', motif: 'type' },
  { name: 'Sage', bg: '#4A5D4E', accent: '#E9DFC5', text: '#FAF8F2', muted: '#C3CFC5', motif: 'leaf' },
];
