# Logger Implementation Guide
## Secure Communication Platform

**Document Version:** 1.0  
**Date:** December 3, 2025

---

## 1. Logger Architecture

### 1.1 Winston Logger Setup

```javascript
// server/src/utils/logger.js

const winston = require('winston');
const path = require('path');
const fs = require('fs');

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Custom format for logs
const customFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    return JSON.stringify({
      timestamp,
      level: level.toUpperCase(),
      message,
      ...meta
    });
  })
);

// Create logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: customFormat,
  defaultMeta: { service: 'secure-comm' },
  transports: [
    // File transport for all logs
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      maxsize: 10485760, // 10MB
      maxFiles: 5,
      tailable: true
    }),
    
    // File transport for errors only
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      maxsize: 10485760,
      maxFiles: 5,
      tailable: true
    }),
    
    // File transport for security events
    new winston.transports.File({
      filename: path.join(logsDir, 'security.log'),
      level: 'warn',
      maxsize: 10485760,
      maxFiles: 10,
      tailable: true
    }),
    
    // Console transport for development
    ...(process.env.NODE_ENV !== 'production' ? [
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          winston.format.simple()
        )
      })
    ] : [])
  ]
});

module.exports = logger;
```

---

## 2. Security Event Logging

### 2.1 Authentication Logging

```javascript
// server/src/controllers/authController.js

const logger = require('../utils/logger');

// Login attempt
const login = async (req, res, next) => {
  const { email, password } = req.body;
  const ipAddress = req.ip;
  const userAgent = req.headers['user-agent'];
  
  try {
    // Find user
    const user = await User.findOne({ email });
    
    if (!user) {
      // Log failed login
      logger.warn('LOGIN_FAILED', {
        category: 'AUTH',
        event: 'LOGIN_FAILED',
        email,
        ipAddress,
        userAgent,
        failureReason: 'USER_NOT_FOUND',
        timestamp: new Date().toISOString()
      });
      
      return next(new ErrorResponse('Invalid credentials', 401));
    }
    
    // Check password
    const isPasswordValid = await user.matchPassword(password);
    
    if (!isPasswordValid) {
      // Increment failed attempts
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      user.lastFailedLogin = new Date();
      
      // Lock account after 5 attempts
      if (user.failedLoginAttempts >= 5) {
        user.lockedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
        await user.save();
        
        logger.warn('ACCOUNT_LOCKED', {
          category: 'AUTH',
          event: 'ACCOUNT_LOCKED',
          email,
          ipAddress,
          failedAttempts: user.failedLoginAttempts,
          lockoutDuration: 900,
          lockoutUntil: user.lockedUntil.toISOString(),
          timestamp: new Date().toISOString()
        });
        
        return next(new ErrorResponse('Account locked. Try again in 15 minutes', 429));
      }
      
      await user.save();
      
      logger.warn('LOGIN_FAILED', {
        category: 'AUTH',
        event: 'LOGIN_FAILED',
        email,
        ipAddress,
        userAgent,
        failureReason: 'INVALID_PASSWORD',
        attemptNumber: user.failedLoginAttempts,
        timestamp: new Date().toISOString()
      });
      
      return next(new ErrorResponse('Invalid credentials', 401));
    }
    
    // Check if account is locked
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      logger.warn('LOGIN_FAILED', {
        category: 'AUTH',
        event: 'LOGIN_FAILED',
        email,
        ipAddress,
        userAgent,
        failureReason: 'ACCOUNT_LOCKED',
        lockedUntil: user.lockedUntil.toISOString(),
        timestamp: new Date().toISOString()
      });
      
      return next(new ErrorResponse('Account is locked', 429));
    }
    
    // Reset failed attempts on successful login
    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    await user.save();
    
    // Generate JWT token
    const token = user.getSignedJwtToken();
    const sessionId = generateSessionId();
    
    // Log successful login
    logger.info('LOGIN_SUCCESS', {
      category: 'AUTH',
      event: 'LOGIN_SUCCESS',
      userId: user._id,
      email: user.email,
      ipAddress,
      userAgent,
      deviceFingerprint: generateDeviceFingerprint(req),
      mfaUsed: user.mfaEnabled,
      sessionId,
      timestamp: new Date().toISOString()
    });
    
    // Send response
    res.status(200).json({
      success: true,
      token,
      sessionId
    });
    
  } catch (error) {
    logger.error('LOGIN_ERROR', {
      category: 'AUTH',
      event: 'LOGIN_ERROR',
      email,
      ipAddress,
      errorMessage: error.message,
      errorStack: error.stack,
      timestamp: new Date().toISOString()
    });
    
    next(error);
  }
};

module.exports = { login };
```

