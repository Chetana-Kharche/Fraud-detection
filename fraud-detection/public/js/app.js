// ─── SIMULATE TRANSACTION PAGE ─────────────────────────────────────
const SimulatePage = {
  async render(user) {
    document.getElementById('page-title').textContent = 'Simulate Transaction';
    const content = document.getElementById('page-content');

    content.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px">
        <div class="card">
          <div class="card-header"><span class="card-title">⚡ New Transaction</span></div>
          <div class="card-body">
            <div class="form-row">
              <div class="form-group">
                <label>Amount ($)</label>
                <input type="number" id="sim-amount" placeholder="0.00" step="0.01" min="0.01" value="150.00" />
              </div>
              <div class="form-group">
                <label>Merchant Name</label>
                <input id="sim-merchant" placeholder="e.g. Amazon, Starbucks" value="Amazon" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Merchant Category</label>
                <select id="sim-category">
                  <option value="retail">Retail</option>
                  <option value="food">Food & Dining</option>
                  <option value="fuel">Fuel/Gas</option>
                  <option value="streaming">Streaming</option>
                  <option value="electronics">Electronics</option>
                  <option value="gambling">Gambling</option>
                  <option value="cryptocurrency">Cryptocurrency</option>
                  <option value="atm_withdrawal">ATM Withdrawal</option>
                  <option value="wire_transfer">Wire Transfer</option>
                  <option value="travel">Travel</option>
                </select>
              </div>
              <div class="form-group">
                <label>Country</label>
                <select id="sim-country">
                  <option value="US">🇺🇸 United States</option>
                  <option value="GB">🇬🇧 United Kingdom</option>
                  <option value="CA">🇨🇦 Canada</option>
                  <option value="AU">🇦🇺 Australia</option>
                  <option value="DE">🇩🇪 Germany</option>
                  <option value="NG">🇳🇬 Nigeria (High Risk)</option>
                  <option value="RU">🇷🇺 Russia (High Risk)</option>
                  <option value="CN">🇨🇳 China (High Risk)</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Location</label>
                <input id="sim-location" placeholder="e.g. New York, NY" value="New York, NY" />
              </div>
              <div class="form-group">
                <label>Device Type</label>
                <select id="sim-device">
                  <option value="web">Web Browser</option>
                  <option value="mobile">Mobile App</option>
                  <option value="pos">POS Terminal</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label>IP Address</label>
              <input id="sim-ip" placeholder="e.g. 192.168.1.100" value="192.168.1.100" />
            </div>

            <div style="margin-bottom:16px">
              <div style="font-size:11px;font-family:var(--mono);color:var(--text3);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px">Quick Fraud Scenarios</div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
                <button class="btn btn-ghost btn-sm" onclick="SimulatePage.preset('normal')">✓ Normal Purchase</button>
                <button class="btn btn-ghost btn-sm" onclick="SimulatePage.preset('highval')">$ High Value</button>
                <button class="btn btn-danger btn-sm" onclick="SimulatePage.preset('highrisk')">⚠ High Risk Country</button>
                <button class="btn btn-danger btn-sm" onclick="SimulatePage.preset('crypto')">⚠ Crypto Transfer</button>
                <button class="btn btn-danger btn-sm" onclick="SimulatePage.preset('gambling')">⚠ Gambling Site</button>
                <button class="btn btn-danger btn-sm" onclick="SimulatePage.preset('midnight')">⚠ Midnight ATM</button>
              </div>
            </div>

            <button class="btn btn-primary" style="width:100%" id="sim-submit" onclick="SimulatePage.submit()">
              ⚡ Process Transaction
            </button>
          </div>
        </div>

        <div>
          <div class="card" id="sim-result-card" style="margin-bottom:16px;display:none">
            <div class="card-header" id="sim-result-header"><span class="card-title">Result</span></div>
            <div class="card-body" id="sim-result-body"></div>
          </div>

          <div class="card">
            <div class="card-header"><span class="card-title">ℹ ML Risk Factors Guide</span></div>
            <div class="card-body">
              <div style="display:flex;flex-direction:column;gap:8px">
                ${[
                  ['Amount > $2,000', '+15 pts'],
                  ['Amount > $5,000', '+25 pts'],
                  ['High-risk country (NG/RU/CN)', '+20 pts'],
                  ['Gambling / Crypto category', '+20 pts'],
                  ['Transaction midnight–4am', '+15 pts'],
                  ['5+ transactions in 1 hour', '+25 pts'],
                  ['New country for user', '+15 pts'],
                  ['5× above avg amount', '+20 pts'],
                  ['Round amounts (≥$1000)', '+5 pts'],
                  ['Score ≥ 75 → Auto-Flagged', '🔴'],
                  ['Score ≥ 90 → Card Blocked', '🚫'],
                ].map(([f, s]) => `
                  <div style="display:flex;justify-content:space-between;padding:7px 10px;background:var(--bg3);border-radius:6px;font-size:12px">
                    <span style="color:var(--text2)">${f}</span>
                    <span style="font-family:var(--mono);color:${s.includes('🔴') || s.includes('🚫') ? 'var(--danger)' : 'var(--warning)'}">${s}</span>
                  </div>`).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>`;
  },

  preset(type) {
    const presets = {
      normal: { amount: '42.50', merchant: 'Starbucks', category: 'food', country: 'US', location: 'Seattle, WA', device: 'mobile' },
      highval: { amount: '8500.00', merchant: 'Luxury Jewels', category: 'retail', country: 'US', location: 'Beverly Hills, CA', device: 'web' },
      highrisk: { amount: '3200.00', merchant: 'Lagos Electronics', category: 'retail', country: 'NG', location: 'Lagos, NG', device: 'web' },
      crypto: { amount: '5000.00', merchant: 'CryptoExchange Pro', category: 'cryptocurrency', country: 'RU', location: 'Moscow, RU', device: 'web' },
      gambling: { amount: '1500.00', merchant: 'Casino Royale Online', category: 'gambling', country: 'US', location: 'Las Vegas, NV', device: 'web' },
      midnight: { amount: '2000.00', merchant: 'ATM Withdrawal', category: 'atm_withdrawal', country: 'CN', location: 'Beijing, CN', device: 'pos' },
    };
    const p = presets[type];
    if (!p) return;
    document.getElementById('sim-amount').value = p.amount;
    document.getElementById('sim-merchant').value = p.merchant;
    document.getElementById('sim-category').value = p.category;
    document.getElementById('sim-country').value = p.country;
    document.getElementById('sim-location').value = p.location;
    document.getElementById('sim-device').value = p.device;
  },

  async submit() {
    const btn = document.getElementById('sim-submit');
    const payload = {
      amount: parseFloat(document.getElementById('sim-amount').value),
      merchant: document.getElementById('sim-merchant').value.trim(),
      merchantCategory: document.getElementById('sim-category').value,
      country: document.getElementById('sim-country').value,
      location: document.getElementById('sim-location').value.trim(),
      deviceType: document.getElementById('sim-device').value,
      ipAddress: document.getElementById('sim-ip').value.trim(),
    };
    if (!payload.amount || !payload.merchant) return toast('Fill in amount and merchant', 'warning');

    btn.disabled = true; btn.textContent = 'Processing...';
    try {
      const result = await API.submitTransaction(payload);
      const t = result.transaction;
      const blocked = result.cardBlocked;

      const card = document.getElementById('sim-result-card');
      const header = document.getElementById('sim-result-header');
      const body = document.getElementById('sim-result-body');
      card.style.display = '';

      const statusColor = t.isFraud ? 'var(--danger)' : t.riskScore >= 50 ? 'var(--warning)' : 'var(--success)';
      const statusIcon = t.isFraud ? '⚑ FRAUD DETECTED' : t.riskScore >= 50 ? '◉ UNDER REVIEW' : '✓ APPROVED';

      header.innerHTML = `<span class="card-title" style="color:${statusColor}">${statusIcon}</span>`;
      body.innerHTML = `
        <div style="text-align:center;margin-bottom:20px">
          <div style="font-size:36px;font-family:var(--mono);font-weight:700;color:${statusColor}">${t.riskScore}</div>
          <div style="font-size:12px;color:var(--text3);font-family:var(--mono)">RISK SCORE / 100</div>
          <div style="width:100%;height:6px;background:var(--bg3);border-radius:3px;margin-top:10px;overflow:hidden">
            <div style="width:${t.riskScore}%;height:100%;background:${statusColor};border-radius:3px;transition:width 0.5s"></div>
          </div>
        </div>
        <div class="detail-row"><span class="detail-key">Transaction ID</span><span class="detail-val mono" style="font-size:11px">${t.transactionId}</span></div>
        <div class="detail-row"><span class="detail-key">Status</span><span class="detail-val">${statusBadge(t.status)}</span></div>
        <div class="detail-row"><span class="detail-key">Amount</span><span class="detail-val">${fmtMoney(t.amount)}</span></div>
        ${blocked ? `<div style="background:rgba(248,81,73,0.1);border:1px solid rgba(248,81,73,0.3);border-radius:8px;padding:12px;margin-top:12px;font-size:13px;color:var(--danger);text-align:center"><strong>🚫 Card Automatically Blocked</strong><br>Risk score exceeded safety threshold.</div>` : ''}
        ${t.riskFactors?.length ? `
          <div style="margin-top:14px">
            <div style="font-size:10px;font-family:var(--mono);color:var(--text3);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px">Risk Factors Detected</div>
            ${t.riskFactors.map(f => `<div style="padding:5px 10px;background:rgba(248,81,73,0.05);border:1px solid rgba(248,81,73,0.15);border-radius:5px;font-size:11px;color:var(--danger);margin-bottom:4px">⚠ ${f}</div>`).join('')}
          </div>` : `<div style="padding:12px;background:rgba(63,185,80,0.05);border:1px solid rgba(63,185,80,0.15);border-radius:6px;font-size:12px;color:var(--success);text-align:center;margin-top:12px">✓ No risk factors detected</div>`}`;

      if (t.isFraud) toast(`⚑ Fraud detected! Risk score: ${t.riskScore}`, 'error');
      else if (t.riskScore >= 50) toast(`Transaction flagged for review (score: ${t.riskScore})`, 'warning');
      else toast(`Transaction approved (score: ${t.riskScore})`, 'success');

    } catch (e) {
      toast(e.message, 'error');
    } finally {
      btn.disabled = false; btn.textContent = '⚡ Process Transaction';
    }
  }
};

// ─── ALERTS PAGE ─────────────────────────────────────────────────────
const AlertsPage = {
  async render(user) {
    document.getElementById('page-title').textContent = 'Alerts & Notifications';
    const content = document.getElementById('page-content');
    content.innerHTML = loadingHTML();
    try {
      const { alerts, unread } = await API.getAlerts();
      content.innerHTML = `
        <div class="card">
          <div class="card-header">
            <span class="card-title">🔔 Notifications (${unread} unread)</span>
            ${unread > 0 ? `<button class="btn btn-ghost btn-sm" onclick="AlertsPage.markAllRead()">Mark all read</button>` : ''}
          </div>
          <div id="alerts-list">
            ${alerts.length ? alerts.map(a => `
              <div class="alert-item ${a.isRead ? '' : 'unread'}" id="alert-${a._id}" onclick="AlertsPage.read('${a._id}')">
                <div class="alert-dot ${a.severity}"></div>
                <div style="flex:1">
                  <div class="alert-msg">${a.message}</div>
                  <div style="display:flex;gap:10px;margin-top:4px">
                    <span class="alert-time">${fmtDateTime(a.createdAt)}</span>
                    <span class="badge badge-${a.severity === 'critical' ? 'danger' : a.severity === 'high' ? 'warning' : 'info'}">${a.severity}</span>
                    <span class="badge badge-neutral">${a.type.replace(/_/g,' ')}</span>
                  </div>
                </div>
                ${!a.isRead ? '<div style="width:6px;height:6px;border-radius:50%;background:var(--accent);flex-shrink:0;margin-top:6px"></div>' : ''}
              </div>`).join('') : emptyHTML('🔔', 'No alerts yet')}
          </div>
        </div>`;
    } catch (e) { content.innerHTML = `<div class="empty-state"><p>${e.message}</p></div>`; }
  },

  async read(id) {
    try {
      await API.markRead(id);
      document.getElementById('alert-' + id)?.classList.remove('unread');
    } catch {}
  },

  async markAllRead() {
    try {
      await API.markAllRead();
      document.querySelectorAll('.alert-item').forEach(el => el.classList.remove('unread'));
      toast('All alerts marked as read', 'success');
    } catch (e) { toast(e.message, 'error'); }
  }
};

// ─── LANDING PAGE ─────────────────────────────────────────────────────
const LandingPage = {
  render() {
    document.getElementById('app').innerHTML = `
      <div class="landing">
        <div class="landing-grid"></div>
        <div class="landing-glow"></div>
        <div class="landing-hero">
          <div class="landing-badge">🛡 ML-Powered Security System</div>
          <h1 class="landing-title">Detect Fraud.<br><span>Protect Every</span> Transaction.</h1>
          <p class="landing-sub">FraudGuard uses machine learning algorithms to detect suspicious credit card activity in real-time — before damage is done.</p>
          <div class="landing-btns">
            <button class="btn btn-primary btn-large" onclick="App.navigate('auth')">Get Started →</button>
            <button class="btn btn-ghost btn-large" onclick="LandingPage.seedAndGo()">⚡ Try Demo</button>
          </div>
        </div>
        <div class="landing-features">
          ${[
            ['⚡', 'Real-Time Monitoring', 'Every transaction is scored instantly using ML heuristics — high-risk activity is flagged within milliseconds.'],
            ['🧠', 'ML Risk Scoring', 'Multi-factor scoring engine analyzes amounts, location, velocity, merchant category, time, and behavioral patterns.'],
            ['🔔', 'Instant Alerts', 'Customers and analysts receive immediate notifications when suspicious activity is detected on a card.'],
            ['🔒', 'Card Block / Unblock', 'Cards are automatically blocked when critical fraud is detected. Analysts can review and unblock with a click.'],
            ['🔍', 'Investigation Dashboard', 'Fraud analysts get a dedicated workspace to review flagged transactions, add notes, and take action.'],
            ['📊', 'Analytics & Reports', 'Detailed fraud reports, trend charts, and category breakdowns for bank management and compliance.'],
          ].map(([icon, title, desc]) => `
            <div class="feature-card">
              <div class="feature-icon">${icon}</div>
              <div class="feature-title">${title}</div>
              <div class="feature-desc">${desc}</div>
            </div>`).join('')}
        </div>
      </div>`;
  },

  async seedAndGo() {
    try {
      toast('Setting up demo...', 'info');
      await API.seed();
      toast('Demo ready! Logging in as analyst...', 'success');
      const { token, user } = await API.login('analyst@fraudguard.com', 'analyst123');
      API.setAuth(token, user);
      App.navigate('dashboard');
    } catch (e) { App.navigate('auth'); }
  }
};

// ─── APP ROUTER ─────────────────────────────────────────────────────
const App = {
  currentPage: null,
  user: null,

  async init() {
    const user = API.getUser();
    const token = API.getToken();
    if (user && token) {
      this.user = user;
      this.navigate('dashboard');
    } else {
      LandingPage.render();
    }
    this.startAlertPolling();
  },

  async navigate(page) {
    const user = API.getUser();
    if (!user && page !== 'auth' && page !== 'landing') {
      LandingPage.render(); return;
    }
    if (page === 'auth') { AuthPage.render(); return; }
    if (page === 'landing') { LandingPage.render(); return; }

    this.user = user;
    this.currentPage = page;

    // Rebuild layout if needed
    const layout = document.querySelector('.layout');
    if (!layout) {
      document.getElementById('app').innerHTML = buildLayout(page, user);
    } else {
      // Update active nav
      document.querySelectorAll('.nav-item').forEach(el => {
        el.classList.toggle('active', el.getAttribute('onclick')?.includes(`'${page}'`));
      });
    }

    const isAnalyst = ['analyst', 'admin'].includes(user.role);
    const content = document.getElementById('page-content');
    const title = document.getElementById('page-title');

    switch (page) {
      case 'dashboard': await DashboardPage.render(user); break;
      case 'transactions': await TransactionsPage.render(user); break;
      case 'analyst':
        if (!isAnalyst) { this.navigate('dashboard'); return; }
        await AnalystPage.render(user); break;
      case 'reports':
        if (!isAnalyst) { this.navigate('dashboard'); return; }
        await ReportsPage.render(user); break;
      case 'alerts': await AlertsPage.render(user); break;
      case 'simulate': await SimulatePage.render(user); break;
      default: await DashboardPage.render(user);
    }

    // Update badges
    this.updateBadges();
  },

  async updateBadges() {
    try {
      const { unread } = await API.getAlerts();
      const badge = document.getElementById('badge-alerts');
      if (badge) { badge.style.display = unread > 0 ? '' : 'none'; badge.textContent = unread; }

      if (['analyst', 'admin'].includes(this.user?.role)) {
        const flagged = await API.flaggedTransactions(1);
        const ab = document.getElementById('badge-analyst');
        if (ab) { ab.style.display = flagged.total > 0 ? '' : 'none'; ab.textContent = flagged.total; }
      }
    } catch {}
  },

  logout() {
    API.clearAuth();
    this.user = null;
    LandingPage.render();
    toast('Signed out successfully', 'info');
  },

  startAlertPolling() {
    setInterval(() => { if (this.user) this.updateBadges(); }, 30000);
  }
};

// ─── BOOT ─────────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => App.init());
