# Phase 2: Key Generation & Storage - Complete Documentation

## Overview

Phase 2 implements asymmetric cryptography using the Web Crypto API with ECC (P-256) key pairs. Private keys are stored securely on the client using IndexedDB with AES-GCM encryption, while public keys are stored on the server for key distribution.

## Architecture

### Key Generation Flow

```
User Registration
    ↓
Generate ECC Key Pair (P-256)
    ↓
Export Keys to JWK Format
    ↓
Generate Public Key Fingerprint (SHA-256)
    ↓
Encrypt Private Key with AES-GCM
    ↓
Store Private Key in IndexedDB (encrypted)
Store Public Key in IndexedDB (unencrypted)
    ↓
Upload Public Key to Server
    ↓
Server Stores Public Key in MongoDB
```

## Cryptographic Specifications

### Key Pair Generation

- **Algorithm:** ECDSA (Elliptic Curve Digital Signature Algorithm)
- **Curve:** P-256 (NIST P-256 / secp256r1)
- **Key Size:** 256 bits
- **Usage:** Sign/Verify operations
- **Extractable:** Yes (allows export for storage)

### Public Key Fingerprint

- **Algorithm:** SHA-256
- **Input:** Public Key JWK (JSON Web Key)
- **Output:** 64-character hexadecimal string
- **Purpose:** Unique identifier for key verification

### Private Key Storage Encryption

- **Algorithm:** AES-256-GCM
- **Key Derivation:** PBKDF2
- **Iterations:** 100,000
- **Hash Function:** SHA-256
- **IV Length:** 12 bytes (96 bits)
- **Salt Length:** 16 bytes (128 bits)
- **Authentication Tag:** Implicit in GCM

## Client-Side Implementation

### File Structure

```
client/src/crypto/
├── keyGeneration.js      # ECC key pair generation
├── keyStorage.js         # IndexedDB storage management
└── cryptoService.js      # High-level crypto API
```

### Key Generation Module (`keyGeneration.js`)

#### Functions

**`generateKeyPair()`**
- Generates ECC P-256 key pair
- Returns: `CryptoKeyPair` object
- Usage: Called during user registration

**`exportPublicKeyToJWK(publicKey)`**
- Exports public key to JWK format
- Returns: JWK object with properties: `kty`, `crv`, `x`, `y`, `alg`, `use`, `key_ops`
- Usage: For transmission to server

**`exportPrivateKeyToJWK(privateKey)`**
- Exports private key to JWK format
- Returns: JWK object with private key material
- Usage: For secure local storage

**`importPublicKeyFromJWK(jwk)`**
- Imports public key from JWK format
- Returns: `CryptoKey` object
- Usage: For verification operations

**`importPrivateKeyFromJWK(jwk)`**
- Imports private key from JWK format
- Returns: `CryptoKey` object
- Usage: For signing operations

**`generatePublicKeyFingerprint(publicKeyJWK)`**
- Generates SHA-256 hash of public key
- Returns: 64-character hex string
- Usage: Key identification and verification

**`signData(privateKey, data)`**
- Signs data with private key using ECDSA
- Returns: Signature as `ArrayBuffer`
- Usage: Message authentication

**`verifySignature(publicKey, signature, data)`**
- Verifies signature with public key
- Returns: Boolean (true if valid)
- Usage: Message authentication verification

### Key Storage Module (`keyStorage.js`)

#### IndexedDB Schema

**Database:** `SecureCommDB` (v1)
**Store:** `cryptoKeys`

**Private Key Record:**
```javascript
{
  id: "{userId}-private",
  userId: String,
  keyType: "private",
  encrypted: String,      // Base64-encoded encrypted key
  iv: String,            // Base64-encoded IV
  salt: String,          // Base64-encoded salt
  createdAt: Date
}
```

**Public Key Record:**
```javascript
{
  id: "{userId}-public",
  userId: String,
  keyType: "public",
  key: Object,           // JWK format
  fingerprint: String,   // SHA-256 hash
  createdAt: Date
}
```

#### Functions

**`storePrivateKey(userId, privateKeyJWK, password)`**
- Encrypts and stores private key
- Encryption: AES-256-GCM with PBKDF2 key derivation
- Returns: Promise<void>

**`storePublicKey(userId, publicKeyJWK, fingerprint)`**
- Stores public key (unencrypted)
- Returns: Promise<void>

**`getPrivateKey(userId, password)`**
- Retrieves and decrypts private key
- Requires correct password
- Returns: Promise<Object> (JWK format)

**`getPublicKey(userId)`**
- Retrieves public key
- Returns: Promise<Object> (JWK format)

