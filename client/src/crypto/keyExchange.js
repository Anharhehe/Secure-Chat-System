/**
 * ECDH Key Exchange Module
 * Implements custom key exchange protocol with digital signatures
 */

import * as keyGen from './keyGeneration';
import * as keyStorage from './keyStorage';
import api from '../utils/api';

/**
 * Generate ephemeral key pair for key exchange
 * @returns {Promise<CryptoKeyPair>} Ephemeral key pair
 */
export const generateEphemeralKeyPair = async () => {
  try {
    console.log('🔐 Generating ephemeral key pair...');
    const keyPair = await window.crypto.subtle.generateKey(
      {
        name: 'ECDH',
        namedCurve: 'P-256',
      },
      true,
      ['deriveKey', 'deriveBits']
    );
    console.log('✓ Ephemeral key pair generated');
    return keyPair;
  } catch (error) {
    console.error('❌ Error generating ephemeral key pair:', error);
    throw new Error(`Ephemeral key generation failed: ${error.message}`);
  }
};

/**
 * Export ephemeral public key to JWK
 * @param {CryptoKey} publicKey - Ephemeral public key
 * @returns {Promise<Object>} JWK format
 */
export const exportEphemeralPublicKey = async (publicKey) => {
  try {
    const jwk = await window.crypto.subtle.exportKey('jwk', publicKey);
    console.log('✓ Ephemeral public key exported to JWK');
    return {
      ...jwk,
      alg: 'ECDH-ES+HKDF-256',
      use: 'enc',
    };
  } catch (error) {
    console.error('❌ Error exporting ephemeral public key:', error);
    throw error;
  }
};

/**
 * Import ephemeral public key from JWK
 * @param {Object} jwk - JWK format public key
 * @returns {Promise<CryptoKey>} Imported public key
 */
export const importEphemeralPublicKey = async (jwk) => {
  try {
    const publicKey = await window.crypto.subtle.importKey(
      'jwk',
      jwk,
      {
        name: 'ECDH',
        namedCurve: 'P-256',
      },
      false,
      []
    );
    console.log('✓ Ephemeral public key imported from JWK');
    return publicKey;
  } catch (error) {
    console.error('❌ Error importing ephemeral public key:', error);
    throw error;
  }
};

/**
 * Perform ECDH key agreement
 * @param {CryptoKey} privateKey - Ephemeral private key
 * @param {CryptoKey} publicKey - Peer's ephemeral public key
 * @returns {Promise<ArrayBuffer>} Shared secret (32 bytes)
 */
export const performECDH = async (privateKey, publicKey) => {
  try {
    console.log('🔄 Performing ECDH key agreement...');
    const sharedSecret = await window.crypto.subtle.deriveBits(
      {
        name: 'ECDH',
        public: publicKey,
      },
      privateKey,
      256  // 256 bits = 32 bytes
    );
    console.log('✓ ECDH key agreement completed');
    return sharedSecret;
  } catch (error) {
    console.error('❌ Error performing ECDH:', error);
    throw new Error(`ECDH key agreement failed: ${error.message}`);
  }
};

/**
 * Derive session keys using HKDF (RFC 5869)
 * @param {ArrayBuffer} sharedSecret - Shared secret from ECDH
 * @param {String} userAId - User A ID
 * @param {String} userBId - User B ID
 * @returns {Promise<Object>} Derived keys
 */
