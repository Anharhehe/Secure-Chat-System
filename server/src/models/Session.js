const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    initiatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    responderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    confirmationHash: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['INITIATED', 'RESPONDED', 'CONFIRMED', 'EXPIRED', 'DELETED'],
      default: 'INITIATED',
      index: true,
    },
    sessionKey: {
      type: String,
      // Never stored on server - only metadata
    },
    lastActivity: {
      type: Date,
      default: Date.now,
      index: true,
    },
    messageCount: {
      type: Number,
      default: 0,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      required: false,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
      // Auto-delete after 24 hours
      expires: 86400,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient queries
sessionSchema.index({ initiatorId: 1, responderId: 1 });
sessionSchema.index({ initiatorId: 1, status: 1 });
sessionSchema.index({ responderId: 1, status: 1 });

// Update last activity
sessionSchema.methods.recordActivity = function () {
  this.lastActivity = new Date();
  this.messageCount += 1;
  return this.save();
};

// Get session age in milliseconds
sessionSchema.methods.getAge = function () {
  return Date.now() - this.createdAt.getTime();
};

// Check if session is expired
sessionSchema.methods.isExpired = function () {
  return this.getAge() > 24 * 60 * 60 * 1000; // 24 hours
};

module.exports = mongoose.model('Session', sessionSchema);
