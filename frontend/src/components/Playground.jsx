import React, { useState, useEffect } from 'react';

export default function Playground({ keys, reloadKeys, showToast }) {
  const activeKeys = keys.filter(k => k.status === 'active');

  const [selectedKey, setSelectedKey] = useState('');
  const [customKeyToggle, setCustomKeyToggle] = useState(false);
  const [customKeyInput, setCustomKeyInput] = useState('');
  
  const [selectedEndpoint, setSelectedEndpoint] = useState('GET:/api/v1/secure-data');
  const [requestBody, setRequestBody] = useState(JSON.stringify({
    sensorId: "node-88",
    triggerAction: "dispatch_reboot",
    paramDetails: {
      override: true,
      timeoutMs: 5000
    }
  }, null, 2));

  const [responseStatus, setResponseStatus] = useState('');
  const [responseClass, setResponseClass] = useState('hidden');
  const [responseBody, setResponseBody] = useState('/* Response will print here in JSON format. Generate a key, specify it left, and dispatch the simulation request! */');
  
  const [method, setMethod] = useState('GET');
  const [route, setRoute] = useState('/api/v1/secure-data');

  // Handle endpoint split
  useEffect(() => {
    const [m, r] = selectedEndpoint.split(':');
    setMethod(m);
    setRoute(r);
  }, [selectedEndpoint]);

  const handleSimulateSubmit = async (e) => {
    e.preventDefault();

    let apiKey = '';
    if (customKeyToggle) {
      apiKey = customKeyInput.trim();
      if (!apiKey) {
        showToast("Please enter a custom API key string", "error");
        return;
      }
    } else {
      apiKey = selectedKey;
      if (!apiKey) {
        showToast("Please choose an active API key", "error");
        return;
      }
    }

    setResponseBody("Dispatching simulation request...");
    setResponseStatus("WAIT");
    setResponseClass("status-pill warning");

    const fetchOptions = {
      method: method,
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json'
      }
    };

    if (method === 'POST') {
      try {
        const parsed = JSON.parse(requestBody.trim());
        fetchOptions.body = JSON.stringify(parsed);
      } catch (err) {
        showToast("Malformed JSON request body", "error");
        setResponseBody(`JSON Parse Error:\n${err.message}`);
        setResponseClass("status-pill error");
        setResponseStatus("ERR");
        return;
      }
    }

    const startTime = Date.now();
    try {
      const res = await fetch(route, fetchOptions);
      const latency = Date.now() - startTime;
      const data = await res.json();

      setResponseStatus(`${res.status} (${latency}ms)`);
      if (res.ok) {
        setResponseClass("status-pill success");
      } else {
        setResponseClass("status-pill error");
      }
      setResponseBody(JSON.stringify(data, null, 2));
    } catch (err) {
      setResponseClass("status-pill error");
      setResponseStatus("ERR");
      setResponseBody(`Gateway Connection Failure:\n${err.message}`);
    }
  };

  return (
    <div className="content-panel">
      <div className="playground-layout">
        {/* REQUEST CONTROLS CARD */}
        <div className="playground-control-card glass-card">
          <h2>API Request Customizer</h2>
          <p className="text-muted">Simulate secure payload requests passing through our gateway node in real-time.</p>

          <form onSubmit={handleSimulateSubmit}>
            {/* API KEY DROP DOWN */}
            <div className="form-group">
              <label htmlFor="play-key-select">Credential (x-api-key Header)</label>
              <select
                id="play-key-select"
                value={selectedKey}
                onChange={(e) => setSelectedKey(e.target.value)}
                disabled={customKeyToggle}
                required={!customKeyToggle}
              >
                <option value="" disabled>-- Choose API Key --</option>
                {activeKeys.map((k) => (
                  <option key={k.id} value={k.key}>
                    {k.name} ({k.maskedKey})
                  </option>
                ))}
              </select>
              <span className="field-hint">Invalid or revoked keys can be simulated to check response codes.</span>
            </div>

            {/* CUSTOM TOGGLE BOX */}
            <div className="form-group checkbox-group">
              <input
                type="checkbox"
                id="play-custom-key-toggle"
                checked={customKeyToggle}
                onChange={(e) => setCustomKeyToggle(e.target.checked)}
              />
              <label htmlFor="play-custom-key-toggle">Submit custom/invalid key manually</label>
            </div>

            {customKeyToggle && (
              <div className="form-group">
                <label htmlFor="play-custom-key-input">Custom x-api-key String</label>
                <input
                  type="text"
                  id="play-custom-key-input"
                  placeholder="e.g. invalid_or_expired_key"
                  value={customKeyInput}
                  onChange={(e) => setCustomKeyInput(e.target.value)}
                  required
                />
              </div>
            )}

            {/* ENDPOINT OPTIONS */}
            <div className="form-group">
              <label htmlFor="play-endpoint-select">HTTP Endpoint Destination</label>
              <div className="endpoint-input-group">
                <span className={`endpoint-badge ${method.toLowerCase()}`}>
                  {method}
                </span>
                <select
                  id="play-endpoint-select"
                  value={selectedEndpoint}
                  onChange={(e) => setSelectedEndpoint(e.target.value)}
                >
                  <option value="GET:/api/v1/secure-data">GET /api/v1/secure-data (Retrieve metrics)</option>
                  <option value="POST:/api/v1/process">POST /api/v1/process (Send dynamic payload)</option>
                </select>
              </div>
            </div>

            {/* POST REQUEST BODY INPUT */}
            {method === 'POST' && (
              <div className="form-group">
                <label htmlFor="play-body-input">JSON Request Body Payload</label>
                <textarea
                  id="play-body-input"
                  rows="5"
                  className="code-font"
                  value={requestBody}
                  onChange={(e) => setRequestBody(e.target.value)}
                />
              </div>
            )}

            <button type="submit" className="btn-primary w-full">
              <span>Send Simulation Request</span>
              <span className="btn-glow"></span>
            </button>
          </form>
        </div>

        {/* RESPONSE CONSOLE CARD */}
        <div className="playground-response-card glass-card">
          <div className="response-header">
            <h2>Gateway Response Console</h2>
            {responseStatus && (
              <div className={responseClass}>
                {responseStatus}
              </div>
            )}
          </div>
          
          <div className="console-wrapper">
            <div className="console-bar">
              <span className="circle-btn red"></span>
              <span className="circle-btn yellow"></span>
              <span className="circle-btn green"></span>
              <span className="console-title">
                {window.location.origin}{route}
              </span>
            </div>
            <pre className="console-body">
              {responseBody}
            </pre>
          </div>

          <div className="info-bubble">
            <span className="info-icon">💡</span>
            <p>Gateway checks for <code>x-api-key</code> in the header, hashes check internally, logs verification status, and responds dynamically.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
