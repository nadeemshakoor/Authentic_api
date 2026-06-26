const express = require('express');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = 'authvault-super-secret-key-12345';
const DB_FILE = path.join(__dirname, 'db.json');

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Database Helpers
function initDb() {
  if (!fs.existsSync(DB_FILE)) {
    const defaultDb = {
      users: [],
      apiKeys: [],
      logs: []
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultDb, null, 2));
  }
}

function readDb() {
  initDb();
  try {
    const data = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading database:", error);
    return { users: [], apiKeys: [], logs: [] };
  }
}

function writeDb(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("Error writing to database:", error);
  }
}

// User Middleware (Verify JWT token)
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'Access token missing' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Token is invalid or expired' });
    req.user = user;
    next();
  });
}

// Gateway API Key Middleware
function authenticateApiKey(req, res, next) {
  const apiKey = req.headers['x-api-key'];
  const start = Date.now();

  if (!apiKey) {
    const logId = uuidv4();
    logApiRequest({
      id: logId,
      apiKeyId: null,
      userId: null,
      path: req.path,
      method: req.method,
      timestamp: new Date().toISOString(),
      status: 401,
      latencyMs: Date.now() - start,
      ip: req.ip || '127.0.0.1',
      error: 'API Key missing'
    });
    return res.status(401).json({ 
      success: false, 
      error: 'Unauthorized: API Key is missing from x-api-key header.' 
    });
  }

  const db = readDb();
  const foundKey = db.apiKeys.find(k => k.key === apiKey);

  if (!foundKey) {
    const logId = uuidv4();
    logApiRequest({
      id: logId,
      apiKeyId: null,
      userId: null,
      path: req.path,
      method: req.method,
      timestamp: new Date().toISOString(),
      status: 401,
      latencyMs: Date.now() - start,
      ip: req.ip || '127.0.0.1',
      error: 'Invalid API Key'
    });
    return res.status(401).json({ 
      success: false, 
      error: 'Unauthorized: Invalid API Key.' 
    });
  }

  if (foundKey.status !== 'active') {
    const logId = uuidv4();
    logApiRequest({
      id: logId,
      apiKeyId: foundKey.id,
      userId: foundKey.userId,
      path: req.path,
      method: req.method,
      timestamp: new Date().toISOString(),
      status: 403,
      latencyMs: Date.now() - start,
      ip: req.ip || '127.0.0.1',
      error: 'API Key revoked'
    });
    return res.status(403).json({ 
      success: false, 
      error: 'Forbidden: API Key has been revoked or is inactive.' 
    });
  }

  req.apiKeyInfo = foundKey;
  req.startTime = start;
  next();
}

function logApiRequest(logEntry) {
  const db = readDb();
  db.logs.push(logEntry);
  // Keep logs list capped at last 1000 items to avoid infinite size
  if (db.logs.length > 1000) {
    db.logs.shift();
  }
  writeDb(db);
}

// ----------------------------------------------------
// USER AUTHENTICATION ENDPOINTS
// ----------------------------------------------------

