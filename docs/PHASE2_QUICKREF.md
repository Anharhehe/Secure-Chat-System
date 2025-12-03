# Phase 2: Quick Reference Guide

## 🔐 Key Generation

### Generate Keys During Registration
```javascript
import cryptoService from '../crypto/cryptoService';

// In Register component
const keyResponse = await cryptoService.initializeUserKeys(userId, password);
// Returns: { publicKeyJWK, fingerprint, success }
```

### Upload Public Key to Server
```javascript
import api from '../utils/api';

await api.post('/crypto/keys', {
  publicKeyJWK: keyResponse.publicKeyJWK,
  publicKeyFingerprint: keyResponse.fingerprint,
});
```

---

## 🔑 Key Storage

### Store Keys (Automatic)
```javascript
// Called automatically during initializeUserKeys
await cryptoService.initializeUserKeys(userId, password);
```

### Retrieve Private Key
```javascript
const privateKey = await cryptoService.getPrivateKeyForSigning(userId, password);
```

### Retrieve Public Key
```javascript
const publicKey = await cryptoService.getPublicKeyForVerification(userId);
```

### Check if Keys Exist
```javascript
const exists = await cryptoService.hasUserKeys(userId);
```

---

## ✍️ Signing & Verification

### Sign a Message
```javascript
const signature = await cryptoService.signMessage(userId, password, message);
// Returns: Base64-encoded signature
```

### Verify a Message
```javascript
const isValid = await cryptoService.verifyMessage(userId, message, signatureBase64);
// Returns: Boolean (true if valid)
```

---

## 📤 Public Key Distribution

### Get Your Public Key
```javascript
const publicKeyJWK = await cryptoService.getPublicKeyJWK(userId);
```

### Get Another User's Public Key
```javascript
const response = await api.get(`/crypto/keys/${otherUserId}`);
const publicKeyJWK = response.data.data.publicKeyJWK;
```

### Get Multiple Users' Public Keys
```javascript
const response = await api.post('/crypto/keys/batch', {
  userIds: ['id1', 'id2', 'id3']
});
const keysMap = response.data.data;
```

### Export Public Key as PEM
```javascript
const pemKey = await cryptoService.exportPublicKeyAsPEM(userId);
console.log(pemKey);
// Output:
// -----BEGIN PUBLIC KEY-----
// MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE...
// -----END PUBLIC KEY-----
```

---

## 🔍 Key Information

### Get Key Statistics
```javascript
const response = await api.get('/crypto/stats');
const stats = response.data.data;
// {
//   algorithm: "ECDSA",
//   keySize: "P-256",
//   fingerprint: "abc123...",
//   isVerified: true,
//   createdAt: "2025-12-02T...",
//   lastUsed: "2025-12-02T...",
//   age: "0 days"
// }
```

### Get Public Key Fingerprint
```javascript
const publicKeyJWK = await cryptoService.getPublicKeyJWK(userId);
const fingerprint = publicKeyJWK.fingerprint; // From server response
```

---

## 🗑️ Key Management

### Delete Your Public Key
```javascript
const response = await api.delete('/crypto/keys');
// { success: true, message: "Public key deleted successfully" }
```

### Delete Local Keys
```javascript
import { deleteUserKeys } from '../crypto/keyStorage';
await deleteUserKeys(userId);
```

---

## 📊 Browser Console Testing

### Check if Keys Exist
```javascript
await cryptoService.hasUserKeys('userId')
```

### Get Public Key
```javascript
await cryptoService.getPublicKeyJWK('userId')
```

### Sign a Test Message
```javascript
const sig = await cryptoService.signMessage('userId', 'password', 'Hello World')
```

### Verify a Signature
```javascript
const valid = await cryptoService.verifyMessage('userId', 'Hello World', sig)
```

### Check IndexedDB
```javascript
// Open DevTools → Storage → IndexedDB → SecureCommDB → cryptoKeys
```

---

## 🔐 Cryptographic Details

### Key Specifications
- **Algorithm:** ECDSA
- **Curve:** P-256 (NIST P-256)
- **Key Size:** 256 bits
- **Security Level:** 128 bits

### Encryption Specifications
- **Algorithm:** AES-256-GCM
- **Key Derivation:** PBKDF2 (SHA-256)
- **Iterations:** 100,000
- **IV Length:** 12 bytes
- **Salt Length:** 16 bytes

### Fingerprint Specifications
- **Algorithm:** SHA-256
- **Format:** 64-character hex string
- **Purpose:** Key identification

---

## 🌐 API Endpoints

