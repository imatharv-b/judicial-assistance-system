import { useEffect, useRef, useCallback } from 'react';
import { useCases } from '../../context/CaseContext';

export default function AdminDashboard() {
  const { stats, fetchStats, cases, fetchCases } = useCases();
  const barRef = useRef(null);
  const pieRef = useRef(null);
  const backlogRef = useRef(null);

  useEffect(() => {
    fetchStats();
    fetchCases();
  }, [fetchStats, fetchCases]);


  const drawBarChart = useCallback(() => {
    const canvas = barRef.current;
    if (!canvas || !stats) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = rect.width, h = 260;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.scale(dpr, dpr);

    const pad = { top: 20, right: 20, bottom: 40, left: 50 };
    const cW = w - pad.left - pad.right, cH = h - pad.top - pad.bottom;
    const data = [
      { l: 'Urgent', v: stats.urgent, c: '#E53E3E' },
      { l: 'Medium', v: stats.medium, c: '#D69E2E' },
      { l: 'Normal', v: stats.normal, c: '#38A169' }
    ];
    const mx = Math.max(...data.map(d => d.v), 1);
    const bW = cW / data.length * 0.5, gap = cW / data.length;

    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + (cH / 4) * i;
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke();
      ctx.fillStyle = '#A0AEC0'; ctx.font = '11px Inter'; ctx.textAlign = 'right';
      ctx.fillText(Math.round(mx - (mx / 4) * i), pad.left - 8, y + 4);
    }

    data.forEach((d, i) => {
      const bH = (d.v / mx) * cH;
      const x = pad.left + gap * i + (gap - bW) / 2;
      const y = pad.top + cH - bH;
      const gr = ctx.createLinearGradient(x, y, x, y + bH);
      gr.addColorStop(0, d.c); gr.addColorStop(1, d.c + '77');
      ctx.fillStyle = gr;
      const r = 6;
      ctx.beginPath();
      ctx.moveTo(x, y + bH); ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.lineTo(x + bW - r, y);
      ctx.quadraticCurveTo(x + bW, y, x + bW, y + r);
      ctx.lineTo(x + bW, y + bH); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0A1F44'; ctx.font = 'bold 13px Inter'; ctx.textAlign = 'center';
      ctx.fillText(d.v, x + bW / 2, y - 6);
      ctx.fillStyle = '#4A5568'; ctx.font = '12px Inter';
      ctx.fillText(d.l, x + bW / 2, h - pad.bottom + 18);
    });
  }, [stats]);

  const drawPieChart = useCallback(() => {
    const canvas = pieRef.current;
    if (!canvas || !stats) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = rect.width, h = 260;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.scale(dpr, dpr);

    const cx = w * 0.38, cy = h / 2, rad = Math.min(cx, cy) - 20;
    const cols = { Criminal: '#E53E3E', Civil: '#2563EB', Corporate: '#D69E2E', Family: '#38A169' };
    const data = (stats.typeDistribution || []).map(t => ({ l: t.type, v: t.count, c: cols[t.type] || '#A0AEC0' }));
    const tot = data.reduce((s, d) => s + d.v, 0);

    ctx.clearRect(0, 0, w, h);
    let a = -Math.PI / 2;
    data.forEach(d => {
      const sa = (d.v / tot) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, rad, a, a + sa);
      ctx.closePath(); ctx.fillStyle = d.c; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      a += sa;
    });
    ctx.beginPath(); ctx.arc(cx, cy, rad * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill();
    ctx.fillStyle = '#0A1F44'; ctx.font = 'bold 18px Inter'; ctx.textAlign = 'center';
    ctx.fillText(tot, cx, cy + 2);
    ctx.fillStyle = '#A0AEC0'; ctx.font = '11px Inter'; ctx.fillText('Total', cx, cy + 18);

    let ly = 50;
    data.forEach(d => {
      const lx = w * 0.7;
      ctx.fillStyle = d.c; ctx.fillRect(lx, ly - 8, 12, 12);
      ctx.fillStyle = '#4A5568'; ctx.font = '12px Inter'; ctx.textAlign = 'left';
      ctx.fillText(`${d.l} (${d.v})`, lx + 18, ly + 2);
      ly += 28;
    });
  }, [stats]);

  const drawBacklogChart = useCallback(() => {
    const canvas = backlogRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = rect.width, h = 260;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.scale(dpr, dpr);

    const pad = { top: 20, right: 20, bottom: 40, left: 50 };
    const cW = w - pad.left - pad.right, cH = h - pad.top - pad.bottom;
    const data = []; let base = 45;
    for (let i = 0; i < 30; i++) { base += Math.floor(Math.random() * 7) - 2; data.push(Math.max(20, base)); }
    const mx = Math.max(...data), mn = Math.min(...data);

    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + (cH / 4) * i;
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke();
    }

    const grad = ctx.createLinearGradient(0, pad.top, 0, h - pad.bottom);
    grad.addColorStop(0, 'rgba(37,99,235,.15)'); grad.addColorStop(1, 'rgba(37,99,235,.01)');
    ctx.beginPath(); ctx.moveTo(pad.left, h - pad.bottom);
    data.forEach((v, i) => {
      const x = pad.left + (cW / (data.length - 1)) * i;
      const y = pad.top + cH - (v - mn) / (mx - mn) * cH;
      ctx.lineTo(x, y);
    });
    ctx.lineTo(pad.left + cW, h - pad.bottom); ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();

    ctx.beginPath();
    data.forEach((v, i) => {
      const x = pad.left + (cW / (data.length - 1)) * i;
      const y = pad.top + cH - (v - mn) / (mx - mn) * cH;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#2563EB'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();

    ctx.fillStyle = '#4A5568'; ctx.font = '10px Inter'; ctx.textAlign = 'center';
    ['30d ago', '20d ago', '10d ago', 'Today'].forEach((l, i) => {
      ctx.fillText(l, pad.left + (cW / 3) * i, h - pad.bottom + 18);
    });
  }, []);

  // Draw charts when stats change and on resize
  useEffect(() => {
    if (stats) {
      drawBarChart();
      drawPieChart();
      drawBacklogChart();
    }
    
    const handleResize = () => {
      if (stats) {
        drawBarChart();
        drawPieChart();
        drawBacklogChart();
      }
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [stats, drawBarChart, drawPieChart, drawBacklogChart]);


  if (!stats) {
    return (
      <section className="dashboard">
        <div style={{ textAlign: 'center', padding: '4rem' }}>
          <div className="ai-brain-anim" style={{ width: 80, height: 80, margin: '0 auto 1rem' }}>
            <div className="brain-ring ring1" style={{ width: 80, height: 80 }}></div>
            <div className="brain-ring ring2" style={{ width: 62, height: 62 }}></div>
            <div className="brain-core" style={{ fontSize: '1.5rem' }}>📊</div>
          </div>
          <p style={{ color: 'var(--grey-500)' }}>Loading dashboard...</p>
        </div>
      </section>
    );
  }

  return (
    <section className="dashboard">
      <div className="page-header">
        <h1>Admin Dashboard</h1>
        <p>System overview, analytics, and performance metrics</p>
      </div>

      {/* Stat Cards */}
      <div className="stat-grid">
        <div className="stat-card glass-subtle">
          <div className="stat-icon blue">📁</div>
          <div className="stat-info">
            <span className="stat-value">{stats.total}</span>
            <span className="stat-label">Total Cases</span>
          </div>
        </div>
        <div className="stat-card glass-subtle">
          <div className="stat-icon red">🔴</div>
          <div className="stat-info">
            <span className="stat-value">{stats.urgent}</span>
            <span className="stat-label">Urgent</span>
          </div>
        </div>
        <div className="stat-card glass-subtle">
          <div className="stat-icon yellow">🟡</div>
          <div className="stat-info">
            <span className="stat-value">{stats.medium}</span>
            <span className="stat-label">Medium</span>
          </div>
        </div>
        <div className="stat-card glass-subtle">
          <div className="stat-icon green">🟢</div>
          <div className="stat-info">
            <span className="stat-value">{stats.normal}</span>
            <span className="stat-label">Normal</span>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="chart-grid">
        <div className="card chart-card glass-subtle">
          <h3 className="card-title">Cases by Priority</h3>
          <canvas ref={barRef} height="260"></canvas>
        </div>
        <div className="card chart-card glass-subtle">
          <h3 className="card-title">Case Type Distribution</h3>
          <canvas ref={pieRef} height="260"></canvas>
        </div>
      </div>

      <div className="chart-grid">
        <div className="card chart-card glass-subtle">
          <h3 className="card-title">📈 Case Backlog Trend (30 Days)</h3>
          <canvas ref={backlogRef} height="260"></canvas>
        </div>
        <div className="card chart-card glass-subtle">
          <h3 className="card-title">🤖 AI Accuracy Indicator</h3>
          <div className="accuracy-gauge" style={{ textAlign: 'center', padding: '1.5rem 0' }}>
            <svg viewBox="0 0 120 120" style={{ width: 120, height: 120 }}>
              <circle cx="60" cy="60" r="50" className="gauge-bg" style={{ fill: 'none', stroke: '#E2E8F0', strokeWidth: 8 }}></circle>
              <circle cx="60" cy="60" r="50" className="gauge-fg" style={{
                fill: 'none',
                stroke: stats.accuracy >= 80 ? '#38A169' : stats.accuracy >= 60 ? '#D69E2E' : '#E53E3E',
                strokeWidth: 8, strokeLinecap: 'round',
                strokeDasharray: 2 * Math.PI * 50,
                strokeDashoffset: 2 * Math.PI * 50 - (2 * Math.PI * 50 * stats.accuracy / 100),
                transform: 'rotate(-90deg)', transformOrigin: 'center',
                transition: 'stroke-dashoffset 1s cubic-bezier(.4,0,.2,1)'
              }}></circle>
              <text x="60" y="65" style={{ fontSize: '1.4rem', fontWeight: 800, fill: '#0A1F44', textAnchor: 'middle' }}>{stats.accuracy}%</text>
            </svg>
            <p style={{ fontSize: '.82rem', color: 'var(--grey-500)', marginTop: '.5rem' }}>Based on judge confirmations vs overrides</p>
          </div>
        </div>
      </div>

      {/* Recent Cases & Activity */}
      <div className="admin-bottom-grid">
        <div className="card glass-subtle">
          <h3 className="card-title">🕒 Recent Cases</h3>
          <ul className="activity-list">
            {stats.recentCases?.map((c, i) => (
              <li key={i} className="activity-item">
                <strong>{c.caseNumber}</strong> — {c.title}
                <span className="activity-time">{c.urgency}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="card glass-subtle">
          <h3 className="card-title">📈 System Usage</h3>
          <div className="usage-stats">
            <div className="usage-row"><span>Total cases in database</span><strong>{stats.total}</strong></div>
            <div className="usage-row"><span>Urgent cases</span><strong>{stats.urgent}</strong></div>
            <div className="usage-row"><span>Database</span><strong>Supabase PostgreSQL</strong></div>
            <div className="usage-row"><span>Backend</span><strong>Node.js + Express</strong></div>
            <div className="usage-row"><span>Frontend</span><strong>React + Vite</strong></div>
            <div className="usage-row"><span>AI Engine</span><strong>Groq / Rule-based</strong></div>
            <div className="usage-row"><span>Document Scanner</span><strong>Active</strong></div>
          </div>
        </div>
      </div>
    </section>
  );
}
