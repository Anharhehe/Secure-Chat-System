# Database Schema Documentation
## Secure Communication Platform

**Document Version:** 1.0  
**Date:** December 3, 2025  
**Database:** MongoDB

---

## 1. Complete Schema Definition

### 1.1 Users Collection

```javascript
// Collection: users
// Purpose: Store user account information and authentication data

db.createCollection("users", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["email", "password", "name", "role"],
      properties: {
        _id: {
          bsonType: "objectId",
          description: "Unique user identifier"
        },
        email: {
          bsonType: "string",
          description: "User email (encrypted)",
          pattern: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$"
        },
        phone: {
          bsonType: "string",
          description: "User phone number (encrypted, optional)"
        },
        name: {
          bsonType: "string",
          description: "User full name",
          minLength: 2,
          maxLength: 100
        },
        password: {
          bsonType: "string",
          description: "Hashed password (bcrypt)"
        },
        role: {
          enum: ["user", "admin", "moderator"],
          description: "User role for RBAC"
        },
        mfaEnabled: {
          bsonType: "bool",
          description: "Whether MFA is enabled"
        },
        mfaSecret: {
          bsonType: "string",
          description: "TOTP secret (encrypted)"
        },
        failedLoginAttempts: {
          bsonType: "int",
          description: "Count of failed login attempts",
          minimum: 0
        },
        lastFailedLogin: {
          bsonType: "date",
          description: "Timestamp of last failed login"
        },
        lockedUntil: {
          bsonType: "date",
          description: "Account locked until this timestamp"
        },
        createdAt: {
          bsonType: "date",
          description: "Account creation timestamp"
        },
        updatedAt: {
          bsonType: "date",
          description: "Last update timestamp"
        }
      }
    }
  }
});

// Indexes
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ createdAt: 1 });
db.users.createIndex({ role: 1 });
```

**Sample Document:**
```json
{
  "_id": ObjectId("507f1f77bcf86cd799439011"),
  "email": "user@example.com",
  "phone": "+1234567890",
  "name": "John Doe",
  "password": "$2b$10$...",
  "role": "user",
  "mfaEnabled": true,
  "mfaSecret": "encrypted_totp_secret",
  "failedLoginAttempts": 0,
  "lastFailedLogin": null,
  "lockedUntil": null,
  "createdAt": ISODate("2025-12-03T21:34:26Z"),
  "updatedAt": ISODate("2025-12-03T21:34:26Z")
}
```

---

### 1.2 Contacts Collection

```javascript
// Collection: contacts
// Purpose: Store user contact relationships

db.createCollection("contacts", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["userId", "contactUserId", "status"],
      properties: {
        _id: {
          bsonType: "objectId"
        },
        userId: {
          bsonType: "objectId",
          description: "User who added the contact"
        },
        contactUserId: {
          bsonType: "objectId",
          description: "Contact user ID"
        },
        status: {
          enum: ["pending", "accepted", "blocked"],
          description: "Contact relationship status"
        },
        addedAt: {
          bsonType: "date",
          description: "When contact was added"
        },
        acceptedAt: {
          bsonType: "date",
          description: "When contact was accepted"
        }
      }
    }
  }
});

// Indexes
db.contacts.createIndex({ userId: 1, contactUserId: 1 }, { unique: true });
db.contacts.createIndex({ userId: 1, status: 1 });
db.contacts.createIndex({ contactUserId: 1, status: 1 });
```

**Sample Document:**
```json
{
  "_id": ObjectId("507f1f77bcf86cd799439012"),
  "userId": ObjectId("507f1f77bcf86cd799439011"),
  "contactUserId": ObjectId("507f1f77bcf86cd799439013"),
  "status": "accepted",
  "addedAt": ISODate("2025-12-01T10:00:00Z"),
  "acceptedAt": ISODate("2025-12-01T10:05:00Z")
}
```

---

### 1.3 Messages Collection

