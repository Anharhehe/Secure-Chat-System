const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
  // File metadata
  originalName: {
    type: String,
    required: true,
  },
  mimeType: {
    type: String,
    required: true,
  },
  fileSize: {
    type: Number,
    required: true,
  },
  
  // Encryption metadata
  encryptedSize: {
    type: Number,
    required: true,
  },
  chunkCount: {
    type: Number,
    required: true,
  },
  chunkSize: {
    type: Number,
    default: 1024 * 1024, // 1MB chunks
  },
  
  // Encryption details
  encryptionAlgorithm: {
    type: String,
    default: 'AES-256-GCM',
  },
  
  // File ownership and sharing
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  sharedWith: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    sharedAt: {
      type: Date,
      default: Date.now,
    },
  }],
  
  // Chunk tracking with encryption metadata
  chunks: [{
    chunkIndex: {
      type: Number,
      required: true,
    },
    iv: {
      type: String, // Base64-encoded IV (12 bytes for AES-256-GCM)
      required: true,
    },
    authTag: {
      type: String, // Base64-encoded authentication tag (16 bytes)
      required: true,
    },
    chunkHash: {
      type: String, // SHA-256 hash of encrypted chunk for integrity
    },
    storageLocation: {
      type: String, // Path or ID where chunk is stored
      default: function() {
        return `chunk_${this.chunkIndex}`;
      },
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  }],
  
  // File integrity
  fileHash: {
    type: String, // SHA-256 hash of original file
    required: true,
  },
  encryptedFileHash: {
    type: String, // SHA-256 hash of encrypted file
    required: true,
  },
  
  // Status tracking
  uploadStatus: {
    type: String,
    enum: ['pending', 'uploading', 'completed', 'failed'],
    default: 'pending',
  },
  uploadProgress: {
    type: Number,
    default: 0,
  },
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  expiresAt: {
    type: Date, // Optional: file expiration
  },
});

// Index for faster queries
fileSchema.index({ uploadedBy: 1, createdAt: -1 });
fileSchema.index({ 'sharedWith.userId': 1 });
fileSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL index

// Update timestamp on save
fileSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('File', fileSchema);
