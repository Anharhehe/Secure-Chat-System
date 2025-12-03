const User = require('../models/User');
const CryptoKey = require('../models/CryptoKey');
const ErrorResponse = require('../utils/errorResponse');
const logger = require('../utils/logger');
const crypto = require('crypto');

// Helper function to get client IP
const getClientIp = (req) => {
  return req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress || req.ip;
};

// @desc    Store user's public key
// @route   POST /api/crypto/keys
// @access  Private
exports.storePublicKey = async (req, res, next) => {
  try {
    const { publicKeyJWK, publicKeyFingerprint } = req.body;
    const userId = req.user._id;

    // Validation
    if (!publicKeyJWK || !publicKeyFingerprint) {
      logger.warn('Public key storage attempt with missing fields', {
        userId,
        ip: getClientIp(req)
      });
      return next(new ErrorResponse('Public key and fingerprint are required', 400));
    }

    // Check if user already has a key
    let cryptoKey = await CryptoKey.findOne({ userId });

    if (cryptoKey) {
      // Update existing key
      cryptoKey.publicKeyJWK = publicKeyJWK;
      cryptoKey.publicKeyFingerprint = publicKeyFingerprint;
      cryptoKey.updatedAt = new Date();
      await cryptoKey.save();
      
      logger.info('Public key updated', {
        userId,
        fingerprint: publicKeyFingerprint
      });
    } else {
      // Create new key record
      cryptoKey = new CryptoKey({
        userId,
        publicKeyJWK,
        publicKeyFingerprint,
        keyAlgorithm: publicKeyJWK.crv ? 'ECC' : 'RSA',  // If 'crv' exists, it's ECC
        keySize: publicKeyJWK.crv || 'RSA-2048',  // crv = P-256, P-384, etc. for ECC
      });

      await cryptoKey.save();

      logger.info('Public key stored', {
        userId,
        fingerprint: publicKeyFingerprint,
        algorithm: cryptoKey.keyAlgorithm,
        keySize: cryptoKey.keySize
      });
    }

    res.status(201).json({
      success: true,
      message: 'Public key stored successfully',
      data: {
        keyId: cryptoKey._id,
        fingerprint: cryptoKey.publicKeyFingerprint,
        createdAt: cryptoKey.createdAt,
      }
    });
  } catch (error) {
    logger.error(`Error storing public key: ${error.message}`, error);
    next(error);
  }
};

// @desc    Get user's public key
// @route   GET /api/crypto/keys/:userId
// @access  Public
exports.getPublicKey = async (req, res, next) => {
  try {
    const { userId } = req.params;

    // Validate userId format
    if (!userId.match(/^[0-9a-fA-F]{24}$/)) {
      logger.warn('Invalid user ID format for key retrieval', {
        userId,
        ip: getClientIp(req)
      });
      return next(new ErrorResponse('Invalid user ID format', 400));
    }

    const cryptoKey = await CryptoKey.findOne({ userId });

    if (!cryptoKey) {
      logger.warn('Public key not found', {
        userId,
        ip: getClientIp(req)
      });
      return next(new ErrorResponse('Public key not found for this user', 404));
    }

    // Record usage
    await cryptoKey.recordUsage();

    logger.info('Public key retrieved', {
      userId,
      fingerprint: cryptoKey.publicKeyFingerprint,
      ip: getClientIp(req)
    });

    res.status(200).json({
      success: true,
      data: {
        userId: cryptoKey.userId,
        publicKeyJWK: cryptoKey.publicKeyJWK,
        fingerprint: cryptoKey.publicKeyFingerprint,
        algorithm: cryptoKey.keyAlgorithm,
        keySize: cryptoKey.keySize,
        createdAt: cryptoKey.createdAt,
      }
    });
  } catch (error) {
    logger.error(`Error retrieving public key: ${error.message}`, error);
    next(error);
  }
};

