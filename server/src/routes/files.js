/**
 * File Routes
 * Handles file upload, download, and management endpoints
 */

const express = require('express');
const router = express.Router();
const fileController = require('../controllers/fileController');
const { protect } = require('../middleware/auth');

// All file routes require authentication
router.use(protect);

// Simple upload endpoint (for direct file upload)
router.post('/upload', fileController.uploadFile);

// Chunked upload routes
router.post('/upload/init', fileController.initializeUpload);
router.post('/upload/chunk', fileController.uploadChunk);
router.post('/upload/complete', fileController.completeUpload);

// Download routes
router.get('/:fileId/download', fileController.downloadChunk);
router.get('/:fileId/metadata', fileController.getFileMetadata);
router.get('/:fileId/chunk/:chunkIndex', fileController.downloadChunk);

// File management routes
router.get('/my-files', fileController.getUserFiles);
router.get('/shared-with-me', fileController.getSharedFiles);
router.post('/:fileId/share', fileController.shareFile);
router.delete('/:fileId', fileController.deleteFile);

module.exports = router;