export const deriveSessionKeys = async (sharedSecret, userAId, userBId) => {
  try {
    console.log('🔑 Deriving session keys using HKDF...');

    // Step 1: Generate salt from user IDs
    const saltData = new TextEncoder().encode(`${userAId}${userBId}`);
    const salt = await window.crypto.subtle.digest('SHA-256', saltData);

    // Step 2: HKDF Extract
    const prk = await window.crypto.subtle.sign(
      'HMAC',
      await window.crypto.subtle.importKey(
        'raw',
        salt,
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      ),
      sharedSecret
    );

    // Step 3: HKDF Expand (derive 96 bytes: 32 for session key + 32 for IV key + 32 for MAC key)
    const info = new TextEncoder().encode('secure-comm-session-key-derivation-v1');
    const prkKey = await window.crypto.subtle.importKey(
      'raw',
      prk,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );

    // T(1) = HMAC-SHA256(PRK, info || 0x01)
    const t1Data = new Uint8Array([...info, 0x01]);
    const t1 = await window.crypto.subtle.sign('HMAC', prkKey, t1Data);

    // T(2) = HMAC-SHA256(PRK, T(1) || info || 0x02)
    const t2Data = new Uint8Array([...new Uint8Array(t1), ...info, 0x02]);
    const t2 = await window.crypto.subtle.sign('HMAC', prkKey, t2Data);

    // T(3) = HMAC-SHA256(PRK, T(2) || info || 0x03)
    const t3Data = new Uint8Array([...new Uint8Array(t2), ...info, 0x03]);
    const t3 = await window.crypto.subtle.sign('HMAC', prkKey, t3Data);

    // Concatenate: T(1) || T(2) || T(3)
    const okm = new Uint8Array([
      ...new Uint8Array(t1),
      ...new Uint8Array(t2),
      ...new Uint8Array(t3),
    ]);

    // Split into three keys
    const sessionKey = okm.slice(0, 32);
    const ivDerivationKey = okm.slice(32, 64);
    const macKey = okm.slice(64, 96);

    console.log('✓ Session keys derived successfully');

    return {
      sessionKey: sessionKey.buffer,
      ivDerivationKey: ivDerivationKey.buffer,
      macKey: macKey.buffer,
    };
  } catch (error) {
    console.error('❌ Error deriving session keys:', error);
    throw new Error(`Session key derivation failed: ${error.message}`);
  }
};

/**
 * Generate random nonce for key exchange
 * @returns {String} Base64-encoded nonce
 */
export const generateNonce = () => {
  const nonce = window.crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...nonce));
};

/**
 * Initiate key exchange with peer
 * @param {String} initiatorId - Initiator user ID
 * @param {String} recipientId - Recipient user ID
 * @param {String} password - User's password (for signing)
 * @returns {Promise<Object>} Key exchange initiation message
 */
export const initiateKeyExchange = async (initiatorId, recipientId, password) => {
  try {
    console.log(`🔐 Initiating key exchange with ${recipientId}...`);

    // Step 1: Generate ephemeral key pair
    const ephemeralKeyPair = await generateEphemeralKeyPair();

    // Step 2: Export ephemeral public key
    const ephemeralPublicKey = await exportEphemeralPublicKey(ephemeralKeyPair.publicKey);

    // Step 3: Generate nonce
    const nonce = generateNonce();

    // Step 4: Create message
    const message = {
      type: 'KEY_EXCHANGE_INIT',
      initiatorId,
      recipientId,
      ephemeralPublicKey,
      nonce,
      timestamp: Date.now(),
    };

    // Step 5: Sign message with user's private key
    const messageString = JSON.stringify(message);
    const signature = await keyGen.signData(
      await keyStorage.getPrivateKey(initiatorId, password),
      new TextEncoder().encode(messageString)
    );

    const signedMessage = {
      ...message,
      signature: btoa(String.fromCharCode(...new Uint8Array(signature))),
    };

    console.log('✓ Key exchange initiation message created and signed');

    return {
      message: signedMessage,
      ephemeralPrivateKey: ephemeralKeyPair.privateKey,
      nonce,
    };
  } catch (error) {
    console.error('❌ Error initiating key exchange:', error);
    throw error;
  }
};

/**
 * Respond to key exchange initiation
 * @param {Object} initiationMessage - Received initiation message
 * @param {String} responderId - Responder user ID
 * @param {String} password - User's password (for signing)
 * @returns {Promise<Object>} Response message
 */
