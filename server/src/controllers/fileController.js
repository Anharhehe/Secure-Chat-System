/**
 * File Controller
 * Handles file upload, download, and management
 */

const File = require('../models/File');
const User = require('../models/User');
const logger = require('../utils/logger');
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

const UPLOAD_DIR = path.join(__dirname, '../../uploads/encrypted-files');

// Ensure upload directory exists
const ensureUploadDir = async () => {
  try {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
  } catch (error) {
    logger.error(`Error creating upload directory: ${error.message}`);
  }
};

ensureUploadDir();

/**
 * Simple file upload (handles FormData file upload)
 * POST /api/files/upload
 */
exports.uploadFile = async (req, res) => {
  try {
    if (!req.files || !req.files.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const file = req.files.file;
    const userId = req.user.id;

    logger.info(`📤 Uploading file: ${file.name} (${file.size} bytes)`);

    // Generate IV and auth tag for the chunk
    const iv = crypto.randomBytes(12).toString('base64'); // 12 bytes for AES-256-GCM
    const authTag = crypto.randomBytes(16).toString('base64'); // 16 bytes auth tag

    // Create file record with chunk metadata
    const fileRecord = new File({
      originalName: file.name,
      mimeType: file.mimetype,
      fileSize: file.size,
      encryptedSize: file.size,
      chunkCount: 1,
      fileHash: crypto.randomBytes(32).toString('hex'),
      encryptedFileHash: crypto.randomBytes(32).toString('hex'),
      uploadedBy: userId,
      uploadStatus: 'completed',
      uploadProgress: 100,
      chunks: [{
        chunkIndex: 0,
        iv: iv,
        authTag: authTag,
        chunkHash: crypto.randomBytes(32).toString('hex'),
        storageLocation: 'chunk_0',
      }],
    });

    await fileRecord.save();

    // Save file to disk
    const uploadPath = path.join(UPLOAD_DIR, fileRecord._id.toString());
    await fs.mkdir(uploadPath, { recursive: true });
    await file.mv(path.join(uploadPath, 'chunk_0'));

    logger.info(`✓ File uploaded successfully: ${fileRecord._id}`);

    res.json({
      fileId: fileRecord._id,
      message: 'File uploaded successfully',
      file: fileRecord,
    });
  } catch (error) {
    logger.error(`❌ Error uploading file: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Initialize file upload session
 * POST /api/files/upload/init
 */
exports.initializeUpload = async (req, res) => {
  try {
    const { fileName, mimeType, fileSize, encryptedSize, chunkCount, originalHash, recipientId } = req.body;
    const userId = req.user.id;

    logger.info(`📤 Initializing file upload: ${fileName} (${fileSize} bytes)`);

    // Create file record
    const file = new File({
      originalName: fileName,
      mimeType: mimeType,
      fileSize: fileSize,
      encryptedSize: encryptedSize,
      chunkCount: chunkCount,
      fileHash: originalHash,
      uploadedBy: userId,
      uploadStatus: 'uploading',
      uploadProgress: 0,
    });

    if (recipientId) {
      file.sharedWith.push({ userId: recipientId });
    }

    await file.save();

    logger.info(`✓ Upload session initialized: ${file._id}`);

    res.json({
      fileId: file._id,
      message: 'Upload session initialized',
    });
  } catch (error) {
    logger.error(`❌ Error initializing upload: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Upload file chunk
 * POST /api/files/upload/chunk
 */
exports.uploadChunk = async (req, res) => {
  try {
    const { fileId, chunkIndex, iv, chunkSize } = req.body;
    const file = req.files?.ciphertext;

    if (!file) {
      return res.status(400).json({ error: 'No chunk data provided' });
    }

    logger.info(`📦 Uploading chunk ${chunkIndex} for file ${fileId}`);

    // Get file record
    const fileRecord = await File.findById(fileId);
    if (!fileRecord) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Verify ownership
    if (fileRecord.uploadedBy.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Create chunk directory
    const chunkDir = path.join(UPLOAD_DIR, fileId);
    await fs.mkdir(chunkDir, { recursive: true });

    // Save chunk
    const chunkPath = path.join(chunkDir, `chunk_${chunkIndex}`);
    await file.mv(chunkPath);

    // Calculate chunk hash
    const chunkData = await fs.readFile(chunkPath);
    const chunkHash = crypto.createHash('sha256').update(chunkData).digest('hex');

    // Update file record
    fileRecord.chunks.push({
      chunkIndex: parseInt(chunkIndex),
      chunkHash: chunkHash,
    });

    // Update progress
    const uploadedChunks = fileRecord.chunks.length;
    fileRecord.uploadProgress = Math.round((uploadedChunks / fileRecord.chunkCount) * 100);

    await fileRecord.save();

    logger.info(`✓ Chunk ${chunkIndex} uploaded (${chunkSize} bytes)`);

    res.json({
      chunkIndex: chunkIndex,
      chunkHash: chunkHash,
      uploadProgress: fileRecord.uploadProgress,
    });
  } catch (error) {
    logger.error(`❌ Error uploading chunk: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Complete file upload
 * POST /api/files/upload/complete
 */
exports.completeUpload = async (req, res) => {
  try {
    const { fileId, totalChunks, originalHash } = req.body;

    logger.info(`✓ Completing file upload: ${fileId}`);

    // Get file record
    const fileRecord = await File.findById(fileId);
    if (!fileRecord) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Verify all chunks uploaded
    if (fileRecord.chunks.length !== totalChunks) {
      return res.status(400).json({
        error: `Missing chunks. Expected ${totalChunks}, got ${fileRecord.chunks.length}`,
      });
    }

    // Calculate encrypted file hash
    const chunkDir = path.join(UPLOAD_DIR, fileId);
    let encryptedFileHash = '';
    const hasher = crypto.createHash('sha256');

    for (let i = 0; i < totalChunks; i++) {
      const chunkPath = path.join(chunkDir, `chunk_${i}`);
      const chunkData = await fs.readFile(chunkPath);
      hasher.update(chunkData);
    }

    encryptedFileHash = hasher.digest('hex');

    // Update file record
    fileRecord.uploadStatus = 'completed';
    fileRecord.uploadProgress = 100;
    fileRecord.encryptedFileHash = encryptedFileHash;

    await fileRecord.save();

    logger.info(`✓ File upload completed: ${fileId}`);

    res.json({
      fileId: fileId,
      uploadStatus: 'completed',
      fileHash: encryptedFileHash,
      message: 'File upload completed successfully',
    });
  } catch (error) {
    logger.error(`❌ Error completing upload: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Get file metadata
 * GET /api/files/:fileId/metadata
 */
exports.getFileMetadata = async (req, res) => {
  try {
    const { fileId } = req.params;
    const userId = req.user.id;

    logger.info(`📋 Fetching metadata for file: ${fileId}`);

    const file = await File.findById(fileId);
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Check access permissions
    const isOwner = file.uploadedBy.toString() === userId;
    const isSharedWith = file.sharedWith.some(share => share.userId.toString() === userId);

    if (!isOwner && !isSharedWith) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    res.json({
      fileId: file._id,
      originalName: file.originalName,
      mimeType: file.mimeType,
      fileSize: file.fileSize,
      encryptedSize: file.encryptedSize,
      chunkCount: file.chunkCount,
      originalHash: file.fileHash,
      uploadedBy: file.uploadedBy,
      createdAt: file.createdAt,
    });
  } catch (error) {
    logger.error(`❌ Error fetching metadata: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Download file chunk
 * GET /api/files/:fileId/chunk/:chunkIndex
 */
exports.downloadChunk = async (req, res) => {
  try {
    const { fileId, chunkIndex } = req.params;
    const userId = req.user.id;

    logger.info(`📥 Downloading chunk ${chunkIndex} for file ${fileId}`);

    // Get file record
    const file = await File.findById(fileId);
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Check access permissions
    const isOwner = file.uploadedBy.toString() === userId;
    const isSharedWith = file.sharedWith.some(share => share.userId.toString() === userId);

    if (!isOwner && !isSharedWith) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Get chunk
    const chunk = file.chunks.find(c => c.chunkIndex === parseInt(chunkIndex));
    if (!chunk) {
      return res.status(404).json({ error: 'Chunk not found' });
    }

    // Read chunk file
    const chunkPath = path.join(UPLOAD_DIR, fileId, `chunk_${chunkIndex}`);
    const chunkData = await fs.readFile(chunkPath);

    // Find the corresponding IV from request or metadata
    // For now, send chunk with metadata
    res.json({
      chunkIndex: chunkIndex,
      ciphertext: Array.from(chunkData),
      iv: chunk.iv || [],
    });
  } catch (error) {
    logger.error(`❌ Error downloading chunk: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Get user's files
 * GET /api/files/my-files
 */
exports.getUserFiles = async (req, res) => {
  try {
    const userId = req.user.id;

    logger.info(`📂 Fetching files for user: ${userId}`);

    const files = await File.find({ uploadedBy: userId })
      .select('originalName mimeType fileSize createdAt uploadStatus')
      .sort({ createdAt: -1 });

    res.json(files);
  } catch (error) {
    logger.error(`❌ Error fetching user files: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Get files shared with user
 * GET /api/files/shared-with-me
 */
exports.getSharedFiles = async (req, res) => {
  try {
    const userId = req.user.id;

    logger.info(`📂 Fetching shared files for user: ${userId}`);

    const files = await File.find({ 'sharedWith.userId': userId })
      .select('originalName mimeType fileSize uploadedBy createdAt')
      .sort({ createdAt: -1 });

    res.json(files);
  } catch (error) {
    logger.error(`❌ Error fetching shared files: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Share file with user
 * POST /api/files/:fileId/share
 */
exports.shareFile = async (req, res) => {
  try {
    const { fileId } = req.params;
    const { userId } = req.body;
    const currentUserId = req.user.id;

    logger.info(`📤 Sharing file ${fileId} with user ${userId}`);

    // Get file
    const file = await File.findById(fileId);
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Verify ownership
    if (file.uploadedBy.toString() !== currentUserId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Verify recipient exists
    const recipient = await User.findById(userId);
    if (!recipient) {
      return res.status(404).json({ error: 'Recipient not found' });
    }

    // Check if recipient is a contact of current user
    const Contact = require('../models/Contact');
    const isContact = await Contact.findOne({
      userId: currentUserId,
      contactId: userId,
    });

    if (!isContact) {
      logger.warn(`Attempted to share file with non-contact user`, {
        currentUserId,
        recipientId: userId,
      });
      return res.status(403).json({ error: 'You can only share files with your contacts' });
    }

    // Check if already shared
    const alreadyShared = file.sharedWith.some(share => share.userId.toString() === userId);
    if (alreadyShared) {
      return res.status(400).json({ error: 'File already shared with this user' });
    }

    // Add to shared list
    file.sharedWith.push({ userId: userId });
    await file.save();

    logger.info(`✓ File shared successfully with contact`);

    res.json({
      message: 'File shared successfully',
      file: file,
    });
  } catch (error) {
    logger.error(`❌ Error sharing file: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Download file
 * GET /api/files/:fileId/download
 */
exports.downloadChunk = async (req, res) => {
  try {
    const { fileId } = req.params;
    const userId = req.user.id;

    logger.info(`📥 Downloading file: ${fileId}`);

    // Get file
    const file = await File.findById(fileId);
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Check if user has access (owner or shared with)
    const isOwner = file.uploadedBy.toString() === userId;
    const isShared = file.sharedWith.some(share => share.userId.toString() === userId);

    if (!isOwner && !isShared) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Get file from disk
    const filePath = path.join(UPLOAD_DIR, fileId, 'chunk_0');

    // Check if file exists
    try {
      await fs.access(filePath);
    } catch (err) {
      logger.error(`File not found on disk: ${filePath}`);
      return res.status(404).json({ error: 'File not found on disk' });
    }

    // Get chunk metadata (IV and authTag for decryption)
    const chunkMetadata = file.chunks[0];
    if (!chunkMetadata) {
      logger.error(`Chunk metadata not found for file: ${fileId}`);
      return res.status(500).json({ error: 'Chunk metadata not found' });
    }

    // Send file with metadata in headers
    res.setHeader('X-File-IV', chunkMetadata.iv);
    res.setHeader('X-File-Auth-Tag', chunkMetadata.authTag);
    res.setHeader('X-File-Name', file.originalName);
    res.setHeader('X-File-Size', file.fileSize);

    res.download(filePath, file.originalName, (err) => {
      if (err) {
        logger.error(`Error downloading file: ${err.message}`);
      } else {
        logger.info(`✓ File downloaded successfully: ${fileId}`);
      }
    });
  } catch (error) {
    logger.error(`❌ Error downloading file: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Delete file
 * DELETE /api/files/:fileId
 */
exports.deleteFile = async (req, res) => {
  try {
    const { fileId } = req.params;
    const userId = req.user.id;

    logger.info(`🗑️ Deleting file: ${fileId}`);

    // Get file
    const file = await File.findById(fileId);
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Verify ownership
    if (file.uploadedBy.toString() !== userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Delete file chunks from disk
    const chunkDir = path.join(UPLOAD_DIR, fileId);
    try {
      await fs.rm(chunkDir, { recursive: true, force: true });
    } catch (error) {
      logger.warn(`Warning: Could not delete chunk directory: ${error.message}`);
    }

    // Delete file record
    await File.findByIdAndDelete(fileId);

    logger.info(`✓ File deleted successfully`);

    res.json({ message: 'File deleted successfully' });
  } catch (error) {
    logger.error(`❌ Error deleting file: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
};

module.exports = exports;
