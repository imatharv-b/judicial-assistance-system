import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

export default function TopBar() {
  const { user, logout } = useAuth();
  const [showNotif, setShowNotif] = useState(false);

  const courtName = user?.court?.name || 'Court';

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <img src="/emblem.png" alt="Emblem" className="topbar-emblem-img" />
          <div>
            <h2 className="topbar-title">Judicial Assistance System</h2>
            <span className="topbar-sub">{courtName}</span>
          </div>
        </div>
        <div className="topbar-center">
          <div className="live-indicator">
            <span className="live-dot"></span> System Active
          </div>
        </div>
        <div className="topbar-right">
          <button className="btn-icon" title="Notifications" onClick={() => setShowNotif(true)}>
            🔔 <span className="notif-badge">3</span>
          </button>
          <div className="user-pill">
            <span>{user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1)}</span>
            <span className="avatar">{user?.username?.charAt(0).toUpperCase()}</span>
          </div>
          <button className="btn btn-outline-sm" onClick={logout}>Sign Out</button>
        </div>
      </header>

      {/* Notification Panel */}
      {showNotif && <div className="notif-overlay open" onClick={() => setShowNotif(false)}></div>}
      <aside className={`notif-panel ${showNotif ? 'open' : ''}`}>
        <div className="notif-panel-header">
          <h3>🔔 Notifications</h3>
          <button className="btn-icon" onClick={() => setShowNotif(false)}>✕</button>
        </div>
        <ul className="notif-list">
          <li className="notif-item">AI-powered case analysis active<span className="notif-time">System</span></li>
          <li className="notif-item">Connected to {courtName}<span className="notif-time">Just now</span></li>
          <li className="notif-item">Supabase realtime sync enabled<span className="notif-time">Startup</span></li>
        </ul>
      </aside>
    </>
  );
}
