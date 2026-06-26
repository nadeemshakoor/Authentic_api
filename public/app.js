/* ==========================================================
   CLIENT SIDE JAVASCRIPT - AuthVault Single Page App
   ========================================================== */

const BASE_URL = window.location.origin;

// State Management
let state = {
  token: localStorage.getItem('auth_token') || null,
  user: JSON.parse(localStorage.getItem('auth_user')) || null,
  keys: [],
  analytics: null
};

// UI Selectors
const authView = document.getElementById('auth-view');
const appView = document.getElementById('app-view');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const linkShowRegister = document.getElementById('link-show-register');
const linkShowLogin = document.getElementById('link-show-login');

const navItems = document.querySelectorAll('.nav-item');
const contentPanels = document.querySelectorAll('.content-panel');
const userDisplayName = document.getElementById('user-display-name');
const userAvatar = document.getElementById('user-avatar');
const btnLogout = document.getElementById('btn-logout');

// Toast Notification
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span>${type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ'}</span>
    <p>${message}</p>
  `;
  container.appendChild(toast);
  
  // Slide out after 3.5 seconds
  setTimeout(() => {
    toast.classList.add('fade-out');
    toast.addEventListener('animationend', () => {
      toast.remove();
    });
  }, 3500);
}

// Format Date helper
function formatDate(isoString) {
  const date = new Date(isoString);
  return date.toLocaleString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', month: 'short', day: 'numeric' });
}

// Format API keys display
function displayMaskedKey(key) {
  return `<span class="mono-code">${key}</span>`;
}

// Initialize Application View State
function checkAuthState() {
  if (state.token && state.user) {
    authView.classList.add('hidden');
    appView.classList.remove('hidden');
    userDisplayName.textContent = state.user.username;
    userAvatar.textContent = state.user.username.charAt(0).toUpperCase();
    
    // Switch to overview dashboard view by default
    switchPanel('panel-dashboard');
    refreshDashboardData();
  } else {
    appView.classList.add('hidden');
    authView.classList.remove('hidden');
  }
}

// Switch panels (Routing)
function switchPanel(panelId) {
  contentPanels.forEach(panel => {
    panel.classList.remove('active');
    if (panel.id === panelId) {
      panel.classList.add('active');
    }
  });

  navItems.forEach(item => {
    item.classList.remove('active');
    if (item.getAttribute('data-target') === panelId) {
      item.classList.add('active');
    }
  });

  // Set Page Title header
  const pageTitle = document.getElementById('page-title');
  const pageSubtitle = document.getElementById('page-subtitle');
  
  if (panelId === 'panel-dashboard') {
    pageTitle.textContent = "Workspace Overview";
    pageSubtitle.textContent = "Monitor and manage access requests for your registered APIs.";
    refreshDashboardData();
  } else if (panelId === 'panel-keys') {
    pageTitle.textContent = "API Credentials Dashboard";
    pageSubtitle.textContent = "Manage system access keys and operational tokens.";
    loadKeys();
  } else if (panelId === 'panel-playground') {
    pageTitle.textContent = "Gateway Simulator Sandbox";
    pageSubtitle.textContent = "Run authenticated API queries to trace status codes.";
    loadPlaygroundOptions();
  } else if (panelId === 'panel-docs') {
    pageTitle.textContent = "Developer Documentation";
    pageSubtitle.textContent = "Code integration examples for HTTP client requests.";
    loadDocsOptions();
  }
}

// ----------------------------------------------------
// AUTHENTICATION EVENTS
// ----------------------------------------------------

// Toggle Login / Register
linkShowRegister.addEventListener('click', (e) => {
  e.preventDefault();
  loginForm.classList.remove('active');
  setTimeout(() => {
    loginForm.style.display = 'none';
    registerForm.style.display = 'block';
    setTimeout(() => {
      registerForm.classList.add('active');
    }, 50);
  }, 300);
});

linkShowLogin.addEventListener('click', (e) => {
  e.preventDefault();
  registerForm.classList.remove('active');
  setTimeout(() => {
    registerForm.style.display = 'none';
    loginForm.style.display = 'block';
    setTimeout(() => {
      loginForm.classList.add('active');
    }, 50);
  }, 300);
});

// Register Submit
registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('register-username').value;
  const email = document.getElementById('register-email').value;
  const password = document.getElementById('register-password').value;

  if (password.length < 8) {
    showToast("Password must be at least 8 characters long", "error");
    return;
  }

  try {
    const res = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password })
    });
    const data = await res.json();
    
    if (res.ok) {
      showToast("Account registered! You can now log in.", "success");
      registerForm.reset();
      // Switch back to login form
      linkShowLogin.click();
    } else {
      showToast(data.error || "Registration failed", "error");
    }
  } catch (err) {
    showToast("Server connection error", "error");
  }
});

// Login Submit
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('login-username').value;
  const password = document.getElementById('login-password').value;

  try {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();

    if (res.ok) {
      state.token = data.token;
      state.user = data.user;
      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('auth_user', JSON.stringify(data.user));
      
      showToast(`Authenticated as ${data.user.username}!`, "success");
      loginForm.reset();
      checkAuthState();
    } else {
      showToast(data.error || "Invalid credentials", "error");
    }
  } catch (err) {
    showToast("Server connection error", "error");
  }
});

// Log Out
btnLogout.addEventListener('click', () => {
  state.token = null;
  state.user = null;
  localStorage.removeItem('auth_token');
  localStorage.removeItem('auth_user');
  showToast("Logged out of session", "info");
  checkAuthState();
});

// Nav Clicks
navItems.forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    const target = item.getAttribute('data-target');
    switchPanel(target);
  });
});

// ----------------------------------------------------
// API CREDENTIALS ACTIONS
// ----------------------------------------------------

async function loadKeys() {
  if (!state.token) return;
  try {
    const res = await fetch(`${BASE_URL}/api/keys`, {
      headers: { 'Authorization': `Bearer ${state.token}` }
    });
    const data = await res.json();
    if (res.ok) {
      state.keys = data.keys;
      renderKeysTable();
    }
  } catch (err) {
    showToast("Failed to retrieve credentials list", "error");
  }
}

function renderKeysTable() {
  const tableBody = document.getElementById('keys-table-body');
  if (state.keys.length === 0) {
    tableBody.innerHTML = `
      <tr class="empty-row">
        <td colspan="5">No API credentials generated yet. Click "Create Key" to start.</td>
      </tr>`;
    return;
  }

  tableBody.innerHTML = state.keys.map(k => `
    <tr>
      <td><strong>${escapeHtml(k.name)}</strong></td>
      <td>${displayMaskedKey(k.maskedKey)}</td>
      <td>${formatDate(k.createdAt)}</td>
      <td>
        <span class="status-indicator ${k.status === 'active' ? 'live' : 'revoked'}"></span>
        <span class="text-muted" style="text-transform:capitalize;">${k.status}</span>
      </td>
      <td class="text-right">
        ${k.status === 'active' 
          ? `<button class="btn-icon btn-revoke-key" data-id="${k.id}" style="background:rgba(239,68,68,0.1); border-color:rgba(239,68,68,0.2); color:var(--accent-red)">Revoke</button>` 
          : `<span class="text-muted" style="font-size:0.8rem;">Revoked</span>`
        }
      </td>
    </tr>
  `).join('');

  // Add click handlers for Revoke action
  document.querySelectorAll('.btn-revoke-key').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const keyId = btn.getAttribute('data-id');
      if (confirm("Are you sure you want to revoke this API key? External systems using it will be blocked immediately.")) {
        await revokeKey(keyId);
      }
    });
  });
}

async function revokeKey(keyId) {
  try {
    const res = await fetch(`${BASE_URL}/api/keys/${keyId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${state.token}` }
    });
    const data = await res.json();
    if (res.ok) {
      showToast("API Key revoked successfully", "success");
      loadKeys();
    } else {
      showToast(data.error || "Revocation failed", "error");
    }
  } catch (err) {
    showToast("Server connection error", "error");
  }
}

// Modal handling
const keyModal = document.getElementById('key-modal');
const btnOpenCreateKey = document.getElementById('btn-open-create-key');
const btnCloseModal = document.getElementById('btn-close-modal');
const createKeyForm = document.getElementById('create-key-form');
const keySuccessContainer = document.getElementById('key-success-container');
const generatedRawKey = document.getElementById('generated-raw-key');
const btnCopyRawKey = document.getElementById('btn-copy-raw-key');
const btnFinishKeyCreation = document.getElementById('btn-finish-key-creation');

let activeRawKeySecret = "";

btnOpenCreateKey.addEventListener('click', () => {
  createKeyForm.reset();
  createKeyForm.classList.remove('hidden');
  keySuccessContainer.classList.add('hidden');
  keyModal.classList.remove('hidden');
});

btnCloseModal.addEventListener('click', () => {
  keyModal.classList.add('hidden');
});

// Generate Key Submit
createKeyForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('new-key-name').value;

  try {
    const res = await fetch(`${BASE_URL}/api/keys`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${state.token}`
      },
      body: JSON.stringify({ name })
    });
    const data = await res.json();

    if (res.ok) {
      activeRawKeySecret = data.keyDetails.rawKey;
      generatedRawKey.textContent = activeRawKeySecret;
      
      createKeyForm.classList.add('hidden');
      keySuccessContainer.classList.remove('hidden');
      showToast("Key generated!", "success");
      loadKeys(); // Refresh background list
    } else {
      showToast(data.error || "Failed to generate key", "error");
    }
  } catch (err) {
    showToast("Server connection error", "error");
  }
});