### 2.2 Key Exchange Logging

```javascript
// server/src/controllers/keyExchangeController.js

const logger = require('../utils/logger');

// Initiate key exchange
const initiateKeyExchange = async (req, res, next) => {
  const { recipientId, ephemeralPublicKey } = req.body;
  const initiatorId = req.user._id;
  
  try {
    const keyExchangeId = generateKeyExchangeId();
    
    logger.info('KEY_EXCHANGE_INITIATED', {
      category: 'CRYPTO',
      event: 'KEY_EXCHANGE_INITIATED',
      initiatorId,
      recipientId,
      keyExchangeId,
      algorithm: 'ECDH_P256',
      ephemeralPublicKeyHash: hashPublicKey(ephemeralPublicKey),
      timestamp: new Date().toISOString()
    });
    
    // Store key exchange state
    const keyExchange = new KeyExchange({
      initiatorId,
      recipientId,
      keyExchangeId,
      initiatorPublicKey: ephemeralPublicKey,
      status: 'INITIATED'
    });
    
    await keyExchange.save();
    
    res.status(200).json({
      success: true,
      keyExchangeId
    });
    
  } catch (error) {
    logger.error('KEY_EXCHANGE_ERROR', {
      category: 'CRYPTO',
      event: 'KEY_EXCHANGE_ERROR',
      initiatorId,
      recipientId,
      errorMessage: error.message,
      timestamp: new Date().toISOString()
    });
    
    next(error);
  }
};

// Confirm key exchange
const confirmKeyExchange = async (req, res, next) => {
  const { keyExchangeId, sharedSecretHash } = req.body;
  const userId = req.user._id;
  
  try {
    const keyExchange = await KeyExchange.findOne({ keyExchangeId });
    
    if (!keyExchange) {
      logger.warn('KEY_EXCHANGE_FAILED', {
        category: 'CRYPTO',
        event: 'KEY_EXCHANGE_FAILED',
        userId,
        keyExchangeId,
        failureReason: 'KEY_EXCHANGE_NOT_FOUND',
        timestamp: new Date().toISOString()
      });
      
      return next(new ErrorResponse('Key exchange not found', 404));
    }
    
    // Verify signature
    const isSignatureValid = verifySignature(
      keyExchange.initiatorPublicKey,
      keyExchange.respondentSignature,
      sharedSecretHash
    );
    
    if (!isSignatureValid) {
      logger.warn('KEY_EXCHANGE_FAILED', {
        category: 'CRYPTO',
        event: 'KEY_EXCHANGE_FAILED',
        userId,
        keyExchangeId,
        failureReason: 'SIGNATURE_VERIFICATION_FAILED',
        timestamp: new Date().toISOString()
      });
      
      return next(new ErrorResponse('Signature verification failed', 401));
    }
    
    // Mark as confirmed
    keyExchange.status = 'CONFIRMED';
    keyExchange.confirmedAt = new Date();
    await keyExchange.save();
    
    logger.info('KEY_EXCHANGE_CONFIRMED', {
      category: 'CRYPTO',
      event: 'KEY_EXCHANGE_CONFIRMED',
      userId,
      peerId: keyExchange.initiatorId === userId ? keyExchange.recipientId : keyExchange.initiatorId,
      keyExchangeId,
      sessionKeyDerived: true,
      keyDerivationAlgorithm: 'HKDF_SHA256',
      sharedSecretHash,
      duration: Date.now() - keyExchange.createdAt.getTime(),
      timestamp: new Date().toISOString()
    });
    
    res.status(200).json({
      success: true,
      message: 'Key exchange confirmed'
    });
    
  } catch (error) {
    logger.error('KEY_EXCHANGE_ERROR', {
      category: 'CRYPTO',
      event: 'KEY_EXCHANGE_ERROR',
      userId,
      keyExchangeId,
      errorMessage: error.message,
      timestamp: new Date().toISOString()
    });
    
    next(error);
  }
};

module.exports = { initiateKeyExchange, confirmKeyExchange };
```

