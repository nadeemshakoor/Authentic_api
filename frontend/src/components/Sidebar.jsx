import React from 'react';

export default function Sidebar({ user, activePanel, setActivePanel, onLogout }) {
  const avatarChar = user ? user.username.charAt(0).toUpperCase() : 'D';
  const displayName = user ? user.username : 'Developer';

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-icon">⚡</span>
        <span className="brand-name">AuthVault</span>
      </div>

      <nav className="nav-menu">
        <a
          href="#"
          className={`nav-item ${activePanel === 'panel-dashboard' ? 'active' : ''}`}
          onClick={(e) => {
            e.preventDefault();
            setActivePanel('panel-dashboard');
          }}
        >
          <span className="nav-icon">📊</span>
          <span className="nav-text">Overview</span>
        </a>

        <a
          href="#"
          className={`nav-item ${activePanel === 'panel-keys' ? 'active' : ''}`}
          onClick={(e) => {
            e.preventDefault();
            setActivePanel('panel-keys');
          }}
        >
          <span className="nav-icon">🔑</span>
          <span className="nav-text">API Keys</span>
        </a>

        <a
          href="#"
          className={`nav-item ${activePanel === 'panel-playground' ? 'active' : ''}`}
          onClick={(e) => {
            e.preventDefault();
            setActivePanel('panel-playground');
          }}
        >
          <span className="nav-icon">🧪</span>
          <span className="nav-text">Playground</span>
        </a>

        <a
          href="#"
          className={`nav-item ${activePanel === 'panel-docs' ? 'active' : ''}`}
          onClick={(e) => {
            e.preventDefault();
            setActivePanel('panel-docs');
          }}
        >
          <span className="nav-icon">📚</span>
          <span className="nav-text">Documentation</span>
        </a>
      </nav>

      <div className="user-panel">
        <div className="user-info">
          <div className="user-avatar">{avatarChar}</div>
          <div className="user-meta">
            <span className="user-name">{displayName}</span>
            <span className="user-role">Sandbox Mode</span>
          </div>
        </div>
        <button onClick={onLogout} className="btn-logout" title="Log Out">
          <span>Sign Out</span>
          <span className="logout-icon">🚪</span>
        </button>
      </div>
    </aside>
  );
}