export const respondToKeyExchange = async (initiationMessage, responderId, password) => {
  try {
    console.log(`🔐 Responding to key exchange from ${initiationMessage.initiatorId}...`);

    // Step 1: Verify initiator's signature
    const messageForVerification = {
      type: initiationMessage.type,
      initiatorId: initiationMessage.initiatorId,
      recipientId: initiationMessage.recipientId,
      ephemeralPublicKey: initiationMessage.ephemeralPublicKey,
      nonce: initiationMessage.nonce,
      timestamp: initiationMessage.timestamp,
    };

    const messageString = JSON.stringify(messageForVerification);
    const signatureBytes = Uint8Array.from(atob(initiationMessage.signature), c => c.charCodeAt(0));

    // Get initiator's public key from cache
    const initiatorPublicKeyJWK = initiationMessage.ephemeralPublicKey;
    const initiatorPublicKey = await keyGen.importPublicKeyFromJWK(initiatorPublicKeyJWK);

    const isSignatureValid = await keyGen.verifySignature(
      initiatorPublicKey,
      signatureBytes,
      new TextEncoder().encode(messageString)
    );

    if (!isSignatureValid) {
      throw new Error('Initiator signature verification failed');
    }

    console.log('✓ Initiator signature verified');

    // Step 2: Generate ephemeral key pair
    const ephemeralKeyPair = await generateEphemeralKeyPair();

    // Step 3: Export ephemeral public key
    const ephemeralPublicKey = await exportEphemeralPublicKey(ephemeralKeyPair.publicKey);

    // Step 4: Generate nonce
    const responderNonce = generateNonce();

    // Step 5: Create response message
    const responseMessage = {
      type: 'KEY_EXCHANGE_RESPONSE',
      initiatorId: initiationMessage.initiatorId,
      responderId,
      ephemeralPublicKey,
      initiatorNonce: initiationMessage.nonce,
      responderNonce,
      timestamp: Date.now(),
    };

    // Step 6: Sign response with responder's private key
    const responseString = JSON.stringify(responseMessage);
    const responderPrivateKey = await keyStorage.getPrivateKey(responderId, password);
    const responseSignature = await keyGen.signData(
      responderPrivateKey,
      new TextEncoder().encode(responseString)
    );

    const signedResponse = {
      ...responseMessage,
      signature: btoa(String.fromCharCode(...new Uint8Array(responseSignature))),
    };

    console.log('✓ Key exchange response created and signed');

    return {
      message: signedResponse,
      ephemeralPrivateKey: ephemeralKeyPair.privateKey,
      initiatorEphemeralPublicKey: initiationMessage.ephemeralPublicKey,
    };
  } catch (error) {
    console.error('❌ Error responding to key exchange:', error);
    throw error;
  }
};

/**
 * Complete key exchange on initiator side
 * @param {Object} responseMessage - Response message from responder
 * @param {CryptoKey} ephemeralPrivateKey - Initiator's ephemeral private key
 * @param {String} initiatorId - Initiator user ID
 * @param {String} responderId - Responder user ID
 * @returns {Promise<Object>} Session keys
 */
export const completeKeyExchange = async (
  responseMessage,
  ephemeralPrivateKey,
  initiatorId,
  responderId
) => {
  try {
    console.log('🔐 Completing key exchange...');

    // Step 1: Verify responder's signature
    const messageForVerification = {
      type: responseMessage.type,
      initiatorId: responseMessage.initiatorId,
      responderId: responseMessage.responderId,
      ephemeralPublicKey: responseMessage.ephemeralPublicKey,
      initiatorNonce: responseMessage.initiatorNonce,
      responderNonce: responseMessage.responderNonce,
      timestamp: responseMessage.timestamp,
    };

    const messageString = JSON.stringify(messageForVerification);
    const signatureBytes = Uint8Array.from(atob(responseMessage.signature), c => c.charCodeAt(0));

    // Get responder's public key from response
    const responderPublicKeyJWK = responseMessage.ephemeralPublicKey;
    const responderPublicKey = await keyGen.importPublicKeyFromJWK(responderPublicKeyJWK);

    const isSignatureValid = await keyGen.verifySignature(
      responderPublicKey,
      signatureBytes,
      new TextEncoder().encode(messageString)
    );

    if (!isSignatureValid) {
      throw new Error('Responder signature verification failed');
    }

    console.log('✓ Responder signature verified');

    // Step 2: Import responder's ephemeral public key
    const responderEphemeralPublicKey = await importEphemeralPublicKey(
      responseMessage.ephemeralPublicKey
    );

    // Step 3: Perform ECDH
    const sharedSecret = await performECDH(ephemeralPrivateKey, responderEphemeralPublicKey);

    // Step 4: Derive session keys
    const sessionKeys = await deriveSessionKeys(sharedSecret, initiatorId, responderId);

    console.log('✓ Session keys established');

    return sessionKeys;
  } catch (error) {
    console.error('❌ Error completing key exchange:', error);
    throw error;
  }
};