### 2.3 Message Encryption Logging

```javascript
// client/src/crypto/messageEncryption.js

const logger = require('../utils/logger');

// Encrypt message
const encryptMessage = (plaintext, key, iv) => {
  const startTime = Date.now();
  
  try {
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const ciphertext = cipher.update(plaintext, 'utf8', 'hex') + cipher.final('hex');
    const authTag = cipher.getAuthTag();
    
    const encryptionTime = Date.now() - startTime;
    
    logger.debug('MESSAGE_ENCRYPTED', {
      category: 'CRYPTO',
      event: 'MESSAGE_ENCRYPTED',
      algorithm: 'AES_256_GCM',
      ivLength: iv.length,
      authTagLength: authTag.length,
      ciphertextLength: ciphertext.length,
      encryptionTime,
      timestamp: new Date().toISOString()
    });
    
    return { ciphertext, authTag, iv };
    
  } catch (error) {
    logger.error('MESSAGE_ENCRYPTION_ERROR', {
      category: 'CRYPTO',
      event: 'MESSAGE_ENCRYPTION_ERROR',
      errorMessage: error.message,
      timestamp: new Date().toISOString()
    });
    
    throw error;
  }
};

// Decrypt message
const decryptMessage = (ciphertext, key, iv, authTag) => {
  const startTime = Date.now();
  
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    
    const plaintext = decipher.update(ciphertext, 'hex', 'utf8') + decipher.final('utf8');
    
    const decryptionTime = Date.now() - startTime;
    
    logger.debug('MESSAGE_DECRYPTED', {
      category: 'CRYPTO',
      event: 'MESSAGE_DECRYPTED',
      algorithm: 'AES_256_GCM',
      authTagVerified: true,
      decryptionTime,
      timestamp: new Date().toISOString()
    });
    
    return plaintext;
    
  } catch (error) {
    logger.warn('MESSAGE_AUTH_FAILED', {
      category: 'CRYPTO',
      event: 'MESSAGE_AUTH_FAILED',
      algorithm: 'AES_256_GCM',
      failureReason: 'AUTH_TAG_MISMATCH',
      errorMessage: error.message,
      timestamp: new Date().toISOString()
    });
    
    throw error;
  }
};

module.exports = { encryptMessage, decryptMessage };
```

### 2.4 Replay Attack Detection Logging

```javascript
// server/src/utils/replayProtection.js

const logger = require('./logger');

class ReplayProtection {
  constructor() {
    this.nonces = new Map();
    this.sequences = new Map();
  }
  
  // Check for replay attacks
  checkReplay(userId, peerId, nonce, sequenceNumber, timestamp) {
    const key = `${userId}_${peerId}`;
    
    // Check nonce
    if (this.nonces.has(nonce)) {
      const previousTime = this.nonces.get(nonce);
      
      logger.warn('REPLAY_ATTACK_DETECTED', {
        category: 'SECURITY',
        event: 'REPLAY_ATTACK_DETECTED',
        userId,
        peerId,
        nonce,
        nonceUsedAt: previousTime,
        currentTime: new Date().toISOString(),
        timeDifference: Date.now() - previousTime,
        action: 'MESSAGE_REJECTED',
        timestamp: new Date().toISOString()
      });
      
      return {
        isReplay: true,
        reason: 'NONCE_REUSE'
      };
    }
    
    // Check sequence number
    const previousSequence = this.sequences.get(key) || 0;
    if (sequenceNumber <= previousSequence) {
      logger.warn('REPLAY_ATTACK_DETECTED', {
        category: 'SECURITY',
        event: 'REPLAY_ATTACK_DETECTED',
        userId,
        peerId,
        sequenceNumber,
        previousSequenceNumber: previousSequence,
        action: 'MESSAGE_REJECTED',
        timestamp: new Date().toISOString()
      });
      
      return {
        isReplay: true,
        reason: 'SEQUENCE_NUMBER_VIOLATION'
      };
    }
    
    // Check timestamp freshness
    const timeDifference = Math.abs(Date.now() - timestamp);
    if (timeDifference > 5 * 60 * 1000) { // 5 minutes
      logger.warn('TIMESTAMP_FRESHNESS_FAILED', {
        category: 'SECURITY',
        event: 'TIMESTAMP_FRESHNESS_FAILED',
        userId,
        peerId,
        messageTimestamp: new Date(timestamp).toISOString(),
        currentTime: new Date().toISOString(),
        timeDifference,
        maxAllowedDifference: 300000,
        action: 'MESSAGE_REJECTED',
        timestamp: new Date().toISOString()
      });
      
      return {
        isReplay: true,
        reason: 'TIMESTAMP_OUT_OF_RANGE'
      };
    }
    
    // Store nonce and sequence
    this.nonces.set(nonce, Date.now());
    this.sequences.set(key, sequenceNumber);
    
    logger.debug('REPLAY_CHECK_PASSED', {
      category: 'SECURITY',
      event: 'REPLAY_CHECK_PASSED',
      userId,
      peerId,
      sequenceNumber,
      timestamp: new Date().toISOString()
    });
    
    return {
      isReplay: false,
      reason: 'OK'
    };
  }
}

module.exports = new ReplayProtection();
```

