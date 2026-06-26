import React, { useState } from 'react';

export default function Auth({ onLoginSuccess, showToast }) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) return;
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();

      if (res.ok) {
        onLoginSuccess(data.token, data.user);
      } else {
        showToast(data.error || "Invalid username or password", "error");
      }
    } catch (err) {
      showToast("Backend connection failure", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!username || !email || !password) return;

    if (password.length < 8) {
      showToast("Password must be at least 8 characters long", "error");
      return;
    }
    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password })
      });
      const data = await res.json();

      if (res.ok) {
        showToast("Registration successful! You can now log in.", "success");
        // Clear fields and toggle
        setPassword('');
        setIsLogin(true);
      } else {
        showToast(data.error || "Registration failed", "error");
      }
    } catch (err) {
      showToast("Backend connection failure", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-view">
      <div className="auth-container glass-card">
        <div className="auth-logo">
          <span className="logo-icon">⚡</span>
          <h1>AuthVault</h1>
        </div>
        <p className="auth-subtitle">Developer API Key Authentication Gateway</p>

        {isLogin ? (
          /* LOGIN FORM */
          <form onSubmit={handleLoginSubmit} className="auth-form">
            <h2>Welcome Back</h2>
            <p class="form-desc">Sign in to manage your keys and view access logs.</p>
            
            <div className="form-group">
              <label htmlFor="login-username">Username</label>
              <input
                type="text"
                id="login-username"
                placeholder="developer"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="username"
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="login-password">Password</label>
              <input
                type="password"
                id="login-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              <span>{loading ? "Authenticating..." : "Authenticate"}</span>
              <span className="btn-glow"></span>
            </button>

            <p className="auth-switch">
              New to AuthVault?{' '}
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setIsLogin(false);
                }}
              >
                Create an account
              </a>
            </p>
          </form>
        ) : (
          /* REGISTER FORM */
          <form onSubmit={handleRegisterSubmit} className="auth-form">
            <h2>Create Developer Account</h2>
            <p class="form-desc">Start securing your endpoints with cryptographic keys.</p>

            <div className="form-group">
              <label htmlFor="register-username">Username</label>
              <input
                type="text"
                id="register-username"
                placeholder="john_doe"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="username"
              />
            </div>

            <div className="form-group">
              <label htmlFor="register-email">Email Address</label>
              <input
                type="email"
                id="register-email"
                placeholder="john@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="register-password">Password</label>
              <input
                type="password"
                id="register-password"
                placeholder="Min. 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              <span>{loading ? "Registering..." : "Register Account"}</span>
              <span className="btn-glow"></span>
            </button>

            <p className="auth-switch">
              Already have an account?{' '}
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setIsLogin(true);
                }}
              >
                Log In
              </a>
            </p>
          </form>
        )}
      </div>
    </main>
  );
}
