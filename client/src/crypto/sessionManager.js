/**
 * Session Manager Module
 * Manages key exchange sessions and session state
 */

import * as keyExchange from './keyExchange';
import * as messageEncryption from './messageEncryption';
import replayProtection from './replayProtection';
import api from '../utils/api';

class SessionManager {
  constructor() {
    // Active sessions: peerId -> { sessionKey, sequenceNumber, timestamp, state }
    this.sessions = new Map();
    
    // Pending key exchanges: peerId -> { ephemeralPrivateKey, nonce, timestamp }
    this.pendingExchanges = new Map();
    
    // Session TTL: 24 hours
    this.sessionTTL = 24 * 60 * 60 * 1000;
    
    // Key exchange timeout: 5 minutes
    this.keyExchangeTimeout = 5 * 60 * 1000;
    
    console.log('✓ Session manager initialized');
  }

  /**
   * Initiate key exchange with peer
   * @param {String} peerId - Peer user ID
   * @param {String} userId - Current user ID
   * @param {String} password - User password
   * @returns {Promise<Object>} Initiation result
   */
  async initiateKeyExchange(peerId, userId, password) {
    try {
      console.log(`🔐 Initiating key exchange with ${peerId}...`);

      // Check if already in progress
      if (this.pendingExchanges.has(peerId)) {
        throw new Error('Key exchange already in progress with this peer');
      }

      // Generate initiation message
      const { message, ephemeralPrivateKey, nonce } = await keyExchange.initiateKeyExchange(
        userId,
        peerId,
        password
      );

      // Store pending exchange
      this.pendingExchanges.set(peerId, {
        ephemeralPrivateKey,
        nonce,
        timestamp: Date.now(),
        state: 'INITIATED',
      });

      // Send to server
      await api.post('/crypto/key-exchange/initiate', message);

      console.log('✓ Key exchange initiation sent');

      return {
        success: true,
        message: 'Key exchange initiated',
      };
    } catch (error) {
      console.error('❌ Error initiating key exchange:', error);
      this.pendingExchanges.delete(peerId);
      throw error;
    }
  }

  /**
   * Handle incoming key exchange initiation
   * @param {Object} message - Initiation message
   * @param {String} userId - Current user ID
   * @param {String} password - User password
   * @returns {Promise<Object>} Response message
   */
  async handleKeyExchangeInitiation(message, userId, password) {
    try {
      console.log(`🔐 Handling key exchange from ${message.initiatorId}...`);

      // Generate response
      const response = await keyExchange.respondToKeyExchange(message, userId, password);

      // Store pending exchange
      this.pendingExchanges.set(message.initiatorId, {
        ephemeralPrivateKey: response.ephemeralPrivateKey,
        initiatorEphemeralPublicKey: response.initiatorEphemeralPublicKey,
        timestamp: Date.now(),
        state: 'RESPONDED',
      });

      // Send response to server
      await api.post('/crypto/key-exchange/respond', response.message);

      console.log('✓ Key exchange response sent');

      return response.message;
    } catch (error) {
      console.error('❌ Error handling key exchange initiation:', error);
      throw error;
    }
  }

  /**
   * Complete key exchange on initiator side
   * @param {Object} responseMessage - Response message from peer
   * @param {String} peerId - Peer user ID
   * @param {String} userId - Current user ID
   * @returns {Promise<void>}
   */
  async completeKeyExchange(responseMessage, peerId, userId) {
    try {
      console.log(`🔐 Completing key exchange with ${peerId}...`);

      // Get pending exchange
      const pending = this.pendingExchanges.get(peerId);
      if (!pending) {
        throw new Error('No pending key exchange found');
      }

      // Check timeout
      if (Date.now() - pending.timestamp > this.keyExchangeTimeout) {
        this.pendingExchanges.delete(peerId);
        throw new Error('Key exchange timed out');
      }

      // Complete exchange
      const sessionKeys = await keyExchange.completeKeyExchange(
        responseMessage,
        pending.ephemeralPrivateKey,
        userId,
        peerId
      );

      // Create session
      this.sessions.set(peerId, {
        sessionKey: sessionKeys.sessionKey,
        ivDerivationKey: sessionKeys.ivDerivationKey,
        macKey: sessionKeys.macKey,
        sequenceNumber: 0,
        timestamp: Date.now(),
        state: 'ESTABLISHED',
      });

      // Clean up pending
      this.pendingExchanges.delete(peerId);

      console.log('✓ Session established');
    } catch (error) {
      console.error('❌ Error completing key exchange:', error);
      this.pendingExchanges.delete(peerId);
      throw error;
    }
  }

  /**
   * Establish session directly (for accepted requests)
   * Uses a deterministic shared secret based on both user IDs
   * @param {String} peerId - Peer user ID
   * @param {String} userId - Current user ID
   * @returns {Promise<void>}
   */
  async establishDirectSession(peerId, userId) {
    try {
      console.log(`🔐 Establishing direct session with ${peerId}...`);

      // Create deterministic shared secret from both user IDs
      // This ensures both users derive the same session key
      const userIds = [userId, peerId].sort().join('|');
      const sharedSecretData = new TextEncoder().encode(userIds);

      // Hash to create a deterministic shared secret
      const sharedSecretHash = await window.crypto.subtle.digest('SHA-256', sharedSecretData);

      // Determine order for key derivation (must be consistent on both sides)
      // Always use sorted order to ensure both users derive same key
      const [userA, userB] = [userId, peerId].sort();

      // Derive session keys using the deterministic shared secret
      // IMPORTANT: Use sorted user IDs to ensure consistency
      const sessionKeys = await keyExchange.deriveSessionKeys(
        sharedSecretHash,
        userA,
        userB
      );

      // Create session
      this.sessions.set(peerId, {
        sessionKey: sessionKeys.sessionKey,
        ivDerivationKey: sessionKeys.ivDerivationKey,
        macKey: sessionKeys.macKey,
        sequenceNumber: 0,
        createdAt: new Date(),
      });

      console.log('✓ Direct session established with shared key');
      console.log(`  User A: ${userA}`);
      console.log(`  User B: ${userB}`);
    } catch (error) {
      console.error('❌ Error establishing direct session:', error);
      throw error;
    }
  }