---

## 3. Log Rotation & Archival

```javascript
// server/src/utils/logRotation.js

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const logger = require('./logger');

class LogRotation {
  constructor() {
    this.logsDir = path.join(__dirname, '../../logs');
    this.archiveDir = path.join(__dirname, '../../logs/archive');
    
    // Create archive directory if it doesn't exist
    if (!fs.existsSync(this.archiveDir)) {
      fs.mkdirSync(this.archiveDir, { recursive: true });
    }
  }
  
  // Rotate logs daily
  rotateLogs() {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    
    const files = [
      'combined.log',
      'error.log',
      'security.log'
    ];
    
    files.forEach(file => {
      const filePath = path.join(this.logsDir, file);
      const archivePath = path.join(this.archiveDir, `${file}.${today}.gz`);
      
      if (fs.existsSync(filePath)) {
        // Compress and archive
        const gzip = zlib.createGzip();
        const source = fs.createReadStream(filePath);
        const destination = fs.createWriteStream(archivePath);
        
        source.pipe(gzip).pipe(destination);
        
        destination.on('finish', () => {
          // Clear original file
          fs.truncateSync(filePath);
          
          logger.info('LOG_ROTATED', {
            category: 'SYSTEM',
            event: 'LOG_ROTATED',
            file,
            archivePath,
            timestamp: new Date().toISOString()
          });
        });
      }
    });
  }
  
  // Clean up old archives (older than 90 days)
  cleanupOldLogs() {
    const ninetyDaysAgo = Date.now() - (90 * 24 * 60 * 60 * 1000);
    
    fs.readdirSync(this.archiveDir).forEach(file => {
      const filePath = path.join(this.archiveDir, file);
      const stats = fs.statSync(filePath);
      
      if (stats.mtime.getTime() < ninetyDaysAgo) {
        fs.unlinkSync(filePath);
        
        logger.info('LOG_DELETED', {
          category: 'SYSTEM',
          event: 'LOG_DELETED',
          file,
          timestamp: new Date().toISOString()
        });
      }
    });
  }
}

// Schedule log rotation (daily at midnight)
const logRotation = new LogRotation();
setInterval(() => {
  logRotation.rotateLogs();
  logRotation.cleanupOldLogs();
}, 24 * 60 * 60 * 1000);

module.exports = logRotation;
```

---

## 4. Log Query & Analysis

