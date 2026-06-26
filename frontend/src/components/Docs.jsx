import React, { useState } from 'react';

export default function Docs({ keys, showToast }) {
  const activeKeys = keys.filter(k => k.status === 'active');
  
  const [activeTab, setActiveTab] = useState('tab-curl');
  const [docsKey, setDocsKey] = useState('');

  const displayedKey = docsKey || 'YOUR_API_KEY_HERE';

  const handleKeySelect = (e) => {
    const val = e.target.value;
    setDocsKey(val);
    if (val) {
      showToast("Injected active API Key into code samples", "info");
    }
  };

  return (
    <div className="content-panel">
      <div className="docs-layout glass-card">
        <h2>API Client Integration Code</h2>
        <p className="text-muted">Use the examples below to write client integrations that connect to the authenticated gateway service using your active API key.</p>

        {/* TABS SELECT BUTTONS */}
        <div className="tab-menu">
          <button
            onClick={() => setActiveTab('tab-curl')}
            className={`tab-btn ${activeTab === 'tab-curl' ? 'active' : ''}`}
          >
            cURL (Terminal)
          </button>
          <button
            onClick={() => setActiveTab('tab-js')}
            className={`tab-btn ${activeTab === 'tab-js' ? 'active' : ''}`}
          >
            JavaScript (Fetch)
          </button>
          <button
            onClick={() => setActiveTab('tab-python')}
            className={`tab-btn ${activeTab === 'tab-python' ? 'active' : ''}`}
          >
            Python (Requests)
          </button>
        </div>

        {/* TABS SHEETS */}
        <div className="tab-content-container">
          
          {/* CURL TAB */}
          {activeTab === 'tab-curl' && (
            <div className="tab-pane active">
              <pre>
                <code>
                  <span className="code-comment"># Fetch security dashboard metrics</span>{'\n'}
                  curl -X GET \{'\n'}
                  {'  '}http://localhost:3000/api/v1/secure-data \{'\n'}
                  {'  '}-H 'x-api-key:{' '}
                  <span
                    style={{
                      background: docsKey ? 'rgba(16, 185, 129, 0.1)' : 'rgba(168, 85, 247, 0.2)',
                      color: docsKey ? 'var(--accent-green)' : 'var(--accent-purple)',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontWeight: 'bold'
                    }}
                  >
                    {displayedKey}
                  </span>
                  '{'\n\n'}
                  <span className="code-comment"># Post payload to processor</span>{'\n'}
                  curl -X POST \{'\n'}
                  {'  '}http://localhost:3000/api/v1/process \{'\n'}
                  {'  '}-H 'x-api-key:{' '}
                  <span
                    style={{
                      background: docsKey ? 'rgba(16, 185, 129, 0.1)' : 'rgba(168, 85, 247, 0.2)',
                      color: docsKey ? 'var(--accent-green)' : 'var(--accent-purple)',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontWeight: 'bold'
                    }}
                  >
                    {displayedKey}
                  </span>
                  ' \{'\n'}
                  {'  '}-H 'Content-Type: application/json' \{'\n'}
                  {'  '}-d '{'{'}{'\n'}
                  {'    '}"sensorId": "node-88",{'\n'}
                  {'    '}"triggerAction": "dispatch_reboot"{'\n'}
                  {'  }\'' }
                </code>
              </pre>
            </div>
          )}

          {/* JAVASCRIPT FETCH TAB */}
          {activeTab === 'tab-js' && (
            <div className="tab-pane active">
              <pre>
                <code>
                  <span className="code-comment">// Javascript Fetch Gateway API Example</span>{'\n'}
                  const apiKey ={' '}
                  <span className="code-string">
                    '
                    <span
                      style={{
                        background: docsKey ? 'rgba(16, 185, 129, 0.1)' : 'rgba(168, 85, 247, 0.2)',
                        color: docsKey ? 'var(--accent-green)' : 'var(--accent-purple)',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        fontWeight: 'bold'
                      }}
                    >
                      {displayedKey}
                    </span>
                    '
                  </span>
                  ;{'\n\n'}
                  <span className="code-keyword">async</span> <span className="code-keyword">function</span> <span className="code-function">fetchMetrics</span>() {'{'}{'\n'}
                  {'  '}<span className="code-keyword">try</span> {'{'}{'\n'}
                  {'    '}const response = <span className="code-keyword">await</span> fetch(<span className="code-string">'http://localhost:3000/api/v1/secure-data'</span>, {'{'}{'\n'}
                  {'      '}method: <span className="code-string">'GET'</span>,{'\n'}
                  {'      '}headers: {'{'}{'\n'}
                  {'        '}<span className="code-string">'x-api-key'</span>: apiKey,{'\n'}
                  {'        '}<span className="code-string">'Content-Type'</span>: <span className="code-string">'application/json'</span>{'\n'}
                  {'      '}{'}'}{'\n'}
                  {'    '}{'}'});{'\n\n'}
                  {'    '}const data = <span className="code-keyword">await</span> response.json();{'\n'}
                  {'    '}console.log(<span className="code-string">'Secure Data Metrics:'</span>, data);{'\n'}
                  {'  '}{'}'} <span className="code-keyword">catch</span> (error) {'{'}{'\n'}
                  {'    '}console.error(<span className="code-string">'Authentication Error:'</span>, error);{'\n'}
                  {'  '}{'}'}{'\n'}
                  {'}'}{'\n\n'}
                  fetchMetrics();
                </code>
              </pre>
            </div>
          )}

          {/* PYTHON TAB */}
          {activeTab === 'tab-python' && (
            <div className="tab-pane active">
              <pre>
                <code>
                  <span className="code-comment"># Python Requests Gateway API Example</span>{'\n'}
                  import requests{'\n\n'}
                  api_key ={' '}
                  <span className="code-string">
                    "
                    <span
                      style={{
                        background: docsKey ? 'rgba(16, 185, 129, 0.1)' : 'rgba(168, 85, 247, 0.2)',
                        color: docsKey ? 'var(--accent-green)' : 'var(--accent-purple)',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        fontWeight: 'bold'
                      }}
                    >
                      {displayedKey}
                    </span>
                    "
                  </span>{'\n'}
                  url = <span className="code-string">"http://localhost:3000/api/v1/secure-data"</span>{'\n\n'}
                  headers = {'{'}{'\n'}
                  {'    '}<span className="code-string">"x-api-key"</span>: api_key,{'\n'}
                  {'    '}<span className="code-string">"Content-Type"</span>: <span className="code-string">"application/json"</span>{'\n'}
                  {'}'}{'\n\n'}
                  <span className="code-keyword">try</span>:{'\n'}
                  {'    '}response = requests.get(url, headers=headers){'\n'}
                  {'    '}response.raise_for_status(){'\n'}
                  {'    '}payload = response.json(){'\n'}
                  {'    '}print(<span className="code-string">"Authentication Successful!"</span>){'\n'}
                  {'    '}print(payload){'\n'}
                  <span className="code-keyword">except</span> requests.exceptions.HTTPError as err:{'\n'}
                  {'    '}print(f<span className="code-string">"Error response: {'{err}'}"</span>){'\n'}
                  {'    '}print(response.json())
                </code>
              </pre>
            </div>
          )}
        </div>

        {/* INJECTOR SELECT */}
        <div className="key-selector-info-strip">
          <span>Active Key Preview Injector:</span>
          <select value={docsKey} onChange={handleKeySelect}>
            <option value="" disabled>-- Select an Active Key to Inject Code Snippets --</option>
            {activeKeys.map((k) => (
              <option key={k.id} value={k.key}>
                {k.name} ({k.maskedKey})
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
