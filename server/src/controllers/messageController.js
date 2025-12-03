/**
 * Message Controller
 * Handles message storage and retrieval
 */

const logger = require('../utils/logger');
const ErrorResponse = require('../utils/errorResponse');
const Message = require('../models/Message');
const User = require('../models/User');

const getClientIp = (req) => {
  return req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;
};

/**
 * @desc    Send encrypted message
 * @route   POST /api/messages
 * @access  Private
 */
const sendMessage = async (req, res, next) => {
  try {
    const { recipientId, ciphertext, iv, authTag, sequenceNumber, timestamp } = req.body;
    const senderId = req.user._id;

    logger.info('Message send attempt', {
      senderId,
      recipientId,
      sequenceNumber,
      ip: getClientIp(req),
    });

    // Validation
    if (!recipientId || !ciphertext || !iv || !authTag || sequenceNumber === undefined || !timestamp) {
      logger.warn('Message with missing fields', {
        senderId,
        recipientId,
        ip: getClientIp(req),
      });
      return next(new ErrorResponse('Missing required fields', 400));
    }

    // Verify recipient exists
    const recipient = await User.findById(recipientId);
    if (!recipient) {
      logger.warn('Message to non-existent user', {
        senderId,
        recipientId,
        ip: getClientIp(req),
      });
      return next(new ErrorResponse('Recipient not found', 404));
    }

    // Prevent self-messaging
    if (senderId.toString() === recipientId.toString()) {
      logger.warn('Self-message attempt', {
        userId: senderId,
        ip: getClientIp(req),
      });
      return next(new ErrorResponse('Cannot send message to yourself', 400));
    }

    // Create conversation ID
    const conversationId = Message.getConversationId(senderId, recipientId);

    // Create message (only ciphertext stored)
    const message = new Message({
      senderId,
      recipientId,
      ciphertext,
      iv,
      authTag,
      sequenceNumber,
      timestamp,
      conversationId,
      status: 'SENT',
    });

    await message.save();

    logger.info('Message stored', {
      messageId: message._id,
      senderId,
      recipientId,
      sequenceNumber,
      ip: getClientIp(req),
    });

    res.status(201).json({
      success: true,
      message: 'Message sent',
      data: {
        messageId: message._id,
        status: message.status,
        timestamp: message.createdAt,
      },
    });
  } catch (error) {
    logger.error('Error in sendMessage', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

/**
 * @desc    Get messages for conversation
 * @route   GET /api/messages/:peerId
 * @access  Private
 */
const getMessages = async (req, res, next) => {
  try {
    const { peerId } = req.params;
    const userId = req.user._id;
    const { limit = 50, skip = 0 } = req.query;

    logger.info('Messages fetch attempt', {
      userId,
      peerId,
      limit,
      skip,
      ip: getClientIp(req),
    });

    // Verify peer exists
    const peer = await User.findById(peerId);
    if (!peer) {
      logger.warn('Messages fetch for non-existent user', {
        userId,
        peerId,
        ip: getClientIp(req),
      });
      return next(new ErrorResponse('User not found', 404));
    }

    // Get conversation ID
    const conversationId = Message.getConversationId(userId, peerId);

    // Fetch messages
    const messages = await Message.find({
      conversationId,
      $or: [
        { senderId: userId, recipientId: peerId },
        { senderId: peerId, recipientId: userId },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip))
      .select('senderId recipientId ciphertext iv authTag sequenceNumber timestamp status createdAt');

    // Count total messages
    const total = await Message.countDocuments({
      conversationId,
      $or: [
        { senderId: userId, recipientId: peerId },
        { senderId: peerId, recipientId: userId },
      ],
    });

    logger.info('Messages fetched', {
      userId,
      peerId,
      count: messages.length,
      total,
      ip: getClientIp(req),
    });

    res.status(200).json({
      success: true,
      data: {
        messages: messages.reverse(), // Return in chronological order
        total,
        limit: parseInt(limit),
        skip: parseInt(skip),
      },
    });
  } catch (error) {
    logger.error('Error in getMessages', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

/**
 * @desc    Mark message as delivered
 * @route   PUT /api/messages/:messageId/delivered
 * @access  Private
 */
const markDelivered = async (req, res, next) => {
  try {
    const { messageId } = req.params;
    const userId = req.user._id;

    const message = await Message.findById(messageId);
    if (!message) {
      return next(new ErrorResponse('Message not found', 404));
    }

    // Only recipient can mark as delivered
    if (message.recipientId.toString() !== userId.toString()) {
      logger.warn('Unauthorized message delivery mark', {
        userId,
        messageId,
        ip: getClientIp(req),
      });
      return next(new ErrorResponse('Unauthorized', 403));
    }

    await message.markDelivered();

    logger.info('Message marked delivered', {
      messageId,
      userId,
      ip: getClientIp(req),
    });

    res.status(200).json({
      success: true,
      data: { status: message.status },
    });
  } catch (error) {
    logger.error('Error in markDelivered', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

/**
 * @desc    Mark message as read
 * @route   PUT /api/messages/:messageId/read
 * @access  Private
 */
const markRead = async (req, res, next) => {
  try {
    const { messageId } = req.params;
    const userId = req.user._id;

    const message = await Message.findById(messageId);
    if (!message) {
      return next(new ErrorResponse('Message not found', 404));
    }

    // Only recipient can mark as read
    if (message.recipientId.toString() !== userId.toString()) {
      logger.warn('Unauthorized message read mark', {
        userId,
        messageId,
        ip: getClientIp(req),
      });
      return next(new ErrorResponse('Unauthorized', 403));
    }

    await message.markRead();

    logger.info('Message marked read', {
      messageId,
      userId,
      ip: getClientIp(req),
    });

    res.status(200).json({
      success: true,
      data: { status: message.status },
    });
  } catch (error) {
    logger.error('Error in markRead', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

/**
 * @desc    Get unread message count
 * @route   GET /api/messages/unread/count
 * @access  Private
 */
const getUnreadCount = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const unreadCount = await Message.countDocuments({
      recipientId: userId,
      status: 'SENT',
    });

    res.status(200).json({
      success: true,
      data: { unreadCount },
    });
  } catch (error) {
    logger.error('Error in getUnreadCount', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

module.exports = {
  sendMessage,
  getMessages,
  markDelivered,
  markRead,
  getUnreadCount,
};
