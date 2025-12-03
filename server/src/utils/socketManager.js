/**
 * Socket.io Manager
 * Handles real-time communication
 */

const logger = require('./logger');

class SocketManager {
  constructor() {
    this.io = null;
    // Map of userId -> socketId
    this.userSockets = new Map();
    // Map of socketId -> userId
    this.socketUsers = new Map();
  }

  /**
   * Initialize Socket.io
   */
  initialize(io) {
    this.io = io;
    logger.info('Socket.io initialized');

    this.io.on('connection', (socket) => {
      logger.info('Client connected', { socketId: socket.id });

      // User joins
      socket.on('user:join', (userId) => {
        this.userSockets.set(userId, socket.id);
        this.socketUsers.set(socket.id, userId);
        logger.info('User joined', { userId, socketId: socket.id });

        // Notify others that user is online
        this.io.emit('user:online', { userId });
      });

      // Receive encrypted message
      socket.on('message:send', (data) => {
        const { recipientId, ciphertext, iv, authTag, sequenceNumber, timestamp } = data;
        const senderId = this.socketUsers.get(socket.id);

        logger.info('Message received via socket', {
          senderId,
          recipientId,
          sequenceNumber,
        });

        // Send to recipient if online
        const recipientSocketId = this.userSockets.get(recipientId);
        if (recipientSocketId) {
          this.io.to(recipientSocketId).emit('message:receive', {
            senderId,
            ciphertext,
            iv,
            authTag,
            sequenceNumber,
            timestamp,
          });

          logger.info('Message delivered to recipient', {
            senderId,
            recipientId,
          });
        } else {
          logger.info('Recipient offline, message stored', {
            senderId,
            recipientId,
          });
        }
      });

      // Key exchange initiation
      socket.on('keyExchange:initiate', (data) => {
        const { recipientId, ephemeralPublicKey, nonce, timestamp, signature } = data;
        const initiatorId = this.socketUsers.get(socket.id);

        logger.info('Key exchange initiation via socket', {
          initiatorId,
          recipientId,
        });

        const recipientSocketId = this.userSockets.get(recipientId);
        if (recipientSocketId) {
          this.io.to(recipientSocketId).emit('keyExchange:initiate', {
            initiatorId,
            ephemeralPublicKey,
            nonce,
            timestamp,
            signature,
          });
        }
      });

      // Key exchange response
      socket.on('keyExchange:respond', (data) => {
        const { initiatorId, ephemeralPublicKey, initiatorNonce, responderNonce, timestamp, signature } = data;
        const responderId = this.socketUsers.get(socket.id);

        logger.info('Key exchange response via socket', {
          initiatorId,
          responderId,
        });

        const initiatorSocketId = this.userSockets.get(initiatorId);
        if (initiatorSocketId) {
          this.io.to(initiatorSocketId).emit('keyExchange:respond', {
            responderId,
            ephemeralPublicKey,
            initiatorNonce,
            responderNonce,
            timestamp,
            signature,
          });
        }
      });

      // Key exchange confirmation
      socket.on('keyExchange:confirm', (data) => {
        const { recipientId, confirmationHash, timestamp, signature } = data;
        const initiatorId = this.socketUsers.get(socket.id);

        logger.info('Key exchange confirmation via socket', {
          initiatorId,
          recipientId,
        });

        const recipientSocketId = this.userSockets.get(recipientId);
        if (recipientSocketId) {
          this.io.to(recipientSocketId).emit('keyExchange:confirm', {
            initiatorId,
            confirmationHash,
            timestamp,
            signature,
          });
        }
      });

      // Typing indicator
      socket.on('typing:start', (data) => {
        const { recipientId } = data;
        const senderId = this.socketUsers.get(socket.id);

        const recipientSocketId = this.userSockets.get(recipientId);
        if (recipientSocketId) {
          this.io.to(recipientSocketId).emit('typing:start', { senderId });
        }
      });

      socket.on('typing:stop', (data) => {
        const { recipientId } = data;
        const senderId = this.socketUsers.get(socket.id);

        const recipientSocketId = this.userSockets.get(recipientId);
        if (recipientSocketId) {
          this.io.to(recipientSocketId).emit('typing:stop', { senderId });
        }
      });

      // User presence
      socket.on('presence:update', (data) => {
        const { status } = data;
        const userId = this.socketUsers.get(socket.id);

        this.io.emit('presence:update', { userId, status });
      });

      // Disconnect
      socket.on('disconnect', () => {
        const userId = this.socketUsers.get(socket.id);
        this.userSockets.delete(userId);
        this.socketUsers.delete(socket.id);

        logger.info('User disconnected', { userId, socketId: socket.id });

        // Notify others that user is offline
        this.io.emit('user:offline', { userId });
      });

      // Error handling
      socket.on('error', (error) => {
        logger.error('Socket error', {
          socketId: socket.id,
          error: error.message,
        });
      });
    });
  }

  /**
   * Get online users
   */
  getOnlineUsers() {
    return Array.from(this.userSockets.keys());
  }

  /**
   * Check if user is online
   */
  isUserOnline(userId) {
    return this.userSockets.has(userId);
  }

  /**
   * Get socket ID for user
   */
  getSocketId(userId) {
    return this.userSockets.get(userId);
  }

  /**
   * Send message to user
   */
  sendToUser(userId, event, data) {
    const socketId = this.userSockets.get(userId);
    if (socketId) {
      this.io.to(socketId).emit(event, data);
      return true;
    }
    return false;
  }

  /**
   * Broadcast to all users
   */
  broadcast(event, data) {
    this.io.emit(event, data);
  }
}

module.exports = new SocketManager();
