/**
 * File Upload Service
 * Handles encrypted file uploads to the server
 */

import api from '../utils/api';
import fileEncryption from '../crypto/fileEncryption';

/**
 * Upload encrypted file to server
 * @param {File} file - File to upload
 * @param {ArrayBuffer} sessionKey - Session key for encryption
 * @param {string} recipientId - ID of recipient (for shared files)
 * @param {Function} onProgress - Progress callback
 * @returns {Promise<Object>} Upload response with file metadata
 */
export const uploadEncryptedFile = async (
  file,
  sessionKey,
  recipientId = null,
  onProgress = null
) => {
  try {
    console.log(`📤 Starting file upload: ${file.name}`);

    // Step 1: Calculate original file hash
    const originalArrayBuffer = await file.arrayBuffer();
    const originalHash = await fileEncryption.calculateHash(originalArrayBuffer);
    console.log(`📋 Original file hash: ${originalHash}`);

    // Step 2: Chunk the file
    const chunks = await fileEncryption.chunkFile(file);
    const totalChunks = chunks.length;

    // Step 3: Encrypt all chunks
    const encryptedChunks = await fileEncryption.encryptAllChunks(
      chunks,
      sessionKey
    );

    // Step 4: Calculate encrypted file hash
    const encryptedData = encryptedChunks.reduce((acc, chunk) => {
      return acc + chunk.size;
    }, 0);
    console.log(`🔐 Total encrypted size: ${encryptedData} bytes`);

    // Step 5: Initiate upload session
    const initResponse = await api.post('/files/upload/init', {
      fileName: file.name,
      mimeType: file.type,
      fileSize: file.size,
      encryptedSize: encryptedData,
      chunkCount: totalChunks,
      originalHash: originalHash,
      recipientId: recipientId,
    });

    const fileId = initResponse.data.fileId;
    console.log(`✓ Upload session initiated: ${fileId}`);

    // Step 6: Upload each chunk
    for (let i = 0; i < encryptedChunks.length; i++) {
      const encryptedChunk = encryptedChunks[i];
      
      const formData = new FormData();
      formData.append('fileId', fileId);
      formData.append('chunkIndex', encryptedChunk.index);
      formData.append('iv', JSON.stringify(encryptedChunk.iv));
      formData.append('ciphertext', new Blob([encryptedChunk.ciphertext]));
      formData.append('chunkSize', encryptedChunk.size);

      await api.post('/files/upload/chunk', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // Report progress
      const progress = Math.round(((i + 1) / totalChunks) * 100);
      console.log(`📊 Upload progress: ${progress}%`);
      
      if (onProgress) {
        onProgress(progress);
      }
    }

    // Step 7: Complete upload
    const completeResponse = await api.post('/files/upload/complete', {
      fileId: fileId,
      totalChunks: totalChunks,
      originalHash: originalHash,
    });

    console.log('✓ File upload completed successfully');
    return completeResponse.data;
  } catch (error) {
    console.error('❌ Error uploading file:', error);
    throw error;
  }
};

/**
 * Download encrypted file from server
 * @param {string} fileId - ID of file to download
 * @param {ArrayBuffer} sessionKey - Session key for decryption
 * @param {Function} onProgress - Progress callback
 * @returns {Promise<Blob>} Decrypted file blob
 */
export const downloadEncryptedFile = async (
  fileId,
  sessionKey,
  onProgress = null
) => {
  try {
    console.log(`📥 Starting file download: ${fileId}`);

    // Step 1: Get file metadata
    const metadataResponse = await api.get(`/files/${fileId}/metadata`);
    const fileMetadata = metadataResponse.data;
    
    console.log(`📋 File: ${fileMetadata.originalName}`);
    console.log(`📊 Chunks: ${fileMetadata.chunkCount}`);

    // Step 2: Download all chunks
    const encryptedChunks = [];
    
    for (let i = 0; i < fileMetadata.chunkCount; i++) {
      const chunkResponse = await api.get(`/files/${fileId}/chunk/${i}`, {
        responseType: 'arraybuffer',
      });

      const chunkData = JSON.parse(
        new TextDecoder().decode(chunkResponse.data)
      );

      encryptedChunks.push({
        index: i,
        iv: chunkData.iv,
        ciphertext: new Uint8Array(chunkData.ciphertext),
      });

      // Report progress
      const progress = Math.round(((i + 1) / fileMetadata.chunkCount) * 100);
      console.log(`📊 Download progress: ${progress}%`);
      
      if (onProgress) {
        onProgress(progress);
      }
    }

    // Step 3: Decrypt all chunks
    const decryptedChunks = await fileEncryption.decryptAllChunks(
      encryptedChunks,
      sessionKey
    );

    // Step 4: Reconstruct file
    const fileBlob = fileEncryption.reconstructFile(
      decryptedChunks,
      fileMetadata.originalName,
      fileMetadata.mimeType
    );

    // Step 5: Verify integrity
    const isValid = await fileEncryption.verifyFileIntegrity(
      fileBlob,
      fileMetadata.originalHash
    );

    if (!isValid) {
      throw new Error('File integrity verification failed');
    }

    console.log('✓ File download and decryption completed');
    return fileBlob;
  } catch (error) {
    console.error('❌ Error downloading file:', error);
    throw error;
  }
};

/**
 * Get list of user's files
 * @returns {Promise<Array>} Array of file metadata
 */
export const getUserFiles = async () => {
  try {
    const response = await api.get('/files/my-files');
    return response.data;
  } catch (error) {
    console.error('❌ Error fetching user files:', error);
    throw error;
  }
};

/**
 * Get list of shared files
 * @returns {Promise<Array>} Array of shared file metadata
 */
export const getSharedFiles = async () => {
  try {
    const response = await api.get('/files/shared-with-me');
    return response.data;
  } catch (error) {
    console.error('❌ Error fetching shared files:', error);
    throw error;
  }
};

/**
 * Share file with another user
 * @param {string} fileId - ID of file to share
 * @param {string} userId - ID of user to share with
 * @returns {Promise<Object>} Share response
 */
export const shareFile = async (fileId, userId) => {
  try {
    const response = await api.post(`/files/${fileId}/share`, {
      userId: userId,
    });
    console.log('✓ File shared successfully');
    return response.data;
  } catch (error) {
    console.error('❌ Error sharing file:', error);
    throw error;
  }
};

/**
 * Delete file
 * @param {string} fileId - ID of file to delete
 * @returns {Promise<Object>} Delete response
 */
export const deleteFile = async (fileId) => {
  try {
    const response = await api.delete(`/files/${fileId}`);
    console.log('✓ File deleted successfully');
    return response.data;
  } catch (error) {
    console.error('❌ Error deleting file:', error);
    throw error;
  }
};

export default {
  uploadEncryptedFile,
  downloadEncryptedFile,
  getUserFiles,
  getSharedFiles,
  shareFile,
  deleteFile,
};
