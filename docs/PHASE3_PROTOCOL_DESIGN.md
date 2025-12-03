# Phase 3: Custom Key Exchange Protocol & Encryption Engine

## Protocol Overview

### Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    SECURE COMMUNICATION FLOW                     │
└─────────────────────────────────────────────────────────────────┘

USER A (Client)                SERVER                    USER B (Client)
    │                            │                            │
    │  1. Initiate Key Exchange  │                            │
    ├───────────────────────────>│                            │
    │     (ephemeral pubkey)      │                            │
    │                            │  2. Forward to User B      │
    │                            ├───────────────────────────>│
    │                            │                            │
    │                            │  3. User B Response        │
    │                            │  (ephemeral pubkey + sig)  │
    │                            │<───────────────────────────┤
    │  4. Receive Response        │                            │
    │<───────────────────────────┤                            │
    │                            │                            │
    │  5. Derive Session Key      │                            │
    │     (ECDH + HKDF)           │  5. Derive Session Key     │
    │                            │     (ECDH + HKDF)          │
    │                            │                            │
    │  6. Send Key Confirmation   │                            │
    ├───────────────────────────>├───────────────────────────>│
    │     (encrypted + signed)    │                            │
    │                            │  7. Verify Confirmation    │
    │                            │<───────────────────────────┤
    │                            │                            │
    │  ✓ Session Key Established  │                            │
    │  ✓ Ready for Messaging      │                            │
    │                            │                            │
    │  8. Send Encrypted Message  │                            │
    ├───────────────────────────>├───────────────────────────>│
    │  (AES-256-GCM + nonce)      │                            │
    │                            │  9. Decrypt & Verify       │
    │                            │     (check nonce/timestamp) │
    │                            │<───────────────────────────┤
    │  10. Receive Response       │                            │
    │<───────────────────────────┤                            │
    │     (AES-256-GCM + nonce)   │                            │
```

---

## 1. Custom ECDH Key Exchange Protocol

### Phase 1: Ephemeral Key Generation & Exchange

**User A → Server → User B:**

```
Message 1: Key Exchange Initiation
{
  "type": "KEY_EXCHANGE_INIT",
  "initiatorId": "userId_A",
  "recipientId": "userId_B",
  "ephemeralPublicKey": {
    "kty": "EC",
    "crv": "P-256",
    "x": "base64...",
    "y": "base64...",
    "alg": "ECDH-ES+HKDF-256"
  },
  "nonce": "random_32_bytes_base64",
  "timestamp": 1704268800000,
  "signature": "base64_signature_of_above"  // Signed with User A's private key
}
```

**Validation:**
- ✓ Verify User A's signature using their public key
- ✓ Check timestamp (within 5 minutes)
- ✓ Verify nonce is unique
- ✓ Forward to User B

---

### Phase 2: Response with Digital Signature

**User B → Server → User A:**

```
Message 2: Key Exchange Response
{
  "type": "KEY_EXCHANGE_RESPONSE",
  "initiatorId": "userId_A",
  "responderId": "userId_B",
  "ephemeralPublicKey": {
    "kty": "EC",
    "crv": "P-256",
    "x": "base64...",
    "y": "base64...",
    "alg": "ECDH-ES+HKDF-256"
  },
  "initiatorNonce": "echo_from_message_1",
  "responderNonce": "random_32_bytes_base64",
  "timestamp": 1704268810000,
  "signature": "base64_signature_of_above"  // Signed with User B's private key
}
```

**Validation:**
- ✓ Verify User B's signature
- ✓ Check timestamp
- ✓ Verify initiator nonce matches
- ✓ Forward to User A

---

### Phase 3: Session Key Derivation (ECDH + HKDF)

**Both Clients (independently):**

```
1. ECDH Key Agreement:
   ├─ User A: ECDH(User A's ephemeral private, User B's ephemeral public)
   └─ User B: ECDH(User B's ephemeral private, User A's ephemeral public)
   Result: Shared Secret (32 bytes)

2. HKDF Key Derivation (RFC 5869):
   ├─ Extract: HMAC-SHA256(salt, shared_secret)
   ├─ Expand: HMAC-SHA256(PRK, info || counter)
   └─ Output: 
      ├─ Session Key (32 bytes) - for AES-256
      ├─ IV Derivation Key (32 bytes) - for IV generation
      └─ MAC Key (32 bytes) - for authentication

3. Key Confirmation:
   ├─ Hash(Session Key || "CONFIRMATION" || timestamp)
   └─ Sign with User A's private key
