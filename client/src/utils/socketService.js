/**
 * Socket.io Service
 * Handles real-time communication on client
 */

import io from 'socket.io-client';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.listeners = new Map();
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
  }

  /**
   * Connect to server
   */
  connect(serverUrl) {
    return new Promise((resolve, reject) => {
      try {
        console.log('🔌 Connecting to server...');

        this.socket = io(serverUrl, {
          reconnection: true,
          reconnectionDelay: this.reconnectDelay,
          reconnectionDelayMax: 5000,
          reconnectionAttempts: this.maxReconnectAttempts,
          transports: ['websocket', 'polling'],
        });

        // Connection established
        this.socket.on('connect', () => {
          console.log('✓ Connected to server');
          this.isConnected = true;
          this.reconnectAttempts = 0;
          resolve();
        });

        // Connection error
        this.socket.on('connect_error', (error) => {
          console.error('❌ Connection error:', error);
          this.isConnected = false;
          reject(error);
        });

        // Reconnection attempt
        this.socket.on('reconnect_attempt', () => {
          this.reconnectAttempts++;
          console.log(`⚠️ Reconnection attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
        });

        // Reconnection failed
        this.socket.on('reconnect_failed', () => {
          console.error('❌ Reconnection failed');
          this.isConnected = false;
        });

        // Disconnected
        this.socket.on('disconnect', (reason) => {
          console.warn('⚠️ Disconnected:', reason);
          this.isConnected = false;
        });

        // Generic error
        this.socket.on('error', (error) => {
          console.error('❌ Socket error:', error);
        });
      } catch (error) {
        console.error('❌ Error connecting:', error);
        reject(error);
      }
    });
  }

  /**
   * Disconnect from server
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.isConnected = false;
      console.log('✓ Disconnected from server');
    }
  }

  /**
   * Join as user
   */
  joinAsUser(userId) {
    if (!this.socket) {
      console.error('❌ Socket not connected');
      return;
    }

    console.log(`🔐 Joining as user: ${userId}`);
    this.socket.emit('user:join', userId);
  }

  /**
   * Send encrypted message
   */
  sendMessage(recipientId, ciphertext, iv, authTag, sequenceNumber, timestamp) {
    if (!this.socket) {
      console.error('❌ Socket not connected');
      return;
    }

    console.log(`📤 Sending message to ${recipientId} (seq: ${sequenceNumber})`);
    this.socket.emit('message:send', {
      recipientId,
      ciphertext,
      iv,
      authTag,
      sequenceNumber,
      timestamp,
    });
  }

  /**
   * Listen for incoming messages
   */
  onMessageReceive(callback) {
    if (!this.socket) {
      console.error('❌ Socket not connected');
      return;
    }

    console.log('📥 Listening for incoming messages');
    this.socket.on('message:receive', (data) => {
      console.log(`📨 Message received from ${data.senderId} (seq: ${data.sequenceNumber})`);
      callback(data);
    });
  }

  /**
   * Send key exchange initiation
   */
  sendKeyExchangeInitiation(recipientId, ephemeralPublicKey, nonce, timestamp, signature) {
    if (!this.socket) {
      console.error('❌ Socket not connected');
      return;
    }

    console.log(`🔐 Sending key exchange initiation to ${recipientId}`);
    this.socket.emit('keyExchange:initiate', {
      recipientId,
      ephemeralPublicKey,
      nonce,
      timestamp,
      signature,
    });
  }

  /**
   * Listen for key exchange initiation
   */
  onKeyExchangeInitiation(callback) {
    if (!this.socket) {
      console.error('❌ Socket not connected');
      return;
    }

    console.log('🔐 Listening for key exchange initiation');
    this.socket.on('keyExchange:initiate', (data) => {
      console.log(`🔐 Key exchange initiation from ${data.initiatorId}`);
      callback(data);
    });
  }

  /**
   * Send key exchange response
   */
  sendKeyExchangeResponse(initiatorId, ephemeralPublicKey, initiatorNonce, responderNonce, timestamp, signature) {
    if (!this.socket) {
      console.error('❌ Socket not connected');
      return;
    }

    console.log(`🔐 Sending key exchange response to ${initiatorId}`);
    this.socket.emit('keyExchange:respond', {
      initiatorId,
      ephemeralPublicKey,
      initiatorNonce,
      responderNonce,
      timestamp,
      signature,
    });
  }

  /**
   * Listen for key exchange response
   */
  onKeyExchangeResponse(callback) {
    if (!this.socket) {
      console.error('❌ Socket not connected');
      return;
    }

    console.log('🔐 Listening for key exchange response');
    this.socket.on('keyExchange:respond', (data) => {
      console.log(`🔐 Key exchange response from ${data.responderId}`);
      callback(data);
    });
  }

  /**
   * Send key exchange confirmation
   */
  sendKeyExchangeConfirmation(recipientId, confirmationHash, timestamp, signature) {
    if (!this.socket) {
      console.error('❌ Socket not connected');
      return;
    }

    console.log(`🔐 Sending key exchange confirmation to ${recipientId}`);
    this.socket.emit('keyExchange:confirm', {
      recipientId,
      confirmationHash,
      timestamp,
      signature,
    });
  }

  /**
   * Listen for key exchange confirmation
   */
  onKeyExchangeConfirmation(callback) {
    if (!this.socket) {
      console.error('❌ Socket not connected');
      return;
    }

    console.log('🔐 Listening for key exchange confirmation');
    this.socket.on('keyExchange:confirm', (data) => {
      console.log(`🔐 Key exchange confirmation from ${data.initiatorId}`);
      callback(data);
    });
  }

  /**
   * Send typing indicator
   */
  sendTypingStart(recipientId) {
    if (!this.socket) return;
    this.socket.emit('typing:start', { recipientId });
  }

  sendTypingStop(recipientId) {
    if (!this.socket) return;
    this.socket.emit('typing:stop', { recipientId });
  }

  /**
   * Listen for typing indicators
   */
  onTypingStart(callback) {
    if (!this.socket) return;
    this.socket.on('typing:start', callback);
  }

  onTypingStop(callback) {
    if (!this.socket) return;
    this.socket.on('typing:stop', callback);
  }

  /**
   * Update presence
   */
  updatePresence(status) {
    if (!this.socket) return;
    this.socket.emit('presence:update', { status });
  }

  /**
   * Listen for user online
   */
  onUserOnline(callback) {
    if (!this.socket) return;
    this.socket.on('user:online', callback);
  }

  /**
   * Listen for user offline
   */
  onUserOffline(callback) {
    if (!this.socket) return;
    this.socket.on('user:offline', callback);
  }

  /**
   * Listen for presence updates
   */
  onPresenceUpdate(callback) {
    if (!this.socket) return;
    this.socket.on('presence:update', callback);
  }

  /**
   * Check if connected
   */
  isConnectedToServer() {
    return this.isConnected && this.socket && this.socket.connected;
  }

  /**
   * Remove listener
   */
  removeListener(event) {
    if (this.socket) {
      this.socket.off(event);
    }
  }

  /**
   * Remove all listeners
   */
  removeAllListeners() {
    if (this.socket) {
      this.socket.removeAllListeners();
    }
  }
}

export default new SocketService();