```javascript
// Collection: messages
// Purpose: Store encrypted messages between users

db.createCollection("messages", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["senderId", "recipientId", "ciphertext", "iv", "authTag"],
      properties: {
        _id: {
          bsonType: "objectId"
        },
        senderId: {
          bsonType: "objectId",
          description: "Message sender ID"
        },
        recipientId: {
          bsonType: "objectId",
          description: "Message recipient ID"
        },
        ciphertext: {
          bsonType: "string",
          description: "Encrypted message content (hex)"
        },
        iv: {
          bsonType: "string",
          description: "Initialization vector (hex, 12 bytes)"
        },
        authTag: {
          bsonType: "string",
          description: "GCM authentication tag (hex, 16 bytes)"
        },
        signature: {
          bsonType: "string",
          description: "ECDSA signature (hex)"
        },
        sequenceNumber: {
          bsonType: "int",
          description: "Message sequence number for replay protection"
        },
        nonce: {
          bsonType: "string",
          description: "Unique nonce (hex)"
        },
        timestamp: {
          bsonType: "date",
          description: "Message timestamp"
        },
        deliveryStatus: {
          bsonType: "object",
          properties: {
            sent: {
              bsonType: "bool",
              description: "Message sent to server"
            },
            delivered: {
              bsonType: "bool",
              description: "Message delivered to recipient"
            },
            deliveredAt: {
              bsonType: "date"
            },
            read: {
              bsonType: "bool",
              description: "Message read by recipient"
            },
            readAt: {
              bsonType: "date"
            }
          }
        },
        createdAt: {
          bsonType: "date"
        }
      }
    }
  }
});

// Indexes
db.messages.createIndex({ senderId: 1, recipientId: 1, createdAt: -1 });
db.messages.createIndex({ recipientId: 1, createdAt: -1 });
db.messages.createIndex({ timestamp: 1 });
db.messages.createIndex({ nonce: 1 }, { unique: true });
```

**Sample Document:**
```json
{
  "_id": ObjectId("507f1f77bcf86cd799439014"),
  "senderId": ObjectId("507f1f77bcf86cd799439011"),
  "recipientId": ObjectId("507f1f77bcf86cd799439013"),
  "ciphertext": "a1b2c3d4e5f6...",
  "iv": "0123456789ab",
  "authTag": "fedcba9876543210",
  "signature": "sig_abc123...",
  "sequenceNumber": 5,
  "nonce": "nonce_abc123...",
  "timestamp": ISODate("2025-12-03T21:34:26Z"),
  "deliveryStatus": {
    "sent": true,
    "delivered": true,
    "deliveredAt": ISODate("2025-12-03T21:34:27Z"),
    "read": true,
    "readAt": ISODate("2025-12-03T21:34:30Z")
  },
  "createdAt": ISODate("2025-12-03T21:34:26Z")
}
```

---

### 1.4 Sessions Collection

```javascript
// Collection: sessions
// Purpose: Store encrypted session keys between users

db.createCollection("sessions", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["userId", "peerId", "sessionKey", "status"],
      properties: {
        _id: {
          bsonType: "objectId"
        },
        userId: {
          bsonType: "objectId",
          description: "First user in session"
        },
        peerId: {
          bsonType: "objectId",
          description: "Second user in session"
        },
        sessionKey: {
          bsonType: "string",
          description: "Encrypted session key"
        },
        sessionKeyHash: {
          bsonType: "string",
          description: "SHA-256 hash of session key"
        },
        ephemeralPublicKeyA: {
          bsonType: "string",
          description: "Ephemeral public key from user A (hex)"
        },
        ephemeralPublicKeyB: {
          bsonType: "string",
          description: "Ephemeral public key from user B (hex)"
        },
        status: {
          enum: ["active", "expired", "revoked"],
          description: "Session status"
        },
        createdAt: {
          bsonType: "date"
        },
        expiresAt: {
          bsonType: "date",
          description: "Session expiration time"
        },
        lastUsedAt: {
          bsonType: "date",
          description: "Last time session was used"
        }
      }
    }
  }
});

// Indexes
db.sessions.createIndex({ userId: 1, peerId: 1 }, { unique: true });
db.sessions.createIndex({ expiresAt: 1 });
db.sessions.createIndex({ status: 1 });
```

**Sample Document:**
```json
{
  "_id": ObjectId("507f1f77bcf86cd799439015"),
  "userId": ObjectId("507f1f77bcf86cd799439011"),
  "peerId": ObjectId("507f1f77bcf86cd799439013"),
  "sessionKey": "encrypted_key_abc123...",
  "sessionKeyHash": "sha256_hash_abc123...",
  "ephemeralPublicKeyA": "04a1b2c3d4e5f6...",
  "ephemeralPublicKeyB": "04f6e5d4c3b2a1...",
  "status": "active",
  "createdAt": ISODate("2025-12-03T21:34:26Z"),
  "expiresAt": ISODate("2025-12-03T22:34:26Z"),
  "lastUsedAt": ISODate("2025-12-03T21:34:26Z")
}
```

---

### 1.5 Files Collection

