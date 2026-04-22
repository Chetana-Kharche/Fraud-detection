const AnalystPage = {
  currentPage: 1,
  viewMode: 'flagged',

  async render(user) {
    document.getElementById('page-title').textContent = 'Fraud Investigations';
    const content = document.getElementById('page-content');
    content.innerHTML = loadingHTML();
    await this.load(content, user);
  },

  async load(content, user) {
    try {
      const [flagged, users] = await Promise.all([API.flaggedTransactions(this.currentPage), API.getUsers()]);

      content.innerHTML = `
        <div style="display:grid;grid-template-columns:1fr 300px;gap:20px">
          <div>
            <div class="card">
              <div class="card-header">
                <span class="card-title">⚑ Flagged & Under Review (${flagged.total})</span>
                <div class="filter-bar">
                  <span class="live-dot">Monitoring</span>
                </div>
              </div>
              <div id="flagged-table">${loadingHTML()}</div>
            </div>
          </div>
          <div>
            <div class="card" style="margin-bottom:16px">
              <div class="card-header"><span class="card-title">👤 Customer Cards</span></div>
              <div style="max-height:340px;overflow-y:auto">
                ${users.map(u => `
                  <div style="display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--border)">
                    <div class="user-avatar" style="width:30px;height:30px;font-size:11px">${u.name.slice(0,2).toUpperCase()}</div>
                    <div style="flex:1;min-width:0">
                      <div style="font-size:13px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${u.name}</div>
                      <div style="font-size:11px;color:var(--text3);font-family:var(--mono)">${u.cardNumber?.slice(-4).padStart(16,'•') || '—'}</div>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end">
                      <span class="${u.cardStatus === 'active' ? 'badge badge-success' : 'badge badge-danger'}">${u.cardStatus}</span>
                      ${u.cardStatus === 'active'
                        ? `<button class="btn btn-danger btn-sm" onclick="AnalystPage.blockCard('${u._id}','${u.name}')">Block</button>`
                        : `<button class="btn btn-success btn-sm" onclick="AnalystPage.unblockCard('${u._id}','${u.name}')">Unblock</button>`}
                    </div>
                  </div>`).join('') || emptyHTML('👤', 'No customers found')}
              </div>
            </div>
            <div class="card">
              <div class="card-header"><span class="card-title">📊 Quick Stats</span></div>
              <div class="card-body">
                <div class="detail-row"><span class="detail-key">Flagged</span><span class="detail-val" style="color:var(--danger)">${flagged.total}</span></div>
                <div class="detail-row"><span class="detail-key">Customers</span><span class="detail-val">${users.length}</span></div>
                <div class="detail-row"><span class="detail-key">Blocked Cards</span><span class="detail-val" style="color:var(--warning)">${users.filter(u=>u.cardStatus==='blocked').length}</span></div>
              </div>
            </div>
          </div>
        </div>`;

      await this.loadFlaggedTable(flagged);
    } catch (e) {
      content.innerHTML = `<div class="empty-state"><p>${e.message}</p></div>`;
    }
  },

  async loadFlaggedTable(data) {
    const container = document.getElementById('flagged-table');
    if (!container) return;

    if (!data) {
      try { data = await API.flaggedTransactions(this.currentPage); } catch (e) { container.innerHTML = `<p>${e.message}</p>`; return; }
    }

    const rows = data.transactions.map(t => `
      <tr>
        <td class="mono" style="font-size:11px">${t.transactionId}</td>
        <td>
          <div style="font-weight:500">${t.userId?.name || '—'}</div>
          <div style="font-size:11px;color:var(--text3)">${t.userId?.email || ''}</div>
        </td>
        <td><div style="font-weight:600;color:var(--accent)">${fmtMoney(t.amount)}</div></td>
        <td>${t.merchant}<br><span style="font-size:11px;color:var(--text3)">${t.location || ''}</span></td>
        <td>${riskBadge(t.riskScore)}</td>
        <td>${statusBadge(t.status)}</td>
        <td style="color:var(--text3);font-size:12px">${fmtAgo(t.timestamp)}</td>
        <td>
          <div style="display:flex;gap:4px">
            <button class="btn btn-ghost btn-sm" onclick="AnalystPage.reviewModal('${t._id}','${t.transactionId}',${t.riskScore})">Review</button>
            <button class="btn btn-danger btn-sm" onclick="AnalystPage.quickConfirm('${t._id}')">Fraud</button>
          </div>
        </td>
      </tr>`).join('');

    container.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Customer</th><th>Amount</th><th>Merchant / Location</th><th>Risk</th><th>Status</th><th>Time</th><th>Action</th></tr></thead>
          <tbody>${rows || `<tr><td colspan="8">${emptyHTML('✓', 'No flagged transactions — system is clean!')}</td></tr>`}</tbody>
        </table>
      </div>
      ${buildPagination(this.currentPage, data.pages, 'AnalystPage.goPage')}`;
  },

  reviewModal(id, txnId, riskScore) {
    const body = `
      <div style="margin-bottom:16px">
        <div class="detail-row"><span class="detail-key">Transaction</span><span class="detail-val mono">${txnId}</span></div>
        <div class="detail-row"><span class="detail-key">Risk Score</span><span class="detail-val">${riskBadge(riskScore)}</span></div>
      </div>
      <div class="form-group">
        <label>Review Decision</label>
        <select id="review-status">
          <option value="approved">✓ Approve — Legitimate Transaction</option>
          <option value="under_review">◉ Keep Under Review</option>
          <option value="confirmed_fraud">✗ Confirm as Fraud</option>
          <option value="declined">✕ Decline Transaction</option>
        </select>
      </div>
      <div class="form-group">
        <label>Analyst Notes</label>
        <textarea id="review-note" placeholder="Add investigation notes, evidence, or reasoning..."></textarea>
      </div>`;

    const footer = `
      <button class="btn btn-ghost" onclick="this.closest('.modal-overlay').remove()">Cancel</button>
      <button class="btn btn-primary" onclick="AnalystPage.submitReview('${id}')">Submit Review</button>`;

    openModal(`Review Transaction — ${txnId}`, body, footer);
  },

  async submitReview(id) {
    const status = document.getElementById('review-status').value;
    const note = document.getElementById('review-note').value;
    try {
      await API.reviewTransaction(id, status, note);
      document.querySelector('.modal-overlay')?.remove();
      toast(`Transaction marked as: ${status.replace('_', ' ')}`, 'success');
      if (status === 'confirmed_fraud') toast('Card automatically blocked', 'warning');
      await this.loadFlaggedTable(null);
    } catch (e) { toast(e.message, 'error'); }
  },

  async quickConfirm(id) {
    if (!confirm('Confirm this as fraud? The customer\'s card will be blocked automatically.')) return;
    try {
      await API.reviewTransaction(id, 'confirmed_fraud', 'Fraud confirmed by analyst.');
      toast('Fraud confirmed. Card blocked.', 'success');
      await this.loadFlaggedTable(null);
    } catch (e) { toast(e.message, 'error'); }
  },

  async blockCard(userId, name) {
    const reason = prompt(`Reason for blocking ${name}'s card:`, 'Suspicious activity detected');
    if (reason === null) return;
    try {
      await API.blockCard(userId, reason);
      toast(`${name}'s card blocked`, 'success');
      App.navigate('analyst');
    } catch (e) { toast(e.message, 'error'); }
  },

  async unblockCard(userId, name) {
    if (!confirm(`Unblock ${name}'s card?`)) return;
    try {
      await API.unblockCard(userId, 'Card unblocked after review');
      toast(`${name}'s card unblocked`, 'success');
      App.navigate('analyst');
    } catch (e) { toast(e.message, 'error'); }
  },

  async goPage(p) {
    this.currentPage = p;
    await this.loadFlaggedTable(null);
  }
};
