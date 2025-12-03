/**
 * Secure Key Storage Module
 * Handles storage and retrieval of cryptographic keys using IndexedDB
 * Private keys are encrypted before storage
 */

const DB_NAME = 'SecureCommDB';
const DB_VERSION = 1;
const STORE_NAME = 'cryptoKeys';

/**
 * Initialize IndexedDB database
 * @returns {Promise<IDBDatabase>} Database instance
 */
const initDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error('❌ IndexedDB error:', request.error);
      reject(new Error('Failed to open IndexedDB'));
    };

    request.onsuccess = () => {
      console.log('✓ IndexedDB initialized');
      resolve(request.result);
    };

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      
      // Create object store for keys
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('userId', 'userId', { unique: false }); // Changed to non-unique
        store.createIndex('keyType', 'keyType', { unique: false });
        console.log('✓ IndexedDB object store created');
      }
    };
  });
};

/**
 * Encrypt data using AES-GCM before storing
 * @param {String} data - Data to encrypt
 * @param {String} password - Encryption password
 * @returns {Promise<Object>} Encrypted data with IV and salt
 */
const encryptForStorage = async (data, password) => {
  try {
    // Generate salt
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    
    // Derive key from password
    const encoder = new TextEncoder();
    const passwordBuffer = encoder.encode(password);
    
    const baseKey = await window.crypto.subtle.importKey(
      'raw',
      passwordBuffer,
      { name: 'PBKDF2' },
      false,
      ['deriveBits', 'deriveKey']
    );

    const derivedKey = await window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: salt,
        iterations: 100000,
        hash: 'SHA-256',
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt']
    );

    // Generate IV
    const iv = window.crypto.getRandomValues(new Uint8Array(12));

    // Encrypt data
    const dataBuffer = encoder.encode(data);
    const encryptedBuffer = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv },
      derivedKey,
      dataBuffer
    );

    console.log('✓ Data encrypted for storage');
    
    return {
      encrypted: btoa(String.fromCharCode(...new Uint8Array(encryptedBuffer))),
      iv: btoa(String.fromCharCode(...iv)),
      salt: btoa(String.fromCharCode(...salt)),
    };
  } catch (error) {
    console.error('❌ Encryption error:', error);
    throw new Error(`Storage encryption failed: ${error.message}`);
  }
};

/**
 * Decrypt data stored in IndexedDB
 * @param {Object} encryptedData - Encrypted data object
 * @param {String} password - Decryption password
 * @returns {Promise<String>} Decrypted data
 */
const decryptFromStorage = async (encryptedData, password) => {
  try {
    // Decode from base64
    const encrypted = new Uint8Array(atob(encryptedData.encrypted).split('').map(c => c.charCodeAt(0)));
    const iv = new Uint8Array(atob(encryptedData.iv).split('').map(c => c.charCodeAt(0)));
    const salt = new Uint8Array(atob(encryptedData.salt).split('').map(c => c.charCodeAt(0)));

    // Derive key from password
    const encoder = new TextEncoder();
    const passwordBuffer = encoder.encode(password);
    
    const baseKey = await window.crypto.subtle.importKey(
      'raw',
      passwordBuffer,
      { name: 'PBKDF2' },
      false,
      ['deriveBits', 'deriveKey']
    );

    const derivedKey = await window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: salt,
        iterations: 100000,
        hash: 'SHA-256',
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );

    // Decrypt data
    const decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv },
      derivedKey,
      encrypted
    );

    const decrypted = new TextDecoder().decode(decryptedBuffer);
    console.log('✓ Data decrypted from storage');
    return decrypted;
  } catch (error) {
    console.error('❌ Decryption error:', error);
    throw new Error(`Storage decryption failed: ${error.message}`);
  }
};

/**
 * Store private key in IndexedDB (encrypted)
 * @param {String} userId - User ID
 * @param {Object} privateKeyJWK - Private key in JWK format
 * @param {String} password - Password for encryption
 * @returns {Promise<void>}
 */
export const storePrivateKey = async (userId, privateKeyJWK, password) => {
  try {
    const db = await initDB();
    
    // Encrypt the private key
    const privateKeyString = JSON.stringify(privateKeyJWK);
    const encryptedKey = await encryptForStorage(privateKeyString, password);

    const keyData = {
      id: `${userId}-private`,
      userId,
      keyType: 'private',
      encrypted: encryptedKey.encrypted,
      iv: encryptedKey.iv,
      salt: encryptedKey.salt,
      createdAt: new Date().toISOString(),
    };

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(keyData);

      request.onerror = () => {
        console.error('❌ Error storing private key');
        reject(new Error('Failed to store private key'));
      };

      request.onsuccess = () => {
        console.log('✓ Private key stored securely in IndexedDB');
        resolve();
      };
    });
  } catch (error) {
    console.error('❌ Error in storePrivateKey:', error);
    throw error;
  }
};

/**
 * Store public key in IndexedDB (unencrypted, for local reference)
 * @param {String} userId - User ID
 * @param {Object} publicKeyJWK - Public key in JWK format
 * @param {String} fingerprint - Public key fingerprint
 * @returns {Promise<void>}
 */