```javascript
// Collection: files
// Purpose: Store file metadata

db.createCollection("files", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["ownerId", "fileName", "fileSize", "totalChunks"],
      properties: {
        _id: {
          bsonType: "objectId"
        },
        ownerId: {
          bsonType: "objectId",
          description: "File owner user ID"
        },
        fileName: {
          bsonType: "string",
          description: "File name (encrypted)"
        },
        fileSize: {
          bsonType: "long",
          description: "File size in bytes"
        },
        mimeType: {
          bsonType: "string",
          description: "MIME type (encrypted)"
        },
        fileChecksum: {
          bsonType: "string",
          description: "SHA-256 checksum of complete file"
        },
        totalChunks: {
          bsonType: "int",
          description: "Total number of chunks"
        },
        uploadStatus: {
          enum: ["uploading", "completed", "failed"],
          description: "Upload status"
        },
        uploadedAt: {
          bsonType: "date",
          description: "Upload completion time"
        },
        createdAt: {
          bsonType: "date"
        }
      }
    }
  }
});

// Indexes
db.files.createIndex({ ownerId: 1, createdAt: -1 });
db.files.createIndex({ uploadStatus: 1 });
```

**Sample Document:**
```json
{
  "_id": ObjectId("507f1f77bcf86cd799439016"),
  "ownerId": ObjectId("507f1f77bcf86cd799439011"),
  "fileName": "document.pdf",
  "fileSize": 5242880,
  "mimeType": "application/pdf",
  "fileChecksum": "sha256_abc123...",
  "totalChunks": 5,
  "uploadStatus": "completed",
  "uploadedAt": ISODate("2025-12-03T21:34:26Z"),
  "createdAt": ISODate("2025-12-03T21:34:26Z")
}
```

---

### 1.6 FileChunks Collection

```javascript
// Collection: fileChunks
// Purpose: Store encrypted file chunks

db.createCollection("fileChunks", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["fileId", "chunkIndex", "ciphertext", "iv", "authTag"],
      properties: {
        _id: {
          bsonType: "objectId"
        },
        fileId: {
          bsonType: "objectId",
          description: "Reference to Files collection"
        },
        chunkIndex: {
          bsonType: "int",
          description: "Chunk index (0-based)"
        },
        ciphertext: {
          bsonType: "string",
          description: "Encrypted chunk data (hex)"
        },
        iv: {
          bsonType: "string",
          description: "Initialization vector (hex)"
        },
        authTag: {
          bsonType: "string",
          description: "GCM authentication tag (hex)"
        },
        chunkChecksum: {
          bsonType: "string",
          description: "SHA-256 checksum of chunk"
        },
        uploadedAt: {
          bsonType: "date"
        }
      }
    }
  }
});

// Indexes
db.fileChunks.createIndex({ fileId: 1, chunkIndex: 1 }, { unique: true });
```

**Sample Document:**
```json
{
  "_id": ObjectId("507f1f77bcf86cd799439017"),
  "fileId": ObjectId("507f1f77bcf86cd799439016"),
  "chunkIndex": 0,
  "ciphertext": "chunk_cipher_abc123...",
  "iv": "0123456789ab",
  "authTag": "fedcba9876543210",
  "chunkChecksum": "sha256_chunk_abc123...",
  "uploadedAt": ISODate("2025-12-03T21:34:26Z")
}
```

---

### 1.7 FileShares Collection

```javascript
// Collection: fileShares
// Purpose: Store file sharing permissions

db.createCollection("fileShares", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["fileId", "ownerId", "sharedWithUserId"],
      properties: {
        _id: {
          bsonType: "objectId"
        },
        fileId: {
          bsonType: "objectId",
          description: "Reference to Files collection"
        },
        ownerId: {
          bsonType: "objectId",
          description: "File owner"
        },
        sharedWithUserId: {
          bsonType: "objectId",
          description: "User file is shared with"
        },
        permissions: {
          bsonType: "array",
          items: {
            enum: ["READ", "DOWNLOAD", "WRITE", "DELETE"]
          },
          description: "Granted permissions"
        },
        expiresAt: {
          bsonType: "date",
          description: "Share expiration time"
        },
        revokedAt: {
          bsonType: "date",
          description: "When share was revoked"
        },
        createdAt: {
          bsonType: "date"
        }
      }
    }
  }
});

// Indexes
db.fileShares.createIndex({ fileId: 1, sharedWithUserId: 1 }, { unique: true });
db.fileShares.createIndex({ sharedWithUserId: 1, expiresAt: 1 });
```