**`keysExist(userId)`**
- Checks if both keys exist for user
- Returns: Promise<Boolean>

**`deleteUserKeys(userId)`**
- Deletes both private and public keys
- Returns: Promise<void>

### Crypto Service Module (`cryptoService.js`)

High-level API combining key generation and storage.

#### Functions

**`initializeUserKeys(userId, password)`**
- Complete key initialization during registration
- Steps:
  1. Check if keys already exist
  2. Generate new key pair
  3. Export keys to JWK
  4. Generate fingerprint
  5. Store keys securely
- Returns: `{ publicKeyJWK, fingerprint, success }`

**`getPrivateKeyForSigning(userId, password)`**
- Retrieves private key for signing operations
- Returns: `CryptoKey` object

**`getPublicKeyForVerification(userId)`**
- Retrieves public key for verification
- Returns: `CryptoKey` object

**`signMessage(userId, password, message)`**
- Signs a message with user's private key
- Returns: Base64-encoded signature

**`verifyMessage(userId, message, signatureBase64)`**
- Verifies a message signature
- Returns: Boolean (true if valid)

**`getPublicKeyJWK(userId)`**
- Retrieves public key in JWK format
- Returns: JWK object

**`exportPublicKeyAsPEM(userId)`**
- Exports public key in PEM format
- Returns: PEM-formatted string

**`hasUserKeys(userId)`**
- Checks if user has initialized keys
- Returns: Boolean

## Backend Implementation

### Database Model (`CryptoKey.js`)

**Collection:** `cryptokeys`

**Schema:**
```javascript
{
  userId: ObjectId (ref: User, unique),
  publicKeyJWK: Mixed,           // JWK format
  publicKeyFingerprint: String,  // SHA-256 hash (unique)
  keyAlgorithm: String,          // "ECDSA" or "RSA"
  keySize: String,               // "P-256", "P-384", "RSA-2048", "RSA-3072"
  isVerified: Boolean,           // Key verification status
  verificationToken: String,     // For key verification challenge
  verificationTokenExpire: Date,
  lastUsed: Date,
  createdAt: Date,
  updatedAt: Date,
  metadata: Mixed
}
```

**Indexes:**
- `userId` (unique)
- `publicKeyFingerprint` (unique)
- `userId + createdAt` (compound)

### API Endpoints

#### Store Public Key
```
POST /api/crypto/keys
Authorization: Bearer {token}
Content-Type: application/json

{
  "publicKeyJWK": { ... },
  "publicKeyFingerprint": "abc123..."
}

Response (201):
{
  "success": true,
  "message": "Public key stored successfully",
  "data": {
    "keyId": "...",
    "fingerprint": "...",
    "createdAt": "..."
  }
}
```

#### Get Public Key
```
GET /api/crypto/keys/{userId}

Response (200):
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

#### Get Batch Public Keys
```
POST /api/crypto/keys/batch
Authorization: Bearer {token}
Content-Type: application/json

{
  "userIds": ["id1", "id2", "id3"]
}

Response (200):
{
  "success": true,
  "data": {
    "id1": { publicKeyJWK, fingerprint, ... },
    "id2": { publicKeyJWK, fingerprint, ... },
    ...
  },
  "summary": {
    "requested": 3,
    "found": 3
  }
}
```

#### Verify Key Ownership
```
POST /api/crypto/keys/verify
Authorization: Bearer {token}
Content-Type: application/json

{
  "publicKeyFingerprint": "...",
  "signature": "...",
  "message": "..."
}

Response (200):
{
  "success": true,
  "message": "Key ownership verified",
  "data": {
    "isVerified": true,
    "fingerprint": "..."
  }
}
```

#### Get Key Statistics
```
GET /api/crypto/stats
Authorization: Bearer {token}

Response (200):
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

#### Delete Public Key
```
DELETE /api/crypto/keys
Authorization: Bearer {token}

Response (200):
{
  "success": true,
  "message": "Public key deleted successfully"
}
```

## Registration Flow with Key Generation

### Step-by-Step Process

1. **User submits registration form**
   - Username, email, password

2. **Backend creates user account**
   - Hash password with bcryptjs
   - Store in MongoDB

3. **Frontend generates ECC key pair**
   - P-256 curve
   - Extractable keys

4. **Frontend exports keys to JWK**
   - Public key: Plain JWK
   - Private key: Plain JWK

5. **Frontend generates fingerprint**
   - SHA-256 hash of public key JWK
   - 64-character hex string

