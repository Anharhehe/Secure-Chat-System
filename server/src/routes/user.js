const express = require('express');
const { protect } = require('../middleware/auth');
const User = require('../models/User');
const logger = require('../utils/logger');

const router = express.Router();

// @desc    Get all users (public key only)
// @route   GET /api/users
// @access  Private
router.get('/', protect, async (req, res, next) => {
  try {
    const currentUserId = req.user._id;
    
    // Get all users except current user
    const users = await User.find({ _id: { $ne: currentUserId } })
      .select('_id name email createdAt')
      .lean();

    logger.info('All users fetched', {
      userId: currentUserId,
      count: users.length,
    });

    res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    logger.error('Error fetching users', {
      error: error.message,
      userId: req.user._id,
    });
    next(error);
  }
});

// @desc    Get user by ID (public key only)
// @route   GET /api/users/:id
// @access  Public
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const user = await User.findById(id)
      .select('_id name email createdAt')
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    logger.info('User fetched by ID', { userId: id });

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    logger.error('Error fetching user by ID', {
      error: error.message,
      userId: req.params.id,
    });
    next(error);
  }
});

// @desc    Update user profile
// @route   PUT /api/users/:id
// @access  Private
router.put('/:id', protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Update user profile endpoint - to be implemented'
  });
});

module.exports = router;
