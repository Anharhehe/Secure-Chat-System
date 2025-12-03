/**
 * Message Encryption/Decryption Module
 * Implements AES-256-GCM encryption with sequence numbers and nonces
 * Uses custom AES-256-GCM implementation
 */

import { encryptAES256GCM, decryptAES256GCM } from './aesEncryption';

/**
 * Encrypt a message with AES-256-GCM
 * @param {String} plaintext - Message to encrypt
 * @param {ArrayBuffer} sessionKey - Session key (32 bytes)
 * @param {Number} sequenceNumber - Message sequence number
 * @returns {Promise<Object>} Encrypted message with IV and auth tag
 */
export const encryptMessage = async (plaintext, sessionKey, sequenceNumber) => {
  try {
    console.log(`📝 Encrypting message (seq: ${sequenceNumber})...`);

    // Step 1: Generate random IV (12 bytes for GCM)
    const iv = window.crypto.getRandomValues(new Uint8Array(12));

    // Step 2: Create plaintext packet with metadata
    const timestamp = Date.now();
    const plaintextPacket = {
      content: plaintext,
      sequenceNumber,
      timestamp,
    };

    const plaintextString = JSON.stringify(plaintextPacket);
    const plaintextBuffer = new TextEncoder().encode(plaintextString);

    // Step 3: Create Additional Authenticated Data (AAD)
    const aadData = new TextEncoder().encode(`${sequenceNumber}|${timestamp}`);

    // Step 4: Encrypt with custom AES-256-GCM
    const encrypted = encryptAES256GCM(
      plaintextBuffer,
      sessionKey,
      iv,
      aadData
    );

    const ciphertext = encrypted.ciphertext;
    const authTag = encrypted.authTag;

    console.log('✓ Message encrypted successfully');

    return {
      ciphertext: btoa(String.fromCharCode(...new Uint8Array(ciphertext))),
      iv: btoa(String.fromCharCode(...iv)),
      authTag: btoa(String.fromCharCode(...new Uint8Array(authTag))),
      sequenceNumber,
      timestamp,
    };
  } catch (error) {
    console.error('❌ Error encrypting message:', error);
    throw new Error(`Message encryption failed: ${error.message}`);
  }
};

/**
 * Decrypt a message with AES-256-GCM
 * @param {String} ciphertext - Base64-encoded ciphertext
 * @param {String} iv - Base64-encoded IV (nonce)
 * @param {String} authTag - Base64-encoded authentication tag
 * @param {ArrayBuffer} sessionKey - Session key (32 bytes)
 * @param {Number} sequenceNumber - Message sequence number
 * @param {Number} timestamp - Message timestamp
 * @returns {Promise<Object>} Decrypted plaintext packet
 */
export const decryptMessage = async (ciphertext, iv, authTag, sessionKey, sequenceNumber, timestamp) => {
  try {
    console.log(`📖 Decrypting message (seq: ${sequenceNumber})...`);

    // Step 1: Decode base64
    const ciphertextBuffer = Uint8Array.from(atob(ciphertext), c => c.charCodeAt(0));
    const ivBuffer = Uint8Array.from(atob(iv), c => c.charCodeAt(0));
    const authTagBuffer = Uint8Array.from(atob(authTag), c => c.charCodeAt(0));

    // Step 2: Create Additional Authenticated Data (AAD)
    const aadData = new TextEncoder().encode(`${sequenceNumber}|${timestamp}`);

    // Step 3: Decrypt with custom AES-256-GCM
    const plaintextBuffer = decryptAES256GCM(
      ciphertextBuffer.buffer,
      sessionKey,
      ivBuffer,
      authTagBuffer.buffer,
      aadData
    );

    // Step 4: Parse plaintext
    const plaintextString = new TextDecoder().decode(plaintextBuffer);
    const plaintextPacket = JSON.parse(plaintextString);

    console.log('✓ Message decrypted successfully');
    console.log('✓ Authentication tag verified - no tampering detected');

    return plaintextPacket;
  } catch (error) {
    console.error('❌ Error decrypting message:', error);
    if (error.message.includes('authentication tag')) {
      throw new Error('Message authentication failed - possible tampering detected');
    }
    throw new Error(`Message decryption failed: ${error.message}`);
  }
};

/**
 * Create encrypted message packet for transmission
 * @param {String} plaintext - Message content
 * @param {String} senderId - Sender user ID
 * @param {String} recipientId - Recipient user ID
 * @param {ArrayBuffer} sessionKey - Session key
 * @param {Number} sequenceNumber - Message sequence number
 * @returns {Promise<Object>} Encrypted message packet
 */
export const createEncryptedMessagePacket = async (
  plaintext,
  senderId,
  recipientId,
  sessionKey,
  sequenceNumber
) => {
  try {
    console.log('📦 Creating encrypted message packet...');

    // Encrypt the message
    const encrypted = await encryptMessage(plaintext, sessionKey, sequenceNumber);

    // Create packet
    const packet = {
      type: 'ENCRYPTED_MESSAGE',
      senderId,
      recipientId,
      ciphertext: encrypted.ciphertext,
      iv: encrypted.iv,
      authTag: encrypted.authTag,
      sequenceNumber: encrypted.sequenceNumber,
      timestamp: encrypted.timestamp,
    };

    console.log('✓ Encrypted message packet created');

    return packet;
  } catch (error) {
    console.error('❌ Error creating encrypted message packet:', error);
    throw error;
  }
};

/**
 * Decrypt message packet from transmission
 * @param {Object} packet - Encrypted message packet
 * @param {ArrayBuffer} sessionKey - Session key
 * @returns {Promise<Object>} Decrypted plaintext packet
 */
export const decryptMessagePacket = async (packet, sessionKey) => {
  try {
    console.log('📦 Decrypting message packet...');

    // Validate packet has required fields
    if (!packet.ciphertext || !packet.iv || !packet.authTag) {
      throw new Error('Missing required encryption fields in packet');
    }

    // Decrypt the message
    const plaintext = await decryptMessage(
      packet.ciphertext,
      packet.iv,
      packet.authTag,
      sessionKey,
      packet.sequenceNumber,
      packet.timestamp
    );

    console.log('✓ Message packet decrypted');

    return plaintext;
  } catch (error) {
    console.error('❌ Error decrypting message packet:', error);
    throw error;
  }
};

/**
 * Generate fresh IV for message encryption
 * @returns {Uint8Array} Random 12-byte IV
 */
export const generateFreshIV = () => {
  return window.crypto.getRandomValues(new Uint8Array(12));
};

/**
 * Verify message authenticity (check auth tag)
 * @param {String} ciphertext - Base64-encoded ciphertext
 * @param {String} iv - Base64-encoded IV
 * @param {ArrayBuffer} sessionKey - Session key
 * @param {Number} sequenceNumber - Sequence number
 * @param {Number} timestamp - Timestamp
 * @returns {Promise<Boolean>} True if authentic
 */
export const verifyMessageAuthenticity = async (
  ciphertext,
  iv,
  sessionKey,
  sequenceNumber,
  timestamp
) => {
  try {
    console.log('🔍 Verifying message authenticity...');

    // Try to decrypt - if auth tag is invalid, it will throw
    await decryptMessage(ciphertext, iv, sessionKey, sequenceNumber, timestamp);

    console.log('✓ Message authenticity verified');
    return true;
  } catch (error) {
    console.error('❌ Message authenticity verification failed:', error);
    return false;
  }
};

export default {
  encryptMessage,
  decryptMessage,
  createEncryptedMessagePacket,
  decryptMessagePacket,
  generateFreshIV,
  verifyMessageAuthenticity,
};