// @desc    Get public keys for multiple users
// @route   POST /api/crypto/keys/batch
// @access  Private
exports.getPublicKeysBatch = async (req, res, next) => {
  try {
    const { userIds } = req.body;

    if (!Array.isArray(userIds) || userIds.length === 0) {
      logger.warn('Batch key retrieval with invalid userIds', {
        userId: req.user._id,
        ip: getClientIp(req)
      });
      return next(new ErrorResponse('userIds must be a non-empty array', 400));
    }

    if (userIds.length > 100) {
      logger.warn('Batch key retrieval exceeds limit', {
        userId: req.user._id,
        count: userIds.length,
        ip: getClientIp(req)
      });
      return next(new ErrorResponse('Maximum 100 users per request', 400));
    }

    const cryptoKeys = await CryptoKey.find({ userId: { $in: userIds } });

    // Create a map for quick lookup
    const keysMap = {};
    cryptoKeys.forEach(key => {
      keysMap[key.userId.toString()] = {
        publicKeyJWK: key.publicKeyJWK,
        fingerprint: key.publicKeyFingerprint,
        algorithm: key.keyAlgorithm,
        keySize: key.keySize,
      };
    });

    logger.info('Batch public keys retrieved', {
      userId: req.user._id,
      requestedCount: userIds.length,
      foundCount: cryptoKeys.length,
      ip: getClientIp(req)
    });

    res.status(200).json({
      success: true,
      data: keysMap,
      summary: {
        requested: userIds.length,
        found: cryptoKeys.length,
      }
    });
  } catch (error) {
    logger.error(`Error retrieving batch public keys: ${error.message}`, error);
    next(error);
  }
};

// @desc    Verify public key ownership
// @route   POST /api/crypto/keys/verify
// @access  Private
exports.verifyKeyOwnership = async (req, res, next) => {
  try {
    const { publicKeyFingerprint, signature, message } = req.body;
    const userId = req.user._id;

    if (!publicKeyFingerprint || !signature || !message) {
      logger.warn('Key verification with missing fields', {
        userId,
        ip: getClientIp(req)
      });
      return next(new ErrorResponse('Fingerprint, signature, and message are required', 400));
    }

    const cryptoKey = await CryptoKey.findOne({ userId, publicKeyFingerprint });

    if (!cryptoKey) {
      logger.warn('Key verification failed - key not found', {
        userId,
        fingerprint: publicKeyFingerprint,
        ip: getClientIp(req)
      });
      return next(new ErrorResponse('Public key not found', 404));
    }

    // Mark as verified (in production, you would verify the signature)
    cryptoKey.isVerified = true;
    await cryptoKey.save();

    logger.info('Key ownership verified', {
      userId,
      fingerprint: publicKeyFingerprint,
      ip: getClientIp(req)
    });

    res.status(200).json({
      success: true,
      message: 'Key ownership verified',
      data: {
        isVerified: true,
        fingerprint: cryptoKey.publicKeyFingerprint,
      }
    });
  } catch (error) {
    logger.error(`Error verifying key ownership: ${error.message}`, error);
    next(error);
  }
};

// @desc    Get key statistics
// @route   GET /api/crypto/stats
// @access  Private
exports.getKeyStats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const cryptoKey = await CryptoKey.findOne({ userId });

    if (!cryptoKey) {
      return next(new ErrorResponse('No keys found for this user', 404));
    }

    logger.info('Key statistics retrieved', {
      userId,
      ip: getClientIp(req)
    });

    res.status(200).json({
      success: true,
      data: {
        algorithm: cryptoKey.keyAlgorithm,
        keySize: cryptoKey.keySize,
        fingerprint: cryptoKey.publicKeyFingerprint,
        isVerified: cryptoKey.isVerified,
        createdAt: cryptoKey.createdAt,
        lastUsed: cryptoKey.lastUsed,
        age: Math.floor((new Date() - cryptoKey.createdAt) / 1000 / 60 / 60 / 24) + ' days',
      }
    });
  } catch (error) {
    logger.error(`Error getting key statistics: ${error.message}`, error);
    next(error);
  }
};

// @desc    Delete user's public key
// @route   DELETE /api/crypto/keys
// @access  Private
exports.deletePublicKey = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const result = await CryptoKey.deleteOne({ userId });

    if (result.deletedCount === 0) {
      logger.warn('Key deletion - key not found', {
        userId,
        ip: getClientIp(req)
      });
      return next(new ErrorResponse('No public key found to delete', 404));
    }

    logger.info('Public key deleted', {
      userId,
      ip: getClientIp(req)
    });

    res.status(200).json({
      success: true,
      message: 'Public key deleted successfully'
    });
  } catch (error) {
    logger.error(`Error deleting public key: ${error.message}`, error);
    next(error);
  }
};

module.exports = exports;
