const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    contactId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // Contact info (denormalized for quick access)
    contactName: {
      type: String,
      required: true,
    },
    contactEmail: {
      type: String,
      required: true,
    },
    // Relationship status
    status: {
      type: String,
      enum: ['ACTIVE', 'BLOCKED', 'ARCHIVED'],
      default: 'ACTIVE',
      index: true,
    },
    // Last message info
    lastMessageAt: {
      type: Date,
      default: null,
    },
    lastMessagePreview: {
      type: String,
      default: null,
    },
    // Unread count
    unreadCount: {
      type: Number,
      default: 0,
    },
    // Notes about contact
    notes: {
      type: String,
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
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
contactSchema.index({ userId: 1, contactId: 1 });
contactSchema.index({ userId: 1, status: 1 });

// Get all active contacts for user
contactSchema.statics.getActiveContacts = function (userId) {
  return this.find({
    userId,
    status: 'ACTIVE',
  })
    .populate('contactId', 'name email')
    .sort({ lastMessageAt: -1, createdAt: -1 });
};

// Check if contact exists
contactSchema.statics.contactExists = function (userId, contactId) {
  return this.findOne({
    userId,
    contactId,
  });
};

// Add or update contact
contactSchema.statics.addContact = async function (userId, contactId, contactName, contactEmail) {
  const existing = await this.findOne({
    userId,
    contactId,
  });

  if (existing) {
    existing.status = 'ACTIVE';
    existing.updatedAt = new Date();
    return existing.save();
  }

  return this.create({
    userId,
    contactId,
    contactName,
    contactEmail,
    status: 'ACTIVE',
  });
};

// Update last message
contactSchema.statics.updateLastMessage = function (userId, contactId, preview) {
  return this.findOneAndUpdate(
    { userId, contactId },
    {
      lastMessageAt: new Date(),
      lastMessagePreview: preview,
      unreadCount: 0,
    },
    { new: true }
  );
};

module.exports = mongoose.model('Contact', contactSchema);
