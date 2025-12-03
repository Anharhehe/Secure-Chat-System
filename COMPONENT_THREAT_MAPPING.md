# Component-to-Threat Mapping
## Secure Communication Platform

**Document Version:** 1.0  
**Date:** December 3, 2025  

---

## Overview

This document maps each component in the Secure Communication Platform to the STRIDE threats it faces and the countermeasures implemented or needed.

---

## 1. Authentication Components

### 1.1 authController.js

**Location:** `server/src/controllers/authController.js`

**Responsibilities:**
- User registration
- User login
- Password reset
- Token generation

**STRIDE Threats:**

| Threat | Vulnerability | Severity | Status | Countermeasure |
|--------|---|---|---|---|
| **Spoofing** | Weak password policy | HIGH | ⚠️ NEEDED | Implement strong password requirements |
| **Spoofing** | No MFA | HIGH | ⚠️ NEEDED | Implement TOTP/2FA |
| **Spoofing** | No account lockout | HIGH | ⚠️ NEEDED | Implement account lockout after failed attempts |
| **Tampering** | JWT token not validated | MEDIUM | ✓ IMPLEMENTED | Verify JWT signature on each request |
| **Elevation** | No rate limiting | MEDIUM | ⚠️ NEEDED | Implement rate limiting on login attempts |
| **Elevation** | SQL injection risk | HIGH | ✓ IMPLEMENTED | Using Mongoose ORM |

**Code Review:**

```javascript
// ⚠️ VULNERABLE: No password complexity check
const user = new User({
  email: req.body.email,
  password: req.body.password,  // No validation!
});

// ✓ RECOMMENDED: Add password validation
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{12,}$/;
if (!passwordRegex.test(req.body.password)) {
  return next(new ErrorResponse('Password must be at least 12 characters with uppercase, lowercase, number, and special character', 400));
}

// ⚠️ VULNERABLE: No account lockout
const user = await User.findOne({ email: req.body.email });
if (user && !user.password.match(req.body.password)) {
  // No lockout mechanism
}

// ✓ RECOMMENDED: Implement account lockout
if (user.failedLoginAttempts >= 5) {
  if (Date.now() - user.lastFailedLogin < 15 * 60 * 1000) {
    return next(new ErrorResponse('Account locked. Try again in 15 minutes', 429));
  }
}
```

**Recommendations:**
1. Implement strong password policy (12+ chars, uppercase, lowercase, number, special char)
2. Implement account lockout (5 attempts, 15-minute lockout)
3. Implement MFA (TOTP with backup codes)
4. Implement password expiration (90 days)
5. Implement password history (prevent reuse of last 5 passwords)
6. Implement rate limiting on login attempts

---

### 1.2 authService.js (Client)

**Location:** `client/src/utils/authService.js`

**Responsibilities:**
- Token storage and retrieval
- User session management
- Authentication state

**STRIDE Threats:**

| Threat | Vulnerability | Severity | Status | Countermeasure |
|--------|---|---|---|---|
| **Spoofing** | Token stored in localStorage | HIGH | ⚠️ NEEDED | Move to httpOnly cookies |
| **Spoofing** | No token rotation | HIGH | ⚠️ NEEDED | Implement token rotation |
| **Disclosure** | Token visible to XSS | HIGH | ⚠️ NEEDED | Use httpOnly cookies |
| **Elevation** | No session validation | MEDIUM | ⚠️ NEEDED | Validate session on each request |

**Code Review:**

```javascript
// ⚠️ VULNERABLE: Token in localStorage
localStorage.setItem('token', token);  // Vulnerable to XSS!

// ✓ RECOMMENDED: Use httpOnly cookies
// Server should set:
res.cookie('token', token, {
  httpOnly: true,
  secure: true,
  sameSite: 'strict',
  maxAge: 3600000  // 1 hour
});

// ⚠️ VULNERABLE: No token rotation
const token = localStorage.getItem('token');
// Token never refreshed

// ✓ RECOMMENDED: Implement token rotation
// On each request, check token age
// If > 30 minutes, refresh token
if (Date.now() - tokenIssuedAt > 30 * 60 * 1000) {
  const newToken = await refreshToken();
  // Update cookie
}
```

**Recommendations:**
1. Move token from localStorage to httpOnly cookies
2. Implement token rotation (refresh every 30 minutes)
3. Implement token expiration (1 hour)
4. Implement device fingerprinting
5. Implement session timeout (30 minutes)
6. Implement concurrent session limit (max 5 per user)

