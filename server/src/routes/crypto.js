const express = require('express');
const {
  storePublicKey,
  getPublicKey,
  getPublicKeysBatch,
  verifyKeyOwnership,
  getKeyStats,
  deletePublicKey,
} = require('../controllers/cryptoController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Public routes
router.get('/keys/:userId', getPublicKey);

// Protected routes
router.post('/keys', protect, storePublicKey);
router.post('/keys/batch', protect, getPublicKeysBatch);
router.post('/keys/verify', protect, verifyKeyOwnership);
router.get('/stats', protect, getKeyStats);
router.delete('/keys', protect, deletePublicKey);

module.exports = router;