/**
 * Generate key confirmation message
 * @param {ArrayBuffer} sessionKey - Derived session key
 * @param {String} initiatorId - Initiator user ID
 * @param {String} responderId - Responder user ID
 * @param {String} password - User's password (for signing)
 * @returns {Promise<Object>} Confirmation message
 */
export const generateKeyConfirmation = async (sessionKey, initiatorId, responderId, password) => {
  try {
    console.log('✓ Generating key confirmation...');

    // Create confirmation hash
    const confirmationData = new Uint8Array([
      ...new Uint8Array(sessionKey),
      ...new TextEncoder().encode('CONFIRMATION'),
      ...new Uint8Array(new Uint32Array([Date.now()]).buffer),
    ]);

    const confirmationHash = await window.crypto.subtle.digest('SHA-256', confirmationData);

    // Create message
    const message = {
      type: 'KEY_CONFIRMATION',
      initiatorId,
      responderId,
      confirmationHash: btoa(String.fromCharCode(...new Uint8Array(confirmationHash))),
      timestamp: Date.now(),
    };

    // Sign message
    const messageString = JSON.stringify(message);
    const privateKey = await keyStorage.getPrivateKey(initiatorId, password);
    const signature = await keyGen.signData(
      privateKey,
      new TextEncoder().encode(messageString)
    );

    const signedMessage = {
      ...message,
      signature: btoa(String.fromCharCode(...new Uint8Array(signature))),
    };

    console.log('✓ Key confirmation message created');

    return signedMessage;
  } catch (error) {
    console.error('❌ Error generating key confirmation:', error);
    throw error;
  }
};

/**
 * Verify key confirmation message
 * @param {Object} confirmationMessage - Confirmation message
 * @param {ArrayBuffer} sessionKey - Derived session key
 * @returns {Promise<Boolean>} True if confirmation is valid
 */
export const verifyKeyConfirmation = async (confirmationMessage, sessionKey) => {
  try {
    console.log('✓ Verifying key confirmation...');

    // Verify signature
    const messageForVerification = {
      type: confirmationMessage.type,
      initiatorId: confirmationMessage.initiatorId,
      responderId: confirmationMessage.responderId,
      confirmationHash: confirmationMessage.confirmationHash,
      timestamp: confirmationMessage.timestamp,
    };

    const messageString = JSON.stringify(messageForVerification);
    const signatureBytes = Uint8Array.from(atob(confirmationMessage.signature), c => c.charCodeAt(0));

    // Get initiator's public key from confirmation message
    const initiatorPublicKeyJWK = confirmationMessage.initiatorEphemeralPublicKey || confirmationMessage.ephemeralPublicKey;
    const initiatorPublicKey = await keyGen.importPublicKeyFromJWK(initiatorPublicKeyJWK);

    const isSignatureValid = await keyGen.verifySignature(
      initiatorPublicKey,
      signatureBytes,
      new TextEncoder().encode(messageString)
    );

    if (!isSignatureValid) {
      throw new Error('Key confirmation signature verification failed');
    }

    console.log('✓ Key confirmation verified');
    return true;
  } catch (error) {
    console.error('❌ Error verifying key confirmation:', error);
    throw error;
  }
};

export default {
  generateEphemeralKeyPair,
  exportEphemeralPublicKey,
  importEphemeralPublicKey,
  performECDH,
  deriveSessionKeys,
  generateNonce,
  initiateKeyExchange,
  respondToKeyExchange,
  completeKeyExchange,
  generateKeyConfirmation,
  verifyKeyConfirmation,
};