app.post('/api/auth/register', async (req, res) => {
  const { username, password, email } = req.body;
  if (!username || !password || !email) {
    return res.status(400).json({ error: 'Username, password, and email are required' });
  }

  const db = readDb();
  const existingUser = db.users.find(u => u.username.toLowerCase() === username.toLowerCase() || u.email.toLowerCase() === email.toLowerCase());
  if (existingUser) {
    return res.status(400).json({ error: 'Username or email already exists' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: uuidv4(),
      username,
      email,
      password: hashedPassword,
      createdAt: new Date().toISOString()
    };
    db.users.push(newUser);
    writeDb(db);

    res.status(201).json({ success: true, message: 'User registered successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error during registration' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const db = readDb();
  const user = db.users.find(u => u.username.toLowerCase() === username.toLowerCase());
  if (!user) {
    return res.status(400).json({ error: 'Invalid username or password' });
  }

  try {
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid username or password' });
    }

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '24h' });
    res.status(200).json({
      success: true,
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error during login' });
  }
});

// ----------------------------------------------------
// API KEY MANAGEMENT ENDPOINTS (JWT SECURED)
// ----------------------------------------------------

app.get('/api/keys', authenticateToken, (req, res) => {
  const db = readDb();
  const userKeys = db.apiKeys.filter(k => k.userId === req.user.id);
  res.json({ success: true, keys: userKeys });
});

app.post('/api/keys', authenticateToken, (req, res) => {
  const { name } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Key name is required' });
  }

  const db = readDb();
  const prefix = 'av_live_';
  // Generate random characters
  const randomChars = Math.random().toString(36).substring(2, 10) + Math.random().toString(36).substring(2, 10);
  const rawKey = prefix + randomChars;
  const maskedKey = prefix + randomChars.substring(0, 4) + '...' + randomChars.substring(randomChars.length - 4);

  const newKey = {
    id: uuidv4(),
    userId: req.user.id,
    name,
    key: rawKey, // Storing for ease of verification in demo
    maskedKey,
    status: 'active',
    createdAt: new Date().toISOString()
  };

  db.apiKeys.push(newKey);
  writeDb(db);

  // Return rawKey only during generation so they can copy it
  res.status(201).json({
    success: true,
    keyDetails: {
      ...newKey,
      rawKey
    }
  });
});

app.delete('/api/keys/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const db = readDb();
  const keyIndex = db.apiKeys.findIndex(k => k.id === id && k.userId === req.user.id);

  if (keyIndex === -1) {
    return res.status(404).json({ error: 'API key not found' });
  }

  // Revoke/Update status to revoked instead of hard deletion to maintain analytics records
  db.apiKeys[keyIndex].status = 'revoked';
  writeDb(db);

  res.json({ success: true, message: 'API key revoked successfully.' });
});

// ----------------------------------------------------
// ANALYTICS ENDPOINT (JWT SECURED)
// ----------------------------------------------------

app.get('/api/analytics', authenticateToken, (req, res) => {
  const db = readDb();
  // Filter logs associated with keys owned by the user
  const userKeys = db.apiKeys.filter(k => k.userId === req.user.id);
  const userKeyIds = userKeys.map(k => k.id);
  
  // Also include logs that might have been authenticated with user's keys but subsequently deleted/revoked
  const userLogs = db.logs.filter(log => log.userId === req.user.id);

  // Compute analytics
  const totalRequests = userLogs.length;
  const successRequests = userLogs.filter(log => log.status >= 200 && log.status < 300).length;
  const failedRequests = totalRequests - successRequests;
  const successRate = totalRequests > 0 ? Math.round((successRequests / totalRequests) * 100) : 100;
  
  const avgLatency = userLogs.length > 0 
    ? Math.round(userLogs.reduce((acc, log) => acc + log.latencyMs, 0) / userLogs.length) 
    : 0;

  // Key performance breakdown
  const keysPerformance = userKeys.map(k => {
    const keyLogs = userLogs.filter(log => log.apiKeyId === k.id);
    return {
      id: k.id,
      name: k.name,
      maskedKey: k.maskedKey,
      status: k.status,
      calls: keyLogs.length,
      successCalls: keyLogs.filter(l => l.status >= 200 && l.status < 300).length
    };
  });

  // Timeline for charts (group logs by last 12 hours/days, here we will just take the last 20 requests)
  const recentLogs = userLogs.slice(-20).reverse();

  res.json({
    success: true,
    stats: {
      totalRequests,
      successRequests,
      failedRequests,
      successRate,
      avgLatency,
      activeKeysCount: userKeys.filter(k => k.status === 'active').length
    },
    keysPerformance,
    recentLogs
  });
});

// ----------------------------------------------------
// GATEWAY SIMULATOR ROUTES (PROTECTED BY API KEY)
// ----------------------------------------------------

app.get('/api/v1/secure-data', authenticateApiKey, (req, res) => {
  const latency = Date.now() - req.startTime;
  
  // Dynamic mock payload
  const payload = {
    status: "authenticated",
    gateway: "AuthVault v1.0",
    client: {
      keyName: req.apiKeyInfo.name,
      maskedKey: req.apiKeyInfo.maskedKey
    },
    timestamp: new Date().toISOString(),
    systemMetrics: {
      cpuUsage: `${Math.round(20 + Math.random() * 40)}%`,
      memoryUsed: `${Math.round(400 + Math.random() * 200)} MB`,
      activeConnections: Math.floor(100 + Math.random() * 900)
    },
    data: [
      { id: 1, name: "Premium Feature Alpha", status: "Enabled", type: "system" },
      { id: 2, name: "Database Stream Proxy", status: "Active", type: "service" },
      { id: 3, name: "Geo-Redundancy Node", status: "Synced", type: "network" }
    ]
  };

  logApiRequest({
    id: uuidv4(),
    apiKeyId: req.apiKeyInfo.id,
    userId: req.apiKeyInfo.userId,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString(),
    status: 200,
    latencyMs: latency,
    ip: req.ip || '127.0.0.1'
  });

  res.json(payload);
});

app.post('/api/v1/process', authenticateApiKey, (req, res) => {
  const latency = Date.now() - req.startTime;
  const body = req.body;

  const payload = {
    status: "success",
    message: "Data payload parsed and processed successfully",
    processedAt: new Date().toISOString(),
    echo: body,
    meta: {
      bytesReceived: JSON.stringify(body).length,
      apiKeyUsed: req.apiKeyInfo.maskedKey
    }
  };

  logApiRequest({
    id: uuidv4(),
    apiKeyId: req.apiKeyInfo.id,
    userId: req.apiKeyInfo.userId,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString(),
    status: 200,
    latencyMs: latency,
    ip: req.ip || '127.0.0.1'
  });

  res.json(payload);
});

// Start DB Initialization and Web Server
initDb();
app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(`  AuthVault Server active on: http://localhost:${PORT}`);
  console.log(`  Local Database loaded from db.json`);
  console.log(`==================================================`);
});
