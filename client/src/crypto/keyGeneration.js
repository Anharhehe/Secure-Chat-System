/**
 * Key Generation Module
 * Handles ECC (P-256) key pair generation using Web Crypto API
 * Private keys never leave the client
 */

/**
 * Generate an ECC key pair using P-256 curve
 * @returns {Promise<CryptoKeyPair>} The generated key pair
 */
export const generateKeyPair = async () => {
  try {
    const keyPair = await window.crypto.subtle.generateKey(
      {
        name: 'ECDSA',
        namedCurve: 'P-256', // NIST P-256 curve
      },
      true, // extractable - allows exporting the key
      ['sign', 'verify'] // key usages
    );

    console.log('✓ ECC Key pair generated successfully (P-256)');
    return keyPair;
  } catch (error) {
    console.error('❌ Error generating key pair:', error);
    throw new Error(`Key generation failed: ${error.message}`);
  }
};

/**
 * Export public key to JWK format for transmission
 * @param {CryptoKey} publicKey - The public key to export
 * @returns {Promise<Object>} JWK representation of public key
 */
export const exportPublicKeyToJWK = async (publicKey) => {
  try {
    const jwk = await window.crypto.subtle.exportKey('jwk', publicKey);
    console.log('✓ Public key exported to JWK format');
    return jwk;
  } catch (error) {
    console.error('❌ Error exporting public key:', error);
    throw new Error(`Public key export failed: ${error.message}`);
  }
};

/**
 * Export private key to JWK format for local storage
 * @param {CryptoKey} privateKey - The private key to export
 * @returns {Promise<Object>} JWK representation of private key
 */
export const exportPrivateKeyToJWK = async (privateKey) => {
  try {
    const jwk = await window.crypto.subtle.exportKey('jwk', privateKey);
    console.log('✓ Private key exported to JWK format');
    return jwk;
  } catch (error) {
    console.error('❌ Error exporting private key:', error);
    throw new Error(`Private key export failed: ${error.message}`);
  }
};

/**
 * Import public key from JWK format
 * @param {Object} jwk - JWK representation of public key
 * @returns {Promise<CryptoKey>} Imported public key
 */
export const importPublicKeyFromJWK = async (jwk) => {
  try {
    const publicKey = await window.crypto.subtle.importKey(
      'jwk',
      jwk,
      {
        name: 'ECDSA',
        namedCurve: 'P-256',
      },
      true,
      ['verify']
    );
    console.log('✓ Public key imported from JWK');
    return publicKey;
  } catch (error) {
    console.error('❌ Error importing public key:', error);
    throw new Error(`Public key import failed: ${error.message}`);
  }
};

/**
 * Import private key from JWK format
 * @param {Object} jwk - JWK representation of private key
 * @returns {Promise<CryptoKey>} Imported private key
 */
export const importPrivateKeyFromJWK = async (jwk) => {
  try {
    const privateKey = await window.crypto.subtle.importKey(
      'jwk',
      jwk,
      {
        name: 'ECDSA',
        namedCurve: 'P-256',
      },
      true,
      ['sign']
    );
    console.log('✓ Private key imported from JWK');
    return privateKey;
  } catch (error) {
    console.error('❌ Error importing private key:', error);
    throw new Error(`Private key import failed: ${error.message}`);
  }
};

/**
 * Generate a fingerprint of the public key (SHA-256 hash)
 * @param {Object} publicKeyJWK - JWK representation of public key
 * @returns {Promise<String>} Hex-encoded SHA-256 fingerprint
 */
export const generatePublicKeyFingerprint = async (publicKeyJWK) => {
  try {
    // Convert JWK to string and hash it
    const keyString = JSON.stringify(publicKeyJWK);
    const encoder = new TextEncoder();
    const data = encoder.encode(keyString);
    
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    
    // Convert to hex string
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const fingerprint = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    
    console.log('✓ Public key fingerprint generated');
    return fingerprint;
  } catch (error) {
    console.error('❌ Error generating fingerprint:', error);
    throw new Error(`Fingerprint generation failed: ${error.message}`);
  }
};

/**
 * Sign data with private key
 * @param {CryptoKey} privateKey - The private key
 * @param {Uint8Array} data - Data to sign
 * @returns {Promise<ArrayBuffer>} Signature
 */
export const signData = async (privateKey, data) => {
  try {
    const signature = await window.crypto.subtle.sign(
      'ECDSA',
      privateKey,
      data
    );
    console.log('✓ Data signed successfully');
    return signature;
  } catch (error) {
    console.error('❌ Error signing data:', error);
    throw new Error(`Data signing failed: ${error.message}`);
  }
};

/**
 * Verify signature with public key
 * @param {CryptoKey} publicKey - The public key
 * @param {ArrayBuffer} signature - The signature to verify
 * @param {Uint8Array} data - Original data
 * @returns {Promise<Boolean>} True if signature is valid
 */
export const verifySignature = async (publicKey, signature, data) => {
  try {
    const isValid = await window.crypto.subtle.verify(
      'ECDSA',
      publicKey,
      signature,
      data
    );
    console.log(`✓ Signature verification: ${isValid ? 'VALID' : 'INVALID'}`);
    return isValid;
  } catch (error) {
    console.error('❌ Error verifying signature:', error);
    throw new Error(`Signature verification failed: ${error.message}`);
  }
};

export default {
  generateKeyPair,
  exportPublicKeyToJWK,
  exportPrivateKeyToJWK,
  importPublicKeyFromJWK,
  importPrivateKeyFromJWK,
  generatePublicKeyFingerprint,
  signData,
  verifySignature,
};
