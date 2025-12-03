const User = require('../models/User');
const AuthLog = require('../models/AuthLog');
const ErrorResponse = require('../utils/errorResponse');
const { generateToken } = require('../utils/jwt');
const logger = require('../utils/logger');

// Helper function to get client IP
const getClientIp = (req) => {
  return req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress || req.ip;
};

// Helper function to log authentication event
const logAuthEvent = async (userId, username, action, status, reason, req) => {
  try {
    const authLog = new AuthLog({
      userId: userId || null,
      username,
      action,
      status,
      reason,
      ipAddress: getClientIp(req),
      userAgent: req.headers['user-agent'],
      metadata: {
        timestamp: new Date().toISOString()
      }
    });
    await authLog.save();
    logger.info(`Auth event logged: ${action}`, {
      username,
      status,
      action
    });
  } catch (error) {
    logger.error(`Failed to log auth event: ${error.message}`, { username, action });
  }
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res, next) => {
  try {
    const { username, email, password, passwordConfirm } = req.body;

    // Validation
    if (!username || !email || !password || !passwordConfirm) {
      logger.warn('Registration attempt with missing fields', {
        ip: getClientIp(req)
      });
      return next(new ErrorResponse('Please provide all required fields', 400));
    }

    if (password !== passwordConfirm) {
      logger.warn('Registration attempt with mismatched passwords', {
        username,
        ip: getClientIp(req)
      });
      return next(new ErrorResponse('Passwords do not match', 400));
    }

    if (password.length < 8) {
      return next(new ErrorResponse('Password must be at least 8 characters', 400));
    }

    // Check if user already exists
    let user = await User.findOne({
      $or: [{ email }, { username }]
    });

    if (user) {
      logger.warn('Registration attempt with existing user', {
        username,
        email,
        ip: getClientIp(req)
      });
      await logAuthEvent(null, username, 'SIGNUP', 'FAILED', 'User already exists', req);
      return next(new ErrorResponse('User already exists with that email or username', 400));
    }

    // Create user
    user = new User({
      username,
      email,
      password
    });

    await user.save();

    // Log successful registration
    await logAuthEvent(user._id, username, 'SIGNUP', 'SUCCESS', null, req);
    logger.info('User registered successfully', {
      userId: user._id,
      username,
      email
    });

    // Generate token
    const token = generateToken(user._id);

    // Send response
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    logger.error(`Registration error: ${error.message}`, error);
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const clientIp = getClientIp(req);

    // Validation
    if (!username || !password) {
      logger.warn('Login attempt with missing credentials', { ip: clientIp });
      return next(new ErrorResponse('Please provide username and password', 400));
    }

    // Check for user
    const user = await User.findOne({
      $or: [{ username }, { email: username }]
    }).select('+password');

    if (!user) {
      logger.warn('Login attempt with non-existent user', {
        username,
        ip: clientIp
      });
      await logAuthEvent(null, username, 'LOGIN_ATTEMPT', 'FAILED', 'User not found', req);
      return next(new ErrorResponse('Invalid credentials', 401));
    }

    // Check if account is locked
    if (user.isAccountLocked()) {
      logger.warn('Login attempt on locked account', {
        userId: user._id,
        username,
        ip: clientIp
      });
      await logAuthEvent(user._id, username, 'LOGIN_ATTEMPT', 'FAILED', 'Account locked', req);
      return next(new ErrorResponse('Account is locked. Please try again later', 429));
    }

    // Check password
    const isMatch = await user.matchPassword(password);

    if (!isMatch) {
      // Increment login attempts
      await user.incLoginAttempts();
      logger.warn('Login attempt with incorrect password', {
        userId: user._id,
        username,
        ip: clientIp,
        attempts: user.loginAttempts + 1
      });
      await logAuthEvent(user._id, username, 'LOGIN_ATTEMPT', 'FAILED', 'Incorrect password', req);
      return next(new ErrorResponse('Invalid credentials', 401));
    }

    // Reset login attempts on successful login
    if (user.loginAttempts > 0) {
      await user.resetLoginAttempts();
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Log successful login
    await logAuthEvent(user._id, username, 'LOGIN_SUCCESS', 'SUCCESS', null, req);
    logger.info('User logged in successfully', {
      userId: user._id,
      username,
      ip: clientIp
    });

    // Generate token
    const token = generateToken(user._id);

    // Send response
    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        lastLogin: user.lastLogin
      }
    });
  } catch (error) {
    logger.error(`Login error: ${error.message}`, error);
    next(error);
  }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
exports.logout = async (req, res, next) => {
  try {
    if (req.user) {
      await logAuthEvent(req.user._id, req.user.username, 'LOGOUT', 'SUCCESS', null, req);
      logger.info('User logged out', {
        userId: req.user._id,
        username: req.user.username
      });
    }

    res.status(200).json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    logger.error(`Logout error: ${error.message}`, error);
    next(error);
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    logger.error(`Get user error: ${error.message}`, error);
    next(error);
  }
};

// @desc    Get authentication logs
// @route   GET /api/auth/logs
// @access  Private (Admin only in production)
exports.getLogs = async (req, res, next) => {
  try {
    const { userId, action, status, limit = 50, skip = 0 } = req.query;

    // Build filter
    const filter = {};
    if (userId) filter.userId = userId;
    if (action) filter.action = action;
    if (status) filter.status = status;

    const logs = await AuthLog.find(filter)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await AuthLog.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: logs,
      pagination: {
        total,
        limit: parseInt(limit),
        skip: parseInt(skip)
      }
    });
  } catch (error) {
    logger.error(`Get logs error: ${error.message}`, error);
    next(error);
  }
};

module.exports = exports;
