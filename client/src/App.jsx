import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CaseProvider } from './context/CaseContext';
import { ToastProvider } from './components/Toast';
import LoginPage from './components/Auth/LoginPage';
import TopBar from './components/Layout/TopBar';
import ClerkDashboard from './components/Clerk/ClerkDashboard';
import JudgeDashboard from './components/Judge/JudgeDashboard';

function GlobalLoader() {
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    setTimeout(() => setLoading(false), 2500); // 2.5 seconds
  }, []);

  if (!loading) return null;

  return (
    <div className="global-intro">
      <img src="/emblem.png" className="intro-emblem" alt="Emblem" />
      <h1 className="intro-title">Satyamev Jayate</h1>
      <p className="intro-subtitle">Initializing Judicial Assistance System...</p>
    </div>
  );
}

function AppContent() {
  const { user } = useAuth();

  if (!user) {
    return <LoginPage />;
  }

  return (
    <CaseProvider>
      <div className="page active">
        <TopBar />
        <main className="main-content">
          {user.role === 'clerk' && <ClerkDashboard />}
          {user.role === 'judge' && <JudgeDashboard />}
        </main>
      </div>
    </CaseProvider>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <GlobalLoader />
        <AppContent />
      </AuthProvider>
    </ToastProvider>
  );
}