### Store Public Key
```
POST /api/crypto/keys
Authorization: Bearer {token}

Request:
{
  "publicKeyJWK": { ... },
  "publicKeyFingerprint": "abc123..."
}

Response:
{
  "success": true,
  "data": {
    "keyId": "...",
    "fingerprint": "...",
    "createdAt": "..."
  }
}
```

### Get Public Key
```
GET /api/crypto/keys/{userId}

Response:
{
  "success": true,
  "data": {
    "userId": "...",
    "publicKeyJWK": { ... },
    "fingerprint": "...",
    "algorithm": "ECDSA",
    "keySize": "P-256",
    "createdAt": "..."
  }
}
```

### Get Batch Public Keys
```
POST /api/crypto/keys/batch
Authorization: Bearer {token}

Request:
{
  "userIds": ["id1", "id2", "id3"]
}

Response:
{
  "success": true,
  "data": {
    "id1": { ... },
    "id2": { ... },
    "id3": { ... }
  },
  "summary": {
    "requested": 3,
    "found": 3
  }
}
```

### Get Key Statistics
```
GET /api/crypto/stats
Authorization: Bearer {token}

Response:
{
  "success": true,
  "data": {
    "algorithm": "ECDSA",
    "keySize": "P-256",
    "fingerprint": "...",
    "isVerified": true,
    "createdAt": "...",
    "lastUsed": "...",
    "age": "0 days"
  }
}
```

### Delete Public Key
```
DELETE /api/crypto/keys
Authorization: Bearer {token}

Response:
{
  "success": true,
  "message": "Public key deleted successfully"
}
```

---

## 🐛 Troubleshooting

### Keys Not Generating
- Check browser console for errors
- Verify Web Crypto API is supported
- Check password strength
- Ensure user ID is valid

### Keys Not Storing
- Check IndexedDB is enabled
- Verify storage quota not exceeded
- Check browser console for errors
- Try clearing IndexedDB and re-registering

### Public Key Not Uploading
- Verify network connection
- Check API token is valid
- Verify server is running
- Check server logs for errors

### Signing/Verification Failing
- Verify correct user ID
- Verify correct password
- Check message hasn't been modified
- Verify keys exist locally

---

## 📝 Common Tasks

### Task 1: Register User with Keys
```javascript
// 1. User fills registration form
// 2. Register component calls:
const response = await authService.register(username, email, password, passwordConfirm);

// 3. Generate keys:
const keyResponse = await cryptoService.initializeUserKeys(userId, password);

// 4. Upload public key:
await api.post('/crypto/keys', {
  publicKeyJWK: keyResponse.publicKeyJWK,
  publicKeyFingerprint: keyResponse.fingerprint,
});

// 5. Redirect to dashboard
```

### Task 2: Sign and Send Message
```javascript
// 1. Get private key
const privateKey = await cryptoService.getPrivateKeyForSigning(userId, password);

// 2. Sign message
const signature = await cryptoService.signMessage(userId, password, message);

// 3. Send message with signature
await api.post('/api/messages', {
  content: message,
  signature: signature,
  recipientId: recipientId
});
```

### Task 3: Verify Received Message
```javascript
// 1. Get sender's public key
const response = await api.get(`/crypto/keys/${senderId}`);
const publicKeyJWK = response.data.data.publicKeyJWK;

// 2. Verify signature
const isValid = await cryptoService.verifyMessage(senderId, message, signature);

// 3. Display result
if (isValid) {
  console.log('✓ Message verified');
} else {
  console.log('❌ Message verification failed');
}
```

### Task 4: Get Multiple Users' Keys
```javascript
// 1. Get list of user IDs
const userIds = ['id1', 'id2', 'id3'];

// 2. Fetch batch keys
const response = await api.post('/crypto/keys/batch', { userIds });
const keysMap = response.data.data;

// 3. Use keys
for (const [userId, keyData] of Object.entries(keysMap)) {
  console.log(`User ${userId}:`, keyData.fingerprint);
}
```

---

## 🔗 Related Documentation

- Full documentation: `docs/PHASE2_DOCUMENTATION.md`
- Phase 2 summary: `PHASE2_SUMMARY.md`
- Phase 1 docs: `docs/PHASE1_DOCUMENTATION.md`
- Setup guide: `SETUP.md`

---

## ✅ Checklist for Phase 2

- [x] Keys generated during registration
- [x] Private keys stored in IndexedDB
- [x] Public keys uploaded to server
- [x] Keys can be retrieved
- [x] Signing works
- [x] Verification works
- [x] Batch retrieval works
- [x] Logging implemented
- [x] Documentation complete

---

## 🚀 Next Phase

Ready for Phase 3: Key Exchange Protocol?

Phase 3 will implement:
- ECDH key exchange
- Digital signatures
- Session key derivation
- MITM protection