// Copy Raw Key
btnCopyRawKey.addEventListener('click', () => {
  if (!activeRawKeySecret) return;
  navigator.clipboard.writeText(activeRawKeySecret).then(() => {
    showToast("Copied to clipboard!", "success");
    btnCopyRawKey.textContent = "✓ Copied";
    setTimeout(() => {
      btnCopyRawKey.textContent = "📋 Copy";
    }, 2000);
  }).catch(err => {
    showToast("Failed to copy automatically", "error");
  });
});

btnFinishKeyCreation.addEventListener('click', () => {
  activeRawKeySecret = "";
  keyModal.classList.add('hidden');
});

// ----------------------------------------------------
// PLAYGROUND ACTIONS
// ----------------------------------------------------
const playKeySelect = document.getElementById('play-key-select');
const playCustomKeyToggle = document.getElementById('play-custom-key-toggle');
const playCustomKeyContainer = document.getElementById('play-custom-key-container');
const playCustomKeyInput = document.getElementById('play-custom-key-input');
const playEndpointSelect = document.getElementById('play-endpoint-select');
const endpointBadgeUi = document.getElementById('endpoint-badge-ui');
const playBodyContainer = document.getElementById('play-body-container');
const playBodyInput = document.getElementById('play-body-input');
const playgroundForm = document.getElementById('playground-form');
const playStatusPill = document.getElementById('play-status-pill');
const playResponseBody = document.getElementById('play-response-body');
const consoleUrlTitle = document.getElementById('console-url-title');