```javascript
// server/src/utils/logAnalysis.js

const fs = require('fs');
const path = require('path');
const logger = require('./logger');

class LogAnalysis {
  // Query logs by event type
  queryByEvent(eventType, limit = 100) {
    const logsFile = path.join(__dirname, '../../logs/combined.log');
    const logs = fs.readFileSync(logsFile, 'utf8')
      .split('\n')
      .filter(line => line.trim())
      .map(line => JSON.parse(line))
      .filter(log => log.event === eventType)
      .slice(-limit);
    
    return logs;
  }
  
  // Query logs by user
  queryByUser(userId, limit = 100) {
    const logsFile = path.join(__dirname, '../../logs/combined.log');
    const logs = fs.readFileSync(logsFile, 'utf8')
      .split('\n')
      .filter(line => line.trim())
      .map(line => JSON.parse(line))
      .filter(log => log.userId === userId || log.email === userId)
      .slice(-limit);
    
    return logs;
  }
  
  // Query logs by date range
  queryByDateRange(startDate, endDate, limit = 100) {
    const logsFile = path.join(__dirname, '../../logs/combined.log');
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    
    const logs = fs.readFileSync(logsFile, 'utf8')
      .split('\n')
      .filter(line => line.trim())
      .map(line => JSON.parse(line))
      .filter(log => {
        const logTime = new Date(log.timestamp).getTime();
        return logTime >= start && logTime <= end;
      })
      .slice(-limit);
    
    return logs;
  }
  
  // Detect suspicious patterns
  detectSuspiciousPatterns() {
    const logsFile = path.join(__dirname, '../../logs/combined.log');
    const logs = fs.readFileSync(logsFile, 'utf8')
      .split('\n')
      .filter(line => line.trim())
      .map(line => JSON.parse(line));
    
    const patterns = [];
    
    // Detect brute force attacks
    const failedLogins = logs.filter(l => l.event === 'LOGIN_FAILED');
    const groupedByIp = {};
    
    failedLogins.forEach(log => {
      const ip = log.ipAddress;
      groupedByIp[ip] = (groupedByIp[ip] || 0) + 1;
    });
    
    Object.entries(groupedByIp).forEach(([ip, count]) => {
      if (count >= 5) {
        patterns.push({
          type: 'BRUTE_FORCE_ATTACK',
          ip,
          attempts: count,
          severity: 'CRITICAL'
        });
      }
    });
    
    return patterns;
  }
}

module.exports = new LogAnalysis();
```

---

## 5. Middleware for Request Logging

```javascript
// server/src/middleware/requestLogger.js

const logger = require('../utils/logger');

const requestLogger = (req, res, next) => {
  const startTime = Date.now();
  
  // Log request
  logger.debug('REQUEST_RECEIVED', {
    category: 'HTTP',
    method: req.method,
    path: req.path,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
    timestamp: new Date().toISOString()
  });
  
  // Capture response
  const originalSend = res.send;
  res.send = function(data) {
    const duration = Date.now() - startTime;
    
    // Log response
    logger.debug('RESPONSE_SENT', {
      category: 'HTTP',
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration,
      timestamp: new Date().toISOString()
    });
    
    return originalSend.call(this, data);
  };
  
  next();
};

module.exports = requestLogger;
```

---

## 6. Usage Examples

### 6.1 In Controllers

```javascript
// Log authentication event
logger.info('LOGIN_SUCCESS', {
  category: 'AUTH',
  event: 'LOGIN_SUCCESS',
  userId: user._id,
  email: user.email,
  ipAddress: req.ip,
  timestamp: new Date().toISOString()
});

// Log security event
logger.warn('UNAUTHORIZED_ACCESS_ATTEMPT', {
  category: 'ACCESS',
  event: 'UNAUTHORIZED_ACCESS_ATTEMPT',
  userId: req.user._id,
  resourceId: req.params.id,
  ipAddress: req.ip,
  timestamp: new Date().toISOString()
});

// Log error
logger.error('DATABASE_ERROR', {
  category: 'ERROR',
  event: 'DATABASE_ERROR',
  errorMessage: error.message,
  errorStack: error.stack,
  timestamp: new Date().toISOString()
});
```

### 6.2 In Crypto Operations

```javascript
// Log key exchange
logger.info('KEY_EXCHANGE_CONFIRMED', {
  category: 'CRYPTO',
  event: 'KEY_EXCHANGE_CONFIRMED',
  userId: user._id,
  peerId: peer._id,
  keyExchangeId,
  duration: Date.now() - startTime,
  timestamp: new Date().toISOString()
});

// Log encryption
logger.debug('MESSAGE_ENCRYPTED', {
  category: 'CRYPTO',
  event: 'MESSAGE_ENCRYPTED',
  algorithm: 'AES_256_GCM',
  encryptionTime: Date.now() - startTime,
  timestamp: new Date().toISOString()
});
```

---

## Conclusion

This logging implementation provides:
- ✓ Comprehensive security event logging
- ✓ Structured JSON log format
- ✓ Automatic log rotation and archival
- ✓ Log analysis and pattern detection
- ✓ Audit trail maintenance
- ✓ Compliance with security standards

---

**Document Version:** 1.0  
**Last Updated:** December 3, 2025
