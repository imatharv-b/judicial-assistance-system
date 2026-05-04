import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../Toast';
import api from '../../services/api';

export default function LoginPage() {
  const { login, register, loading } = useAuth();
  const toast = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('');
  const [courtId, setCourtId] = useState('');
  const [courts, setCourts] = useState([]);
  const [isRegister, setIsRegister] = useState(false);

  useEffect(() => {
    api.get('/auth/courts').then(res => setCourts(res.data)).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password || !role || !courtId) {
      toast('Please fill in all fields', true);
      return;
    }

    let res;
    if (isRegister) {
      if (!fullName) { toast('Please enter your full name', true); return; }
      res = await register(username, password, role, fullName, courtId);
    } else {
      res = await login(username, password, role, courtId);
    }

    if (res.success) {
      toast(`Welcome to the Judicial System!`);
    } else {
      toast(res.message, true);
    }
  };

  const selectedCourt = courts.find(c => c.id === courtId);

  return (
    <div className="login-bg">
      {/* Floating decorative elements */}
      <div className="login-decor login-decor-1"></div>
      <div className="login-decor login-decor-2"></div>
      <div className="login-decor login-decor-3"></div>

      <div className="login-container">
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <img
            src="/emblem.png"
            alt="Satyamev Jayate"
            className="login-emblem"
          />
          <h1 style={{ fontSize: '1.6rem', marginBottom: '0.25rem', letterSpacing: '-0.02em' }}>
            न्यायिक सहायता प्रणाली
          </h1>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 500, color: 'rgba(255,255,255,0.7)', marginBottom: '0.5rem' }}>
            Judicial Assistance System
          </h2>
          <p style={{ color: 'var(--gold-muted)', fontSize: '0.8rem', fontWeight: 600, letterSpacing: '0.1em' }}>
            AI-POWERED CASE PRIORITIZATION
          </p>
          <div className="login-govt-tag">
            GOVERNMENT OF INDIA — DEPARTMENT OF JUSTICE
          </div>
        </div>

        <form onSubmit={handleSubmit} autoComplete="off" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {isRegister && (
            <div>
              <label htmlFor="regFullName">Full Name</label>
              <input
                type="text" id="regFullName"
                placeholder="e.g. Justice Sharma"
                value={fullName} onChange={e => setFullName(e.target.value)}
              />
            </div>
          )}
          
          <div>
            <label htmlFor="loginUsername">Username / Judicial ID</label>
            <input
              type="text" id="loginUsername"
              placeholder="Enter your ID"
              value={username} onChange={e => setUsername(e.target.value)}
              required
            />
          </div>
          
          <div>
            <label htmlFor="loginPassword">Password</label>
            <input
              type="password" id="loginPassword"
              placeholder="Enter password"
              value={password} onChange={e => setPassword(e.target.value)}
              required
            />
          </div>
          
          <div>
            <label htmlFor="loginRole">Sign in as</label>
            <select id="loginRole" value={role} onChange={e => setRole(e.target.value)} required>
              <option value="">— Select Role —</option>
              <option value="judge">Hon'ble Judge</option>
              <option value="clerk">Court Clerk</option>
            </select>
          </div>

          <div>
            <label htmlFor="loginCourt">Select Court</label>
            <select id="loginCourt" value={courtId} onChange={e => setCourtId(e.target.value)} required>
              <option value="">— Select Court —</option>
              {courts.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.city})
                </option>
              ))}
            </select>
          </div>

          {selectedCourt && (
            <div className="court-badge-preview">
              🏛️ {selectedCourt.name}
            </div>
          )}
          
          <button type="submit" className="btn btn-gold" disabled={loading} style={{ marginTop: '0.5rem', width: '100%', padding: '0.875rem' }}>
            {loading ? 'Authenticating...' : isRegister ? 'Create Account' : 'Secure Sign In'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
          <button
            className="login-toggle-btn"
            onClick={() => setIsRegister(!isRegister)}
          >
            {isRegister ? 'Already have an account? Sign In' : 'New user? Create Account'}
          </button>
        </div>

        <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.7rem', color: 'rgba(255,255,255,0.3)' }}>
          NIC Certified • eCourts Integration • सत्यमेव जयते • v5.0.0
        </div>
      </div>
    </div>
  );
}
