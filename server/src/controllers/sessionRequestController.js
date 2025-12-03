/**
 * Session Request Controller
 * Handles session initiation requests
 */

const logger = require('../utils/logger');
const ErrorResponse = require('../utils/errorResponse');
const SessionRequest = require('../models/SessionRequest');
const User = require('../models/User');
const socketManager = require('../utils/socketManager');

const getClientIp = (req) => {
  return req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;
};

/**
 * @desc    Send session request
 * @route   POST /api/session-requests
 * @access  Private
 */
const sendSessionRequest = async (req, res, next) => {
  try {
    const { recipientId, message } = req.body;
    const senderId = req.user._id;

    logger.info('Session request send attempt', {
      senderId,
      recipientId,
      ip: getClientIp(req),
    });

    // Validation
    if (!recipientId) {
      return next(new ErrorResponse('Recipient ID is required', 400));
    }

    // Verify recipient exists
    const recipient = await User.findById(recipientId);
    if (!recipient) {
      logger.warn('Session request to non-existent user', {
        senderId,
        recipientId,
        ip: getClientIp(req),
      });
      return next(new ErrorResponse('Recipient not found', 404));
    }

    // Prevent self-requests
    if (senderId.toString() === recipientId.toString()) {
      return next(new ErrorResponse('Cannot send request to yourself', 400));
    }

    // Check if request already exists
    const existingRequest = await SessionRequest.findOne({
      $or: [
        { senderId, recipientId, status: 'PENDING' },
        { senderId: recipientId, recipientId: senderId, status: 'PENDING' },
      ],
    });

    if (existingRequest) {
      // If the other user sent the request, return it so they can accept
      if (existingRequest.senderId.toString() === recipientId.toString()) {
        return res.status(200).json({
          success: true,
          message: 'Request already exists from this user. Please check your session requests.',
          data: {
            requestId: existingRequest._id,
            status: 'PENDING',
            fromUser: recipientId,
          },
        });
      }
      // If we sent the request, inform the user
      return res.status(200).json({
        success: true,
        message: 'You already sent a request to this user. Waiting for their response...',
        data: {
          requestId: existingRequest._id,
          status: 'PENDING',
        },
      });
    }

    // Create request
    const sessionRequest = new SessionRequest({
      senderId,
      recipientId,
      message: message || 'Wants to start an encrypted chat session',
      status: 'PENDING',
    });

    await sessionRequest.save();

    logger.info('Session request created', {
      requestId: sessionRequest._id,
      senderId,
      recipientId,
      ip: getClientIp(req),
    });

    // Notify recipient via socket
    socketManager.sendToUser(recipientId.toString(), 'sessionRequest:new', {
      requestId: sessionRequest._id,
      senderId: senderId.toString(),
      senderName: req.user.name || req.user.email,
      message: sessionRequest.message,
      timestamp: sessionRequest.createdAt,
    });

    res.status(201).json({
      success: true,
      message: 'Session request sent',
      data: {
        requestId: sessionRequest._id,
        status: sessionRequest.status,
      },
    });
  } catch (error) {
    logger.error('Error in sendSessionRequest', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

/**
 * @desc    Get pending session requests
 * @route   GET /api/session-requests/pending
 * @access  Private
 */
const getPendingRequests = async (req, res, next) => {
  try {
    const userId = req.user._id;

    logger.info('Pending requests fetch attempt', {
      userId,
      ip: getClientIp(req),
    });

    const requests = await SessionRequest.getPendingRequests(userId);

    logger.info('Pending requests fetched', {
      userId,
      count: requests.length,
      ip: getClientIp(req),
    });

    res.status(200).json({
      success: true,
      data: requests,
    });
  } catch (error) {
    logger.error('Error in getPendingRequests', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

/**
 * @desc    Accept session request
 * @route   PUT /api/session-requests/:requestId/accept
 * @access  Private
 */
const acceptSessionRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;
    const userId = req.user._id;

    logger.info('Session request accept attempt', {
      requestId,
      userId,
      ip: getClientIp(req),
    });

    const sessionRequest = await SessionRequest.findById(requestId);
    if (!sessionRequest) {
      return next(new ErrorResponse('Request not found', 404));
    }

    // Verify user is recipient
    if (sessionRequest.recipientId.toString() !== userId.toString()) {
      logger.warn('Unauthorized session request accept', {
        requestId,
        userId,
        ip: getClientIp(req),
      });
      return next(new ErrorResponse('Unauthorized', 403));
    }

    // Accept request
    await sessionRequest.accept();

    logger.info('Session request accepted', {
      requestId,
      senderId: sessionRequest.senderId,
      recipientId: sessionRequest.recipientId,
      ip: getClientIp(req),
    });

    // Notify sender via socket
    socketManager.sendToUser(sessionRequest.senderId.toString(), 'sessionRequest:accepted', {
      requestId: sessionRequest._id,
      recipientId: userId.toString(),
      recipientName: req.user.name || req.user.email,
      timestamp: sessionRequest.respondedAt,
    });

    res.status(200).json({
      success: true,
      message: 'Session request accepted',
      data: {
        requestId: sessionRequest._id,
        status: sessionRequest.status,
      },
    });
  } catch (error) {
    logger.error('Error in acceptSessionRequest', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

/**
 * @desc    Reject session request
 * @route   PUT /api/session-requests/:requestId/reject
 * @access  Private
 */
const rejectSessionRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;
    const userId = req.user._id;

    logger.info('Session request reject attempt', {
      requestId,
      userId,
      ip: getClientIp(req),
    });

    const sessionRequest = await SessionRequest.findById(requestId);
    if (!sessionRequest) {
      return next(new ErrorResponse('Request not found', 404));
    }

    // Verify user is recipient
    if (sessionRequest.recipientId.toString() !== userId.toString()) {
      logger.warn('Unauthorized session request reject', {
        requestId,
        userId,
        ip: getClientIp(req),
      });
      return next(new ErrorResponse('Unauthorized', 403));
    }

    // Reject request
    await sessionRequest.reject();

    logger.info('Session request rejected', {
      requestId,
      senderId: sessionRequest.senderId,
      recipientId: sessionRequest.recipientId,
      ip: getClientIp(req),
    });

    // Notify sender via socket
    socketManager.sendToUser(sessionRequest.senderId.toString(), 'sessionRequest:rejected', {
      requestId: sessionRequest._id,
      recipientId: userId.toString(),
      timestamp: sessionRequest.respondedAt,
    });

    res.status(200).json({
      success: true,
      message: 'Session request rejected',
      data: {
        requestId: sessionRequest._id,
        status: sessionRequest.status,
      },
    });
  } catch (error) {
    logger.error('Error in rejectSessionRequest', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

module.exports = {
  sendSessionRequest,
  getPendingRequests,
  acceptSessionRequest,
  rejectSessionRequest,
};
