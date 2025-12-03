const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ErrorResponse = require('../utils/errorResponse');
const logger = require('../utils/logger');

// Protect routes - verify JWT token
exports.protect = async (req, res, next) => {
  let token;

  // Check for token in headers
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  // Check for token in cookies
  if (!token && req.cookies) {
    token = req.cookies.token;
  }

  // Make sure token exists
  if (!token) {
    logger.warn('No token provided for protected route', {
      path: req.path,
      ip: req.ip
    });
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.userId);

    if (!req.user) {
      logger.warn('User not found for valid token', {
        userId: decoded.userId,
        ip: req.ip
      });
      return next(new ErrorResponse('User not found', 404));
    }

    next();
  } catch (error) {
    logger.warn('Token verification failed', {
      error: error.message,
      ip: req.ip
    });
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }
};

// Get user from token (optional authentication)
exports.getUser = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.userId);
    } catch (error) {
      logger.debug('Optional token verification failed', { error: error.message });
    }
  }

  next();
};

module.exports = exports;
