/**
 * File Encryption Service
 * Handles end-to-end file encryption with chunking
 * Uses custom AES-256-GCM implementation
 */

import { encryptAES256GCM, decryptAES256GCM } from './aesEncryption';

const CHUNK_SIZE = 1024 * 1024; // 1MB chunks

/**
 * Calculate SHA-256 hash of data
 * @param {ArrayBuffer} data - Data to hash
 * @returns {Promise<string>} Hex string hash
 */
export const calculateHash = async (data) => {
  try {
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    console.log('✓ Hash calculated');
    return hashHex;
  } catch (error) {
    console.error('❌ Error calculating hash:', error);
    throw error;
  }
};

/**
 * Split file into chunks
 * @param {File} file - File to chunk
 * @param {number} chunkSize - Size of each chunk in bytes
 * @returns {Promise<Array>} Array of chunks
 */
export const chunkFile = async (file, chunkSize = CHUNK_SIZE) => {
  try {
    console.log(`📦 Chunking file: ${file.name} (${file.size} bytes)`);
    
    const chunks = [];
    let offset = 0;
    let chunkIndex = 0;

    while (offset < file.size) {
      const end = Math.min(offset + chunkSize, file.size);
      const chunk = file.slice(offset, end);
      const arrayBuffer = await chunk.arrayBuffer();
      
      chunks.push({
        index: chunkIndex,
        data: arrayBuffer,
        size: arrayBuffer.byteLength,
      });

      offset = end;
      chunkIndex++;
    }

    console.log(`✓ File split into ${chunks.length} chunks`);
    return chunks;
  } catch (error) {
    console.error('❌ Error chunking file:', error);
    throw error;
  }
};

/**
 * Encrypt a single chunk with AES-256-GCM
 * @param {ArrayBuffer} chunkData - Chunk data to encrypt
 * @param {ArrayBuffer} sessionKey - Session key for encryption
 * @returns {Promise<Object>} Encrypted chunk with IV and auth tag
 */
export const encryptChunk = async (chunkData, sessionKey) => {
  try {
    // Generate random IV
    const iv = crypto.getRandomValues(new Uint8Array(12));

    // Import the session key
    const key = await crypto.subtle.importKey(
      'raw',
      sessionKey,
      { name: 'AES-GCM' },
      false,
      ['encrypt']
    );

    // Encrypt the chunk
    const encryptedData = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      chunkData
    );

    console.log('✓ Chunk encrypted with AES-256-GCM');

    return {
      iv: Array.from(iv),
      ciphertext: new Uint8Array(encryptedData),
      size: encryptedData.byteLength,
    };
  } catch (error) {
    console.error('❌ Error encrypting chunk:', error);
    throw error;
  }
};

/**
 * Decrypt a single chunk with AES-256-GCM
 * @param {Object} encryptedChunk - Encrypted chunk with IV and ciphertext
 * @param {ArrayBuffer} sessionKey - Session key for decryption
 * @returns {Promise<ArrayBuffer>} Decrypted chunk data
 */
export const decryptChunk = async (encryptedChunk, sessionKey) => {
  try {
    const iv = new Uint8Array(encryptedChunk.iv);
    const ciphertext = new Uint8Array(encryptedChunk.ciphertext);

    // Import the session key
    const key = await crypto.subtle.importKey(
      'raw',
      sessionKey,
      { name: 'AES-GCM' },
      false,
      ['decrypt']
    );

    // Decrypt the chunk
    const decryptedData = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      ciphertext
    );

    console.log('✓ Chunk decrypted successfully');
    return decryptedData;
  } catch (error) {
    console.error('❌ Error decrypting chunk:', error);
    throw error;
  }
};

/**
 * Encrypt all chunks of a file
 * @param {Array} chunks - Array of file chunks
 * @param {ArrayBuffer} sessionKey - Session key for encryption
 * @returns {Promise<Array>} Array of encrypted chunks
 */
export const encryptAllChunks = async (chunks, sessionKey) => {
  try {
    console.log(`🔐 Encrypting ${chunks.length} chunks...`);
    
    const encryptedChunks = [];
    
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const encrypted = await encryptChunk(chunk.data, sessionKey);
      
      encryptedChunks.push({
        index: chunk.index,
        ...encrypted,
      });

      // Log progress
      const progress = Math.round(((i + 1) / chunks.length) * 100);
      console.log(`📊 Encryption progress: ${progress}%`);
    }

    console.log('✓ All chunks encrypted');
    return encryptedChunks;
  } catch (error) {
    console.error('❌ Error encrypting all chunks:', error);
    throw error;
  }
};

/**
 * Decrypt all chunks of a file
 * @param {Array} encryptedChunks - Array of encrypted chunks
 * @param {ArrayBuffer} sessionKey - Session key for decryption
 * @returns {Promise<Array>} Array of decrypted chunks
 */
export const decryptAllChunks = async (encryptedChunks, sessionKey) => {
  try {
    console.log(`🔓 Decrypting ${encryptedChunks.length} chunks...`);
    
    const decryptedChunks = [];
    
    for (let i = 0; i < encryptedChunks.length; i++) {
      const encrypted = encryptedChunks[i];
      const decrypted = await decryptChunk(encrypted, sessionKey);
      
      decryptedChunks.push({
        index: encrypted.index,
        data: decrypted,
      });

      // Log progress
      const progress = Math.round(((i + 1) / encryptedChunks.length) * 100);
      console.log(`📊 Decryption progress: ${progress}%`);
    }

    console.log('✓ All chunks decrypted');
    return decryptedChunks;
  } catch (error) {
    console.error('❌ Error decrypting all chunks:', error);
    throw error;
  }
};

/**
 * Reconstruct file from chunks
 * @param {Array} chunks - Array of chunks with data
 * @param {string} fileName - Original file name
 * @param {string} mimeType - MIME type of file
 * @returns {Blob} Reconstructed file blob
 */
export const reconstructFile = (chunks, fileName, mimeType) => {
  try {
    console.log(`📁 Reconstructing file: ${fileName}`);
    
    // Sort chunks by index
    const sortedChunks = chunks.sort((a, b) => a.index - b.index);
    
    // Combine all chunks
    const blobParts = sortedChunks.map(chunk => chunk.data);
    const blob = new Blob(blobParts, { type: mimeType });

    console.log(`✓ File reconstructed (${blob.size} bytes)`);
    return blob;
  } catch (error) {
    console.error('❌ Error reconstructing file:', error);
    throw error;
  }
};

/**
 * Verify file integrity using hash
 * @param {Blob} file - File to verify
 * @param {string} expectedHash - Expected SHA-256 hash
 * @returns {Promise<boolean>} True if hash matches
 */
export const verifyFileIntegrity = async (file, expectedHash) => {
  try {
    console.log('🔍 Verifying file integrity...');
    
    const arrayBuffer = await file.arrayBuffer();
    const actualHash = await calculateHash(arrayBuffer);
    
    const isValid = actualHash === expectedHash;
    
    if (isValid) {
      console.log('✓ File integrity verified');
    } else {
      console.error('❌ File integrity check failed');
    }
    
    return isValid;
  } catch (error) {
    console.error('❌ Error verifying file integrity:', error);
    throw error;
  }
};

export default {
  calculateHash,
  chunkFile,
  encryptChunk,
  decryptChunk,
  encryptAllChunks,
  decryptAllChunks,
  reconstructFile,
  verifyFileIntegrity,
  CHUNK_SIZE,
};
