/**
 * Crypto Service
 * High-level API for cryptographic operations
 * Combines key generation, storage, and signing
 */

import * as keyGen from './keyGeneration';
import * as keyStorage from './keyStorage';

/**
 * Initialize user's cryptographic keys
 * Called during user registration
 * @param {String} userId - User ID
 * @param {String} password - User password (used for key encryption)
 * @returns {Promise<Object>} Public key JWK and fingerprint
 */
export const initializeUserKeys = async (userId, password) => {
  try {
    console.log('🔐 Initializing cryptographic keys for user:', userId);

    // Check if keys already exist
    const keysAlreadyExist = await keyStorage.keysExist(userId);
    if (keysAlreadyExist) {
      console.warn('⚠️ Keys already exist for this user');
      throw new Error('Keys already initialized for this user');
    }

    // Generate new key pair
    const keyPair = await keyGen.generateKeyPair();
    console.log('✓ Key pair generated');

    // Export keys to JWK format
    const publicKeyJWK = await keyGen.exportPublicKeyToJWK(keyPair.publicKey);
    const privateKeyJWK = await keyGen.exportPrivateKeyToJWK(keyPair.privateKey);
    console.log('✓ Keys exported to JWK format');

    // Generate public key fingerprint
    const fingerprint = await keyGen.generatePublicKeyFingerprint(publicKeyJWK);
    console.log('✓ Public key fingerprint generated:', fingerprint);

    // Store keys securely
    await keyStorage.storePrivateKey(userId, privateKeyJWK, password);
    await keyStorage.storePublicKey(userId, publicKeyJWK, fingerprint);
    console.log('✓ Keys stored securely');

    return {
      publicKeyJWK,
      fingerprint,
      success: true,
    };
  } catch (error) {
    console.error('❌ Error initializing keys:', error);
    throw error;
  }
};

/**
 * Get user's private key (requires password)
 * @param {String} userId - User ID
 * @param {String} password - User password
 * @returns {Promise<CryptoKey>} Private key
 */
export const getPrivateKeyForSigning = async (userId, password) => {
  try {
    const privateKeyJWK = await keyStorage.getPrivateKey(userId, password);
    const privateKey = await keyGen.importPrivateKeyFromJWK(privateKeyJWK);
    console.log('✓ Private key retrieved for signing');
    return privateKey;
  } catch (error) {
    console.error('❌ Error getting private key:', error);
    throw error;
  }
};

/**
 * Get user's public key
 * @param {String} userId - User ID
 * @returns {Promise<CryptoKey>} Public key
 */
export const getPublicKeyForVerification = async (userId) => {
  try {
    const publicKeyJWK = await keyStorage.getPublicKey(userId);
    const publicKey = await keyGen.importPublicKeyFromJWK(publicKeyJWK);
    console.log('✓ Public key retrieved for verification');
    return publicKey;
  } catch (error) {
    console.error('❌ Error getting public key:', error);
    throw error;
  }
};

/**
 * Sign a message with user's private key
 * @param {String} userId - User ID
 * @param {String} password - User password
 * @param {String} message - Message to sign
 * @returns {Promise<String>} Base64-encoded signature
 */
export const signMessage = async (userId, password, message) => {
  try {
    const privateKey = await getPrivateKeyForSigning(userId, password);
    const encoder = new TextEncoder();
    const data = encoder.encode(message);
    
    const signature = await keyGen.signData(privateKey, data);
    const signatureBase64 = btoa(String.fromCharCode(...new Uint8Array(signature)));
    
    console.log('✓ Message signed successfully');
    return signatureBase64;
  } catch (error) {
    console.error('❌ Error signing message:', error);
    throw error;
  }
};

/**
 * Verify a message signature
 * @param {String} userId - User ID
 * @param {String} message - Original message
 * @param {String} signatureBase64 - Base64-encoded signature
 * @returns {Promise<Boolean>} True if signature is valid
 */
export const verifyMessage = async (userId, message, signatureBase64) => {
  try {
    const publicKey = await getPublicKeyForVerification(userId);
    const encoder = new TextEncoder();
    const data = encoder.encode(message);
    
    const signature = new Uint8Array(atob(signatureBase64).split('').map(c => c.charCodeAt(0)));
    
    const isValid = await keyGen.verifySignature(publicKey, signature, data);
    console.log(`✓ Signature verification result: ${isValid}`);
    return isValid;
  } catch (error) {
    console.error('❌ Error verifying message:', error);
    throw error;
  }
};

/**
 * Get public key JWK for transmission to server
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Public key JWK
 */
export const getPublicKeyJWK = async (userId) => {
  try {
    const publicKeyJWK = await keyStorage.getPublicKey(userId);
    console.log('✓ Public key JWK retrieved');
    return publicKeyJWK;
  } catch (error) {
    console.error('❌ Error getting public key JWK:', error);
    throw error;
  }
};

/**
 * Export public key as PEM format (for display/sharing)
 * @param {String} userId - User ID
 * @returns {Promise<String>} Public key in PEM format
 */
export const exportPublicKeyAsPEM = async (userId) => {
  try {
    const publicKeyJWK = await keyStorage.getPublicKey(userId);
    const publicKey = await keyGen.importPublicKeyFromJWK(publicKeyJWK);
    
    // Export as SPKI (SubjectPublicKeyInfo)
    const spkiBuffer = await window.crypto.subtle.exportKey('spki', publicKey);
    const spkiArray = Array.from(new Uint8Array(spkiBuffer));
    const spkiString = btoa(String.fromCharCode(...spkiArray));
    
    // Format as PEM
    const pem = `-----BEGIN PUBLIC KEY-----\n${spkiString.match(/.{1,64}/g).join('\n')}\n-----END PUBLIC KEY-----`;
    
    console.log('✓ Public key exported as PEM');
    return pem;
  } catch (error) {
    console.error('❌ Error exporting public key as PEM:', error);
    throw error;
  }
};

/**
 * Check if user has initialized keys
 * @param {String} userId - User ID
 * @returns {Promise<Boolean>} True if keys exist
 */
export const hasUserKeys = async (userId) => {
  try {
    const exists = await keyStorage.keysExist(userId);
    console.log(`✓ User keys check: ${exists}`);
    return exists;
  } catch (error) {
    console.error('❌ Error checking user keys:', error);
    return false;
  }
};

// Expose to window for testing
if (typeof window !== 'undefined') {
  window.cryptoService = {
    initializeUserKeys,
    getPrivateKeyForSigning,
    getPublicKeyForVerification,
    signMessage,
    verifyMessage,
    getPublicKeyJWK,
    exportPublicKeyAsPEM,
    hasUserKeys,
  };
}

export default {
  initializeUserKeys,
  getPrivateKeyForSigning,
  getPublicKeyForVerification,
  signMessage,
  verifyMessage,
  getPublicKeyJWK,
  exportPublicKeyAsPEM,
  hasUserKeys,
};
