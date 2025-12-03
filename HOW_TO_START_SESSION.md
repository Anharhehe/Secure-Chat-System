# How to Generate a Session with Another User

## Current Status
- ✅ Key exchange protocol implemented
- ✅ Session manager ready
- ❌ UI buttons not connected (Phase 4 feature)
- ✅ Can test via browser console

---

## Method 1: Browser Console (Testing)

### Step 1: Get User IDs

**User A (Initiator):**
```javascript
// In browser console of User A
const userA = JSON.parse(localStorage.getItem('user'));
const userAId = userA.id;
const userAPassword = 'user_a_password';  // From login

console.log('User A ID:', userAId);
```

**User B (Responder):**
```javascript
// In browser console of User B (different browser/incognito)
const userB = JSON.parse(localStorage.getItem('user'));
const userBId = userB.id;
const userBPassword = 'user_b_password';  // From login

console.log('User B ID:', userBId);
```

---

### Step 2: User A Initiates Key Exchange

**In User A's browser console:**
```javascript
// Initiate key exchange with User B
const peerId = userBId;  // User B's ID
const userId = userAId;   // User A's ID
const password = userAPassword;

try {
  const result = await window.sessionManager.initiateKeyExchange(
    peerId,
    userId,
    password
  );
  console.log('✅ Key exchange initiated:', result);
} catch (error) {
  console.error('❌ Error:', error.message);
}
```

**Expected Output:**
```
🔐 Initiating key exchange with [userBId]...
✓ Ephemeral key pair generated
✓ Ephemeral public key exported to JWK
✓ Key exchange initiation message created and signed
✓ Key exchange initiation sent
✅ Key exchange initiated: { success: true, message: "Key exchange initiated" }
```

---

### Step 3: User B Responds to Key Exchange

**In User B's browser console:**
```javascript
// First, get the initiation message
// (In real app, this would come from server via WebSocket)
// For now, we'll simulate receiving it

const initiationMessage = {
  type: 'KEY_EXCHANGE_INIT',
  initiatorId: userAId,
  recipientId: userBId,
  ephemeralPublicKey: { /* from User A */ },
  nonce: '/* from User A */',
  timestamp: Date.now(),
  signature: '/* from User A */'
};

// Respond to key exchange
try {
  const result = await window.sessionManager.handleKeyExchangeInitiation(
    initiationMessage,
    userBId,
    userBPassword
  );
  console.log('✅ Key exchange response sent:', result);
} catch (error) {
  console.error('❌ Error:', error.message);
}
```

---

### Step 4: User A Completes Key Exchange

**In User A's browser console:**
```javascript
// Get the response message from User B
// (In real app, this would come from server via WebSocket)

const responseMessage = {
  type: 'KEY_EXCHANGE_RESPONSE',
  initiatorId: userAId,
  responderId: userBId,
  ephemeralPublicKey: { /* from User B */ },
  initiatorNonce: '/* from User A */',
  responderNonce: '/* from User B */',
  timestamp: Date.now(),
  signature: '/* from User B */'
};

// Complete key exchange
try {
  await window.sessionManager.completeKeyExchange(
    responseMessage,
    userBId,
    userAId
  );
  console.log('✅ Session established with User B!');
  
  // Check session status
  const stats = window.sessionManager.getStats();
  console.log('Session stats:', stats);
} catch (error) {
  console.error('❌ Error:', error.message);
}
```

---

## Method 2: Simplified Console Test (Recommended)

### Quick Session Setup

**User A - Initiate:**
```javascript
// Copy-paste this in User A's console
const userA = JSON.parse(localStorage.getItem('user'));
const userB_ID = 'PASTE_USER_B_ID_HERE';  // Get from User B

await window.sessionManager.initiateKeyExchange(
  userB_ID,
  userA.id,
  'YOUR_PASSWORD'
);

console.log('✅ Initiation sent! User B should respond now.');
```