  /**
   * Establish session on responder side
   * @param {String} peerId - Peer user ID
   * @param {String} userId - Current user ID
   * @returns {Promise<void>}
   */
  async establishSession(peerId, userId) {
    try {
      console.log(`🔐 Establishing session with ${peerId}...`);

      // Get pending exchange
      const pending = this.pendingExchanges.get(peerId);
      if (!pending) {
        // If no pending exchange, establish direct session
        return await this.establishDirectSession(peerId, userId);
      }

      // Perform ECDH with stored keys
      const sharedSecret = await keyExchange.performECDH(
        pending.ephemeralPrivateKey,
        await keyExchange.importEphemeralPublicKey(pending.initiatorEphemeralPublicKey)
      );

      // Derive session keys
      const sessionKeys = await keyExchange.deriveSessionKeys(sharedSecret, peerId, userId);

      // Create session
      this.sessions.set(peerId, {
        sessionKey: sessionKeys.sessionKey,
        ivDerivationKey: sessionKeys.ivDerivationKey,
        macKey: sessionKeys.macKey,
        sequenceNumber: 0,
        timestamp: Date.now(),
        state: 'ESTABLISHED',
      });

      // Clean up pending
      this.pendingExchanges.delete(peerId);

      console.log('✓ Session established');
    } catch (error) {
      console.error('❌ Error establishing session:', error);
      throw error;
    }
  }

  /**
   * Get session for peer
   * @param {String} peerId - Peer user ID
   * @returns {Object} Session object
   */
  getSession(peerId) {
    const session = this.sessions.get(peerId);

    if (!session) {
      throw new Error(`No session found for peer ${peerId}`);
    }

    // Check if session expired
    if (Date.now() - session.timestamp > this.sessionTTL) {
      this.sessions.delete(peerId);
      throw new Error(`Session expired for peer ${peerId}`);
    }

    return session;
  }

  /**
   * Check if session exists
   * @param {String} peerId - Peer user ID
   * @returns {Boolean} True if session exists
   */
  hasSession(peerId) {
    return this.sessions.has(peerId);
  }

  /**
   * Encrypt message for peer
   * @param {String} peerId - Peer user ID
   * @param {String} plaintext - Message content
   * @param {String} senderId - Sender user ID
   * @param {String} recipientId - Recipient user ID
   * @returns {Promise<Object>} Encrypted message packet
   */
  async encryptMessageForPeer(peerId, plaintext, senderId, recipientId) {
    try {
      console.log(`📝 Encrypting message for ${peerId}...`);

      // Get session
      const session = this.getSession(peerId);

      // Increment sequence number
      session.sequenceNumber++;

      // Create encrypted packet
      const packet = await messageEncryption.createEncryptedMessagePacket(
        plaintext,
        senderId,
        recipientId,
        session.sessionKey,
        session.sequenceNumber
      );

      console.log('✓ Message encrypted');

      return packet;
    } catch (error) {
      console.error('❌ Error encrypting message:', error);
      throw error;
    }
  }

  /**
   * Decrypt message from peer
   * @param {String} peerId - Peer user ID
   * @param {Object} packet - Encrypted message packet
   * @returns {Promise<Object>} Decrypted plaintext
   */
  async decryptMessageFromPeer(peerId, packet) {
    try {
      console.log(`📖 Decrypting message from ${peerId}...`);

      // Get session
      const session = this.getSession(peerId);

      // Validate replay protection
      replayProtection.validateMessage({
        nonce: packet.iv,
        sequenceNumber: packet.sequenceNumber,
        timestamp: packet.timestamp,
      }, peerId);

      // Decrypt packet
      const plaintext = await messageEncryption.decryptMessagePacket(packet, session.sessionKey);

      console.log('✓ Message decrypted');

      return plaintext;
    } catch (error) {
      console.error('❌ Error decrypting message:', error);
      throw error;
    }
  }

  /**
   * Delete session
   * @param {String} peerId - Peer user ID
   */
  deleteSession(peerId) {
    this.sessions.delete(peerId);
    this.pendingExchanges.delete(peerId);
    console.log(`✓ Session deleted for ${peerId}`);
  }

  /**
   * Get all active sessions
   * @returns {Array} List of active sessions
   */
  getActiveSessions() {
    return Array.from(this.sessions.entries()).map(([peerId, session]) => ({
      peerId,
      state: session.state,
      sequenceNumber: session.sequenceNumber,
      age: Date.now() - session.timestamp,
    }));
  }

  /**
   * Get statistics
   * @returns {Object} Session statistics
   */
  getStats() {
    return {
      activeSessions: this.sessions.size,
      pendingExchanges: this.pendingExchanges.size,
      sessions: this.getActiveSessions(),
      replayProtection: replayProtection.getState(),
    };
  }

  /**
   * Reset for testing
   */
  reset() {
    this.sessions.clear();
    this.pendingExchanges.clear();
    replayProtection.reset();
    console.log('✓ Session manager reset');
  }
}

// Create singleton instance
const sessionManager = new SessionManager();

// Expose to window for testing
if (typeof window !== 'undefined') {
  window.sessionManager = sessionManager;
}

export default sessionManager;
export { SessionManager };