---

## 2. Cryptographic Components

### 2.1 messageEncryption.js

**Location:** `client/src/crypto/messageEncryption.js`

**Responsibilities:**
- AES-256-GCM encryption
- Message authentication
- IV generation

**STRIDE Threats:**

| Threat | Vulnerability | Severity | Status | Countermeasure |
|--------|---|---|---|---|
| **Tampering** | Weak auth tags | MEDIUM | ✓ IMPLEMENTED | GCM mode provides authentication |
| **Tampering** | No digital signatures | MEDIUM | ⚠️ NEEDED | Add ECDSA signatures |
| **Disclosure** | Weak key derivation | MEDIUM | ✓ IMPLEMENTED | Using HKDF-SHA256 |
| **Disclosure** | Memory leaks | MEDIUM | ⚠️ NEEDED | Secure memory clearing |
| **DoS** | CPU exhaustion | MEDIUM | ⚠️ NEEDED | Add operation timeouts |

**Code Review:**

```javascript
// ✓ IMPLEMENTED: AES-256-GCM with fresh IV
const iv = crypto.randomBytes(12);
const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
const ciphertext = cipher.update(plaintext, 'utf8', 'hex') + cipher.final('hex');
const authTag = cipher.getAuthTag();

// ✓ IMPLEMENTED: HKDF key derivation
const derivedKey = crypto.hkdfSync('sha256', masterKey, salt, info, 32);

// ⚠️ VULNERABLE: No digital signatures
// Message can be modified without detection

// ✓ RECOMMENDED: Add ECDSA signatures
const signature = crypto.sign('sha256', messageBuffer, privateKey);
// Verify on receipt
const isValid = crypto.verify('sha256', messageBuffer, publicKey, signature);

// ⚠️ VULNERABLE: Keys not cleared from memory
const key = derivedKey;
// Key remains in memory

// ✓ RECOMMENDED: Secure memory clearing
const key = derivedKey;
// Use key
crypto.randomFillSync(key);  // Overwrite with random data
```

**Recommendations:**
1. Add ECDSA digital signatures to messages
2. Implement secure memory clearing (overwrite keys after use)
3. Add operation timeouts (10 seconds for encryption)
4. Implement key rotation per message
5. Add perfect forward secrecy (ephemeral keys)
6. Implement Double Ratchet algorithm for forward secrecy

---

### 2.2 keyExchange.js

**Location:** `client/src/crypto/keyExchange.js`

**Responsibilities:**
- ECDH key exchange
- Digital signatures
- Session key derivation

**STRIDE Threats:**

| Threat | Vulnerability | Severity | Status | Countermeasure |
|--------|---|---|---|---|
| **Spoofing** | No server authentication | HIGH | ⚠️ NEEDED | Implement mutual authentication |
| **Tampering** | No signature verification | HIGH | ✓ IMPLEMENTED | ECDSA signatures |
| **Disclosure** | Session key compromise | HIGH | ✓ IMPLEMENTED | Ephemeral keys |
| **DoS** | CPU exhaustion | MEDIUM | ⚠️ NEEDED | Add operation timeouts |

**Code Review:**

```javascript
// ✓ IMPLEMENTED: ECDH key exchange
const ecdh = crypto.createECDH('prime256v1');
const publicKey = ecdh.generateKeys();
const sharedSecret = ecdh.computeSecret(peerPublicKey);

// ✓ IMPLEMENTED: Digital signatures
const signature = crypto.sign('sha256', publicKey, privateKey);

// ✓ IMPLEMENTED: Ephemeral keys
// New keys generated for each session

// ⚠️ VULNERABLE: No operation timeout
// Key exchange could hang indefinitely

// ✓ RECOMMENDED: Add timeout
const timeout = setTimeout(() => {
  throw new Error('Key exchange timeout');
}, 30000);  // 30 seconds

// ⚠️ VULNERABLE: No mutual authentication
// Server not authenticated to client

// ✓ RECOMMENDED: Implement mutual TLS
// Client verifies server certificate
// Server verifies client certificate
```

**Recommendations:**
1. Implement mutual TLS (mTLS) for authentication
2. Add operation timeouts (30 seconds for key exchange)
3. Implement key compromise detection
4. Add key rotation strategy
5. Implement session key versioning
6. Add key agreement verification

