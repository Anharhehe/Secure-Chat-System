const mongoose = require('mongoose');

const authLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false // May be null for failed login attempts
    },
    username: {
      type: String,
      required: true
    },
    action: {
      type: String,
      enum: ['LOGIN_ATTEMPT', 'LOGIN_SUCCESS', 'LOGIN_FAILED', 'LOGOUT', 'SIGNUP', 'PASSWORD_RESET', 'ACCOUNT_LOCKED'],
      required: true
    },
    status: {
      type: String,
      enum: ['SUCCESS', 'FAILED'],
      required: true
    },
    reason: {
      type: String,
      required: false // Reason for failure if applicable
    },
    ipAddress: {
      type: String,
      required: true
    },
    userAgent: {
      type: String,
      required: false
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      required: false
    }
  },
  {
    timestamps: true
  }
);

// Index for efficient querying
authLogSchema.index({ userId: 1, timestamp: -1 });
authLogSchema.index({ username: 1, timestamp: -1 });
authLogSchema.index({ action: 1, timestamp: -1 });
authLogSchema.index({ ipAddress: 1, timestamp: -1 });

module.exports = mongoose.model('AuthLog', authLogSchema);