6. **Frontend encrypts private key**
   - AES-256-GCM encryption
   - PBKDF2 key derivation (100k iterations)
   - Random salt and IV

7. **Frontend stores keys in IndexedDB**
   - Private key: Encrypted
   - Public key: Unencrypted

8. **Frontend uploads public key to server**
   - POST /api/crypto/keys
   - Include JWK and fingerprint

9. **Backend stores public key**
   - MongoDB CryptoKey collection
   - Link to user via userId

10. **Frontend redirects to dashboard**
    - User can now sign/verify messages

## Security Considerations

### Private Key Security

✓ **Implemented:**
- Never transmitted to server
- Encrypted with AES-256-GCM before storage
- PBKDF2 key derivation with 100k iterations
- Random salt and IV per encryption
- Stored in IndexedDB (browser-isolated)

⚠️ **Limitations:**
- Vulnerable to XSS attacks (IndexedDB accessible from JavaScript)
- Password-based encryption (weak if password is weak)
- No hardware security module (HSM) support

### Public Key Security

✓ **Implemented:**
- Fingerprint for verification
- Unique constraint on fingerprint
- Timestamp tracking
- Usage logging

### Cryptographic Strength

- **P-256 Curve:** 128-bit security level (NIST standard)
- **SHA-256:** Collision-resistant
- **AES-256:** 256-bit symmetric encryption
- **PBKDF2:** 100,000 iterations (recommended minimum)

## Testing

### Manual Testing Steps

1. **Register a new user**
   - Open browser DevTools (F12)
   - Go to Console tab
   - Watch for key generation logs

2. **Verify key generation**
   - Look for: "✓ ECC Key pair generated successfully (P-256)"
   - Look for: "✓ Public key fingerprint generated"

3. **Check IndexedDB storage**
   - Open DevTools → Storage → IndexedDB
   - Database: `SecureCommDB`
   - Store: `cryptoKeys`
   - Should see 2 records (private and public)

4. **Verify server storage**
   - Go to MongoDB Atlas
   - Database: `secure-comm`
   - Collection: `cryptokeys`
   - Should see public key record

5. **Test key retrieval**
   - Open browser console
   - Run: `await cryptoService.hasUserKeys(userId)`
   - Should return: `true`

### Test Cases

**TC-2.1: Key Generation**
- Register new user
- Verify keys are generated
- Check fingerprint format (64 hex chars)

**TC-2.2: Private Key Storage**
- Register user
- Check IndexedDB for encrypted private key
- Verify encryption (not readable plaintext)

**TC-2.3: Public Key Upload**
- Register user
- Check MongoDB for public key
- Verify fingerprint matches

**TC-2.4: Key Retrieval**
- After registration, retrieve keys
- Verify keys can be imported
- Test signing/verification

**TC-2.5: Multiple Users**
- Register 2+ users
- Verify each has unique keys
- Verify fingerprints are different

## Logging

### Client-Side Logs

All crypto operations log to browser console:
- Key generation
- Key export/import
- Fingerprint generation
- Storage operations
- Signing/verification

### Server-Side Logs

Logged to `server/logs/combined.log`:
- Public key storage
- Key retrieval requests
- Batch key requests
- Key verification attempts
- Key deletion

Example log entry:
```
2025-12-02 03:45:00 [info]: Public key stored {
  "userId": "692e16dd93fd326d83f34b07",
  "fingerprint": "abc123...",
  "algorithm": "ECDSA",
  "keySize": "P-256"
}
```

## Deliverables Checklist

- [x] ECC P-256 key pair generation
- [x] Private key encryption with AES-256-GCM
- [x] Secure storage in IndexedDB
- [x] Public key storage on server
- [x] Key fingerprint generation
- [x] Key retrieval and import
- [x] Signing and verification functions
- [x] Backend API endpoints
- [x] Integration with registration flow
- [x] Comprehensive logging
- [x] Documentation

## Next Steps: Phase 3

Phase 3 will implement:
- ECDH key exchange protocol
- Digital signatures for authentication
- Session key derivation
- MITM attack prevention

## References

- [Web Crypto API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API)
- [ECDSA](https://en.wikipedia.org/wiki/Elliptic_Curve_Digital_Signature_Algorithm)
- [NIST P-256](https://en.wikipedia.org/wiki/Elliptic_Curve_Digital_Signature_Algorithm#NIST_curves)
- [AES-GCM](https://en.wikipedia.org/wiki/Galois/Counter_Mode)
- [PBKDF2](https://en.wikipedia.org/wiki/PBKDF2)
- [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
- [JWK Format](https://tools.ietf.org/html/rfc7517)
