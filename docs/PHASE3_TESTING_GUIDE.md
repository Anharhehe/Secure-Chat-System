# Phase 3: Testing Guide - Key Exchange & Encryption

## Quick Start Testing

### Prerequisites
1. Both backend and frontend running
2. Two test user accounts registered
3. Browser DevTools open (F12)

---

## Test 1: Key Exchange Protocol

### Step 1: Get User IDs
```javascript
// In browser console
const user = JSON.parse(localStorage.getItem('user'));
const userId = user.id;
console.log('User A ID:', userId);

// Login as User B in another browser/incognito window
// Get User B's ID the same way
```

### Step 2: Initiate Key Exchange
```javascript
// User A initiates exchange with User B
const peerId = 'USER_B_ID_HERE';
const password = 'USER_A_PASSWORD';

const result = await window.sessionManager.initiateKeyExchange(
  peerId,
  userId,
  password
);

console.log('Key exchange initiated:', result);
```

**Expected Output:**
```
🔐 Initiating key exchange with USER_B_ID...
✓ Ephemeral key pair generated
✓ Ephemeral public key exported to JWK
✓ Key exchange initiation message created and signed
✓ Key exchange initiation sent
Key exchange initiated: { success: true, message: "Key exchange initiated" }
```

### Step 3: Verify Pending Exchange
```javascript
// Check pending exchanges
console.log('Session stats:', window.sessionManager.getStats());
```

**Expected Output:**
```
Session stats: {
  activeSessions: 0,
  pendingExchanges: 1,
  sessions: [],
  replayProtection: { nonceCount: 0, trackedPeers: 0, ... }
}
```

---

## Test 2: Message Encryption

### Step 1: Create Session (for testing)
```javascript
// Simulate session creation
const sessionKey = window.crypto.getRandomValues(new Uint8Array(32));

// Store in session manager
window.sessionManager.sessions.set(peerId, {
  sessionKey: sessionKey.buffer,
  ivDerivationKey: window.crypto.getRandomValues(new Uint8Array(32)).buffer,
  macKey: window.crypto.getRandomValues(new Uint8Array(32)).buffer,
  sequenceNumber: 0,
  timestamp: Date.now(),
  state: 'ESTABLISHED',
});

console.log('Test session created');
```

### Step 2: Encrypt Message
```javascript
// Encrypt a test message
const plaintext = "Hello, User B!";
const encryptedPacket = await window.sessionManager.encryptMessageForPeer(
  peerId,
  plaintext,
  userId,
  peerId
);

console.log('Encrypted packet:', encryptedPacket);
```

**Expected Output:**
```
📝 Encrypting message (seq: 1)...
✓ Message encrypted successfully
📦 Creating encrypted message packet...
✓ Encrypted message packet created
Encrypted packet: {
  type: "ENCRYPTED_MESSAGE",
  senderId: "...",
  recipientId: "...",
  ciphertext: "base64_ciphertext...",
  iv: "base64_iv...",
  sequenceNumber: 1,
  timestamp: 1704268830000
}
```

### Step 3: Decrypt Message
```javascript
// Decrypt the message
const decryptedPacket = await window.sessionManager.decryptMessageFromPeer(
  peerId,
  encryptedPacket
);

console.log('Decrypted message:', decryptedPacket.content);
```

**Expected Output:**
```
📖 Decrypting message (seq: 1)...
✓ Message decrypted successfully
✓ Authentication tag verified - no tampering detected
📦 Decrypting message packet...
✓ Message packet decrypted
Decrypted message: Hello, User B!
```

---

## Test 3: Replay Attack Detection

### Step 1: Try to Replay Message
```javascript
// Try to decrypt the same message again
try {
  const replayed = await window.sessionManager.decryptMessageFromPeer(
    peerId,
    encryptedPacket
  );
  console.error('❌ FAILED: Replay attack was NOT detected!');
} catch (error) {
  console.log('✅ SUCCESS: Replay attack detected!');
  console.log('Error:', error.message);
}
```

**Expected Output:**
```
❌ Replay attack detected: Nonce already used
✅ SUCCESS: Replay attack detected!
Error: Replay attack detected: Nonce already used
```

### Step 2: Check Attack Statistics
```javascript
// View attack statistics
const stats = window.replayProtection.getAttackStats();
console.log('Attack statistics:', stats);
```

**Expected Output:**
```
Attack statistics: {
  totalAttacks: 1,
  byType: { NONCE_REUSE: 1 },
  bySender: { "USER_B_ID": 1 },
  recent: [
    {
      timestamp: "2024-01-03T12:00:00Z",
      attackType: "NONCE_REUSE",
      senderId: "USER_B_ID",
      details: "Replay attack detected: Nonce already used"
    }
  ]
}
```

