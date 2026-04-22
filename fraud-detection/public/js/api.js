const API = {
  BASE: '/api',

  getToken() { return localStorage.getItem('fg_token'); },
  getUser() { try { return JSON.parse(localStorage.getItem('fg_user')); } catch { return null; } },
  setAuth(token, user) { localStorage.setItem('fg_token', token); localStorage.setItem('fg_user', JSON.stringify(user)); },
  clearAuth() { localStorage.removeItem('fg_token'); localStorage.removeItem('fg_user'); },

  async req(method, path, data) {
    const headers = { 'Content-Type': 'application/json' };
    const token = this.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const opts = { method, headers };
    if (data) opts.body = JSON.stringify(data);
    const res = await fetch(this.BASE + path, opts);
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Request failed');
    return json;
  },

  get(path) { return this.req('GET', path); },
  post(path, data) { return this.req('POST', path, data); },
  put(path, data) { return this.req('PUT', path, data); },
  delete(path) { return this.req('DELETE', path); },

  // Auth
  login(email, password) { return this.post('/auth/login', { email, password }); },
  register(data) { return this.post('/auth/register', data); },
  me() { return this.get('/auth/me'); },

  // Transactions
  submitTransaction(data) { return this.post('/transactions', data); },
  myTransactions(page = 1, status = '') { return this.get(`/transactions/my?page=${page}&limit=15${status ? '&status=' + status : ''}`); },
  allTransactions(page = 1, status = '', search = '') { return this.get(`/transactions/all?page=${page}&limit=15${status ? '&status=' + status : ''}${search ? '&search=' + search : ''}`); },
  flaggedTransactions(page = 1) { return this.get(`/transactions/flagged?page=${page}&limit=15`); },
  reviewTransaction(id, status, note) { return this.put(`/transactions/${id}/review`, { status, analystNote: note }); },
  getStats() { return this.get('/transactions/stats'); },

  // Cards
  blockCard(userId, reason) { return this.post('/cards/block', { userId, reason }); },
  unblockCard(userId, reason) { return this.post('/cards/unblock', { userId, reason }); },
  getUsers() { return this.get('/cards/users'); },

  // Alerts
  getAlerts() { return this.get('/alerts'); },
  markRead(id) { return this.put(`/alerts/${id}/read`); },
  markAllRead() { return this.put('/alerts/read-all'); },

  // Seed
  seed() { return this.post('/seed'); }
};