playCustomKeyToggle.addEventListener('change', () => {
  if (playCustomKeyToggle.checked) {
    playCustomKeyContainer.classList.remove('hidden');
    playKeySelect.removeAttribute('required');
    playKeySelect.disabled = true;
  } else {
    playCustomKeyContainer.classList.add('hidden');
    playKeySelect.setAttribute('required', 'required');
    playKeySelect.disabled = false;
  }
});

playEndpointSelect.addEventListener('change', () => {
  const value = playEndpointSelect.value;
  const [method, route] = value.split(':');
  
  endpointBadgeUi.textContent = method;
  endpointBadgeUi.className = `endpoint-badge ${method.toLowerCase()}`;
  consoleUrlTitle.textContent = `${BASE_URL}${route}`;

  if (method === 'POST') {
    playBodyContainer.classList.remove('hidden');
  } else {
    playBodyContainer.classList.add('hidden');
  }
});

async function loadPlaygroundOptions() {
  if (!state.token) return;
  
  // Reload keys first to make sure playground matches
  try {
    const res = await fetch(`${BASE_URL}/api/keys`, {
      headers: { 'Authorization': `Bearer ${state.token}` }
    });
    const data = await res.json();
    if (res.ok) {
      state.keys = data.keys;
    }
  } catch (err) {}

  const activeKeys = state.keys.filter(k => k.status === 'active');
  
  if (activeKeys.length === 0) {
    playKeySelect.innerHTML = `<option value="" disabled selected>-- No Active Keys Found --</option>`;
  } else {
    playKeySelect.innerHTML = `<option value="" disabled selected>-- Choose API Key --</option>` +
      activeKeys.map(k => `<option value="${k.key}">${escapeHtml(k.name)} (${k.maskedKey})</option>`).join('');
  }
}

playgroundForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  let apiKey = "";
  if (playCustomKeyToggle.checked) {
    apiKey = playCustomKeyInput.value.trim();
    if (!apiKey) {
      showToast("Please enter a custom API key value", "error");
      return;
    }
  } else {
    apiKey = playKeySelect.value;
    if (!apiKey) {
      showToast("Please select an active API key", "error");
      return;
    }
  }

  const endpointVal = playEndpointSelect.value;
  const [method, route] = endpointVal.split(':');
  const targetUrl = `${BASE_URL}${route}`;

  playResponseBody.textContent = "Dispatching simulation request...";
  playStatusPill.className = "status-pill warning";
  playStatusPill.textContent = "WAIT";
  playStatusPill.classList.remove('hidden');

  let fetchOptions = {
    method: method,
    headers: {
      'x-api-key': apiKey,
      'Content-Type': 'application/json'
    }
  };

  if (method === 'POST') {
    try {
      // Validate input JSON
      const parsedBody = JSON.parse(playBodyInput.value.trim());
      fetchOptions.body = JSON.stringify(parsedBody);
    } catch (err) {
      showToast("Malformed JSON request body", "error");
      playResponseBody.textContent = "JSON Error: " + err.message;
      playStatusPill.className = "status-pill error";
      playStatusPill.textContent = "ERR";
      return;
    }
  }

  const startTime = Date.now();
  try {
    const response = await fetch(targetUrl, fetchOptions);
    const latency = Date.now() - startTime;
    const data = await response.json();
    
    // Status text render
    playStatusPill.textContent = `${response.status} (${latency}ms)`;
    if (response.ok) {
      playStatusPill.className = "status-pill success";
    } else {
      playStatusPill.className = "status-pill error";
    }
    
    playResponseBody.textContent = JSON.stringify(data, null, 2);
  } catch (err) {
    playStatusPill.className = "status-pill error";
    playStatusPill.textContent = "ERR";
    playResponseBody.textContent = `Gateway Connection Failure:\n${err.message}`;
  }
});

// ----------------------------------------------------
// DOCUMENTATION ACTIONS
// ----------------------------------------------------
const docsKeySelect = document.getElementById('docs-key-select');
const tabButtons = document.querySelectorAll('.tab-btn');
const tabPanes = document.querySelectorAll('.tab-pane');

tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    tabButtons.forEach(b => b.classList.remove('active'));
    tabPanes.forEach(p => p.classList.remove('active'));
    
    btn.classList.add('active');
    const tabId = btn.getAttribute('data-tab');
    document.getElementById(tabId).classList.add('active');
  });
});

async function loadDocsOptions() {
  const activeKeys = state.keys.filter(k => k.status === 'active');
  if (activeKeys.length === 0) {
    docsKeySelect.innerHTML = `<option value="" disabled selected>-- No Active Keys Available --</option>`;
  } else {
    docsKeySelect.innerHTML = `<option value="" disabled selected>-- Select an Active Key to Inject Code Snippets --</option>` +
      activeKeys.map(k => `<option value="${k.key}">${escapeHtml(k.name)} (${k.maskedKey})</option>`).join('');
  }
}

docsKeySelect.addEventListener('change', () => {
  const selectedKey = docsKeySelect.value;
  const placeholders = document.querySelectorAll('.doc-key-placeholder');
  placeholders.forEach(el => {
    el.textContent = selectedKey;
    el.classList.remove('doc-key-placeholder');
    el.style.background = 'rgba(16, 185, 129, 0.1)';
    el.style.color = 'var(--accent-green)';
    el.style.padding = '2px 6px';
    el.style.borderRadius = '4px';
  });
  showToast("Injected chosen API key into code examples", "info");
});

// ----------------------------------------------------
// DASHBOARD ANALYTICS & RECENT LOGS
// ----------------------------------------------------
const btnRefreshLogs = document.getElementById('btn-refresh-logs');
btnRefreshLogs.addEventListener('click', () => {
  refreshDashboardData();
  showToast("Dashboard analytics refreshed", "info");
});

async function refreshDashboardData() {
  if (!state.token) return;
  
  try {
    const res = await fetch(`${BASE_URL}/api/analytics`, {
      headers: { 'Authorization': `Bearer ${state.token}` }
    });
    const data = await res.json();
    
    if (res.ok) {
      state.analytics = data;
      renderDashboardStats();
      renderLogsTable();
      renderSvgChart();
    }
  } catch (err) {
    showToast("Could not sync analytics data", "error");
  }
}

function renderDashboardStats() {
  if (!state.analytics) return;
  const { stats } = state.analytics;
  
  document.getElementById('stat-total-requests').textContent = stats.totalRequests.toLocaleString();
  document.getElementById('stat-success-rate').textContent = `${stats.successRate}%`;
  document.getElementById('stat-avg-latency').textContent = `${stats.avgLatency} ms`;
  document.getElementById('stat-active-keys').textContent = stats.activeKeysCount;

  // Style success rates dynamically
  const successValEl = document.getElementById('stat-success-rate');
  if (stats.successRate < 80) {
    successValEl.style.color = 'var(--accent-red)';
  } else if (stats.successRate < 95) {
    successValEl.style.color = 'var(--accent-yellow)';
  } else {
    successValEl.style.color = 'var(--accent-green)';
  }
}