---

### 2.3 sessionManager.js

**Location:** `client/src/crypto/sessionManager.js`

**Responsibilities:**
- Session management
- Key storage
- Session state tracking

**STRIDE Threats:**

| Threat | Vulnerability | Severity | Status | Countermeasure |
|--------|---|---|---|---|
| **Spoofing** | Session hijacking | HIGH | ⚠️ NEEDED | Implement session binding |
| **Tampering** | Session state modification | MEDIUM | ✓ IMPLEMENTED | Server-side validation |
| **Disclosure** | Session keys in memory | HIGH | ⚠️ NEEDED | Secure memory clearing |
| **Elevation** | No session validation | MEDIUM | ⚠️ NEEDED | Validate session on each request |

**Code Review:**

```javascript
// ✓ IMPLEMENTED: Session key storage
const sessions = new Map();
sessions.set(peerId, { key, iv, sequenceNumber });

// ⚠️ VULNERABLE: No session binding
// Session not tied to device/IP

// ✓ RECOMMENDED: Implement session binding
const session = {
  key,
  iv,
  sequenceNumber,
  deviceFingerprint: generateFingerprint(),
  ipAddress: req.ip,
  userAgent: req.headers['user-agent'],
  createdAt: Date.now(),
  expiresAt: Date.now() + 3600000
};

// ⚠️ VULNERABLE: No session timeout
// Sessions never expire

// ✓ RECOMMENDED: Implement session timeout
if (Date.now() > session.expiresAt) {
  sessions.delete(peerId);
  throw new Error('Session expired');
}

// ⚠️ VULNERABLE: Keys not cleared on session end
// Keys remain in memory

// ✓ RECOMMENDED: Secure cleanup
sessions.delete(peerId);
crypto.randomFillSync(session.key);
```

**Recommendations:**
1. Implement session binding (device fingerprint, IP, user-agent)
2. Implement session timeout (1 hour)
3. Implement session invalidation on logout
4. Implement concurrent session limit
5. Implement secure session cleanup
6. Add session activity tracking

---

## 3. Network Components

### 3.1 socketService.js

**Location:** `client/src/utils/socketService.js`

**Responsibilities:**
- WebSocket connection management
- Real-time message delivery
- Connection state tracking

**STRIDE Threats:**

| Threat | Vulnerability | Severity | Status | Countermeasure |
|--------|---|---|---|---|
| **Spoofing** | No server authentication | HIGH | ⚠️ NEEDED | Enforce WSS with certificate validation |
| **Disclosure** | Unencrypted WebSocket | HIGH | ⚠️ NEEDED | Use WSS instead of WS |
| **DoS** | No connection limits | MEDIUM | ⚠️ NEEDED | Implement connection limits |
| **DoS** | No rate limiting | MEDIUM | ⚠️ NEEDED | Implement message rate limiting |

**Code Review:**

```javascript
// ⚠️ VULNERABLE: Using ws:// instead of wss://
const socket = io('http://localhost:5000');

// ✓ RECOMMENDED: Use WSS with certificate validation
const socket = io('https://secure.example.com', {
  secure: true,
  rejectUnauthorized: true,  // Verify certificate
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  reconnectionAttempts: 5
});

// ⚠️ VULNERABLE: No rate limiting
socket.on('message', (msg) => {
  // Process message immediately
});

// ✓ RECOMMENDED: Implement rate limiting
const messageQueue = [];
const MAX_MESSAGES_PER_MINUTE = 60;
let messageCount = 0;
let lastReset = Date.now();

socket.on('message', (msg) => {
  if (Date.now() - lastReset > 60000) {
    messageCount = 0;
    lastReset = Date.now();
  }
  
  if (messageCount >= MAX_MESSAGES_PER_MINUTE) {
    console.warn('Rate limit exceeded');
    return;
  }
  
  messageCount++;
  processMessage(msg);
});

// ⚠️ VULNERABLE: No connection limits
// Multiple connections allowed per user

// ✓ RECOMMENDED: Implement connection limits
const MAX_CONNECTIONS_PER_USER = 5;
const userConnections = new Map();

socket.on('connect', () => {
  const userId = getCurrentUserId();
  const count = userConnections.get(userId) || 0;
  
  if (count >= MAX_CONNECTIONS_PER_USER) {
    socket.disconnect();
    return;
  }
  
  userConnections.set(userId, count + 1);
});
```