export const storePublicKey = async (userId, publicKeyJWK, fingerprint) => {
  try {
    const db = await initDB();

    // Convert JWK to string to ensure proper serialization
    const keyString = JSON.stringify(publicKeyJWK);
    const keyData = {
      id: `${userId}-public`,
      userId: userId.toString(),
      keyType: 'public',
      key: keyString,  // Store as string instead of object
      fingerprint: fingerprint.toString(),
      createdAt: new Date().toISOString(),
    };

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      
      transaction.onerror = () => {
        console.error('❌ Transaction error storing public key:', transaction.error);
        reject(new Error(`Failed to store public key: ${transaction.error}`));
      };

      transaction.oncomplete = () => {
        console.log('✓ Public key stored in IndexedDB');
        resolve();
      };

      const request = store.put(keyData);

      request.onerror = () => {
        console.error('❌ Error storing public key:', request.error);
        reject(new Error(`Failed to store public key: ${request.error}`));
      };
    });
  } catch (error) {
    console.error('❌ Error in storePublicKey:', error);
    throw error;
  }
};

/**
 * Retrieve private key from IndexedDB
 * @param {String} userId - User ID
 * @param {String} password - Password for decryption
 * @returns {Promise<Object>} Private key in JWK format
 */
export const getPrivateKey = async (userId, password) => {
  try {
    const db = await initDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(`${userId}-private`);

      request.onerror = () => {
        console.error('❌ Error retrieving private key');
        reject(new Error('Failed to retrieve private key'));
      };

      request.onsuccess = async () => {
        const keyData = request.result;
        
        if (!keyData) {
          console.warn('⚠️ Private key not found');
          reject(new Error('Private key not found'));
          return;
        }

        try {
          const decrypted = await decryptFromStorage(
            {
              encrypted: keyData.encrypted,
              iv: keyData.iv,
              salt: keyData.salt,
            },
            password
          );
          
          const privateKeyJWK = JSON.parse(decrypted);
          console.log('✓ Private key retrieved from IndexedDB');
          resolve(privateKeyJWK);
        } catch (error) {
          console.error('❌ Error decrypting private key:', error);
          reject(error);
        }
      };
    });
  } catch (error) {
    console.error('❌ Error in getPrivateKey:', error);
    throw error;
  }
};

/**
 * Retrieve public key from IndexedDB with integrity verification
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Public key in JWK format with fingerprint
 */
export const getPublicKey = async (userId) => {
  try {
    const db = await initDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(`${userId}-public`);

      request.onerror = () => {
        console.error('❌ Error retrieving public key from IndexedDB');
        reject(new Error('Failed to retrieve public key from IndexedDB'));
      };

      request.onsuccess = () => {
        const keyData = request.result;
        
        if (!keyData) {
          console.warn('⚠️ Public key not found in IndexedDB');
          reject(new Error('Public key not found - user may not have initialized keys'));
          return;
        }

        try {
          // Parse the key string back to object
          const publicKeyJWK = typeof keyData.key === 'string' 
            ? JSON.parse(keyData.key) 
            : keyData.key;
          
          // Validate key structure
          if (!publicKeyJWK.kty || !publicKeyJWK.crv) {
            throw new Error('Invalid public key structure - missing required fields');
          }

          console.log('✓ Public key retrieved from IndexedDB');
          resolve({
            publicKeyJWK,
            fingerprint: keyData.fingerprint,
            createdAt: keyData.createdAt,
          });
        } catch (error) {
          console.error('❌ Error parsing or validating public key:', error);
          reject(new Error(`Failed to parse public key: ${error.message}`));
        }
      };
    });
  } catch (error) {
    console.error('❌ Error in getPublicKey:', error);
    throw error;
  }
};

/**
 * Check if keys exist for user
 * @param {String} userId - User ID
 * @returns {Promise<Boolean>} True if keys exist
 */
export const keysExist = async (userId) => {
  try {
    const db = await initDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const index = store.index('userId');
      const request = index.getAll(userId);

      request.onerror = () => {
        console.error('❌ Error checking keys');
        reject(new Error('Failed to check keys'));
      };

      request.onsuccess = () => {
        const keys = request.result;
        const exists = keys.length >= 2; // Both private and public
        console.log(`✓ Keys exist check: ${exists}`);
        resolve(exists);
      };
    });
  } catch (error) {
    console.error('❌ Error in keysExist:', error);
    throw error;
  }
};

/**
 * Delete all keys for user
 * @param {String} userId - User ID
 * @returns {Promise<void>}
 */
export const deleteUserKeys = async (userId) => {
  try {
    const db = await initDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      
      store.delete(`${userId}-private`);
      store.delete(`${userId}-public`);

      transaction.onerror = () => {
        console.error('❌ Error deleting keys');
        reject(new Error('Failed to delete keys'));
      };

      transaction.oncomplete = () => {
        console.log('✓ User keys deleted from IndexedDB');
        resolve();
      };
    });
  } catch (error) {
    console.error('❌ Error in deleteUserKeys:', error);
    throw error;
  }
};

export default {
  storePrivateKey,
  storePublicKey,
  getPrivateKey,
  getPublicKey,
  keysExist,
  deleteUserKeys,
};
