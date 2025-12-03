const mongoose = require('mongoose');

const cryptoKeySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    publicKeyJWK: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
      // JWK format: { kty, crv, x, y, alg, use, key_ops }
    },
    publicKeyFingerprint: {
      type: String,
      required: true,
      unique: true,
      index: true,
      // SHA-256 hash of public key for verification
    },
    keyAlgorithm: {
      type: String,
      enum: ['ECC', 'RSA'],
      default: 'ECC',
    },
    keySize: {
      type: String,
      enum: ['P-256', 'P-384', 'RSA-2048', 'RSA-3072'],
      default: 'P-256',
    },
    isVerified: {
      type: Boolean,
      default: false,
      // Whether the key has been verified through a challenge
    },
    verificationToken: String,
    verificationTokenExpire: Date,
    lastUsed: Date,
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      required: false,
    }
  },
  {
    timestamps: true
  }
);

// Index for efficient queries
cryptoKeySchema.index({ userId: 1, createdAt: -1 });
cryptoKeySchema.index({ publicKeyFingerprint: 1 });

// Update lastUsed timestamp
cryptoKeySchema.methods.recordUsage = function() {
  this.lastUsed = new Date();
  return this.save();
};

module.exports = mongoose.model('CryptoKey', cryptoKeySchema);
