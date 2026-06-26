import React from 'react';

export default function Dashboard({ analytics, refreshAnalytics, showToast }) {
  const stats = analytics?.stats || {
    totalRequests: 0,
    successRequests: 0,
    failedRequests: 0,
    successRate: 100,
    avgLatency: 0,
    activeKeysCount: 0
  };

  const recentLogs = analytics?.recentLogs || [];

  const handleRefresh = () => {
    refreshAnalytics();
    showToast("Dashboard analytics refreshed", "info");
  };

  const formatDate = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      month: 'short',
      day: 'numeric'
    });
  };

  // SVG Chart Plotter
  const renderSvgChart = () => {
    const chartLogs = [...recentLogs].reverse();
    const dataCount = chartLogs.length;

    const startX = 40;
    const endX = 480;
    const startY = 170; // y axis 0ms
    const endY = 20;    // y axis 200ms
    
    const widthRange = endX - startX;
    const heightRange = startY - endY;

    if (dataCount === 0) {
      return {
        lineD: `M ${startX},${startY} L ${endX},${startY}`,
        areaD: `M ${startX},${startY} L ${endX},${startY} L ${endX},${startY} L ${startX},${startY} Z`,
        dots: []
      };
    }

    const points = chartLogs.map((log, index) => {
      const x = dataCount === 1 
        ? startX + widthRange / 2 
        : startX + (index / (dataCount - 1)) * widthRange;
      
      const cappedLatency = Math.min(log.latencyMs, 200);
      const y = startY - (cappedLatency / 200) * heightRange;
      
      return { x, y, latency: log.latencyMs, status: log.status, time: log.timestamp };
    });

    let lineD = `M ${points[0].x},${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      lineD += ` L ${points[i].x},${points[i].y}`;
    }

    const areaD = `${lineD} L ${points[points.length - 1].x},${startY} L ${points[0].x},${startY} Z`;

    return { lineD, areaD, dots: points };
  };

  const { lineD, areaD, dots } = renderSvgChart();

  // Success rate coloring
  const getSuccessRateColor = (rate) => {
    if (rate < 80) return 'var(--accent-red)';
    if (rate < 95) return 'var(--accent-yellow)';
    return 'var(--accent-green)';
  };

  return (
    <div className="content-panel">
      {/* STATS SUMMARY CARDS */}
      <div className="stats-grid">
        <div className="stat-card glass-card">
          <div className="stat-header">
            <span className="stat-title">Total API Requests</span>
            <span className="stat-badge total">Calls</span>
          </div>
          <div className="stat-value">{stats.totalRequests.toLocaleString()}</div>
          <p className="stat-footer">Accumulated requests overall</p>
        </div>

        <div className="stat-card glass-card">
          <div className="stat-header">
            <span className="stat-title">Success Rate</span>
            <span className="stat-badge success">Active</span>
          </div>
          <div
            className="stat-value"
            style={{ color: getSuccessRateColor(stats.successRate) }}
          >
            {stats.successRate}%
          </div>
          <p className="stat-footer">Requests returning 200 OK</p>
        </div>

        <div className="stat-card glass-card">
          <div className="stat-header">
            <span className="stat-title">Avg Latency</span>
            <span className="stat-badge latency">Time</span>
          </div>
          <div className="stat-value">{stats.avgLatency} ms</div>
          <p className="stat-footer">Average gateway response time</p>
        </div>

        <div className="stat-card glass-card">
          <div className="stat-header">
            <span className="stat-title">Active API Keys</span>
            <span className="stat-badge keys">Keys</span>
          </div>
          <div className="stat-value">{stats.activeKeysCount}</div>
          <p className="stat-footer">Non-revoked keys operational</p>
        </div>
      </div>

      {/* CHART & LOGS WORKSPACE */}
      <div className="dashboard-grid">
        {/* CHART SECTION */}
        <div className="chart-card glass-card">
          <div className="card-header">
            <h2>Gateway Request Velocity</h2>
            <span className="text-muted">Last 20 operations</span>
          </div>
          <div className="chart-wrapper">
            <svg id="analytics-svg" viewBox="0 0 500 220" width="100%" height="100%">
              <defs>
                <linearGradient id="chart-glow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent-purple)" stopOpacity="0.4"/>
                  <stop offset="100%" stopColor="var(--accent-purple)" stopOpacity="0.0"/>
                </linearGradient>
              </defs>
              
              {/* Grid Lines */}
              <line x1="40" y1="20" x2="480" y2="20" stroke="var(--border-color)" strokeDasharray="3,3" />
              <line x1="40" y1="70" x2="480" y2="70" stroke="var(--border-color)" stroke-dasharray="3,3" />
              <line x1="40" y1="120" x2="480" y2="120" stroke="var(--border-color)" stroke-dasharray="3,3" />
              <line x1="40" y1="170" x2="480" y2="170" stroke="var(--border-color)" stroke-dasharray="3,3" />
              <line x1="40" y1="170" x2="480" y2="170" stroke="var(--text-muted)" strokeWidth="1" />
              
              {/* Y Axis labels */}
              <text x="30" y="24" className="chart-axis-label" textAnchor="end">200ms</text>
              <text x="30" y="74" className="chart-axis-label" textAnchor="end">100ms</text>
              <text x="30" y="124" className="chart-axis-label" textAnchor="end">50ms</text>
              <text x="30" y="174" className="chart-axis-label" textAnchor="end">0ms</text>

              {/* Path & Fill */}
              <path d={areaD} fill="url(#chart-glow)" />
              <path d={lineD} fill="none" stroke="var(--accent-purple)" strokeWidth="3" />

              {/* Dots */}
              <g>
                {dots.map((pt, i) => {
                  const isSuccess = pt.status >= 200 && pt.status < 300;
                  const dotColor = isSuccess ? 'var(--accent-green)' : 'var(--accent-red)';
                  return (
                    <circle
                      key={i}
                      cx={pt.x}
                      cy={pt.y}
                      r="4"
                      className="chart-dot"
                      fill={dotColor}
                      stroke="#05070f"
                      strokeWidth="1.5"
                    >
                      <title>{`Status: ${pt.status}\nLatency: ${pt.latency} ms\nTime: ${formatDate(pt.time)}`}</title>
                    </circle>
                  );
                })}
              </g>
            </svg>
          </div>
        </div>

        {/* LOGS LIST */}
        <div className="logs-card glass-card">
          <div className="card-header">
            <h2>Real-time Gateway Logs</h2>
            <button onClick={handleRefresh} className="btn-text" title="Refresh Dashboard Stats">↻ Refresh</button>
          </div>
          <div className="table-container">
            <table id="logs-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Method</th>
                  <th>Path</th>
                  <th>API Key ID</th>
                  <th>Status</th>
                  <th className="text-right">Latency</th>
                </tr>
              </thead>
              <tbody>
                {recentLogs.length === 0 ? (
                  <tr className="empty-row">
                    <td colspan="6">No gateway requests detected. Fire API calls in the Playground!</td>
                  </tr>
                ) : (
                  recentLogs.map((log) => {
                    // Match key name indicator
                    const keyInfo = analytics?.keysPerformance?.find(k => k.id === log.apiKeyId);
                    const keyName = keyInfo ? keyInfo.name : (log.apiKeyId ? 'Unknown Key' : 'No Header');
                    const keySig = keyInfo ? keyInfo.maskedKey : 'x-api-key missing';

                    const isSuccess = log.status >= 200 && log.status < 300;
                    const statusClass = isSuccess 
                      ? 'status-pill success' 
                      : (log.status >= 400 ? 'status-pill error' : 'status-pill warning');

                    return (
                      <tr key={log.id}>
                        <td className="text-muted">{formatDate(log.timestamp)}</td>
                        <td>
                          <span
                            className="mono-code"
                            style={{ color: log.method === 'POST' ? 'var(--accent-purple)' : 'var(--accent-blue)' }}
                          >
                            {log.method}
                          </span>
                        </td>
                        <td><span className="mono-code">{log.path}</span></td>
                        <td title={keyName}>{keySig}</td>
                        <td><span className={statusClass}>{log.status}</span></td>
                        <td className="mono-code text-right">{log.latencyMs} ms</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
