/**
 * Key Exchange Controller
 * Handles ECDH key exchange protocol on server
 */

const logger = require('../utils/logger');
const ErrorResponse = require('../utils/errorResponse');
const Session = require('../models/Session');

const getClientIp = (req) => {
  return req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;
};

/**
 * @desc    Initiate key exchange
 * @route   POST /api/crypto/key-exchange/initiate
 * @access  Private
 */
const initiateKeyExchange = async (req, res, next) => {
  try {
    const { initiatorId, recipientId, ephemeralPublicKey, nonce, timestamp, signature } = req.body;
    const userId = req.user._id;

    logger.info('Key exchange initiation received', {
      initiatorId,
      recipientId,
      ip: getClientIp(req),
    });

    // Validation
    if (!initiatorId || !recipientId || !ephemeralPublicKey || !nonce || !signature) {
      logger.warn('Key exchange initiation with missing fields', {
        userId,
        ip: getClientIp(req),
      });
      return next(new ErrorResponse('Missing required fields', 400));
    }

    // Verify initiator is authenticated user
    if (initiatorId !== userId.toString()) {
      logger.warn('Key exchange initiation with mismatched user', {
        userId,
        initiatorId,
        ip: getClientIp(req),
      });
      return next(new ErrorResponse('Initiator ID must match authenticated user', 403));
    }

    // Check timestamp freshness (within 5 minutes)
    const now = Date.now();
    if (Math.abs(now - timestamp) > 5 * 60 * 1000) {
      logger.warn('Key exchange initiation with stale timestamp', {
        userId,
        timestamp,
        ip: getClientIp(req),
      });
      return next(new ErrorResponse('Timestamp too old or from future', 400));
    }

    // Forward to recipient
    // In a real system, this would use WebSocket or store for polling
    logger.info('Key exchange initiation forwarded', {
      from: initiatorId,
      to: recipientId,
      ip: getClientIp(req),
    });

    res.status(200).json({
      success: true,
      message: 'Key exchange initiation sent',
      data: {
        initiatorId,
        recipientId,
        timestamp: Date.now(),
      },
    });
  } catch (error) {
    logger.error('Error in initiateKeyExchange', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

/**
 * @desc    Respond to key exchange
 * @route   POST /api/crypto/key-exchange/respond
 * @access  Private
 */
const respondToKeyExchange = async (req, res, next) => {
  try {
    const { initiatorId, responderId, ephemeralPublicKey, initiatorNonce, responderNonce, timestamp, signature } = req.body;
    const userId = req.user._id;

    logger.info('Key exchange response received', {
      initiatorId,
      responderId,
      ip: getClientIp(req),
    });

    // Validation
    if (!initiatorId || !responderId || !ephemeralPublicKey || !signature) {
      logger.warn('Key exchange response with missing fields', {
        userId,
        ip: getClientIp(req),
      });
      return next(new ErrorResponse('Missing required fields', 400));
    }

    // Verify responder is authenticated user
    if (responderId !== userId.toString()) {
      logger.warn('Key exchange response with mismatched user', {
        userId,
        responderId,
        ip: getClientIp(req),
      });
      return next(new ErrorResponse('Responder ID must match authenticated user', 403));
    }

    // Check timestamp freshness
    const now = Date.now();
    if (Math.abs(now - timestamp) > 5 * 60 * 1000) {
      logger.warn('Key exchange response with stale timestamp', {
        userId,
        timestamp,
        ip: getClientIp(req),
      });
      return next(new ErrorResponse('Timestamp too old or from future', 400));
    }

    // Forward to initiator
    logger.info('Key exchange response forwarded', {
      from: responderId,
      to: initiatorId,
      ip: getClientIp(req),
    });

    res.status(200).json({
      success: true,
      message: 'Key exchange response sent',
      data: {
        initiatorId,
        responderId,
        timestamp: Date.now(),
      },
    });
  } catch (error) {
    logger.error('Error in respondToKeyExchange', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

/**
 * @desc    Send key confirmation
 * @route   POST /api/crypto/key-exchange/confirm
 * @access  Private
 */
const sendKeyConfirmation = async (req, res, next) => {
  try {
    const { initiatorId, responderId, confirmationHash, timestamp, signature } = req.body;
    const userId = req.user._id;

    logger.info('Key confirmation received', {
      initiatorId,
      responderId,
      ip: getClientIp(req),
    });

    // Validation
    if (!initiatorId || !responderId || !confirmationHash || !signature) {
      logger.warn('Key confirmation with missing fields', {
        userId,
        ip: getClientIp(req),
      });
      return next(new ErrorResponse('Missing required fields', 400));
    }

    // Verify initiator is authenticated user
    if (initiatorId !== userId.toString()) {
      logger.warn('Key confirmation with mismatched user', {
        userId,
        initiatorId,
        ip: getClientIp(req),
      });
      return next(new ErrorResponse('Initiator ID must match authenticated user', 403));
    }

    // Create session record
    const session = new Session({
      initiatorId,
      responderId,
      confirmationHash,
      status: 'CONFIRMED',
      createdAt: new Date(),
    });

    await session.save();

    logger.info('Session created', {
      sessionId: session._id,
      initiatorId,
      responderId,
      ip: getClientIp(req),
    });

    // Forward confirmation to responder
    logger.info('Key confirmation forwarded', {
      from: initiatorId,
      to: responderId,
      ip: getClientIp(req),
    });

    res.status(200).json({
      success: true,
      message: 'Key confirmation sent',
      data: {
        sessionId: session._id,
        initiatorId,
        responderId,
        timestamp: Date.now(),
      },
    });
  } catch (error) {
    logger.error('Error in sendKeyConfirmation', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

/**
 * @desc    Get session status
 * @route   GET /api/crypto/key-exchange/session/:peerId
 * @access  Private
 */
const getSessionStatus = async (req, res, next) => {
  try {
    const { peerId } = req.params;
    const userId = req.user._id;

    logger.info('Session status requested', {
      userId,
      peerId,
      ip: getClientIp(req),
    });

    // Find session
    const session = await Session.findOne({
      $or: [
        { initiatorId: userId, responderId: peerId },
        { initiatorId: peerId, responderId: userId },
      ],
    }).sort({ createdAt: -1 });

    if (!session) {
      return res.status(200).json({
        success: true,
        data: {
          status: 'NO_SESSION',
          message: 'No active session found',
        },
      });
    }

    res.status(200).json({
      success: true,
      data: {
        sessionId: session._id,
        status: session.status,
        initiatorId: session.initiatorId,
        responderId: session.responderId,
        createdAt: session.createdAt,
        age: Date.now() - session.createdAt.getTime(),
      },
    });
  } catch (error) {
    logger.error('Error in getSessionStatus', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

/**
 * @desc    Delete session
 * @route   DELETE /api/crypto/key-exchange/session/:peerId
 * @access  Private
 */
const deleteSession = async (req, res, next) => {
  try {
    const { peerId } = req.params;
    const userId = req.user._id;

    logger.info('Session deletion requested', {
      userId,
      peerId,
      ip: getClientIp(req),
    });

    // Find and delete session
    const session = await Session.findOneAndDelete({
      $or: [
        { initiatorId: userId, responderId: peerId },
        { initiatorId: peerId, responderId: userId },
      ],
    });

    if (!session) {
      return next(new ErrorResponse('Session not found', 404));
    }

    logger.info('Session deleted', {
      sessionId: session._id,
      userId,
      peerId,
      ip: getClientIp(req),
    });

    res.status(200).json({
      success: true,
      message: 'Session deleted',
      data: {
        sessionId: session._id,
      },
    });
  } catch (error) {
    logger.error('Error in deleteSession', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

module.exports = {
  initiateKeyExchange,
  respondToKeyExchange,
  sendKeyConfirmation,
  getSessionStatus,
  deleteSession,
};