**Recommendations:**
1. Enforce WSS (WebSocket Secure) protocol
2. Implement certificate pinning for WebSocket
3. Implement connection rate limiting
4. Implement message rate limiting
5. Implement connection timeout (30 minutes)
6. Implement connection authentication

---

### 3.2 api.js (HTTP Client)

**Location:** `client/src/utils/api.js`

**Responsibilities:**
- HTTP request handling
- Authentication header injection
- Error handling

**STRIDE Threats:**

| Threat | Vulnerability | Severity | Status | Countermeasure |
|--------|---|---|---|---|
| **Spoofing** | No server authentication | HIGH | ⚠️ NEEDED | Enforce HTTPS with certificate validation |
| **Tampering** | No request signing | MEDIUM | ⚠️ NEEDED | Add HMAC signatures to requests |
| **Disclosure** | Unencrypted HTTP | HIGH | ⚠️ NEEDED | Enforce HTTPS |
| **Elevation** | No CSRF protection | MEDIUM | ⚠️ NEEDED | Add CSRF tokens |

**Code Review:**

```javascript
// ⚠️ VULNERABLE: Using http:// instead of https://
const api = axios.create({
  baseURL: 'http://localhost:5000/api'
});

// ✓ RECOMMENDED: Use HTTPS with certificate validation
const api = axios.create({
  baseURL: 'https://secure.example.com/api',
  httpsAgent: new https.Agent({
    rejectUnauthorized: true,  // Verify certificate
    ca: fs.readFileSync('ca-cert.pem')  // Certificate pinning
  })
});

// ⚠️ VULNERABLE: No CSRF token
api.post('/messages', { content: 'Hello' });

// ✓ RECOMMENDED: Add CSRF token
const csrfToken = document.querySelector('meta[name="csrf-token"]').content;
api.defaults.headers.common['X-CSRF-Token'] = csrfToken;

// ⚠️ VULNERABLE: No request signing
// Request can be modified in transit

// ✓ RECOMMENDED: Add HMAC signatures
const signature = crypto.createHmac('sha256', secret)
  .update(JSON.stringify(data))
  .digest('hex');
api.defaults.headers.common['X-Signature'] = signature;
```

**Recommendations:**
1. Enforce HTTPS with certificate pinning
2. Add CSRF token to all state-changing requests
3. Add request signing (HMAC-SHA256)
4. Implement request timeout (30 seconds)
5. Add retry logic with exponential backoff
6. Implement request/response logging

---

## 4. Data Storage Components

### 4.1 Message Model

**Location:** `server/src/models/Message.js`

**Responsibilities:**
- Message storage
- Message retrieval
- Message metadata

**STRIDE Threats:**

| Threat | Vulnerability | Severity | Status | Countermeasure |
|--------|---|---|---|---|
| **Tampering** | No message integrity verification | MEDIUM | ⚠️ NEEDED | Add checksums/signatures |
| **Repudiation** | No message receipts | MEDIUM | ⚠️ NEEDED | Implement delivery/read receipts |
| **Disclosure** | Unencrypted message content | HIGH | ⚠️ NEEDED | Encrypt messages at rest |
| **Disclosure** | Metadata leakage | MEDIUM | ⚠️ NEEDED | Encrypt metadata |

**Code Review:**

```javascript
// ⚠️ VULNERABLE: Message stored in plaintext
const messageSchema = new Schema({
  senderId: ObjectId,
  recipientId: ObjectId,
  content: String,  // Plaintext!
  createdAt: Date
});

// ✓ RECOMMENDED: Encrypt message content
const messageSchema = new Schema({
  senderId: ObjectId,
  recipientId: ObjectId,
  ciphertext: String,  // Encrypted
  iv: String,
  authTag: String,
  signature: String,
  sequenceNumber: Number,
  timestamp: Date,
  deliveryStatus: {
    sent: Boolean,
    delivered: Boolean,
    read: Boolean
  },
  createdAt: Date
});

// ⚠️ VULNERABLE: No access control
messageSchema.statics.getMessages = async function(userId) {
  return this.find({ $or: [{ senderId: userId }, { recipientId: userId }] });
};

// ✓ RECOMMENDED: Implement access control
messageSchema.statics.getMessages = async function(userId) {
  return this.find({
    $or: [
      { senderId: userId, recipientId: userId },
      { recipientId: userId, senderId: userId }
    ]
  });
};
```

