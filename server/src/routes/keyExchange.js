const express = require('express');
const {
  initiateKeyExchange,
  respondToKeyExchange,
  sendKeyConfirmation,
  getSessionStatus,
  deleteSession,
} = require('../controllers/keyExchangeController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Protected routes
router.post('/initiate', protect, initiateKeyExchange);
router.post('/respond', protect, respondToKeyExchange);
router.post('/confirm', protect, sendKeyConfirmation);
router.get('/session/:peerId', protect, getSessionStatus);
router.delete('/session/:peerId', protect, deleteSession);

module.exports = router;
