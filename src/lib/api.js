const TOKEN_KEY = 'folio_auth_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  // Public config & UPI
  getStoreConfig: () => request('/api/store-config'),
  getUpiQr: (amount, note) =>
    request('/api/payments/upi-qr', { method: 'POST', body: JSON.stringify({ amount, note }) }),

  // Auth
  me: () => request('/api/auth/me'),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  changePassword: (payload) =>
    request('/api/auth/change-password', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  // Catalog
  getBooks: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    ).toString();
    return request(`/api/books${qs ? `?${qs}` : ''}`);
  },
  getBook: (id) => request(`/api/books/${id}`),
  readBook: (id) => request(`/api/books/${id}/read`),

  // Orders & library
  createOrder: (payload) => request('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
  getMyLibrary: () => request('/api/my-library'),
  returnRental: (itemId) => request(`/api/rentals/${itemId}/return`, { method: 'POST' }),

  // Admin
  getAdminStats: () => request('/api/admin/stats'),
  getAdminOrders: () => request('/api/admin/orders'),
  verifyOrderPayment: (id) => request(`/api/admin/orders/${id}/verify-payment`, { method: 'PATCH' }),
  rejectOrderPayment: (id) => request(`/api/admin/orders/${id}/reject-payment`, { method: 'PATCH' }),
  updateOrderStatus: (id, status) =>
    request(`/api/admin/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  confirmItemReturn: (itemId) =>
    request(`/api/admin/order-items/${itemId}/return`, { method: 'PATCH' }),
  getAdminSettings: () => request('/api/admin/settings'),
  updateAdminSettings: (payload) =>
    request('/api/admin/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  getEmailLogs: () => request('/api/admin/email-logs'),
  sendTestEmail: () => request('/api/admin/email-test', { method: 'POST' }),
  createBook: (payload) => request('/api/books', { method: 'POST', body: JSON.stringify(payload) }),
  updateBook: (id, payload) => request(`/api/books/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  updateBookStock: (id, physical_stock) =>
    request(`/api/admin/books/${id}/stock`, { method: 'PATCH', body: JSON.stringify({ physical_stock }) }),
  deleteBook: (id) => request(`/api/books/${id}`, { method: 'DELETE' }),
  uploadCover: (filename, dataUrl) =>
    request('/api/uploads', { method: 'POST', body: JSON.stringify({ filename, dataUrl }) }),
};
