import React, { useState, useEffect } from 'react';
import Auth from './components/Auth';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import KeyManager from './components/KeyManager';
import Playground from './components/Playground';
import Docs from './components/Docs';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('auth_token') || null);
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('auth_user')) || null);
  const [activePanel, setActivePanel] = useState('panel-dashboard');
  const [keys, setKeys] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [toasts, setToasts] = useState([]);

  // Toast helper
  const showToast = (message, type = 'success') => {
    const id = Date.now() + Math.random().toString(36).substr(2, 5);
    setToasts((prev) => [...prev, { id, message, type }]);
    
    // Auto dismiss after 3.5s
    setTimeout(() => {
      dismissToast(id);
    }, 3500);
  };

  const dismissToast = (id) => {
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, fadeOut: true } : t))
    );
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 300);
  };

  // Fetch API Keys
  const fetchKeys = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/keys', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setKeys(data.keys);
      } else {
        showToast(data.error || "Failed to fetch keys", "error");
      }
    } catch (err) {
      showToast("Server connection error while loading keys", "error");
    }
  };

  // Fetch Analytics Stats & Logs
  const fetchAnalytics = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/analytics', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setAnalytics(data);
      } else {
        showToast(data.error || "Failed to load analytics", "error");
      }
    } catch (err) {
      showToast("Server connection error while loading analytics", "error");
    }
  };

  // Synchronize stats on token login or panel changes
  useEffect(() => {
    if (token) {
      fetchKeys();
      fetchAnalytics();
    }
  }, [token]);

  useEffect(() => {
    if (token && activePanel === 'panel-dashboard') {
      fetchAnalytics();
    }
  }, [activePanel]);

  // Sign out function
  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setAnalytics(null);
    setKeys([]);
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    showToast("Session disconnected", "info");
  };

  const handleLoginSuccess = (newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('auth_token', newToken);
    localStorage.setItem('auth_user', JSON.stringify(newUser));
    showToast(`Access granted: ${newUser.username}`, "success");
  };

  return (
    <div className="dark-theme">
      {/* GLOW DECORATIONS */}
      <div className="glow-bg glow-1"></div>
      <div className="glow-bg glow-2"></div>

      {/* TOAST CONTAINER */}
      <div className="toast-container">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`toast ${t.type} ${t.fadeOut ? 'fade-out' : ''}`}
            onClick={() => dismissToast(t.id)}
          >
            <span>{t.type === 'success' ? '✓' : t.type === 'error' ? '✕' : 'ℹ'}</span>
            <p>{t.message}</p>
          </div>
        ))}
      </div>

      {!token ? (
        <Auth onLoginSuccess={handleLoginSuccess} showToast={showToast} />
      ) : (
        <div className="app-view">
          {/* SIDEBAR PANEL */}
          <Sidebar
            user={user}
            activePanel={activePanel}
            setActivePanel={setActivePanel}
            onLogout={handleLogout}
          />

          {/* MAIN DESKTOP AREA */}
          <main className="content-container">
            {/* SHARED HEADER */}
            <header className="app-header">
              <div>
                <h1>
                  {activePanel === 'panel-dashboard' && "Workspace Overview"}
                  {activePanel === 'panel-keys' && "API Credentials Dashboard"}
                  {activePanel === 'panel-playground' && "Gateway Simulator Sandbox"}
                  {activePanel === 'panel-docs' && "Developer Documentation"}
                </h1>
                <p className="text-muted">
                  {activePanel === 'panel-dashboard' && "Monitor and manage access requests for your registered APIs."}
                  {activePanel === 'panel-keys' && "Manage system access keys and operational tokens."}
                  {activePanel === 'panel-playground' && "Run authenticated API queries to trace status codes."}
                  {activePanel === 'panel-docs' && "Code integration examples for HTTP client requests."}
                </p>
              </div>
              <div className="server-status">
                <span className="status-indicator live"></span>
                <span className="status-text">Server: Operational</span>
              </div>
            </header>

            {/* SWITCH CONTENT TILES */}
            {activePanel === 'panel-dashboard' && (
              <Dashboard
                analytics={analytics}
                refreshAnalytics={fetchAnalytics}
                showToast={showToast}
              />
            )}

            {activePanel === 'panel-keys' && (
              <KeyManager
                token={token}
                keys={keys}
                reloadKeys={fetchKeys}
                showToast={showToast}
              />
            )}

            {activePanel === 'panel-playground' && (
              <Playground
                keys={keys}
                reloadKeys={fetchKeys}
                showToast={showToast}
              />
            )}

            {activePanel === 'panel-docs' && (
              <Docs
                keys={keys}
                showToast={showToast}
              />
            )}
          </main>
        </div>
      )}
    </div>
  );
}