**Recommendations:**
1. Encrypt message content at rest (AES-256)
2. Encrypt message metadata (timestamps, sender/recipient IDs)
3. Add message integrity verification (HMAC)
4. Implement delivery receipts
5. Implement read receipts
6. Add message retention policies
7. Implement secure message deletion

---

### 4.2 User Model

**Location:** `server/src/models/User.js`

**Responsibilities:**
- User data storage
- User profile management
- User authentication data

**STRIDE Threats:**

| Threat | Vulnerability | Severity | Status | Countermeasure |
|--------|---|---|---|---|
| **Spoofing** | Weak password hashing | HIGH | ✓ IMPLEMENTED | Using bcrypt |
| **Disclosure** | Unencrypted email | MEDIUM | ⚠️ NEEDED | Encrypt email at rest |
| **Disclosure** | Unencrypted phone | MEDIUM | ⚠️ NEEDED | Encrypt phone at rest |
| **Elevation** | No role validation | HIGH | ⚠️ NEEDED | Implement RBAC |

**Code Review:**

```javascript
// ✓ IMPLEMENTED: Password hashing with bcrypt
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// ⚠️ VULNERABLE: Email stored in plaintext
const userSchema = new Schema({
  email: String,  // Plaintext!
  phone: String,  // Plaintext!
  name: String,
  password: String,
  role: String
});

// ✓ RECOMMENDED: Encrypt sensitive fields
const userSchema = new Schema({
  email: {
    type: String,
    get: (value) => decrypt(value),
    set: (value) => encrypt(value)
  },
  phone: {
    type: String,
    get: (value) => decrypt(value),
    set: (value) => encrypt(value)
  },
  name: String,
  password: String,
  role: { type: String, enum: ['user', 'admin'] },
  mfaEnabled: Boolean,
  mfaSecret: String,
  failedLoginAttempts: { type: Number, default: 0 },
  lastFailedLogin: Date,
  lockedUntil: Date
});

// ⚠️ VULNERABLE: No role validation
if (req.user.role === 'admin') {
  // Allow admin action
}

// ✓ RECOMMENDED: Implement RBAC
const isAdmin = (user) => user.role === 'admin' && user.adminVerified === true;
if (isAdmin(req.user)) {
  // Allow admin action
}
```

**Recommendations:**
1. Encrypt email at rest
2. Encrypt phone number at rest
3. Implement MFA support (TOTP)
4. Add account lockout tracking
5. Add password expiration
6. Add password history
7. Implement RBAC with role verification
8. Add user activity tracking

---

## 5. API Components

### 5.1 messageController.js

**Location:** `server/src/controllers/messageController.js`

**Responsibilities:**
- Message sending
- Message retrieval
- Message deletion

**STRIDE Threats:**

| Threat | Vulnerability | Severity | Status | Countermeasure |
|--------|---|---|---|---|
| **Tampering** | No message validation | MEDIUM | ⚠️ NEEDED | Validate message format |
| **Disclosure** | No access control | HIGH | ⚠️ NEEDED | Verify user owns message |
| **DoS** | No rate limiting | MEDIUM | ⚠️ NEEDED | Implement rate limiting |
| **Elevation** | No authorization check | HIGH | ⚠️ NEEDED | Check user permissions |

**Code Review:**

```javascript
// ⚠️ VULNERABLE: No message validation
const sendMessage = async (req, res, next) => {
  const { recipientId, content } = req.body;
  // No validation of content
  const message = await Message.create({
    senderId: req.user._id,
    recipientId,
    content
  });
};

// ✓ RECOMMENDED: Validate message
const sendMessage = async (req, res, next) => {
  const { recipientId, ciphertext, iv, authTag } = req.body;
  
  // Validate input
  if (!recipientId || !ciphertext || !iv || !authTag) {
    return next(new ErrorResponse('Missing required fields', 400));
  }
  
  // Validate size
  if (ciphertext.length > 10000) {
    return next(new ErrorResponse('Message too large', 400));
  }
  
  // Verify recipient exists
  const recipient = await User.findById(recipientId);
  if (!recipient) {
    return next(new ErrorResponse('Recipient not found', 404));
  }
  
  const message = await Message.create({
    senderId: req.user._id,
    recipientId,
    ciphertext,
    iv,
    authTag
  });
};

// ⚠️ VULNERABLE: No access control
const getMessages = async (req, res, next) => {
  const messages = await Message.find({ recipientId: req.params.userId });
  res.json(messages);
};

// ✓ RECOMMENDED: Implement access control
const getMessages = async (req, res, next) => {
  const userId = req.params.userId;
  
  // Verify user owns messages
  if (userId !== req.user._id.toString()) {
    return next(new ErrorResponse('Unauthorized', 403));
  }
  
  const messages = await Message.find({
    $or: [
      { senderId: userId },
      { recipientId: userId }
    ]
  });
  
  res.json(messages);
};

// ⚠️ VULNERABLE: No rate limiting
// User can send unlimited messages

// ✓ RECOMMENDED: Implement rate limiting
const rateLimit = require('express-rate-limit');
const messageLimiter = rateLimit({
  windowMs: 60 * 1000,  // 1 minute
  max: 60,  // 60 messages per minute
  message: 'Too many messages, please try again later'
});

app.post('/api/messages', messageLimiter, sendMessage);
```

