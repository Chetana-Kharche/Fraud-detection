const TransactionsPage = {
  currentPage: 1,
  currentStatus: '',
  currentSearch: '',
  user: null,

  async render(user) {
    this.user = user;
    this.currentPage = 1;
    document.getElementById('page-title').textContent = user.role === 'customer' ? 'My Transactions' : 'All Transactions';
    await this.load();
  },

  async load() {
    const content = document.getElementById('page-content');
    content.innerHTML = `
      <div class="card">
        <div class="card-header">
          <span class="card-title">↔ Transaction History</span>
          <div class="filter-bar">
            ${this.user.role !== 'customer' ? `<input id="txn-search" placeholder="Search by ID or merchant..." style="min-width:200px" oninput="TransactionsPage.search(this.value)" />` : ''}
            <select id="txn-status" onchange="TransactionsPage.filterStatus(this.value)">
              <option value="">All Status</option>
              <option value="approved">Approved</option>
              <option value="flagged">Flagged</option>
              <option value="under_review">Under Review</option>
              <option value="confirmed_fraud">Confirmed Fraud</option>
              <option value="declined">Declined</option>
            </select>
          </div>
        </div>
        <div id="txn-table">${loadingHTML()}</div>
      </div>`;
    await this.loadTable();
  },

  async loadTable() {
    const container = document.getElementById('txn-table');
    if (!container) return;
    try {
      const data = this.user.role === 'customer'
        ? await API.myTransactions(this.currentPage, this.currentStatus)
        : await API.allTransactions(this.currentPage, this.currentStatus, this.currentSearch);

      const rows = data.transactions.map(t => `
        <tr onclick="TransactionsPage.viewDetail('${t._id}')" style="cursor:pointer">
          <td class="mono" style="font-size:11px">${t.transactionId}</td>
          ${this.user.role !== 'customer' ? `<td>${t.userId?.name || '—'}<br><span style="font-size:11px;color:var(--text3)">${t.userId?.email || ''}</span></td>` : ''}
          <td><div style="font-weight:500">${t.merchant}</div><div style="font-size:11px;color:var(--text3)">${t.merchantCategory || ''}</div></td>
          <td style="font-weight:600">${fmtMoney(t.amount)}</td>
          <td>${t.location || t.country || '—'}</td>
          <td>${riskBadge(t.riskScore)}</td>
          <td>${statusBadge(t.status)}</td>
          <td style="color:var(--text3);font-size:12px" class="nowrap">${fmtDateTime(t.timestamp)}</td>
        </tr>`).join('');

      container.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead><tr>
              <th>ID</th>
              ${this.user.role !== 'customer' ? '<th>Customer</th>' : ''}
              <th>Merchant</th><th>Amount</th><th>Location</th><th>Risk Score</th><th>Status</th><th>Date/Time</th>
            </tr></thead>
            <tbody>${rows || `<tr><td colspan="8">${emptyHTML('↔', 'No transactions found')}</td></tr>`}</tbody>
          </table>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-top:1px solid var(--border)">
          <span style="font-size:12px;color:var(--text3)">${data.total} transactions total</span>
          ${buildPagination(this.currentPage, data.pages, 'TransactionsPage.goPage')}
        </div>`;
    } catch (e) {
      container.innerHTML = `<div class="empty-state"><p>${e.message}</p></div>`;
    }
  },

  async viewDetail(id) {
    try {
      const data = await API.allTransactions(1, '', '');
      const t = data.transactions.find(x => x._id === id) || data.transactions[0];
      if (!t) return;

      const body = `
        <div class="detail-row"><span class="detail-key">Transaction ID</span><span class="detail-val mono">${t.transactionId}</span></div>
        <div class="detail-row"><span class="detail-key">Amount</span><span class="detail-val" style="font-size:18px;font-weight:700;color:var(--accent)">${fmtMoney(t.amount)}</span></div>
        <div class="detail-row"><span class="detail-key">Merchant</span><span class="detail-val">${t.merchant}</span></div>
        <div class="detail-row"><span class="detail-key">Category</span><span class="detail-val">${t.merchantCategory || '—'}</span></div>
        <div class="detail-row"><span class="detail-key">Location</span><span class="detail-val">${t.location || '—'} (${t.country || '—'})</span></div>
        <div class="detail-row"><span class="detail-key">IP Address</span><span class="detail-val mono">${t.ipAddress || '—'}</span></div>
        <div class="detail-row"><span class="detail-key">Device</span><span class="detail-val">${t.deviceType || '—'}</span></div>
        <div class="detail-row"><span class="detail-key">Status</span><span class="detail-val">${statusBadge(t.status)}</span></div>
        <div class="detail-row"><span class="detail-key">Risk Score</span><span class="detail-val">${riskBadge(t.riskScore)}</span></div>
        <div class="detail-row"><span class="detail-key">Date/Time</span><span class="detail-val">${fmtDateTime(t.timestamp)}</span></div>
        ${t.riskFactors?.length ? `<div style="margin-top:12px"><div class="section-title">Risk Factors</div>${t.riskFactors.map(f => `<div style="padding:6px 10px;background:rgba(248,81,73,0.05);border:1px solid rgba(248,81,73,0.2);border-radius:6px;font-size:12px;color:var(--danger);margin-bottom:4px">⚠ ${f}</div>`).join('')}</div>` : ''}
        ${t.analystNote ? `<div style="margin-top:12px"><div class="section-title">Analyst Note</div><div style="padding:10px;background:var(--bg3);border-radius:6px;font-size:13px">${t.analystNote}</div></div>` : ''}`;

      openModal(`Transaction Details — ${t.transactionId}`, body);
    } catch (e) { toast(e.message, 'error'); }
  },

  filterStatus(val) { this.currentStatus = val; this.currentPage = 1; this.loadTable(); },
  search(val) { this.currentSearch = val; this.currentPage = 1; clearTimeout(this._st); this._st = setTimeout(() => this.loadTable(), 400); },
  goPage(p) { this.currentPage = p; this.loadTable(); }
};
