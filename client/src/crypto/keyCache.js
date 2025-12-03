/**
 * Public Key Cache Module
 * Caches fetched public keys to avoid repeated server requests
 * Includes fingerprint verification for integrity
 */

import api from '../utils/api';
import * as keyGen from './keyGeneration';

// In-memory cache for public keys
const publicKeyCache = new Map();

// Cache TTL in milliseconds (1 hour)
const CACHE_TTL = 60 * 60 * 1000;

/**
 * Get cached public key if valid
 * @param {String} userId - User ID
 * @returns {Object|null} Cached key data or null if expired/missing
 */
const getCachedKey = (userId) => {
  const cached = publicKeyCache.get(userId);
  
  if (!cached) {
    console.log(`ℹ️ No cache for user ${userId}`);
    return null;
  }
  
  // Check if cache expired
  if (Date.now() - cached.timestamp > CACHE_TTL) {
    console.log(`⏰ Cache expired for user ${userId}`);
    publicKeyCache.delete(userId);
    return null;
  }
  
  console.log(`✓ Cache hit for user ${userId}`);
  return cached;
};

/**
 * Set public key in cache
 * @param {String} userId - User ID
 * @param {Object} keyData - Key data to cache
 */
const setCachedKey = (userId, keyData) => {
  publicKeyCache.set(userId, {
    ...keyData,
    timestamp: Date.now(),
  });
  console.log(`✓ Public key cached for user ${userId}`);
};

/**
 * Verify public key fingerprint integrity
 * @param {Object} publicKeyJWK - Public key in JWK format
 * @param {String} expectedFingerprint - Expected fingerprint
 * @returns {Promise<Boolean>} True if fingerprint matches
 */
export const verifyKeyFingerprint = async (publicKeyJWK, expectedFingerprint) => {
  try {
    const calculatedFingerprint = await keyGen.generatePublicKeyFingerprint(publicKeyJWK);
    
    if (calculatedFingerprint === expectedFingerprint) {
      console.log('✓ Key fingerprint verified - integrity confirmed');
      return true;
    } else {
      console.error('❌ Key fingerprint mismatch - possible tampering!');
      console.error(`  Expected: ${expectedFingerprint}`);
      console.error(`  Got: ${calculatedFingerprint}`);
      return false;
    }
  } catch (error) {
    console.error('❌ Error verifying fingerprint:', error);
    throw new Error(`Fingerprint verification failed: ${error.message}`);
  }
};

/**
 * Fetch public key from server with caching
 * @param {String} userId - User ID to fetch key for
 * @returns {Promise<Object>} Public key data with fingerprint
 */
export const fetchPublicKeyWithCache = async (userId) => {
  try {
    // Check cache first
    const cached = getCachedKey(userId);
    if (cached) {
      return cached;
    }

    console.log(`📥 Fetching public key for user ${userId} from server...`);
    
    const response = await api.get(`/crypto/keys/${userId}`);
    const keyData = response.data.data;

    if (!keyData || !keyData.publicKeyJWK) {
      throw new Error('Invalid public key data from server');
    }

    // Verify fingerprint integrity
    const isValid = await verifyKeyFingerprint(
      keyData.publicKeyJWK,
      keyData.fingerprint
    );

    if (!isValid) {
      throw new Error('Public key fingerprint verification failed - possible tampering');
    }

    // Cache the key
    setCachedKey(userId, keyData);

    console.log('✓ Public key fetched and cached');
    return keyData;
  } catch (error) {
    console.error('❌ Error fetching public key:', error);
    throw error;
  }
};

/**
 * Fetch multiple public keys with caching
 * @param {Array<String>} userIds - Array of user IDs
 * @returns {Promise<Object>} Map of userId to key data
 */
export const fetchPublicKeysBatchWithCache = async (userIds) => {
  try {
    console.log(`📥 Fetching ${userIds.length} public keys...`);

    // Separate cached and uncached keys
    const uncachedIds = [];
    const result = {};

    for (const userId of userIds) {
      const cached = getCachedKey(userId);
      if (cached) {
        result[userId] = cached;
      } else {
        uncachedIds.push(userId);
      }
    }

    // Fetch uncached keys from server
    if (uncachedIds.length > 0) {
      console.log(`📥 Fetching ${uncachedIds.length} keys from server...`);
      
      const response = await api.post('/crypto/keys/batch', {
        userIds: uncachedIds,
      });

      const serverKeys = response.data.data;

      // Verify and cache each key
      for (const [userId, keyData] of Object.entries(serverKeys)) {
        try {
          const isValid = await verifyKeyFingerprint(
            keyData.publicKeyJWK,
            keyData.fingerprint
          );

          if (!isValid) {
            console.warn(`⚠️ Skipping key for ${userId} - fingerprint verification failed`);
            continue;
          }

          setCachedKey(userId, keyData);
          result[userId] = keyData;
        } catch (error) {
          console.error(`❌ Error processing key for ${userId}:`, error);
        }
      }
    }

    console.log(`✓ Retrieved ${Object.keys(result).length} public keys`);
    return result;
  } catch (error) {
    console.error('❌ Error fetching batch public keys:', error);
    throw error;
  }
};

/**
 * Clear cache for specific user
 * @param {String} userId - User ID
 */
export const clearCacheForUser = (userId) => {
  publicKeyCache.delete(userId);
  console.log(`✓ Cache cleared for user ${userId}`);
};

/**
 * Clear all cached keys
 */
export const clearAllCache = () => {
  publicKeyCache.clear();
  console.log('✓ All public key cache cleared');
};

/**
 * Get cache statistics
 * @returns {Object} Cache stats
 */
export const getCacheStats = () => {
  return {
    cachedKeys: publicKeyCache.size,
    cacheTTL: CACHE_TTL,
    cacheEntries: Array.from(publicKeyCache.entries()).map(([userId, data]) => ({
      userId,
      age: Date.now() - data.timestamp,
      expired: Date.now() - data.timestamp > CACHE_TTL,
    })),
  };
};

// Expose to window for testing
if (typeof window !== 'undefined') {
  window.keyCache = {
    verifyKeyFingerprint,
    fetchPublicKeyWithCache,
    fetchPublicKeysBatchWithCache,
    clearCacheForUser,
    clearAllCache,
    getCacheStats,
  };
}

export default {
  verifyKeyFingerprint,
  fetchPublicKeyWithCache,
  fetchPublicKeysBatchWithCache,
  clearCacheForUser,
  clearAllCache,
  getCacheStats,
};
