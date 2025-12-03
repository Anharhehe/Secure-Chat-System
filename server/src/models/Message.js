const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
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
    // Encrypted message data
    ciphertext: {
      type: String,
      required: true,
    },
    iv: {
      type: String,
      required: true,
    },
    authTag: {
      type: String,
      required: true,
    },
    sequenceNumber: {
      type: Number,
      required: true,
    },
    timestamp: {
      type: Number,
      required: true,
    },
    // Message status
    status: {
      type: String,
      enum: ['SENT', 'DELIVERED', 'READ'],
      default: 'SENT',
      index: true,
    },
    // Metadata (never plaintext)
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      required: false,
    },
    // Conversation tracking
    conversationId: {
      type: String,
      required: true,
      index: true,
    },
    // Auto-delete after 30 days
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
      expires: 2592000, // 30 days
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
messageSchema.index({ senderId: 1, recipientId: 1, createdAt: -1 });
messageSchema.index({ recipientId: 1, status: 1 });
messageSchema.index({ conversationId: 1, createdAt: -1 });

// Get conversation ID from two user IDs
messageSchema.statics.getConversationId = function (userId1, userId2) {
  const ids = [userId1.toString(), userId2.toString()].sort();
  return ids.join('_');
};

// Mark as delivered
messageSchema.methods.markDelivered = function () {
  this.status = 'DELIVERED';
  return this.save();
};

// Mark as read
messageSchema.methods.markRead = function () {
  this.status = 'READ';
  return this.save();
};

// Get message age in milliseconds
messageSchema.methods.getAge = function () {
  return Date.now() - this.createdAt.getTime();
};

module.exports = mongoose.model('Message', messageSchema);