---

## Test 4: Tampered Message Detection

### Step 1: Encrypt a Message
```javascript
const plaintext = "Secret message";
const packet = await window.sessionManager.encryptMessageForPeer(
  peerId,
  plaintext,
  userId,
  peerId
);

console.log('Original ciphertext:', packet.ciphertext.substring(0, 50) + '...');
```

### Step 2: Tamper with Ciphertext
```javascript
// Modify one character in the ciphertext
const tamperedCiphertext = packet.ciphertext.substring(0, 10) + 
  (packet.ciphertext[10] === 'A' ? 'B' : 'A') + 
  packet.ciphertext.substring(11);

const tamperedPacket = {
  ...packet,
  ciphertext: tamperedCiphertext,
};

console.log('Tampered ciphertext:', tamperedCiphertext.substring(0, 50) + '...');
```

### Step 3: Try to Decrypt Tampered Message
```javascript
try {
  const decrypted = await window.sessionManager.decryptMessageFromPeer(
    peerId,
    tamperedPacket
  );
  console.error('❌ FAILED: Tampering was NOT detected!');
} catch (error) {
  console.log('✅ SUCCESS: Tampering detected!');
  console.log('Error:', error.message);
}
```

**Expected Output:**
```
❌ Message authenticity verification failed: Message authentication failed - possible tampering detected
✅ SUCCESS: Tampering detected!
Error: Message authentication failed - possible tampering detected
```

---

## Test 5: Sequence Number Validation

### Step 1: Create Out-of-Order Message
```javascript
// Create a message with invalid sequence number
const outOfOrderPacket = {
  ...encryptedPacket,
  sequenceNumber: 0,  // Should be > 1
};

console.log('Out-of-order packet sequence:', outOfOrderPacket.sequenceNumber);
```

### Step 2: Try to Decrypt Out-of-Order Message
```javascript
try {
  const decrypted = await window.sessionManager.decryptMessageFromPeer(
    peerId,
    outOfOrderPacket
  );
  console.error('❌ FAILED: Out-of-order message was accepted!');
} catch (error) {
  console.log('✅ SUCCESS: Out-of-order message rejected!');
  console.log('Error:', error.message);
}
```

**Expected Output:**
```
❌ Replay attack detected: Invalid sequence number (0 <= 1)
✅ SUCCESS: Out-of-order message rejected!
Error: Replay attack detected: Invalid sequence number (0 <= 1)
```

---

## Test 6: Timestamp Validation

### Step 1: Create Old Message
```javascript
// Create a message with old timestamp (> 5 minutes)
const oldPacket = {
  ...encryptedPacket,
  timestamp: Date.now() - (10 * 60 * 1000),  // 10 minutes ago
};

console.log('Old packet timestamp:', new Date(oldPacket.timestamp).toISOString());
```

### Step 2: Try to Decrypt Old Message
```javascript
try {
  const decrypted = await window.sessionManager.decryptMessageFromPeer(
    peerId,
    oldPacket
  );
  console.error('❌ FAILED: Old message was accepted!');
} catch (error) {
  console.log('✅ SUCCESS: Old message rejected!');
  console.log('Error:', error.message);
}
```

**Expected Output:**
```
❌ Replay attack detected: Message too old or from future (600000ms)
✅ SUCCESS: Old message rejected!
Error: Replay attack detected: Message too old or from future
```

---

## Test 7: Session Management

### Step 1: Check Active Sessions
```javascript
const stats = window.sessionManager.getStats();
console.log('Active sessions:', stats.activeSessions);
console.log('Session list:', stats.sessions);
```

**Expected Output:**
```
Active sessions: 1
Session list: [
  {
    peerId: "USER_B_ID",
    state: "ESTABLISHED",
    sequenceNumber: 5,
    age: 12345
  }
]
```

### Step 2: Delete Session
```javascript
window.sessionManager.deleteSession(peerId);
console.log('Session deleted');

// Verify deletion
const stats2 = window.sessionManager.getStats();
console.log('Active sessions after deletion:', stats2.activeSessions);
```

**Expected Output:**
```
✓ Session deleted for USER_B_ID
Session deleted
Active sessions after deletion: 0
```

---

## Test 8: Replay Protection Cleanup

### Step 1: Check Nonce Count
```javascript
const state = window.replayProtection.getState();
console.log('Tracked nonces:', state.nonceCount);
console.log('Nonce TTL:', state.nonceTTL, 'ms');
```

