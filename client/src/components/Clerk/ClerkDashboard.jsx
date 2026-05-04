import { useState, useRef, useEffect } from 'react';
import { useCases } from '../../context/CaseContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../Toast';

export default function ClerkDashboard() {
  const { createCase, scanDocument, cases, fetchCases } = useCases();
  const { user } = useAuth();
  const toast = useToast();

  const [selectedFile, setSelectedFile] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [resultData, setResultData] = useState(null);
  const [evidenceFiles, setEvidenceFiles] = useState([]);
  const [evidencePreviews, setEvidencePreviews] = useState([]);
  const [nextHearingDate, setNextHearingDate] = useState('');
  const [activeView, setActiveView] = useState('upload'); // 'upload' or 'cases'

  const fileInputRef = useRef();
  const evidenceInputRef = useRef();
  const dropRef = useRef();

  const courtName = user?.court?.name || 'Court';

  // Apply light theme to the clerk side
  useEffect(() => {
    document.body.classList.add('clerk-theme');
    return () => document.body.classList.remove('clerk-theme');
  }, []);

  const handleFile = async (file) => {
    const ext = file.name.split('.').pop().toLowerCase();
    if (ext !== 'pdf' && ext !== 'docx') {
      toast('Upload PDF or DOCX only', true);
      return;
    }
    setSelectedFile(file);
    setScanResult(null);

    setScanning(true);
    const res = await scanDocument(file);
    setScanning(false);

    if (res.success && res.data) {
      setScanResult(res.data);
      const method = res.data.extractionMethod === 'ai' ? 'AI' : res.data.extractionMethod === 'regex' ? 'pattern matching' : '';
      if (res.data.petitioner || res.data.respondent) {
        toast(`✨ Case details auto-extracted via ${method}!`);
      } else {
        toast('Document scanned — please verify details');
      }
    } else {
      toast(`Error: ${res.message || 'AI Processing Failed.'}`, true);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropRef.current?.classList.remove('over');
    const files = e.dataTransfer?.files;
    if (files?.length > 0) handleFile(files[0]);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    dropRef.current?.classList.add('over');
  };

  const handleDragLeave = () => {
    dropRef.current?.classList.remove('over');
  };

  const removeFile = () => {
    setSelectedFile(null);
    setScanResult(null);
    setEvidenceFiles([]);
    setEvidencePreviews([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleEvidenceFiles = (files) => {
    const newFiles = Array.from(files).filter(f => 
      ['image/jpeg', 'image/png', 'image/webp'].includes(f.type)
    );
    if (newFiles.length === 0) {
      toast('Only JPG, PNG, and WEBP images are allowed', true);
      return;
    }
    
    const previews = newFiles.map(f => ({
      name: f.name,
      url: URL.createObjectURL(f),
      size: (f.size / 1024).toFixed(1) + ' KB'
    }));

    setEvidenceFiles(prev => [...prev, ...newFiles]);
    setEvidencePreviews(prev => [...prev, ...previews]);
    toast(`${newFiles.length} evidence image(s) added`);
  };

  const removeEvidence = (index) => {
    setEvidenceFiles(prev => prev.filter((_, i) => i !== index));
    setEvidencePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleConfirmAndSubmit = async () => {
    if (!scanResult) return;

    setSubmitting(true);
    const caseData = {
      type: scanResult.caseType || 'Civil',
      filingDate: scanResult.filingDate || new Date().toISOString().split('T')[0],
      petitioner: scanResult.petitioner || 'Unknown',
      respondent: scanResult.respondent || 'Unknown',
      statutes: scanResult.statutes || [],
      documentPath: scanResult.filePath || '',
      documentText: scanResult.extractedText || '',
      nextHearingDate: nextHearingDate ? new Date(nextHearingDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '',
      evidenceImages: [] // Will be uploaded separately if needed
    };

    const res = await createCase(caseData);
    setSubmitting(false);

    if (res.success) {
      setResultData(res.data);
      setShowResult(true);
      fetchCases();
    } else {
      toast(res.message, true);
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setScanResult(null);
    setShowResult(false);
    setResultData(null);
    setEvidenceFiles([]);
    setEvidencePreviews([]);
    setNextHearingDate('');
    toast('Ready for next case.');
  };

  // AI Result Modal
  if (showResult && resultData) {
    return (
      <section className="dashboard">
        <div className="modal-overlay">
          <div className="modal glass-panel">
            <h2>✅ Case Registered — AI Analysis Complete</h2>
            <br />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="card">
                <h4>📋 Case Details</h4>
                <p><strong>{resultData.caseNumber}</strong> — {resultData.title}</p>
                <p>Type: {resultData.type} • Filed: {resultData.filingDate}</p>
                <p>Priority: <strong>{resultData.priority}/100</strong></p>
                <p>Court: <strong>{courtName}</strong></p>
                <span className={`urgency-badge badge-${resultData.urgency === 'high' ? 'red' : resultData.urgency === 'medium' ? 'yellow' : 'green'}`}>
                  {resultData.urgency}
                </span>
              </div>
              <div className="card">
                <h4>📝 AI Summary</h4>
                <p>{resultData.summary}</p>
              </div>
            </div>
            <br />
            <button className="btn btn-gold" onClick={resetForm} style={{ width: '100%' }}>
              Register Another Case
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Processing Modal
  if (submitting) {
    return (
      <section className="dashboard">
        <div className="modal-overlay">
          <div className="modal glass-panel ai-loader">
            <div className="ai-brain">🧠</div>
            <h2>AI Processing Case…</h2>
            <p>Analyzing documents, extracting entities, scoring priority</p>
            <br/>
            <div className="ai-step done">📄 Text Extracted & Verified</div>
            <div className="ai-step active">📊 Computing Priority Matrix</div>
            <div className="ai-step">🔗 Finding Supreme Court Precedents</div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="dashboard">
      <div className="judge-top-nav" style={{ alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>⚖️ Court Clerk — {courtName}</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Upload documents and evidence for AI-powered case registration</p>
        </div>
        <div className="judge-view-tabs">
          <button 
            className={`judge-view-btn ${activeView === 'upload' ? 'active' : ''}`}
            onClick={() => setActiveView('upload')}
          >
            📄 New Case
          </button>
          <button 
            className={`judge-view-btn ${activeView === 'cases' ? 'active' : ''}`}
            onClick={() => { setActiveView('cases'); fetchCases(); }}
          >
            📂 Court Cases ({cases.length})
          </button>
        </div>
      </div>

      {activeView === 'upload' ? (
        <div className="glass-panel" style={{ padding: '2rem' }}>
          {!selectedFile ? (
            <div
              className="drop-zone"
              ref={dropRef}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
            >
              <span className="drop-icon">📄</span>
              <h3>Drag & drop PDF / DOCX file here</h3>
              <p style={{ margin: '1rem 0' }}>or</p>
              <span className="btn btn-gold" style={{ pointerEvents: 'none' }}>Browse Files</span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx"
                hidden
                onChange={e => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }}
              />
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', background: 'var(--bg-main)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                <span style={{ fontSize: '1.5rem' }}>📄</span>
                <strong style={{ flex: 1 }}>{selectedFile.name}</strong>
                <button className="btn" onClick={removeFile} style={{ background: 'transparent', color: 'var(--danger)' }}>✕ Remove</button>
              </div>
              
              {scanning && (
                <div className="ai-loader" style={{ padding: '2rem 0' }}>
                  <div className="ai-brain" style={{ fontSize: '2rem' }}>🔍</div>
                  <h4 style={{ marginTop: '1rem', color: 'var(--primary)' }}>Scanning Document...</h4>
                </div>
              )}

              {scanResult && !scanning && (
                <div>
                  <div className="card" style={{ marginTop: '1.5rem', background: 'var(--success-bg)', border: '1px solid var(--success)' }}>
                    <h3 style={{ color: 'var(--success)', marginBottom: '1rem' }}>✅ Data Extracted Successfully</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.9rem' }}>
                      <p><strong>Petitioner:</strong> {scanResult.petitioner || 'Not found'}</p>
                      <p><strong>Respondent:</strong> {scanResult.respondent || 'Not found'}</p>
                      <p><strong>Case Type:</strong> {scanResult.caseType || 'Not found'}</p>
                      <p><strong>Filing Date:</strong> {scanResult.filingDate || 'Not found'}</p>
                      <p style={{ gridColumn: '1 / -1' }}><strong>Statutes:</strong> {scanResult.statutes?.join(', ') || 'Not found'}</p>
                    </div>
                  </div>

                  {/* Evidence Upload Section */}
                  <div className="card" style={{ marginTop: '1.5rem' }}>
                    <h3 style={{ marginBottom: '1rem' }}>📸 Evidence Images (Optional)</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>
                      Upload photographs of evidence, crime scene, documents, or any supporting material.
                    </p>
                    
                    <div 
                      className="evidence-drop-zone"
                      onClick={() => evidenceInputRef.current?.click()}
                    >
                      <span>📷</span>
                      <span>Click to add evidence images (JPG, PNG, WEBP)</span>
                      <input
                        ref={evidenceInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        hidden
                        onChange={e => { if (e.target.files) handleEvidenceFiles(e.target.files); }}
                      />
                    </div>

                    {evidencePreviews.length > 0 && (
                      <div className="evidence-grid">
                        {evidencePreviews.map((p, i) => (
                          <div key={i} className="evidence-thumb">
                            <img src={p.url} alt={p.name} />
                            <div className="evidence-thumb-info">
                              <span>{p.name}</span>
                              <span>{p.size}</span>
                            </div>
                            <button className="evidence-remove" onClick={() => removeEvidence(i)}>✕</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Scheduling Section */}
                  <div className="card" style={{ marginTop: '1.5rem' }}>
                    <h3 style={{ marginBottom: '1rem' }}>📅 Scheduling</h3>
                    <label>Next Hearing Date</label>
                    <input 
                      type="date" 
                      value={nextHearingDate} 
                      onChange={(e) => setNextHearingDate(e.target.value)} 
                      min={new Date().toISOString().split('T')[0]}
                    />
                  </div>

                  <div style={{ marginTop: '2rem', textAlign: 'center' }}>
                    <button className="btn btn-gold" onClick={handleConfirmAndSubmit} style={{ width: '100%', padding: '1rem', fontSize: '1.1rem' }}>
                      🚀 Confirm & Submit to AI Prioritization
                    </button>
                  </div>
                </div>
              )}

              {!scanResult && !scanning && (
                <div style={{ marginTop: '2rem', textAlign: 'center' }}>
                  <p style={{ color: 'var(--danger)', marginBottom: '1rem' }}>
                    ⚠️ The AI was unable to process this document. Please try again.
                  </p>
                  <button className="btn btn-gold" onClick={() => handleFile(selectedFile)}>
                    🔄 Retry Scan
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Court Cases List */
        <div className="glass-panel" style={{ padding: '2rem' }}>
          <h3 style={{ marginBottom: '1.5rem' }}>📂 Cases in {courtName}</h3>
          {cases.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '3rem' }}>
              No cases uploaded yet. Start by uploading a document.
            </p>
          ) : (
            <div className="clerk-case-list">
              {cases.map(c => (
                <div key={c._id} className="clerk-case-item">
                  <div className="clerk-case-info">
                    <strong>{c.caseNumber}</strong>
                    <span>{c.title}</span>
                    <span className="clerk-case-meta">{c.type} • Filed: {c.filingDate} • Next: {c.nextHearing || '—'}</span>
                  </div>
                  <div className="clerk-case-status">
                    <span className={`urgency-badge badge-${c.urgency === 'high' ? 'red' : c.urgency === 'medium' ? 'yellow' : 'green'}`}>
                      {c.urgency === 'high' ? 'Urgent' : c.urgency === 'medium' ? 'Medium' : 'Normal'}
                    </span>
                    <span style={{ fontSize: '0.8rem', color: c.confirmed ? 'var(--success)' : 'var(--text-muted)' }}>
                      {c.confirmed ? '✅ Reviewed' : '⏳ Pending'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
