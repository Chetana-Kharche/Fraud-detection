const ReportsPage = {
  async render(user) {
    document.getElementById('page-title').textContent = 'Reports & Analytics';
    const content = document.getElementById('page-content');
    content.innerHTML = loadingHTML();

    try {
      const [stats, allTxns] = await Promise.all([
        API.getStats(),
        API.allTransactions(1, '', '')
      ]);

      const fraudRate = stats.total > 0 ? (((stats.confirmed + stats.flagged) / stats.total) * 100).toFixed(2) : 0;
      const detectionRate = stats.total > 0 ? ((stats.confirmed / Math.max(stats.confirmed + stats.flagged, 1)) * 100).toFixed(1) : 0;
      const avgRisk = allTxns.transactions.length > 0
        ? (allTxns.transactions.reduce((s, t) => s + t.riskScore, 0) / allTxns.transactions.length).toFixed(1)
        : 0;

      content.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
          <div>
            <h2 style="font-size:20px;font-weight:700">Fraud Analytics Report</h2>
            <p style="color:var(--text3);font-size:13px;font-family:var(--mono)">Generated: ${new Date().toLocaleString()}</p>
          </div>
          <button class="btn btn-primary" onclick="ReportsPage.exportReport()">↓ Export Report</button>
        </div>

        <div class="stats-grid" style="margin-bottom:24px">
          <div class="stat-card teal">
            <div class="stat-icon">↔</div>
            <div class="stat-value">${stats.total.toLocaleString()}</div>
            <div class="stat-label">Total Transactions</div>
          </div>
          <div class="stat-card red">
            <div class="stat-icon">%</div>
            <div class="stat-value">${fraudRate}%</div>
            <div class="stat-label">Fraud Rate</div>
          </div>
          <div class="stat-card green">
            <div class="stat-icon">◈</div>
            <div class="stat-value">${detectionRate}%</div>
            <div class="stat-label">Detection Accuracy</div>
          </div>
          <div class="stat-card yellow">
            <div class="stat-icon">~</div>
            <div class="stat-value">${avgRisk}</div>
            <div class="stat-label">Avg Risk Score</div>
          </div>
          <div class="stat-card blue">
            <div class="stat-icon">$</div>
            <div class="stat-value">$${(stats.totalAmount / 1000).toFixed(0)}K</div>
            <div class="stat-label">Total Processed</div>
          </div>
          <div class="stat-card red">
            <div class="stat-icon">⚠</div>
            <div class="stat-value">$${(stats.fraudAmount / 1000).toFixed(0)}K</div>
            <div class="stat-label">Fraud Exposure</div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:20px">
          <div class="card">
            <div class="card-header"><span class="card-title">📈 Daily Transaction Trend</span></div>
            <div class="card-body">
              <div class="chart-container"><canvas id="trend-chart"></canvas></div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><span class="card-title">🍩 Transaction Status Distribution</span></div>
            <div class="card-body" style="display:flex;align-items:center;justify-content:center">
              <div class="chart-container" style="height:200px;width:200px">
                <canvas id="donut-chart"></canvas>
              </div>
              <div id="donut-legend" style="margin-left:20px"></div>
            </div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">
          <div class="card">
            <div class="card-header"><span class="card-title">🏷 Fraud by Merchant Category</span></div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Category</th><th>Total</th><th>Fraud</th><th>Fraud Rate</th></tr></thead>
                <tbody>
                  ${stats.byCategory.map(c => {
                    const rate = c.count > 0 ? ((c.fraudCount / c.count) * 100).toFixed(1) : 0;
                    return `<tr>
                      <td>${c._id || 'Unknown'}</td>
                      <td>${c.count}</td>
                      <td style="color:${c.fraudCount > 0 ? 'var(--danger)' : 'var(--success)'}"><strong>${c.fraudCount}</strong></td>
                      <td>
                        <div style="display:flex;align-items:center;gap:8px">
                          <div style="width:60px;height:4px;background:var(--bg3);border-radius:2px;overflow:hidden">
                            <div style="width:${rate}%;height:100%;background:${rate > 30 ? 'var(--danger)' : rate > 10 ? 'var(--warning)' : 'var(--success)'};border-radius:2px"></div>
                          </div>
                          <span style="font-family:var(--mono);font-size:11px">${rate}%</span>
                        </div>
                      </td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <div class="card-header"><span class="card-title">📋 Summary Report</span></div>
            <div class="card-body">
              <div class="report-section">
                <div class="section-title">Detection Performance</div>
                <div class="detail-row"><span class="detail-key">Total Monitored</span><span class="detail-val">${stats.total.toLocaleString()} transactions</span></div>
                <div class="detail-row"><span class="detail-key">Flagged by ML</span><span class="detail-val">${stats.flagged} (${stats.total > 0 ? ((stats.flagged/stats.total)*100).toFixed(1) : 0}%)</span></div>
                <div class="detail-row"><span class="detail-key">Confirmed Fraud</span><span class="detail-val" style="color:var(--danger)">${stats.confirmed}</span></div>
                <div class="detail-row"><span class="detail-key">False Positive Rate</span><span class="detail-val" style="color:var(--warning)">${(100 - parseFloat(detectionRate)).toFixed(1)}%</span></div>
              </div>
              <div class="report-section">
                <div class="section-title">Financial Impact</div>
                <div class="detail-row"><span class="detail-key">Volume Processed</span><span class="detail-val">${fmtMoney(stats.totalAmount)}</span></div>
                <div class="detail-row"><span class="detail-key">Fraud Exposure</span><span class="detail-val" style="color:var(--danger)">${fmtMoney(stats.fraudAmount)}</span></div>
                <div class="detail-row"><span class="detail-key">Est. Loss Prevented</span><span class="detail-val" style="color:var(--success)">${fmtMoney(stats.fraudAmount * 0.65)}</span></div>
                <div class="detail-row"><span class="detail-key">Loss as % of Volume</span><span class="detail-val">${stats.totalAmount > 0 ? ((stats.fraudAmount/stats.totalAmount)*100).toFixed(2) : 0}%</span></div>
              </div>
            </div>
          </div>
        </div>`;

      this.drawTrendChart(stats.byDay);
      this.drawDonutChart(stats);
    } catch (e) {
      content.innerHTML = `<div class="empty-state"><div class="icon">⚠</div><p>${e.message}</p></div>`;
    }
  },

  drawTrendChart(data) {
    const canvas = document.getElementById('trend-chart');
    if (!canvas || !data?.length) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.parentElement.clientWidth - 8;
    const H = 200;
    canvas.width = W; canvas.height = H;
    const pad = { t: 20, r: 10, b: 40, l: 45 };
    const w = W - pad.l - pad.r;
    const h = H - pad.t - pad.b;
    const max = Math.max(...data.map(d => d.amount), 1);

    ctx.clearRect(0, 0, W, H);

    // Grid
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + h - (h * i / 4);
      ctx.strokeStyle = 'rgba(33,38,45,0.8)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
      ctx.fillStyle = '#6e7681'; ctx.font = '9px Space Mono';
      ctx.fillText('$' + ((max * i / 4) / 1000).toFixed(0) + 'K', 0, y + 4);
    }

    // Area fill
    const points = data.map((d, i) => ({
      x: pad.l + (i / (data.length - 1)) * w,
      y: pad.t + h - (d.amount / max) * h
    }));

    if (points.length > 1) {
      const grad = ctx.createLinearGradient(0, pad.t, 0, pad.t + h);
      grad.addColorStop(0, 'rgba(0,212,170,0.3)');
      grad.addColorStop(1, 'rgba(0,212,170,0)');
      ctx.beginPath();
      ctx.moveTo(points[0].x, pad.t + h);
      points.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.lineTo(points[points.length - 1].x, pad.t + h);
      ctx.closePath();
      ctx.fillStyle = grad; ctx.fill();

      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      points.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.strokeStyle = 'rgba(0,212,170,0.9)'; ctx.lineWidth = 2; ctx.stroke();

      points.forEach((p, i) => {
        if (i % Math.ceil(data.length / 7) === 0) {
          ctx.fillStyle = '#6e7681'; ctx.font = '9px Space Mono';
          ctx.fillText(data[i]._id?.slice(5) || '', p.x - 10, H - 8);
        }
      });
    }
  },

  drawDonutChart(stats) {
    const canvas = document.getElementById('donut-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = 200;
    canvas.width = size; canvas.height = size;
    const cx = size / 2, cy = size / 2, r = 75, inner = 48;

    const segments = [
      { label: 'Approved', value: stats.total - stats.flagged - stats.confirmed - stats.underReview, color: '#3fb950' },
      { label: 'Under Review', value: stats.underReview, color: '#e3b341' },
      { label: 'Flagged', value: stats.flagged, color: '#f85149' },
      { label: 'Confirmed Fraud', value: stats.confirmed, color: '#bc8cff' },
    ].filter(s => s.value > 0);

    const total = segments.reduce((s, seg) => s + seg.value, 0) || 1;
    let startAngle = -Math.PI / 2;

    segments.forEach(seg => {
      const sweep = (seg.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, startAngle, startAngle + sweep);
      ctx.closePath();
      ctx.fillStyle = seg.color;
      ctx.fill();
      startAngle += sweep;
    });

    // Inner hole
    ctx.beginPath();
    ctx.arc(cx, cy, inner, 0, Math.PI * 2);
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg2').trim() || '#0d1117';
    ctx.fill();

    // Center label
    ctx.fillStyle = '#e6edf3'; ctx.font = 'bold 16px Space Mono';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(total, cx, cy);

    // Legend
    const legend = document.getElementById('donut-legend');
    if (legend) {
      legend.innerHTML = segments.map(s => `
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:12px">
          <div style="width:10px;height:10px;border-radius:2px;background:${s.color};flex-shrink:0"></div>
          <span style="color:var(--text2)">${s.label}</span>
          <span style="margin-left:auto;font-family:var(--mono);color:var(--text)">${s.value}</span>
        </div>`).join('');
    }
  },

  exportReport() {
    const reportData = `FRAUDGUARD — FRAUD DETECTION REPORT\nGenerated: ${new Date().toLocaleString()}\n\nThis report is generated by FraudGuard ML Detection System.\nFor detailed data, use the dashboard filters.\n`;
    const blob = new Blob([reportData], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `fraudguard-report-${new Date().toISOString().slice(0,10)}.txt`;
    a.click();
    toast('Report exported', 'success');
  }
};