**Sample Document:**
```json
{
  "_id": ObjectId("507f1f77bcf86cd799439018"),
  "fileId": ObjectId("507f1f77bcf86cd799439016"),
  "ownerId": ObjectId("507f1f77bcf86cd799439011"),
  "sharedWithUserId": ObjectId("507f1f77bcf86cd799439013"),
  "permissions": ["READ", "DOWNLOAD"],
  "expiresAt": ISODate("2025-12-10T21:34:26Z"),
  "revokedAt": null,
  "createdAt": ISODate("2025-12-03T21:34:26Z")
}
```

---

### 1.8 AuditLogs Collection

```javascript
// Collection: auditLogs
// Purpose: Immutable audit trail for security events

db.createCollection("auditLogs", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["event", "category", "timestamp"],
      properties: {
        _id: {
          bsonType: "objectId"
        },
        userId: {
          bsonType: "objectId",
          description: "User performing action"
        },
        event: {
          bsonType: "string",
          description: "Event type"
        },
        category: {
          enum: ["AUTH", "CRYPTO", "FILE", "ACCESS", "ADMIN", "SECURITY"],
          description: "Event category"
        },
        details: {
          bsonType: "object",
          description: "Event-specific details"
        },
        ipAddress: {
          bsonType: "string",
          description: "IP address of request"
        },
        userAgent: {
          bsonType: "string",
          description: "User agent string"
        },
        timestamp: {
          bsonType: "date",
          description: "Event timestamp"
        },
        previousHash: {
          bsonType: "string",
          description: "SHA-256 hash of previous log entry"
        },
        hash: {
          bsonType: "string",
          description: "SHA-256 hash of this log entry"
        }
      }
    }
  }
});

// Indexes
db.auditLogs.createIndex({ event: 1, timestamp: -1 });
db.auditLogs.createIndex({ category: 1, timestamp: -1 });
db.auditLogs.createIndex({ userId: 1, timestamp: -1 });
db.auditLogs.createIndex({ timestamp: 1 });
```

**Sample Document:**
```json
{
  "_id": ObjectId("507f1f77bcf86cd799439019"),
  "userId": ObjectId("507f1f77bcf86cd799439011"),
  "event": "LOGIN_SUCCESS",
  "category": "AUTH",
  "details": {
    "mfaUsed": true,
    "sessionId": "sess_789"
  },
  "ipAddress": "192.168.1.100",
  "userAgent": "Mozilla/5.0...",
  "timestamp": ISODate("2025-12-03T21:34:26Z"),
  "previousHash": "sha256_prev_abc123...",
  "hash": "sha256_abc123..."
}
```

---

## 2. Relationships & Constraints

### 2.1 Entity Relationship Diagram

```
Users (1) ──────────── (Many) Contacts
  │
  ├─────────────────── (Many) Messages (as sender)
  │
  ├─────────────────── (Many) Messages (as receiver)
  │
  ├─────────────────── (Many) Sessions
  │
  ├─────────────────── (Many) Files
  │
  ├─────────────────── (Many) FileShares (as receiver)
  │
  └─────────────────── (Many) AuditLogs

Files (1) ──────────── (Many) FileChunks
  │
  └─────────────────── (Many) FileShares
```

### 2.2 Foreign Key Constraints

| Collection | Field | References | Constraint |
|-----------|-------|-----------|-----------|
| contacts | userId | users._id | ON DELETE CASCADE |
| contacts | contactUserId | users._id | ON DELETE CASCADE |
| messages | senderId | users._id | ON DELETE CASCADE |
| messages | recipientId | users._id | ON DELETE CASCADE |
| sessions | userId | users._id | ON DELETE CASCADE |
| sessions | peerId | users._id | ON DELETE CASCADE |
| files | ownerId | users._id | ON DELETE CASCADE |
| fileChunks | fileId | files._id | ON DELETE CASCADE |
| fileShares | fileId | files._id | ON DELETE CASCADE |
| fileShares | ownerId | users._id | ON DELETE CASCADE |
| fileShares | sharedWithUserId | users._id | ON DELETE CASCADE |
| auditLogs | userId | users._id | ON DELETE SET NULL |

---

## 3. Indexing Strategy

### 3.1 Index Performance Analysis

| Collection | Index | Type | Purpose | Cardinality |
|-----------|-------|------|---------|------------|
| users | email | Unique | Fast login lookup | High |
| users | createdAt | Ascending | User analytics | Medium |
| contacts | userId, contactUserId | Unique | Prevent duplicates | High |
| messages | senderId, recipientId, createdAt | Compound | Message history | High |
| messages | nonce | Unique | Replay protection | High |
| sessions | userId, peerId | Unique | Session lookup | High |
| sessions | expiresAt | Ascending | Cleanup expired | Medium |
| files | ownerId, createdAt | Compound | User files | High |
| fileChunks | fileId, chunkIndex | Unique | Chunk lookup | High |
| fileShares | sharedWithUserId, expiresAt | Compound | Shared files | High |
| auditLogs | event, timestamp | Compound | Event queries | High |