**Recommendations:**
1. Implement input validation (format, size, type)
2. Implement access control (verify user owns message)
3. Implement authorization checks (verify permissions)
4. Implement rate limiting (60 messages/minute)
5. Implement message size limits (10KB)
6. Add message logging and monitoring
7. Implement message retention policies

---

## 6. Middleware Components

### 6.1 Authentication Middleware

**Location:** `server/src/middleware/auth.js`

**Responsibilities:**
- JWT token verification
- User authentication
- Request authorization

**STRIDE Threats:**

| Threat | Vulnerability | Severity | Status | Countermeasure |
|--------|---|---|---|---|
| **Spoofing** | No token validation | HIGH | ✓ IMPLEMENTED | Verify JWT signature |
| **Elevation** | No permission checks | HIGH | ⚠️ NEEDED | Implement authorization |
| **Disclosure** | Token in logs | MEDIUM | ⚠️ NEEDED | Mask tokens in logs |

**Code Review:**

```javascript
// ✓ IMPLEMENTED: JWT verification
const protect = (req, res, next) => {
  let token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return next(new ErrorResponse('No token provided', 401));
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return next(new ErrorResponse('Invalid token', 401));
  }
};

// ⚠️ VULNERABLE: No authorization checks
// Any authenticated user can access any resource

// ✓ RECOMMENDED: Implement authorization
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new ErrorResponse('Unauthorized', 403));
    }
    next();
  };
};

// Usage:
app.delete('/api/users/:id', protect, authorize('admin'), deleteUser);

// ⚠️ VULNERABLE: Token logged in plaintext
logger.info('Token received', { token });

// ✓ RECOMMENDED: Mask token in logs
logger.info('Token received', { token: token.substring(0, 10) + '...' });
```

**Recommendations:**
1. Implement token expiration validation
2. Implement token revocation (blacklist)
3. Implement authorization checks (RBAC)
4. Implement permission-based access control
5. Mask tokens in logs
6. Add audit logging for auth events
7. Implement session validation

---

## Summary Table

| Component | S | T | R | I | D | E | Priority |
|-----------|---|---|---|---|---|---|----------|
| authController | ● | ○ | ○ | ○ | ○ | ● | 🔴 HIGH |
| authService | ● | ○ | ○ | ● | ○ | ○ | 🔴 HIGH |
| messageEncryption | ○ | ● | ○ | ● | ○ | ○ | 🔴 HIGH |
| keyExchange | ● | ● | ○ | ● | ● | ○ | 🔴 HIGH |
| sessionManager | ● | ● | ○ | ● | ○ | ○ | 🔴 HIGH |
| socketService | ● | ○ | ○ | ● | ● | ○ | 🔴 HIGH |
| api | ● | ○ | ○ | ● | ○ | ● | 🔴 HIGH |
| Message Model | ○ | ● | ● | ● | ○ | ○ | 🔴 HIGH |
| User Model | ● | ○ | ○ | ● | ○ | ● | 🔴 HIGH |
| messageController | ○ | ● | ○ | ● | ● | ● | 🔴 HIGH |
| auth Middleware | ● | ○ | ○ | ○ | ○ | ● | 🔴 HIGH |

**Legend:** ● = Vulnerable  ○ = Mitigated

---

**Document Version:** 1.0  
**Last Updated:** December 3, 2025  
**Next Review:** March 3, 2026