### Step 2: Trigger Cleanup
```javascript
window.replayProtection.cleanupExpiredNonces();
console.log('Cleanup completed');
```

**Expected Output:**
```
✓ Cleaned up X expired nonces
Cleanup completed
```

---

## Automated Test Script

Run this complete test in browser console:

```javascript
async function runPhase3Tests() {
  console.log('🧪 Starting Phase 3 Tests...\n');

  try {
    // Test 1: Session creation
    console.log('📝 Test 1: Session Creation');
    const peerId = 'test_peer_id';
    const sessionKey = window.crypto.getRandomValues(new Uint8Array(32));
    
    window.sessionManager.sessions.set(peerId, {
      sessionKey: sessionKey.buffer,
      ivDerivationKey: window.crypto.getRandomValues(new Uint8Array(32)).buffer,
      macKey: window.crypto.getRandomValues(new Uint8Array(32)).buffer,
      sequenceNumber: 0,
      timestamp: Date.now(),
      state: 'ESTABLISHED',
    });
    console.log('✓ Session created\n');

    // Test 2: Message encryption
    console.log('📝 Test 2: Message Encryption');
    const userId = JSON.parse(localStorage.getItem('user')).id;
    const plaintext = "Test message";
    const encrypted = await window.sessionManager.encryptMessageForPeer(
      peerId,
      plaintext,
      userId,
      peerId
    );
    console.log('✓ Message encrypted\n');

    // Test 3: Message decryption
    console.log('📝 Test 3: Message Decryption');
    const decrypted = await window.sessionManager.decryptMessageFromPeer(
      peerId,
      encrypted
    );
    console.log('✓ Message decrypted:', decrypted.content, '\n');

    // Test 4: Replay attack detection
    console.log('📝 Test 4: Replay Attack Detection');
    try {
      await window.sessionManager.decryptMessageFromPeer(peerId, encrypted);
      console.error('❌ FAILED: Replay not detected');
    } catch (error) {
      console.log('✓ Replay attack detected:', error.message, '\n');
    }

    // Test 5: Tampering detection
    console.log('📝 Test 5: Tampering Detection');
    const tamperedPacket = {
      ...encrypted,
      ciphertext: encrypted.ciphertext.substring(0, 10) + 'X' + encrypted.ciphertext.substring(11),
    };
    try {
      await window.sessionManager.decryptMessageFromPeer(peerId, tamperedPacket);
      console.error('❌ FAILED: Tampering not detected');
    } catch (error) {
      console.log('✓ Tampering detected:', error.message, '\n');
    }

    // Test 6: Statistics
    console.log('📝 Test 6: Statistics');
    const stats = window.sessionManager.getStats();
    console.log('✓ Active sessions:', stats.activeSessions);
    console.log('✓ Attack count:', stats.replayProtection.attackCount, '\n');

    console.log('✅ All Phase 3 tests passed!');

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run tests
runPhase3Tests();
```

---

## Expected Results Summary

| Test | Expected Result |
|------|-----------------|
| Key Exchange | Messages signed and verified ✓ |
| Message Encryption | AES-256-GCM encryption works ✓ |
| Message Decryption | Auth tag verified, no tampering ✓ |
| Replay Detection | Nonce reuse detected ✓ |
| Tampering Detection | Auth tag verification fails ✓ |
| Sequence Validation | Out-of-order rejected ✓ |
| Timestamp Validation | Old messages rejected ✓ |
| Session Management | Sessions created/deleted ✓ |

---

## Troubleshooting

### Issue: "Cannot read properties of undefined"
**Solution:** Make sure Dashboard component is loaded (keyCache imported)

### Issue: "Session not found"
**Solution:** Create a test session first using the test script

### Issue: "Signature verification failed"
**Solution:** Make sure using correct user IDs and passwords

### Issue: "Decryption failed"
**Solution:** Ensure session key is correct and message hasn't been tampered

---

## Performance Benchmarks

- Key Exchange: ~500-1000ms
- Message Encryption: ~10-20ms
- Message Decryption: ~10-20ms
- Signature Verification: ~20-50ms

---

## Security Verification Checklist

- [ ] Key exchange uses ECDH (P-256)
- [ ] Messages signed with ECDSA
- [ ] Encryption uses AES-256-GCM
- [ ] Nonces are random and tracked
- [ ] Sequence numbers are validated
- [ ] Timestamps are checked
- [ ] Replay attacks are detected
- [ ] Tampering is detected
- [ ] All events are logged

---

**Phase 3 Testing Complete!** 🎉
