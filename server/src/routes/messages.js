const express = require('express');
const {
  sendMessage,
  getMessages,
  markDelivered,
  markRead,
  getUnreadCount,
} = require('../controllers/messageController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Protected routes
router.post('/', protect, sendMessage);
router.get('/:peerId', protect, getMessages);
router.put('/:messageId/delivered', protect, markDelivered);
router.put('/:messageId/read', protect, markRead);
router.get('/unread/count', protect, getUnreadCount);

module.exports = router;
