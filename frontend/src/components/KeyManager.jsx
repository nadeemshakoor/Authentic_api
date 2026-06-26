import React, { useState } from 'react';

export default function KeyManager({ token, keys, reloadKeys, showToast }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [generatedKey, setGeneratedKey] = useState(null);
  const [copyText, setCopyText] = useState('📋 Copy');

  const openModal = () => {
    setKeyName('');
    setGeneratedKey(null);
    setCopyText('📋 Copy');
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setGeneratedKey(null);
  };

  const handleSubmitKey = async (e) => {
    e.preventDefault();
    if (!keyName) return;

    try {
      const res = await fetch('/api/keys', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: keyName })
      });
      const data = await res.json();

      if (res.ok) {
        setGeneratedKey(data.keyDetails);
        showToast("Credential generated successfully!", "success");
        reloadKeys();
      } else {
        showToast(data.error || "Failed to create key", "error");
      }
    } catch (err) {
      showToast("Server connection error during key creation", "error");
    }
  };

  const handleRevoke = async (keyId) => {
    if (!confirm("Are you sure you want to revoke this API key? External systems using it will be blocked immediately.")) {
      return;
    }

    try {
      const res = await fetch(`/api/keys/${keyId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();

      if (res.ok) {
        showToast("API Key revoked", "success");
        reloadKeys();
      } else {
        showToast(data.error || "Failed to revoke key", "error");
      }
    } catch (err) {
      showToast("Server connection error during key revocation", "error");
    }
  };

  const handleCopy = () => {
    if (!generatedKey?.rawKey) return;
    navigator.clipboard.writeText(generatedKey.rawKey).then(() => {
      showToast("Copied to clipboard!", "success");
      setCopyText("✓ Copied");
      setTimeout(() => {
        setCopyText("📋 Copy");
      }, 2000);
    }).catch(() => {
      showToast("Failed to copy credential", "error");
    });
  };

  const formatDate = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="content-panel">
      {/* HEADER CONTROL BAR */}
      <div className="panel-header-actions glass-card">
        <div className="header-text-container">
          <h2>Manage API Credentials</h2>
          <p className="text-muted">API keys allow other processes to interface securely with your application. Keep them confidential.</p>
        </div>
        <button onClick={openModal} className="btn-primary">
          <span>+ Create Key</span>
          <span className="btn-glow"></span>
        </button>
      </div>

      {/* CREDENTIALS GRID TABLE */}
      <div className="keys-table-container glass-card">
        <table>
          <thead>
            <tr>
              <th>Key Alias</th>
              <th>API Key Signature</th>
              <th>Created</th>
              <th>Status</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {keys.length === 0 ? (
              <tr className="empty-row">
                <td colspan="5">No API credentials generated yet. Click "Create Key" to start.</td>
              </tr>
            ) : (
              keys.map((k) => (
                <tr key={k.id}>
                  <td><strong>{k.name}</strong></td>
                  <td><span className="mono-code">{k.maskedKey}</span></td>
                  <td>{formatDate(k.createdAt)}</td>
                  <td>
                    <span className={`status-indicator ${k.status === 'active' ? 'live' : 'revoked'}`}></span>
                    <span className="text-muted" style={{ textTransform: 'capitalize' }}>{k.status}</span>
                  </td>
                  <td className="text-right">
                    {k.status === 'active' ? (
                      <button
                        onClick={() => handleRevoke(k.id)}
                        className="btn-icon"
                        style={{
                          background: 'rgba(239, 68, 68, 0.1)',
                          borderColor: 'rgba(239, 68, 68, 0.2)',
                          color: 'var(--accent-red)'
                        }}
                      >
                        Revoke
                      </button>
                    ) : (
                      <span className="text-muted" style={{ fontSize: '0.8rem' }}>Revoked</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* GENERATION MODAL DIALOG */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal-box glass-card">
            <div className="modal-header">
              <h2>Generate API Credential</h2>
              <button onClick={closeModal} className="btn-close">&times;</button>
            </div>
            
            <div className="modal-body">
              {!generatedKey ? (
                /* BEFORE GENERATION */
                <form onSubmit={handleSubmitKey}>
                  <div className="form-group">
                    <label htmlFor="new-key-name">API Key Name / Description</label>
                    <input
                      type="text"
                      id="new-key-name"
                      placeholder="e.g. Production Mobile App Client"
                      value={keyName}
                      onChange={(e) => setKeyName(e.target.value)}
                      required
                    />
                    <span className="field-hint">Use a distinct name to recognize where this key is used.</span>
                  </div>
                  <button type="submit" className="btn-primary w-full">
                    <span>Generate Key</span>
                    <span className="btn-glow"></span>
                  </button>
                </form>
              ) : (
                /* AFTER GENERATION */
                <div className="key-success-container">
                  <div className="success-icon">🔑</div>
                  <h3>Key Generated Successfully!</h3>
                  <p className="warning-text">
                    <strong>WARNING:</strong> Copy this API Key now. For security purposes, it will never be displayed in full again.
                  </p>
                  
                  <div className="key-display-box">
                    <code>{generatedKey.rawKey}</code>
                    <button onClick={handleCopy} className="btn-icon" title="Copy to Clipboard">
                      {copyText}
                    </button>
                  </div>

                  <button onClick={closeModal} className="btn-secondary w-full">
                    I have saved this key safely
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