```

**HKDF Parameters:**
```javascript
{
  salt: SHA256(User A's public key || User B's public key),
  info: "secure-comm-session-key-derivation-v1",
  hash: "SHA-256",
  length: 96 bytes (32 + 32 + 32)
}
```

---

### Phase 4: Key Confirmation Message

**User A → Server → User B:**

```
Message 3: Key Confirmation
{
  "type": "KEY_CONFIRMATION",
  "initiatorId": "userId_A",
  "responderId": "userId_B",
  "confirmationHash": "base64_hash",  // Hash of session key
  "timestamp": 1704268820000,
  "signature": "base64_signature"      // Signed with User A's private key
}
```

**Verification:**
- ✓ User B derives same session key
- ✓ Computes same confirmation hash
- ✓ Verifies User A's signature
- ✓ Session established!

---

## 2. Message Encryption/Decryption

### Encryption Flow

```
Plaintext Message
    ↓
1. Generate Random Nonce (12 bytes)
    ↓
2. Generate Sequence Number (counter)
    ↓
3. Create Plaintext Packet:
   {
     "content": "Hello, User B!",
     "sequenceNumber": 1,
     "timestamp": 1704268830000,
     "nonce": "random_12_bytes_base64"
   }
    ↓
4. Serialize to JSON
    ↓
5. Encrypt with AES-256-GCM:
   ├─ Key: Session Key (32 bytes)
   ├─ IV: Nonce (12 bytes)
   ├─ AAD: sequenceNumber || timestamp
   └─ Output: Ciphertext + Authentication Tag
    ↓
6. Create Encrypted Message:
   {
     "type": "ENCRYPTED_MESSAGE",
     "senderId": "userId_A",
     "recipientId": "userId_B",
     "ciphertext": "base64_encrypted",
     "iv": "base64_nonce",
     "authTag": "base64_tag",
     "sequenceNumber": 1,
     "timestamp": 1704268830000
   }
    ↓
7. Send to Server
    ↓
8. Server stores (cannot decrypt):
   ├─ Ciphertext
   ├─ IV
   ├─ Auth Tag
   ├─ Metadata (sender, recipient, timestamp)
   └─ Sequence Number
```

---

### Decryption Flow

```
Encrypted Message (from Server)
    ↓
1. Extract Components:
   ├─ Ciphertext
   ├─ IV (Nonce)
   ├─ Auth Tag
   ├─ Sequence Number
   └─ Timestamp
    ↓
2. Verify Replay Attack Protection:
   ├─ Check sequence number > last received
   ├─ Check timestamp within acceptable range
   ├─ Reject if nonce already seen
   └─ Update sequence counter
    ↓
3. Decrypt with AES-256-GCM:
   ├─ Key: Session Key (32 bytes)
   ├─ IV: Nonce (12 bytes)
   ├─ Auth Tag: Verify authenticity
   ├─ AAD: sequenceNumber || timestamp
   └─ Output: Plaintext
    ↓
4. Verify Decryption Success:
   ├─ Auth tag verification passed
   ├─ No tampering detected
   └─ Message is authentic
    ↓
5. Parse Plaintext JSON:
   {
     "content": "Hello, User B!",
     "sequenceNumber": 1,
     "timestamp": 1704268830000,
     "nonce": "random_12_bytes_base64"
   }
    ↓
6. Display to User (only on client)
```

---

## 3. Replay Attack Protection

### Nonce + Timestamp + Sequence Number Strategy

```
┌─────────────────────────────────────────────────────────┐
│         Replay Attack Prevention Layers                  │
└─────────────────────────────────────────────────────────┘

Layer 1: Nonce Tracking
├─ Store all received nonces in Set
├─ Reject if nonce already seen
├─ Clear old nonces after 1 hour
└─ Log nonce reuse attempts

Layer 2: Sequence Numbers
├─ Maintain counter per conversation
├─ Reject if sequence ≤ last received
├─ Detect out-of-order messages
└─ Prevent message duplication

Layer 3: Timestamp Validation
├─ Accept only if within ±5 minutes
├─ Reject messages from future
├─ Detect clock skew attacks
└─ Log suspicious timestamps

Layer 4: Message Freshness
├─ Combine all three checks
├─ Reject if ANY check fails
├─ Log all rejections
└─ Alert on repeated attacks
```

### Implementation

```javascript
class ReplayProtection {
  constructor() {
    this.seenNonces = new Set();
    this.sequenceNumbers = new Map();  // userId -> sequence
    this.nonceTTL = 60 * 60 * 1000;    // 1 hour
  }

