/**
 * Replay Attack Protection Module
 * Implements nonce tracking, sequence numbers, and timestamp validation
 */

class ReplayProtection {
  constructor() {
    // Store seen nonces with timestamp for TTL
    this.seenNonces = new Map();
    
    // Track sequence numbers per peer
    this.sequenceNumbers = new Map();
    
    // Track last timestamp per peer
    this.lastTimestamps = new Map();
    
    // Nonce TTL: 1 hour
    this.nonceTTL = 60 * 60 * 1000;
    
    // Timestamp tolerance: 5 minutes
    this.timestampTolerance = 5 * 60 * 1000;
    
    // Attack log
    this.attackLog = [];
    
    console.log('✓ Replay protection initialized');
  }

  /**
   * Validate message for replay attacks
   * @param {Object} message - Message to validate
   * @param {String} senderId - Sender ID
   * @returns {Boolean} True if message is valid
   */
  validateMessage(message, senderId) {
    const { nonce, sequenceNumber, timestamp } = message;

    try {
      // Check 1: Nonce uniqueness
      if (this.seenNonces.has(nonce)) {
        const error = `Replay attack detected: Nonce already used`;
        console.error(`❌ ${error}`);
        this.logAttack('NONCE_REUSE', senderId, error);
        throw new Error(error);
      }

      // Check 2: Sequence number
      const lastSeq = this.sequenceNumbers.get(senderId) || 0;
      if (sequenceNumber <= lastSeq) {
        const error = `Replay attack detected: Invalid sequence number (${sequenceNumber} <= ${lastSeq})`;
        console.error(`❌ ${error}`);
        this.logAttack('INVALID_SEQUENCE', senderId, error);
        throw new Error(error);
      }

      // Check 3: Timestamp freshness
      const now = Date.now();
      if (Math.abs(now - timestamp) > this.timestampTolerance) {
        const error = `Replay attack detected: Message too old or from future (${Math.abs(now - timestamp)}ms)`;
        console.error(`❌ ${error}`);
        this.logAttack('INVALID_TIMESTAMP', senderId, error);
        throw new Error(error);
      }

      // Check 4: Timestamp ordering
      const lastTimestamp = this.lastTimestamps.get(senderId) || 0;
      if (timestamp <= lastTimestamp) {
        const error = `Replay attack detected: Timestamp not increasing (${timestamp} <= ${lastTimestamp})`;
        console.error(`❌ ${error}`);
        this.logAttack('TIMESTAMP_NOT_INCREASING', senderId, error);
        throw new Error(error);
      }

      // All checks passed - update state
      this.seenNonces.set(nonce, {
        timestamp: now,
        senderId,
      });

      this.sequenceNumbers.set(senderId, sequenceNumber);
      this.lastTimestamps.set(senderId, timestamp);

      console.log(`✓ Message validation passed (seq: ${sequenceNumber})`);
      return true;
    } catch (error) {
      console.error('❌ Message validation failed:', error.message);
      throw error;
    }
  }

  /**
   * Clean up expired nonces
   */
  cleanupExpiredNonces() {
    const now = Date.now();
    let cleaned = 0;

    for (const [nonce, data] of this.seenNonces.entries()) {
      if (now - data.timestamp > this.nonceTTL) {
        this.seenNonces.delete(nonce);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      console.log(`✓ Cleaned up ${cleaned} expired nonces`);
    }
  }

  /**
   * Log attack attempt
   * @param {String} attackType - Type of attack
   * @param {String} senderId - Sender ID
   * @param {String} details - Attack details
   */
  logAttack(attackType, senderId, details) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      attackType,
      senderId,
      details,
    };

    this.attackLog.push(logEntry);

    // Keep only last 1000 entries
    if (this.attackLog.length > 1000) {
      this.attackLog.shift();
    }

    console.warn(`⚠️ Attack logged: ${attackType}`, logEntry);
  }

  /**
   * Get attack statistics
   * @returns {Object} Attack statistics
   */
  getAttackStats() {
    const stats = {
      totalAttacks: this.attackLog.length,
      byType: {},
      bySender: {},
      recent: this.attackLog.slice(-10),
    };

    for (const entry of this.attackLog) {
      stats.byType[entry.attackType] = (stats.byType[entry.attackType] || 0) + 1;
      stats.bySender[entry.senderId] = (stats.bySender[entry.senderId] || 0) + 1;
    }

    return stats;
  }

  /**
   * Get current state
   * @returns {Object} Current protection state
   */
  getState() {
    return {
      nonceCount: this.seenNonces.size,
      trackedPeers: this.sequenceNumbers.size,
      attackCount: this.attackLog.length,
      nonceTTL: this.nonceTTL,
      timestampTolerance: this.timestampTolerance,
    };
  }

  /**
   * Reset for testing
   */
  reset() {
    this.seenNonces.clear();
    this.sequenceNumbers.clear();
    this.lastTimestamps.clear();
    this.attackLog = [];
    console.log('✓ Replay protection reset');
  }
}

// Create singleton instance
const replayProtection = new ReplayProtection();

// Expose to window for testing
if (typeof window !== 'undefined') {
  window.replayProtection = replayProtection;
}

export default replayProtection;
export { ReplayProtection };
