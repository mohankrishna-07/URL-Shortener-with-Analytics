import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Analytics from './pages/Analytics';

function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('auth'); // auth, dashboard, analytics
  const [selectedUrlId, setSelectedUrlId] = useState(null);
  const [toast, setToast] = useState({ visible: false, message: '', isError: false });
  const [serverIp, setServerIp] = useState(window.location.hostname);

  // Load session from localStorage on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (token && storedUser) {
      try {
        setUser(JSON.parse(storedUser));
        setView('dashboard');
      } catch (err) {
        // Clear corrupt data
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setView('auth');
      }
    } else {
      setView('auth');
    }

    // Query server health to get local network IP for dynamic QR codes
    const apiHost = `http://${window.location.hostname}:5000`;
    fetch(`${apiHost}/api/health`)
      .then((res) => res.json())
      .then((data) => {
        if (data.localIp) {
          setServerIp(data.localIp);
        }
      })
      .catch((err) => console.error('Failed to fetch server IP:', err));
  }, []);

  const baseRedirectUrl = `http://${serverIp}:5000/r`;

  const showToast = (message, isError = false) => {
    setToast({ visible: true, message, isError });
    setTimeout(() => {
      setToast({ visible: false, message: '', isError: false });
    }, 3000);
  };

  const handleAuthSuccess = (data) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify({ name: data.name, email: data.email, id: data.id }));
    setUser({ name: data.name, email: data.email, id: data.id });
    setView('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setView('auth');
    showToast('Logged out successfully');
  };

  return (
    <div className="app-container">
      {view !== 'auth' && (
        <Navbar user={user} onLogout={handleLogout} setView={setView} />
      )}

      <main className="main-content">
        {view === 'auth' && (
          <Auth onAuthSuccess={handleAuthSuccess} showToast={showToast} />
        )}
        
        {view === 'dashboard' && (
          <Dashboard 
            user={user} 
            setView={setView} 
            setSelectedUrlId={setSelectedUrlId} 
            showToast={showToast} 
            baseRedirectUrl={baseRedirectUrl}
          />
        )}

        {view === 'analytics' && (
          <Analytics 
            urlId={selectedUrlId} 
            setView={setView} 
            showToast={showToast} 
            baseRedirectUrl={baseRedirectUrl}
          />
        )}
      </main>

      {/* Global premium Toast Alerts */}
      {toast.visible && (
        <div className={`toast ${toast.isError ? 'error' : ''}`}>
          <span>{toast.isError ? '⚠️' : '✨'}</span>
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default App;