  validateMessage(message) {
    const { nonce, sequenceNumber, timestamp, senderId } = message;

    // Check 1: Nonce uniqueness
    if (this.seenNonces.has(nonce)) {
      throw new Error('Replay attack detected: Nonce already used');
    }

    // Check 2: Sequence number
    const lastSeq = this.sequenceNumbers.get(senderId) || 0;
    if (sequenceNumber <= lastSeq) {
      throw new Error('Replay attack detected: Invalid sequence number');
    }

    // Check 3: Timestamp freshness
    const now = Date.now();
    if (Math.abs(now - timestamp) > 5 * 60 * 1000) {
      throw new Error('Replay attack detected: Message too old or from future');
    }

    // All checks passed
    this.seenNonces.add(nonce);
    this.sequenceNumbers.set(senderId, sequenceNumber);
    
    return true;
  }
}
```

---

## 4. Cryptographic Logging

### Events to Log

```
Key Exchange Events:
├─ KEY_EXCHANGE_INITIATED
├─ KEY_EXCHANGE_RESPONSE_RECEIVED
├─ SESSION_KEY_DERIVED
├─ KEY_CONFIRMATION_SENT
├─ KEY_CONFIRMATION_VERIFIED
└─ SESSION_ESTABLISHED

Message Events:
├─ MESSAGE_ENCRYPTED
├─ MESSAGE_SENT
├─ MESSAGE_RECEIVED
├─ MESSAGE_DECRYPTED
├─ MESSAGE_VERIFIED
└─ MESSAGE_DISPLAYED

Security Events:
├─ SIGNATURE_VERIFIED
├─ SIGNATURE_FAILED
├─ REPLAY_ATTACK_DETECTED
├─ NONCE_REUSE_DETECTED
├─ TIMESTAMP_INVALID
├─ AUTH_TAG_VERIFICATION_FAILED
└─ DECRYPTION_FAILED

Error Events:
├─ KEY_EXCHANGE_TIMEOUT
├─ KEY_EXCHANGE_FAILED
├─ DECRYPTION_ERROR
└─ VERIFICATION_ERROR
```

### Log Format

```json
{
  "timestamp": "2024-01-03T12:00:00Z",
  "event": "SESSION_ESTABLISHED",
  "userId": "692e25850aae73fd83e972cf",
  "peerId": "692e25850aae73fd83e972d0",
  "sessionId": "sess_abc123...",
  "algorithm": "ECDH-ES+HKDF-256",
  "keySize": "P-256",
  "status": "success",
  "duration": 245,
  "ipAddress": "192.168.1.100"
}
```

---

## 5. Security Guarantees

### What This Protocol Provides

✅ **Confidentiality**
- AES-256-GCM encryption
- Session keys derived from ECDH
- Forward secrecy (ephemeral keys)

✅ **Authenticity**
- Digital signatures on all key exchange messages
- HMAC authentication tags on ciphertexts
- Signature verification using public keys

✅ **Integrity**
- GCM authentication tags
- Detect any tampering
- Reject corrupted messages

✅ **Freshness**
- Nonce tracking
- Sequence numbers
- Timestamp validation

✅ **Non-Repudiation**
- Digital signatures
- Cryptographic proof of origin
- Audit trail

### What This Protocol Does NOT Provide

❌ **Perfect Forward Secrecy (PFS)**
- Ephemeral keys are used but stored
- Future compromise could reveal past sessions
- Mitigation: Delete ephemeral keys after use

❌ **Deniability**
- Digital signatures prove origin
- Cannot deny sending a message

❌ **Protection Against Compromised Server**
- Server can see metadata
- Server can see ciphertext (cannot decrypt)
- Mitigation: Trust server or use additional layers

---

## 6. File Structure

```
client/src/crypto/
├── keyExchange.js          # ECDH key exchange
├── messageEncryption.js    # AES-256-GCM encryption
├── replayProtection.js     # Nonce + sequence tracking
└── sessionManager.js       # Session state management

server/src/
├── controllers/
│   ├── keyExchangeController.js
│   └── messageController.js
├── models/
│   ├── Session.js
│   └── Message.js
└── middleware/
    └── replayProtection.js
```

---

## 7. Testing Strategy

### Unit Tests
- ECDH key agreement
- HKDF derivation
- AES-256-GCM encryption/decryption
- Signature verification
- Replay attack detection

### Integration Tests
- Full key exchange flow
- Message encryption end-to-end
- Session persistence
- Nonce tracking

### Security Tests
- Tampered message detection
- Replay attack detection
- Signature forgery attempts
- Decryption with wrong key

---

## Summary

This protocol provides:
- ✅ Secure key exchange using ECDH
- ✅ Digital signatures for authenticity
- ✅ AES-256-GCM message encryption
- ✅ Replay attack protection
- ✅ Comprehensive logging
- ✅ Forward secrecy (ephemeral keys)
- ✅ Message authentication

**Phase 3 Protocol: COMPLETE DESIGN**
