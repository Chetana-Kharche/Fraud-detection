// Toast notifications
function toast(msg, type = 'info') {
  const el = document.createElement('div');
  const icons = { success: '✓', error: '✕', warning: '⚠', info: 'ℹ' };
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${icons[type] || '•'}</span><span>${msg}</span>`;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(20px)'; el.style.transition = '0.3s'; setTimeout(() => el.remove(), 300); }, 3500);
}

// Format date/time
function fmtDate(d) {
  if (!d) return '—';
  const dt = new Date(d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function fmtDateTime(d) {
  if (!d) return '—';
  const dt = new Date(d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' + dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function fmtAgo(d) {
  if (!d) return '';
  const diff = Date.now() - new Date(d);
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function fmtMoney(n) {
  return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtCard(n) {
  if (!n) return '•••• •••• •••• ••••';
  const s = n.replace(/\s/g, '');
  return `•••• •••• •••• ${s.slice(-4)}`;
}

// Status badge
function statusBadge(status) {
  const map = {
    approved: ['badge-success', '✓ Approved'],
    declined: ['badge-danger', '✕ Declined'],
    flagged: ['badge-danger', '⚑ Flagged'],
    under_review: ['badge-warning', '◉ Review'],
    confirmed_fraud: ['badge-danger', '✗ Fraud'],
  };
  const [cls, lbl] = map[status] || ['badge-neutral', status];
  return `<span class="badge ${cls}">${lbl}</span>`;
}

// Risk badge
function riskBadge(score) {
  let cls, label;
  if (score >= 75) { cls = 'badge-danger'; label = 'High'; }
  else if (score >= 50) { cls = 'badge-warning'; label = 'Medium'; }
  else { cls = 'badge-success'; label = 'Low'; }
  return `<div class="risk-bar risk-${label.toLowerCase()}">
    <div class="risk-track"><div class="risk-fill" style="width:${score}%"></div></div>
    <span class="risk-score-text" style="color: ${score >= 75 ? 'var(--danger)' : score >= 50 ? 'var(--warning)' : 'var(--success)'}">${score}</span>
  </div>`;
}

// Role badge
function roleBadge(role) {
  const map = { admin: 'badge-purple', analyst: 'badge-info', customer: 'badge-neutral' };
  return `<span class="badge ${map[role] || 'badge-neutral'}">${role}</span>`;
}

// Loading spinner
function loadingHTML() {
  return `<div class="loading"><div class="spinner"></div><span>Loading...</span></div>`;
}

// Empty state
function emptyHTML(icon, msg) {
  return `<div class="empty-state"><div class="icon">${icon}</div><p>${msg}</p></div>`;
}

// Modal
function openModal(title, bodyHTML, footer = '') {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title">${title}</span>
        <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">✕</button>
      </div>
      <div class="modal-body">${bodyHTML}</div>
      ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
    </div>`;
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
  return overlay;
}

// Build sidebar
function buildLayout(page, user) {
  const isAnalyst = ['analyst', 'admin'].includes(user.role);
  const navItems = [
    { page: 'dashboard', icon: '◈', label: 'Dashboard' },
    { page: 'transactions', icon: '↔', label: user.role === 'customer' ? 'My Transactions' : 'All Transactions' },
    ...(isAnalyst ? [
      { page: 'analyst', icon: '⚑', label: 'Fraud Investigations', badge: true },
      { page: 'reports', icon: '▤', label: 'Reports & Analytics' },
    ] : []),
    { page: 'alerts', icon: '◎', label: 'Alerts & Notifications', badge: true },
    { page: 'simulate', icon: '⚡', label: 'Simulate Transaction' },
  ];

  return `
    <div class="layout">
      <aside class="sidebar">
        <div class="sidebar-logo">
          <div class="logo-mark">
            <div class="logo-icon">FG</div>
            <div>
              <div class="logo-text">FraudGuard</div>
              <div class="logo-sub">Detection System</div>
            </div>
          </div>
        </div>
        <nav class="sidebar-nav">
          <div class="nav-label">Navigation</div>
          ${navItems.map(n => `
            <a class="nav-item ${page === n.page ? 'active' : ''}" href="#" onclick="App.navigate('${n.page}');return false;">
              <span class="icon">${n.icon}</span>
              ${n.label}
              ${n.badge ? `<span class="nav-badge" id="badge-${n.page}" style="display:none">0</span>` : ''}
            </a>
          `).join('')}
        </nav>
        <div class="sidebar-user">
          <div class="user-card">
            <div class="user-avatar">${user.name.slice(0,2).toUpperCase()}</div>
            <div class="user-info">
              <div class="user-name">${user.name}</div>
              <div class="user-role">${user.role}</div>
            </div>
            <button class="logout-btn" onclick="App.logout()" title="Logout">⏻</button>
          </div>
        </div>
      </aside>
      <div class="main-content">
        <div class="top-bar">
          <span class="top-bar-title" id="page-title"></span>
          <div class="top-bar-actions">
            <span class="live-dot">Live</span>
          </div>
        </div>
        <div class="page-body" id="page-content"></div>
      </div>
    </div>`;
}

// Pagination
function buildPagination(current, total, onPage) {
  if (total <= 1) return '';
  let html = '<div class="pagination">';
  html += `<button class="page-btn" onclick="(${onPage})(${current - 1})" ${current <= 1 ? 'disabled' : ''}>‹</button>`;
  for (let i = 1; i <= total; i++) {
    if (total > 7 && i > 2 && i < total - 1 && Math.abs(i - current) > 1) { if (i === 3 || i === total - 2) html += '<span style="padding:0 4px;color:var(--text3)">…</span>'; continue; }
    html += `<button class="page-btn ${i === current ? 'active' : ''}" onclick="(${onPage})(${i})">${i}</button>`;
  }
  html += `<button class="page-btn" onclick="(${onPage})(${current + 1})" ${current >= total ? 'disabled' : ''}>›</button>`;
  html += '</div>';
  return html;
}
