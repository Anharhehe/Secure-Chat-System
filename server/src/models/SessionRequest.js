const mongoose = require('mongoose');

const sessionRequestSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED'],
      default: 'PENDING',
      index: true,
    },
    message: {
      type: String,
      default: 'Wants to start an encrypted chat session',
    },
    respondedAt: {
      type: Date,
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
      // Auto-delete after 7 days
      expires: 604800,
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
sessionRequestSchema.index({ senderId: 1, recipientId: 1 });
sessionRequestSchema.index({ recipientId: 1, status: 1 });

// Get pending requests for user
sessionRequestSchema.statics.getPendingRequests = function (userId) {
  return this.find({
    recipientId: userId,
    status: 'PENDING',
  })
    .populate('senderId', 'name email')
    .sort({ createdAt: -1 });
};

// Accept request
sessionRequestSchema.methods.accept = function () {
  this.status = 'ACCEPTED';
  this.respondedAt = new Date();
  return this.save();
};

// Reject request
sessionRequestSchema.methods.reject = function () {
  this.status = 'REJECTED';
  this.respondedAt = new Date();
  return this.save();
};

module.exports = mongoose.model('SessionRequest', sessionRequestSchema);
