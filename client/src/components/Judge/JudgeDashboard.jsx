import { useState, useEffect } from 'react';
import { useCases } from '../../context/CaseContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../Toast';
import PrecedentModal from './PrecedentModal';
import AIChatPanel from './AIChatPanel';

export default function JudgeDashboard() {
  const { cases, fetchCases, confirmPriority, stats, fetchStats } = useCases();
  const { user } = useAuth();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [precedentModal, setPrecedentModal] = useState(null);
  const [notes, setNotes] = useState({});
  const [newNote, setNewNote] = useState('');
  const [activeTab, setActiveTab] = useState('summary');
  const [showChat, setShowChat] = useState(false);
  const [mainView, setMainView] = useState('cases'); // 'cases' or 'calendar' or 'analytics'

  const courtName = user?.court?.name || 'Court';

  useEffect(() => { fetchCases(); fetchStats(); }, [fetchCases, fetchStats]);

  const sorted = [...cases].sort((a, b) => b.priority - a.priority);
  const filtered = search
    ? sorted.filter(c => c.caseNumber?.toLowerCase().includes(search.toLowerCase()) || c.title?.toLowerCase().includes(search.toLowerCase()))
    : sorted;

  const selected = cases.find(c => c._id === selectedId);

  const handleConfirm = async () => {
    if (!selected || selected.confirmed) return;
    const res = await confirmPriority(selected._id);
    if (res.success) toast(`Case ${selected.caseNumber} reviewed and confirmed`);
    else toast(res.message, true);
  };

  const addNote = () => {
    if (!newNote.trim() || !selected) return;
    const caseNotes = notes[selected._id] || [];
    setNotes({
      ...notes,
      [selected._id]: [
        { text: newNote.trim(), time: new Date().toLocaleString('en-IN'), author: 'Judge' },
        ...caseNotes
      ]
    });
    setNewNote('');
    toast('Note added');
  };

  const getBadgeClass = (urgency) => urgency === 'high' ? 'badge-red' : urgency === 'medium' ? 'badge-yellow' : 'badge-green';
  const getBadgeLabel = (urgency) => urgency === 'high' ? 'Urgent' : urgency === 'medium' ? 'Medium' : 'Normal';

  const highlightKeywords = (text, keywords) => {
    if (!text || !keywords?.length) return text;
    let result = text;
    keywords.forEach(kw => {
      const regex = new RegExp(`(${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
      result = result.replace(regex, '<span class="keyword-highlight">$1</span>');
    });
    return result;
  };

  const getDaysSinceFiling = (dateStr) => {
    if (!dateStr) return '—';
    const diff = Math.floor((new Date() - new Date(dateStr)) / (1000 * 60 * 60 * 24));
    return diff > 0 ? `${diff} days` : 'Today';
  };

  const caseNotes = selected ? (notes[selected._id] || []) : [];

  // Cases with next hearings for calendar view
  const upcomingHearings = cases
    .filter(c => c.nextHearing)
    .sort((a, b) => {
      const da = new Date(a.nextHearing);
      const db = new Date(b.nextHearing);
      return da - db;
    });

  const tabs = [
    { id: 'summary', label: '📝 Summary' },
    { id: 'parties', label: '👥 Parties' },
    { id: 'analysis', label: '🔍 Analysis' },
    { id: 'precedents', label: '📚 Precedents' },
    { id: 'evidence', label: '📸 Evidence' },
    { id: 'notes', label: `📋 Notes (${caseNotes.length})` },
  ];

  return (
    <section className="dashboard">
      {/* Top navigation */}
      <div className="judge-top-nav">
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>⚖️ {courtName}</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            {cases.length} cases • {cases.filter(c => c.urgency === 'high').length} urgent • {cases.filter(c => !c.confirmed).length} pending review
          </p>
        </div>
        <div className="judge-view-tabs">
          <button className={`judge-view-btn ${mainView === 'cases' ? 'active' : ''}`} onClick={() => setMainView('cases')}>📂 Cases</button>
          <button className={`judge-view-btn ${mainView === 'calendar' ? 'active' : ''}`} onClick={() => setMainView('calendar')}>📅 Hearings</button>
          <button className={`judge-view-btn ${mainView === 'analytics' ? 'active' : ''}`} onClick={() => setMainView('analytics')}>📊 Analytics</button>
        </div>
      </div>

      {/* CALENDAR VIEW */}
      {mainView === 'calendar' && (
        <div className="hearing-calendar">
          <h2 style={{ marginBottom: '1.5rem' }}>📅 Upcoming Hearings — {courtName}</h2>
          {upcomingHearings.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '3rem' }}>No upcoming hearings scheduled.</p>
          ) : (
            <div className="hearing-list">
              {upcomingHearings.map(c => (
                <div key={c._id} className="hearing-item" onClick={() => { setSelectedId(c._id); setMainView('cases'); }}>
                  <div className="hearing-date-badge">
                    <span className="hearing-date-text">{c.nextHearing}</span>
                  </div>
                  <div className="hearing-info">
                    <strong>{c.caseNumber}</strong>
                    <span>{c.title}</span>
                    <span className="hearing-meta">{c.type} • Priority: {c.priority}/100</span>
                  </div>
                  <span className={`urgency-badge ${getBadgeClass(c.urgency)}`}>
                    {getBadgeLabel(c.urgency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ANALYTICS VIEW */}
      {mainView === 'analytics' && stats && (
        <div className="court-analytics">
          <h2 style={{ marginBottom: '1.5rem' }}>📊 Court Analytics — {courtName}</h2>
          <div className="analytics-grid">
            <div className="analytics-card">
              <div className="analytics-icon" style={{ background: 'rgba(37,99,235,0.1)' }}>📁</div>
              <div className="analytics-value">{stats.total}</div>
              <div className="analytics-label">Total Cases</div>
            </div>
            <div className="analytics-card">
              <div className="analytics-icon" style={{ background: 'rgba(239,68,68,0.1)' }}>🔴</div>
              <div className="analytics-value">{stats.urgent}</div>
              <div className="analytics-label">Urgent</div>
            </div>
            <div className="analytics-card">
              <div className="analytics-icon" style={{ background: 'rgba(245,158,11,0.1)' }}>🟡</div>
              <div className="analytics-value">{stats.medium}</div>
              <div className="analytics-label">Medium</div>
            </div>
            <div className="analytics-card">
              <div className="analytics-icon" style={{ background: 'rgba(16,185,129,0.1)' }}>🟢</div>
              <div className="analytics-value">{stats.normal}</div>
              <div className="analytics-label">Normal</div>
            </div>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginTop: '1.5rem' }}>
            <div className="card glass-panel" style={{ padding: '1.5rem' }}>
              <h3 style={{ marginBottom: '1rem' }}>🤖 AI Accuracy</h3>
              <div style={{ textAlign: 'center' }}>
                <svg viewBox="0 0 120 120" style={{ width: 120, height: 120 }}>
                  <circle cx="60" cy="60" r="50" style={{ fill: 'none', stroke: 'var(--border-color)', strokeWidth: 8 }}></circle>
                  <circle cx="60" cy="60" r="50" style={{
                    fill: 'none',
                    stroke: stats.accuracy >= 80 ? 'var(--success)' : stats.accuracy >= 60 ? 'var(--warning)' : 'var(--danger)',
                    strokeWidth: 8, strokeLinecap: 'round',
                    strokeDasharray: 2 * Math.PI * 50,
                    strokeDashoffset: 2 * Math.PI * 50 - (2 * Math.PI * 50 * stats.accuracy / 100),
                    transform: 'rotate(-90deg)', transformOrigin: 'center',
                    transition: 'stroke-dashoffset 1s cubic-bezier(.4,0,.2,1)'
                  }}></circle>
                  <text x="60" y="65" style={{ fontSize: '1.4rem', fontWeight: 800, fill: 'var(--text-main)', textAnchor: 'middle' }}>{stats.accuracy}%</text>
                </svg>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Based on confirmations vs overrides</p>
              </div>
            </div>
            <div className="card glass-panel" style={{ padding: '1.5rem' }}>
              <h3 style={{ marginBottom: '1rem' }}>📊 Case Types</h3>
              {(stats.typeDistribution || []).map((t, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.6rem', background: 'var(--bg-main)', borderRadius: 'var(--radius-md)', marginBottom: '0.5rem' }}>
                  <span>{t.type}</span>
                  <strong>{t.count}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CASES VIEW */}
      {mainView === 'cases' && (
        <div className="judge-layout">
          {/* SIDEBAR */}
          <aside className="judge-sidebar glass-subtle">
            <h3 className="sidebar-title">📂 All Cases</h3>
            <input
              type="text" className="sidebar-search"
              placeholder="Search cases…"
              value={search} onChange={e => setSearch(e.target.value)}
            />
            <ul className="case-list">
              {filtered.map(c => (
                <li
                  key={c._id}
                  className={`case-list-item ${selectedId === c._id ? 'active' : ''}`}
                  onClick={() => { setSelectedId(c._id); setActiveTab('summary'); setShowChat(false); }}
                >
                  <div className="case-item-info">
                    <h4>{c.caseNumber}</h4>
                    <p>{c.title}</p>
                  </div>
                  <span className={`urgency-badge ${getBadgeClass(c.urgency)}`}>
                    {getBadgeLabel(c.urgency)}
                  </span>
                </li>
              ))}
              {filtered.length === 0 && (
                <li style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '.88rem', textAlign: 'center' }}>
                  No cases found
                </li>
              )}
            </ul>
          </aside>

          {/* MAIN */}
          <div className="judge-main">
            {!selected ? (
              <div className="judge-placeholder">
                <div className="placeholder-pulse">
                  <span className="placeholder-icon">📁</span>
                </div>
                <h2>Select a case from the sidebar</h2>
                <p>Click on any case to view details and analysis</p>
              </div>
            ) : (
              <div className="judge-detail">
                {/* Header */}
                <div className="detail-header">
                  <div style={{ flex: 1 }}>
                    <h2>{selected.title}</h2>
                    <span className="case-meta">{selected.caseNumber} • {selected.type} • Filed: {selected.filingDate}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <span className={`urgency-badge ${getBadgeClass(selected.urgency)}`}>
                      {getBadgeLabel(selected.urgency)}
                    </span>
                    <button className="btn btn-ai-chat" onClick={() => setShowChat(!showChat)}>
                      🤖 {showChat ? 'Close Chat' : 'AI Chat'}
                    </button>
                  </div>
                </div>

                {/* Chat Panel (slides in) */}
                {showChat && (
                  <AIChatPanel caseData={selected} onClose={() => setShowChat(false)} />
                )}

                {/* Insight cards */}
                {!showChat && (
                  <>
                    <div className="insight-cards-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
                      <div className="insight-card" style={{ padding: '1rem', background: 'white', borderRadius: '12px', borderBottom: '3px solid var(--primary)', textAlign: 'center', boxShadow: 'var(--shadow-sm)' }}>
                        <div style={{ fontSize: '1.2rem', marginBottom: '0.2rem' }}>📂</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Case Type</div>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)' }}>{selected.type}</div>
                      </div>
                      <div className="insight-card" style={{ padding: '1rem', background: 'white', borderRadius: '12px', borderBottom: '3px solid var(--accent)', textAlign: 'center', boxShadow: 'var(--shadow-sm)' }}>
                        <div style={{ fontSize: '1.2rem', marginBottom: '0.2rem' }}>📅</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Next Hearing</div>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)' }}>{selected.nextHearing || '—'}</div>
                      </div>
                      <div className="insight-card" style={{ padding: '1rem', background: 'white', borderRadius: '12px', borderBottom: '3px solid var(--secondary)', textAlign: 'center', boxShadow: 'var(--shadow-sm)' }}>
                        <div style={{ fontSize: '1.2rem', marginBottom: '0.2rem' }}>⏳</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Case Age</div>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)' }}>{getDaysSinceFiling(selected.filingDate)}</div>
                      </div>
                      <div className="insight-card" style={{ padding: '1rem', background: 'white', borderRadius: '12px', borderBottom: `3px solid ${selected.confirmed ? 'var(--success)' : 'var(--warning)'}`, textAlign: 'center', boxShadow: 'var(--shadow-sm)' }}>
                        <div style={{ fontSize: '1.2rem', marginBottom: '0.2rem' }}>{selected.confirmed ? '✅' : '🔄'}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Status</div>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: selected.confirmed ? 'var(--success)' : 'var(--warning)' }}>
                          {selected.confirmed ? 'Reviewed' : 'Pending Review'}
                        </div>
                      </div>
                    </div>

                    {/* Tab Navigation */}
                    <div className="tab-nav" style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.2rem', borderBottom: '2px solid var(--border-color)', paddingBottom: '0' }}>
                      {tabs.map(tab => (
                        <button
                          key={tab.id}
                          className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                          onClick={() => setActiveTab(tab.id)}
                          style={{
                            padding: '0.6rem 1.2rem', border: 'none', borderRadius: '8px 8px 0 0',
                            fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer',
                            background: activeTab === tab.id ? 'var(--primary)' : 'transparent',
                            color: activeTab === tab.id ? 'white' : 'var(--text-muted)',
                            transition: 'all 0.2s ease',
                            marginBottom: '-2px',
                            borderBottom: activeTab === tab.id ? '2px solid var(--primary)' : '2px solid transparent'
                          }}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {/* TAB: Summary */}
                    {activeTab === 'summary' && (
                      <div className="detail-sections" style={{ gridTemplateColumns: '1fr' }}>
                        <div className="card detail-card glass-subtle">
                          <h4>📝 AI-Generated Summary</h4>
                          <p dangerouslySetInnerHTML={{ __html: highlightKeywords(selected.summary, selected.keywords) }}></p>
                        </div>
                        <div className="card detail-card glass-subtle">
                          <h4>📌 Extracted Keywords</h4>
                          <div className="tag-list">
                            {selected.keywords?.map((k, i) => (
                              <span key={i} className="tag tag-blue">{k}</span>
                            ))}
                          </div>
                        </div>
                        <div className="card detail-card glass-subtle">
                          <h4>📜 Applicable Statutes</h4>
                          <div className="tag-list">
                            {selected.statutes?.map((s, i) => (
                              <span key={i} className="tag tag-purple">{s}</span>
                            ))}
                          </div>
                        </div>
                        <div className="card detail-card glass-subtle">
                          <h4>🚩 Urgency Flags</h4>
                          <div className="tag-list">
                            {selected.flags?.map((f, i) => {
                              const cls = f.toLowerCase().match(/bail|women|grave|child/) ? 'tag-red'
                                : f.toLowerCase().match(/senior|rera|ndps|pending/) ? 'tag-yellow' : 'tag-green';
                              return <span key={i} className={`tag ${cls}`}>{f}</span>;
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB: Parties */}
                    {activeTab === 'parties' && (
                      <div className="detail-sections" style={{ gridTemplateColumns: '1fr 1fr' }}>
                        <div className="card detail-card glass-subtle" style={{ borderLeft: '4px solid var(--primary)' }}>
                          <h4>👤 Petitioner / Complainant</h4>
                          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '.5rem' }}>
                            {selected.petitioner}
                          </div>
                          <div style={{ fontSize: '.82rem', color: 'var(--text-muted)' }}>
                            Filed on {selected.filingDate}
                          </div>
                        </div>
                        <div className="card detail-card glass-subtle" style={{ borderLeft: '4px solid var(--danger)' }}>
                          <h4>👤 Respondent / Accused</h4>
                          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '.5rem' }}>
                            {selected.respondent}
                          </div>
                          <div style={{ fontSize: '.82rem', color: 'var(--text-muted)' }}>
                            Case Type: {selected.type}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB: Analysis */}
                    {activeTab === 'analysis' && (
                      <div className="detail-sections" style={{ gridTemplateColumns: '1fr' }}>
                        <div className="card detail-card glass-subtle">
                          <h4>💡 AI Analysis Reasoning</h4>
                          <div className="why-priority-content">
                            {selected.whyPriority?.map((w, i) => (
                              <div key={i} className="why-item">
                                <span className="why-item-icon">▸</span>
                                <span>{w}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB: Precedents */}
                    {activeTab === 'precedents' && (
                      <div className="detail-sections" style={{ gridTemplateColumns: '1fr' }}>
                        <div className="card detail-card glass-subtle">
                          <h4>📚 Recommended Precedents <span className="click-hint">(click to view details)</span></h4>
                          <table className="precedent-table">
                            <thead><tr><th>Case</th><th>Year</th><th>Court</th><th>Relevance</th><th></th></tr></thead>
                            <tbody>
                              {selected.precedents?.map((p, i) => (
                                <tr key={i} onClick={() => setPrecedentModal({ caseData: selected, precedent: p })}>
                                  <td><strong>{p.name}</strong></td>
                                  <td>{p.year}</td>
                                  <td style={{ fontSize: '.78rem' }}>{p.court}</td>
                                  <td><strong>{p.relevance}</strong></td>
                                  <td><span className="prec-view-btn">View →</span></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* TAB: Evidence */}
                    {activeTab === 'evidence' && (
                      <div className="detail-sections" style={{ gridTemplateColumns: '1fr' }}>
                        <div className="card detail-card glass-subtle">
                          <h4>📸 Evidence Images</h4>
                          {(!selected.evidenceImages || selected.evidenceImages.length === 0) ? (
                            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>
                              No evidence images uploaded for this case.
                            </p>
                          ) : (
                            <div className="evidence-gallery">
                              {selected.evidenceImages.map((img, i) => (
                                <div key={i} className="evidence-gallery-item">
                                  <img src={img} alt={`Evidence ${i + 1}`} />
                                  <span>Evidence #{i + 1}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* TAB: Notes */}
                    {activeTab === 'notes' && (
                      <div className="detail-sections" style={{ gridTemplateColumns: '1fr' }}>
                        <div className="card detail-card glass-subtle">
                          <h4>📋 Case Notes</h4>
                          <div style={{ display: 'flex', gap: '.6rem', marginBottom: '1rem' }}>
                            <input
                              type="text"
                              placeholder="Add a note about this case..."
                              value={newNote}
                              onChange={e => setNewNote(e.target.value)}
                              onKeyDown={e => e.key === 'Enter' && addNote()}
                              style={{ flex: 1 }}
                            />
                            <button className="btn btn-primary" onClick={addNote} style={{ whiteSpace: 'nowrap' }}>
                              ➕ Add Note
                            </button>
                          </div>
                          {caseNotes.length === 0 ? (
                            <p style={{ color: 'var(--text-muted)', fontSize: '.88rem', textAlign: 'center', padding: '2rem 0' }}>
                              No notes yet. Add your observations about this case.
                            </p>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
                              {caseNotes.map((note, i) => (
                                <div key={i} style={{
                                  padding: '.8rem 1rem', background: 'var(--bg-main)', borderRadius: 'var(--radius-md)',
                                  borderLeft: '3px solid var(--primary)', animation: 'cardSlideIn .3s ease'
                                }}>
                                  <p style={{ fontSize: '.88rem', color: 'var(--text-main)', marginBottom: '.3rem' }}>{note.text}</p>
                                  <span style={{ fontSize: '.72rem', color: 'var(--text-muted)' }}>{note.author} • {note.time}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="detail-actions" style={{ marginTop: '1.4rem', display: 'flex', gap: '.8rem' }}>
                      <button
                        className="btn btn-success btn-glow"
                        onClick={handleConfirm}
                        disabled={selected.confirmed}
                        style={selected.confirmed ? { opacity: .6 } : {}}
                      >
                        {selected.confirmed ? '✅ Case Reviewed' : '✅ Mark as Reviewed'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Precedent Modal */}
      {precedentModal && (
        <PrecedentModal
          caseData={precedentModal.caseData}
          precedent={precedentModal.precedent}
          onClose={() => setPrecedentModal(null)}
        />
      )}
    </section>
  );
}