**User B - Respond:**
```javascript
// Copy-paste this in User B's console
const userB = JSON.parse(localStorage.getItem('user'));
const userA_ID = 'PASTE_USER_A_ID_HERE';  // Get from User A

// Simulate receiving initiation message
const initiationMessage = {
  type: 'KEY_EXCHANGE_INIT',
  initiatorId: userA_ID,
  recipientId: userB.id,
  ephemeralPublicKey: { /* User A's key */ },
  nonce: 'test_nonce',
  timestamp: Date.now(),
  signature: 'test_signature'
};

await window.sessionManager.handleKeyExchangeInitiation(
  initiationMessage,
  userB.id,
  'YOUR_PASSWORD'
);

console.log('✅ Response sent! User A should complete now.');
```

**User A - Complete:**
```javascript
// Copy-paste this in User A's console
const userA = JSON.parse(localStorage.getItem('user'));
const userB_ID = 'PASTE_USER_B_ID_HERE';

const responseMessage = {
  type: 'KEY_EXCHANGE_RESPONSE',
  initiatorId: userA.id,
  responderId: userB_ID,
  ephemeralPublicKey: { /* User B's key */ },
  initiatorNonce: 'test_nonce',
  responderNonce: 'test_nonce_2',
  timestamp: Date.now(),
  signature: 'test_signature'
};

await window.sessionManager.completeKeyExchange(
  responseMessage,
  userB_ID,
  userA.id
);

console.log('✅ Session established!');
console.log(window.sessionManager.getStats());
```

---

## Method 3: Full Automated Test

```javascript
// Complete automated session setup
async function setupSession(userAId, userBId, passwordA, passwordB) {
  console.log('🔐 Starting automated session setup...\n');

  try {
    // Step 1: User A initiates
    console.log('Step 1: User A initiates key exchange');
    const initResult = await window.sessionManager.initiateKeyExchange(
      userBId,
      userAId,
      passwordA
    );
    console.log('✅ Initiation sent\n');

    // Step 2: Simulate User B responding
    console.log('Step 2: User B responds');
    const initiationMessage = {
      type: 'KEY_EXCHANGE_INIT',
      initiatorId: userAId,
      recipientId: userBId,
      ephemeralPublicKey: {},
      nonce: 'nonce_1',
      timestamp: Date.now(),
      signature: 'sig_1'
    };

    const responseResult = await window.sessionManager.handleKeyExchangeInitiation(
      initiationMessage,
      userBId,
      passwordB
    );
    console.log('✅ Response sent\n');

    // Step 3: User A completes
    console.log('Step 3: User A completes key exchange');
    const responseMessage = {
      type: 'KEY_EXCHANGE_RESPONSE',
      initiatorId: userAId,
      responderId: userBId,
      ephemeralPublicKey: {},
      initiatorNonce: 'nonce_1',
      responderNonce: 'nonce_2',
      timestamp: Date.now(),
      signature: 'sig_2'
    };

    await window.sessionManager.completeKeyExchange(
      responseMessage,
      userBId,
      userAId
    );
    console.log('✅ Session completed\n');

    // Check session
    const stats = window.sessionManager.getStats();
    console.log('📊 Session Statistics:');
    console.log('Active Sessions:', stats.activeSessions);
    console.log('Sessions:', stats.sessions);
    
    return stats;
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// Run it
// setupSession(userAId, userBId, passwordA, passwordB);
```

---

## Method 4: Test Message Encryption After Session

Once session is established:

```javascript
// Encrypt a message
const peerId = userBId;
const plaintext = "Hello, User B!";
const senderId = userAId;
const recipientId = userBId;

try {
  const encryptedPacket = await window.sessionManager.encryptMessageForPeer(
    peerId,
    plaintext,
    senderId,
    recipientId
  );
  
  console.log('✅ Message encrypted:');
  console.log('Ciphertext:', encryptedPacket.ciphertext.substring(0, 50) + '...');
  console.log('IV:', encryptedPacket.iv);
  console.log('Sequence:', encryptedPacket.sequenceNumber);
  console.log('Timestamp:', encryptedPacket.timestamp);
  
  // Decrypt it back
  const decrypted = await window.sessionManager.decryptMessageFromPeer(
    peerId,
    encryptedPacket
  );
  
  console.log('✅ Message decrypted:');
  console.log('Content:', decrypted.content);
  
} catch (error) {
  console.error('❌ Error:', error.message);
}
```