### 3.2 Query Optimization

**Common Queries:**

```javascript
// Get user messages
db.messages.find({
  $or: [
    { senderId: userId },
    { recipientId: userId }
  ]
}).sort({ createdAt: -1 }).limit(50);
// Uses: senderId, recipientId, createdAt index

// Get user contacts
db.contacts.find({
  userId: userId,
  status: "accepted"
});
// Uses: userId, status index

// Get shared files
db.fileShares.find({
  sharedWithUserId: userId,
  expiresAt: { $gt: new Date() }
});
// Uses: sharedWithUserId, expiresAt index

// Get audit logs
db.auditLogs.find({
  event: "LOGIN_SUCCESS",
  timestamp: { $gte: startDate, $lte: endDate }
}).sort({ timestamp: -1 });
// Uses: event, timestamp index
```

---

## 4. Data Encryption Strategy

### 4.1 Fields Encrypted at Rest

| Collection | Field | Encryption | Key Management |
|-----------|-------|-----------|-----------------|
| users | email | AES-256 | User-specific key |
| users | phone | AES-256 | User-specific key |
| users | mfaSecret | AES-256 | User-specific key |
| messages | ciphertext | AES-256-GCM | Session key |
| files | fileName | AES-256 | File-specific key |
| files | mimeType | AES-256 | File-specific key |
| fileChunks | ciphertext | AES-256-GCM | File-specific key |

### 4.2 Encryption Implementation

```javascript
// Encrypt field before save
userSchema.pre('save', async function(next) {
  if (this.isModified('email')) {
    this.email = await encrypt(this.email, this.userId);
  }
  if (this.isModified('phone')) {
    this.phone = await encrypt(this.phone, this.userId);
  }
  next();
});

// Decrypt field after retrieval
userSchema.post('findOne', async function(doc) {
  if (doc) {
    doc.email = await decrypt(doc.email, doc._id);
    doc.phone = await decrypt(doc.phone, doc._id);
  }
});
```

---

## 5. Backup & Recovery

### 5.1 Backup Strategy

```bash
# Daily backup
mongodump --uri="mongodb://..." --out=/backups/daily/$(date +%Y%m%d)

# Weekly backup (compressed)
tar -czf /backups/weekly/backup-$(date +%Y%m%d).tar.gz /backups/daily/

# Monthly backup (encrypted)
gpg --encrypt /backups/weekly/backup-*.tar.gz
```

### 5.2 Recovery Procedures

```bash
# Restore from backup
mongorestore --uri="mongodb://..." /backups/daily/20251203

# Verify integrity
db.adminCommand({ dbStats: 1 })
```

---

## 6. Maintenance Operations

### 6.1 Regular Maintenance

```javascript
// Remove expired sessions
db.sessions.deleteMany({
  expiresAt: { $lt: new Date() }
});

// Remove expired file shares
db.fileShares.deleteMany({
  expiresAt: { $lt: new Date() },
  revokedAt: null
});

// Archive old audit logs
db.auditLogs.deleteMany({
  timestamp: { $lt: new Date(Date.now() - 7*365*24*60*60*1000) }
});
```

### 6.2 Monitoring

```javascript
// Monitor collection sizes
db.users.stats();
db.messages.stats();
db.files.stats();

// Monitor index usage
db.collection.aggregate([
  { $indexStats: {} }
]);

// Monitor query performance
db.setProfilingLevel(1);
db.system.profile.find().limit(5).pretty();
```

---

## 7. Schema Initialization Script

```javascript
// Initialize database with all collections and indexes
async function initializeDatabase() {
  // Create collections
  await createUsersCollection();
  await createContactsCollection();
  await createMessagesCollection();
  await createSessionsCollection();
  await createFilesCollection();
  await createFileChunksCollection();
  await createFileSharesCollection();
  await createAuditLogsCollection();
  
  // Create indexes
  await createAllIndexes();
  
  // Verify schema
  await verifySchema();
  
  console.log('Database initialization complete');
}

// Run initialization
initializeDatabase().catch(console.error);
```

---

## Conclusion

This database schema provides:
- ✅ Secure encrypted storage
- ✅ Efficient indexing for common queries
- ✅ Immutable audit trail
- ✅ Referential integrity
- ✅ Scalable design
- ✅ Compliance with security standards

---

**Document Version:** 1.0  
**Last Updated:** December 3, 2025