function renderLogsTable() {
  const tableBody = document.getElementById('logs-table-body');
  if (!state.analytics || state.analytics.recentLogs.length === 0) {
    tableBody.innerHTML = `
      <tr class="empty-row">
        <td colspan="6">No gateway requests detected. Fire API calls in the Playground!</td>
      </tr>`;
    return;
  }

  tableBody.innerHTML = state.analytics.recentLogs.map(log => {
    // Lookup name of key used
    const keyInfo = state.analytics.keysPerformance.find(k => k.id === log.apiKeyId);
    const keyName = keyInfo ? escapeHtml(keyInfo.name) : (log.apiKeyId ? 'Unknown Key' : 'No Header');
    const keySig = keyInfo ? keyInfo.maskedKey : 'x-api-key missing';
    
    const statusClass = log.status >= 200 && log.status < 300 
      ? 'status-pill success' 
      : (log.status >= 400 ? 'status-pill error' : 'status-pill warning');
      
    return `
      <tr>
        <td class="text-muted">${formatDate(log.timestamp)}</td>
        <td><span class="mono-code" style="color: ${log.method === 'POST' ? 'var(--accent-purple)' : 'var(--accent-blue)'}">${log.method}</span></td>
        <td><span class="mono-code">${escapeHtml(log.path)}</span></td>
        <td title="${keyName}">${keySig}</td>
        <td><span class="${statusClass}">${log.status}</span></td>
        <td class="mono-code text-right">${log.latencyMs} ms</td>
      </tr>
    `;
  }).join('');
}

// Draw dynamic chart
function renderSvgChart() {
  const svg = document.getElementById('analytics-svg');
  const chartDots = document.getElementById('chart-dots');
  const chartLine = document.getElementById('chart-line');
  const chartArea = document.getElementById('chart-area');

  // Reset SVG dynamic nodes
  chartDots.innerHTML = "";
  chartLine.setAttribute('d', '');
  chartArea.setAttribute('d', '');

  if (!state.analytics) return;
  
  // Sort logs by time ascending to plot left-to-right
  const chartLogs = [...state.analytics.recentLogs].reverse();
  const dataCount = chartLogs.length;

  if (dataCount === 0) {
    // Draw flat line at 0
    chartLine.setAttribute('d', 'M 40,170 L 480,170');
    chartArea.setAttribute('d', 'M 40,170 L 480,170 L 480,170 L 40,170 Z');
    return;
  }

  const startX = 40;
  const endX = 480;
  const startY = 170; // 0ms
  const endY = 20;    // 200ms
  
  const widthRange = endX - startX;
  const heightRange = startY - endY;

  // Let's compute intervals
  // If we have only 1 item, display in middle. Else map space.
  const points = [];
  chartLogs.forEach((log, index) => {
    const x = dataCount === 1 
      ? startX + widthRange / 2 
      : startX + (index / (dataCount - 1)) * widthRange;
    
    // Latency capping: 200ms max scale
    const cappedLatency = Math.min(log.latencyMs, 200);
    const y = startY - (cappedLatency / 200) * heightRange;
    
    points.push({ x, y, latency: log.latencyMs, status: log.status, time: log.timestamp });
  });

  // Build SVG Path strings
  let pathD = `M ${points[0].x},${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    pathD += ` L ${points[i].x},${points[i].y}`;
  }

  // Set line
  chartLine.setAttribute('d', pathD);

  // Set Area Gradient path
  const areaD = `${pathD} L ${points[points.length - 1].x},${startY} L ${points[0].x},${startY} Z`;
  chartArea.setAttribute('d', areaD);

  // Append Dots and Tooltips
  points.forEach(pt => {
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('cx', pt.x);
    dot.setAttribute('cy', pt.y);
    dot.setAttribute('r', 4);
    dot.setAttribute('class', 'chart-dot');
    
    // Green dot if OK, red if unauthorized
    const color = pt.status >= 200 && pt.status < 300 ? 'var(--accent-green)' : 'var(--accent-red)';
    dot.setAttribute('fill', color);
    dot.setAttribute('stroke', '#05070f');
    dot.setAttribute('stroke-width', '1.5');
    
    // Append Title (standard browser tooltip)
    const title = document.createElementNS('http://www.w3.org/2000/svg', 'title');
    title.textContent = `Status: ${pt.status}\nLatency: ${pt.latency} ms\nTime: ${formatDate(pt.time)}`;
    dot.appendChild(title);
    
    chartDots.appendChild(dot);
  });
}

// ----------------------------------------------------
// UTILITY HELPERS
// ----------------------------------------------------
function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Run State Checker on startup
window.addEventListener('DOMContentLoaded', () => {
  checkAuthState();
});
