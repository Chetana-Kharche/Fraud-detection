const DashboardPage = {
  async render(user) {
    document.getElementById('page-title').textContent = 'Dashboard';
    const content = document.getElementById('page-content');
    content.innerHTML = loadingHTML();

    try {
      if (['analyst', 'admin'].includes(user.role)) {
        await this.renderAnalystDash(user, content);
      } else {
        await this.renderCustomerDash(user, content);
      }
    } catch (e) {
      content.innerHTML = `<div class="empty-state"><div class="icon">⚠</div><p>${e.message}</p></div>`;
    }
  },

  async renderAnalystDash(user, content) {
    const stats = await API.getStats();
    const alerts = await API.getAlerts();
    const flagged = await API.flaggedTransactions(1);

    const fraudRate = stats.total > 0 ? ((stats.confirmed + stats.flagged) / stats.total * 100).toFixed(1) : 0;
    const savedAmount = (stats.fraudAmount * 0.6).toFixed(0);

    content.innerHTML = `
      <div class="seed-banner">⚡ Connected to MongoDB. ${stats.total} transactions loaded.</div>
      <div class="stats-grid">
        <div class="stat-card teal">
          <div class="stat-icon">↔</div>
          <div class="stat-value">${stats.total.toLocaleString()}</div>
          <div class="stat-label">Total Transactions</div>
          <div class="stat-change">All time</div>
        </div>
        <div class="stat-card red">
          <div class="stat-icon">⚑</div>
          <div class="stat-value">${stats.flagged}</div>
          <div class="stat-label">Flagged Transactions</div>
          <div class="stat-change">Awaiting review</div>
        </div>
        <div class="stat-card yellow">
          <div class="stat-icon">◉</div>
          <div class="stat-value">${stats.underReview}</div>
          <div class="stat-label">Under Review</div>
          <div class="stat-change">In progress</div>
        </div>
        <div class="stat-card red">
          <div class="stat-icon">✗</div>
          <div class="stat-value">${stats.confirmed}</div>
          <div class="stat-label">Confirmed Fraud</div>
          <div class="stat-change">Fraud rate: ${fraudRate}%</div>
        </div>
        <div class="stat-card green">
          <div class="stat-icon">$</div>
          <div class="stat-value">$${(stats.totalAmount/1000).toFixed(0)}K</div>
          <div class="stat-label">Total Volume</div>
          <div class="stat-change">Processed</div>
        </div>
        <div class="stat-card blue">
          <div class="stat-icon">🛡</div>
          <div class="stat-value">$${(stats.fraudAmount/1000).toFixed(0)}K</div>
          <div class="stat-label">Fraud Exposure</div>
          <div class="stat-change">At-risk amount</div>
        </div>
      </div>

      <div class="dash-grid">
        <div>
          <div class="card">
            <div class="card-header">
              <span class="card-title">📈 Transaction Volume (Last 30 Days)</span>
            </div>
            <div class="card-body">
              <div class="chart-container">
                <canvas id="volume-chart"></canvas>
              </div>
            </div>
          </div>
          <div style="margin-top:20px" class="card">
            <div class="card-header">
              <span class="card-title">⚑ Recent Flagged Transactions</span>
              <a href="#" class="btn btn-ghost btn-sm" onclick="App.navigate('analyst');return false;">View All</a>
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>ID</th><th>Amount</th><th>Merchant</th><th>Risk</th><th>Status</th><th>Time</th></tr></thead>
                <tbody>
                  ${flagged.transactions.slice(0, 5).map(t => `
                    <tr>
                      <td class="mono" style="font-size:11px">${t.transactionId}</td>
                      <td>${fmtMoney(t.amount)}</td>
                      <td>${t.merchant}</td>
                      <td>${riskBadge(t.riskScore)}</td>
                      <td>${statusBadge(t.status)}</td>
                      <td class="nowrap" style="color:var(--text3);font-size:12px">${fmtAgo(t.timestamp)}</td>
                    </tr>`).join('') || `<tr><td colspan="6">${emptyHTML('✓', 'No flagged transactions')}</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div>
          <div class="card" style="margin-bottom:16px">
            <div class="card-header"><span class="card-title">🏷 By Category</span></div>
            <div class="card-body" style="padding:12px">
              ${stats.byCategory.slice(0,6).map(c => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 4px;border-bottom:1px solid var(--border);font-size:13px">
                  <span>${c._id || 'Unknown'}</span>
                  <div style="display:flex;gap:8px;align-items:center">
                    <span style="color:var(--text3)">${c.count} txns</span>
                    ${c.fraudCount > 0 ? `<span class="badge badge-danger">${c.fraudCount} fraud</span>` : ''}
                  </div>
                </div>`).join('')}
            </div>
          </div>
          <div class="card">
            <div class="card-header">
              <span class="card-title">🔔 Recent Alerts</span>
              <span style="font-size:12px;color:var(--text3)">${alerts.unread} unread</span>
            </div>
            <div class="scrollable">
              ${alerts.alerts.slice(0,6).map(a => `
                <div class="alert-item ${a.isRead ? '' : 'unread'}">
                  <div class="alert-dot ${a.severity}"></div>
                  <div>
                    <div class="alert-msg">${a.message}</div>
                    <div class="alert-time">${fmtAgo(a.createdAt)}</div>
                  </div>
                </div>`).join('') || emptyHTML('✓', 'No alerts')}
            </div>
          </div>
        </div>
      </div>`;

    this.drawVolumeChart(stats.byDay);
  },

  async renderCustomerDash(user, content) {
    const txnData = await API.myTransactions(1);
    const alertData = await API.getAlerts();
    const recent = txnData.transactions.slice(0, 5);
    const currentUser = await API.me();

    const totalSpent = txnData.transactions.reduce((s, t) => s + t.amount, 0);
    const flaggedCount = txnData.transactions.filter(t => ['flagged', 'confirmed_fraud'].includes(t.status)).length;

    content.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:16px;margin-bottom:24px">
        <div class="stat-card teal">
          <div class="stat-icon">↔</div>
          <div class="stat-value">${txnData.total}</div>
          <div class="stat-label">Total Transactions</div>
        </div>
        <div class="stat-card green">
          <div class="stat-icon">$</div>
          <div class="stat-value">${fmtMoney(totalSpent)}</div>
          <div class="stat-label">Total Spent</div>
        </div>
        <div class="stat-card red">
          <div class="stat-icon">⚑</div>
          <div class="stat-value">${flaggedCount}</div>
          <div class="stat-label">Flagged</div>
        </div>
        <div class="stat-card blue">
          <div class="stat-icon">🔔</div>
          <div class="stat-value">${alertData.unread}</div>
          <div class="stat-label">Unread Alerts</div>
        </div>
      </div>

      <div class="dash-grid">
        <div>
          <div class="card">
            <div class="card-header">
              <span class="card-title">↔ Recent Transactions</span>
              <a href="#" class="btn btn-ghost btn-sm" onclick="App.navigate('transactions');return false;">View All</a>
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Merchant</th><th>Amount</th><th>Status</th><th>Risk</th><th>Date</th></tr></thead>
                <tbody>
                  ${recent.map(t => `
                    <tr>
                      <td><div style="font-weight:500">${t.merchant}</div><div style="font-size:11px;color:var(--text3)">${t.merchantCategory || ''}</div></td>
                      <td>${fmtMoney(t.amount)}</td>
                      <td>${statusBadge(t.status)}</td>
                      <td>${riskBadge(t.riskScore)}</td>
                      <td style="color:var(--text3);font-size:12px">${fmtDateTime(t.timestamp)}</td>
                    </tr>`).join('') || `<tr><td colspan="5">${emptyHTML('↔', 'No transactions yet')}</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div>
          <div class="card" style="margin-bottom:16px">
            <div class="card-body" style="display:flex;flex-direction:column;align-items:center;gap:12px">
              <div class="credit-card">
                <div class="card-chip"></div>
                <div class="card-number">${fmtCard(currentUser.cardNumber)}</div>
                <div class="card-bottom">
                  <div>
                    <div class="card-holder-label">Card Holder</div>
                    <div class="card-holder-name">${currentUser.name.toUpperCase()}</div>
                  </div>
                  <div class="card-status-badge ${currentUser.cardStatus === 'active' ? 'card-status-active' : 'card-status-blocked'}">
                    ${currentUser.cardStatus === 'active' ? '● Active' : '✕ Blocked'}
                  </div>
                </div>
              </div>
              ${currentUser.cardStatus === 'active' 
                ? `<button class="btn btn-danger" style="width:100%" onclick="CustomerActions.blockCard()">Block My Card</button>`
                : `<div class="badge badge-danger" style="width:100%;justify-content:center;padding:10px">Card is Blocked — Contact Support</div>`}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><span class="card-title">🔔 Alerts</span></div>
            <div class="scrollable">
              ${alertData.alerts.slice(0,5).map(a => `
                <div class="alert-item">
                  <div class="alert-dot ${a.severity}"></div>
                  <div>
                    <div class="alert-msg">${a.message}</div>
                    <div class="alert-time">${fmtAgo(a.createdAt)}</div>
                  </div>
                </div>`).join('') || emptyHTML('✓', 'No alerts')}
            </div>
          </div>
        </div>
      </div>`;
  },

  drawVolumeChart(data) {
    const canvas = document.getElementById('volume-chart');
    if (!canvas || !data?.length) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.parentElement.clientWidth - 8;
    const H = 200;
    canvas.width = W; canvas.height = H;

    const max = Math.max(...data.map(d => d.count), 1);
    const pad = { t: 20, r: 10, b: 40, l: 40 };
    const w = W - pad.l - pad.r;
    const h = H - pad.t - pad.b;
    const bw = Math.max(2, w / data.length - 3);

    ctx.clearRect(0, 0, W, H);

    // Grid lines
    ctx.strokeStyle = 'rgba(33,38,45,0.8)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + h - (h * i / 4);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
      ctx.fillStyle = '#6e7681'; ctx.font = '10px Space Mono';
      ctx.fillText(Math.round(max * i / 4), 0, y + 4);
    }

    // Bars
    data.forEach((d, i) => {
      const x = pad.l + i * (w / data.length) + (w / data.length - bw) / 2;
      const barH = (d.count / max) * h;
      const fraudH = (d.fraudCount / max) * h;
      const y = pad.t + h - barH;

      // Normal
      const grad = ctx.createLinearGradient(0, y, 0, y + barH);
      grad.addColorStop(0, 'rgba(14,165,233,0.8)');
      grad.addColorStop(1, 'rgba(14,165,233,0.2)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.roundRect(x, y, bw, barH, 2); ctx.fill();

      // Fraud overlay
      if (d.fraudCount > 0) {
        ctx.fillStyle = 'rgba(248,81,73,0.7)';
        ctx.beginPath(); ctx.roundRect(x, pad.t + h - fraudH, bw, fraudH, 2); ctx.fill();
      }

      // X label
      if (i % Math.ceil(data.length / 7) === 0) {
        ctx.fillStyle = '#6e7681'; ctx.font = '9px Space Mono';
        ctx.fillText(d._id?.slice(5) || '', x, H - 8);
      }
    });

    // Legend
    ctx.fillStyle = 'rgba(14,165,233,0.8)'; ctx.fillRect(pad.l, 4, 10, 8);
    ctx.fillStyle = '#8b949e'; ctx.font = '10px DM Sans'; ctx.fillText('Transactions', pad.l + 14, 12);
    ctx.fillStyle = 'rgba(248,81,73,0.7)'; ctx.fillRect(pad.l + 100, 4, 10, 8);
    ctx.fillStyle = '#8b949e'; ctx.fillText('Fraud', pad.l + 114, 12);
  }
};

const CustomerActions = {
  async blockCard() {
    if (!confirm('Are you sure you want to block your card? You will not be able to make transactions.')) return;
    try {
      await API.blockCard(null, 'Blocked by cardholder');
      toast('Card blocked successfully', 'success');
      App.navigate('dashboard');
    } catch (e) { toast(e.message, 'error'); }
  }
};
