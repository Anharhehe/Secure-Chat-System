const express = require('express');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @desc    Send message
// @route   POST /api/messages
// @access  Private
router.post('/', protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Send message endpoint - to be implemented'
  });
});

// @desc    Get messages
// @route   GET /api/messages
// @access  Private
router.get('/', protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Get messages endpoint - to be implemented'
  });
});

module.exports = router;
