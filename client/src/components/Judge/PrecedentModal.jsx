export default function PrecedentModal({ caseData, precedent, onClose }) {
  if (!precedent) return null;

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal glass-card precedent-modal" style={{ position: 'relative' }}>
        <div className="modal-close-btn" onClick={onClose}>✕</div>
        <h2 className="modal-title">{precedent.name}</h2>

        <div className="prec-detail-grid">
          <div className="prec-meta-row" style={{ display: 'flex', gap: '1.5rem', marginBottom: '1.2rem' }}>
            <div className="prec-meta-item">
              <span className="prec-meta-label" style={{ fontSize: '.72rem', color: 'var(--grey-500)', display: 'block' }}>Court</span>
              <span className="prec-meta-value" style={{ fontWeight: 700 }}>{precedent.court}</span>
            </div>
            <div className="prec-meta-item">
              <span className="prec-meta-label" style={{ fontSize: '.72rem', color: 'var(--grey-500)', display: 'block' }}>Year</span>
              <span className="prec-meta-value" style={{ fontWeight: 700 }}>{precedent.year}</span>
            </div>
            <div className="prec-meta-item">
              <span className="prec-meta-label" style={{ fontSize: '.72rem', color: 'var(--grey-500)', display: 'block' }}>Relevance</span>
              <span className="prec-meta-value highlight" style={{ fontWeight: 700, color: 'var(--green)' }}>{precedent.relevance}</span>
            </div>
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <h4 style={{ fontSize: '.88rem', fontWeight: 700, marginBottom: '.4rem' }}>📋 Case Summary</h4>
            <p style={{ fontSize: '.85rem', color: 'var(--grey-700)', lineHeight: 1.7 }}>{precedent.summary}</p>
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <h4 style={{ fontSize: '.88rem', fontWeight: 700, marginBottom: '.4rem' }}>⚖️ Key Holding</h4>
            <p style={{ fontSize: '.85rem', color: 'var(--grey-700)', lineHeight: 1.7 }}>{precedent.holding}</p>
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <h4 style={{ fontSize: '.88rem', fontWeight: 700, marginBottom: '.4rem' }}>🔗 Relevance to Current Case</h4>
            <p style={{ fontSize: '.85rem', color: 'var(--grey-700)', lineHeight: 1.7 }}>{precedent.relevanceText}</p>
          </div>

          {caseData && (
            <div>
              <h4 style={{ fontSize: '.88rem', fontWeight: 700, marginBottom: '.6rem' }}>📊 Comparison</h4>
              <table className="precedent-table" style={{ marginTop: '.3rem' }}>
                <thead><tr><th>Aspect</th><th>Current Case</th><th>Precedent</th></tr></thead>
                <tbody>
                  <tr><td>Case Type</td><td>{caseData.type}</td><td>{caseData.type}</td></tr>
                  <tr><td>Legal Provisions</td><td>{caseData.statutes?.slice(0, 2).join(', ')}</td><td>Related statutes</td></tr>
                  <tr><td>Priority Level</td><td>{caseData.urgency?.charAt(0).toUpperCase() + caseData.urgency?.slice(1)}</td><td>—</td></tr>
                  <tr><td>Outcome Applicability</td><td>—</td><td>{precedent.relevance} match</td></tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