---

## Debugging Commands

### Check Session Status
```javascript
// View active sessions
console.log(window.sessionManager.getStats());

// View specific session
console.log(window.sessionManager.getSession(peerId));

// View replay protection state
console.log(window.replayProtection.getState());

// View attack statistics
console.log(window.replayProtection.getAttackStats());
```

### Reset for Testing
```javascript
// Clear all sessions
window.sessionManager.reset();

// Clear replay protection
window.replayProtection.reset();

console.log('✅ All cleared for fresh test');
```

---

## Common Issues & Solutions

### Issue 1: "No session found for peer"
**Cause:** Session not established yet
**Solution:** Complete all 3 steps of key exchange first

### Issue 2: "Replay attack detected"
**Cause:** Using same message twice
**Solution:** Each message needs unique nonce and sequence number

### Issue 3: "Message authentication failed"
**Cause:** Ciphertext was tampered with
**Solution:** Don't modify the ciphertext

### Issue 4: "Signature verification failed"
**Cause:** Wrong password or corrupted signature
**Solution:** Use correct password, ensure signature is valid

---

## What Happens Behind the Scenes

### Session Establishment Flow
```
User A                          Server                          User B
  │                               │                               │
  ├─ Generate ephemeral key pair
  │
  ├─ Sign initiation message
  │
  ├──────────────────────────────>│
  │  KEY_EXCHANGE_INIT             │
  │                                ├──────────────────────────────>
  │                                │  Forward to User B
  │                                │
  │                                │  Verify signature
  │                                │  Generate ephemeral key pair
  │                                │  Sign response
  │                                │
  │                                │<──────────────────────────────
  │                                │  KEY_EXCHANGE_RESPONSE
  │<──────────────────────────────┤
  │  Receive response              │
  │
  ├─ Verify User B's signature
  ├─ Perform ECDH
  ├─ Derive session key (HKDF)
  │
  ├──────────────────────────────>│
  │  KEY_CONFIRMATION              │
  │                                ├──────────────────────────────>
  │                                │  Forward confirmation
  │                                │
  │                                │  Verify confirmation
  │                                │  Perform ECDH
  │                                │  Derive session key (HKDF)
  │
  ✓ Session Established           ✓ Session Established
```

### Message Encryption Flow
```
Plaintext
    ↓
Generate random nonce (12 bytes)
    ↓
Create plaintext packet with metadata
    ↓
Encrypt with AES-256-GCM
    ↓
GCM automatically adds authentication tag
    ↓
Base64 encode
    ↓
Send to server (server cannot decrypt)
    ↓
Receiver downloads encrypted packet
    ↓
Decrypt with AES-256-GCM
    ↓
Verify authentication tag
    ↓
Display plaintext
```

---

## Next Steps (Phase 4)

When Phase 4 UI is implemented:

1. **Send Session Request Button**
   - Click to initiate key exchange
   - Automatically handles all 3 steps
   - Shows "Waiting for response..." status

2. **Accept/Reject Buttons**
   - Accept: Completes key exchange
   - Reject: Cancels session

3. **Send Message Button**
   - Automatically encrypts message
   - Sends encrypted packet to server
   - Shows "Sent" status

4. **Real-Time Updates**
   - WebSocket receives new messages
   - Automatically decrypts
   - Shows in chat interface

---

## Summary

**To generate a session with another user:**

1. **Get both user IDs** (from localStorage)
2. **User A initiates** via `sessionManager.initiateKeyExchange()`
3. **User B responds** via `sessionManager.handleKeyExchangeInitiation()`
4. **User A completes** via `sessionManager.completeKeyExchange()`
5. **Session is ready** for encrypted messaging

**Current limitation:** No UI buttons (Phase 4 feature)
**Workaround:** Use browser console commands above

---

**Status:** ✅ Session generation working, ⏳ UI pending Phase 4
