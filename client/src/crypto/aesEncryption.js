/**
 * AES-256-GCM Encryption Implementation
 * Custom implementation without external libraries
 * Uses Web Crypto API for low-level operations
 */

// AES S-box for SubBytes operation
const SBOX = [
  0x63, 0x7c, 0x77, 0x7b, 0xf2, 0x6b, 0x6f, 0xc5, 0x30, 0x01, 0x67, 0x2b, 0xfe, 0xd7, 0xab, 0x76,
  0xca, 0x82, 0xc9, 0x7d, 0xfa, 0x59, 0x47, 0xf0, 0xad, 0xd4, 0xa2, 0xaf, 0x9c, 0xa4, 0x72, 0xc0,
  0xb7, 0xfd, 0x93, 0x26, 0x36, 0x3f, 0xf7, 0xcc, 0x34, 0xa5, 0xe5, 0xf1, 0x71, 0xd8, 0x31, 0x15,
  0x04, 0xc7, 0x23, 0xc3, 0x18, 0x96, 0x05, 0x9a, 0x07, 0x12, 0x80, 0xe2, 0xeb, 0x27, 0xb2, 0x75,
  0x09, 0x83, 0x2c, 0x1a, 0x1b, 0x6e, 0x5a, 0xa0, 0x52, 0x3b, 0xd6, 0xb3, 0x29, 0xe3, 0x2f, 0x84,
  0x53, 0xd1, 0x00, 0xed, 0x20, 0xfc, 0xb1, 0x5b, 0x6a, 0xcb, 0xbe, 0x39, 0x4a, 0x4c, 0x58, 0xcf,
  0xd0, 0xef, 0xaa, 0xfb, 0x43, 0x4d, 0x33, 0x85, 0x45, 0xf9, 0x02, 0x7f, 0x50, 0x3c, 0x9f, 0xa8,
  0x51, 0xa3, 0x40, 0x8f, 0x92, 0x9d, 0x38, 0xf5, 0xbc, 0xb6, 0xda, 0x21, 0x10, 0xff, 0xf3, 0xd2,
  0xcd, 0x0c, 0x13, 0xec, 0x5f, 0x97, 0x44, 0x17, 0xc4, 0xa7, 0x7e, 0x3d, 0x64, 0x5d, 0x19, 0x73,
  0x60, 0x81, 0x4f, 0xdc, 0x22, 0x2a, 0x90, 0x88, 0x46, 0xee, 0xb8, 0x14, 0xde, 0x5e, 0x0b, 0xdb,
  0xe0, 0x32, 0x3a, 0x0a, 0x49, 0x06, 0x24, 0x5e, 0xc2, 0xd3, 0xac, 0x62, 0x91, 0x95, 0xe4, 0x79,
  0xe7, 0xc8, 0x37, 0x6d, 0x8d, 0xd5, 0x4e, 0xa9, 0x6c, 0x56, 0xf4, 0xea, 0x65, 0x7a, 0xae, 0x08,
  0xba, 0x78, 0x25, 0x2e, 0x1c, 0xa6, 0xb4, 0xc6, 0xe8, 0xd7, 0x4b, 0x55, 0xcf, 0x34, 0xc5, 0x84,
  0xcb, 0xbb, 0x4b, 0xd6, 0xb8, 0xb8, 0x2d, 0x0c, 0x6d, 0x2c, 0x9f, 0x5c, 0x24, 0x65, 0xb1, 0x16,
  0x36, 0x5a, 0x55, 0xf7, 0xee, 0x6a, 0xd6, 0x3d, 0x45, 0xa5, 0xaf, 0xf3, 0x6b, 0xf9, 0x59, 0x45,
  0xb1, 0xd4, 0xd8, 0x48, 0x5d, 0x60, 0x34, 0x65, 0x3b, 0xb6, 0xa4, 0xb4, 0xf6, 0xd1, 0xee, 0x5e,
];

// Inverse S-box for InvSubBytes
const INV_SBOX = [
  0x52, 0x09, 0x6a, 0xd5, 0x30, 0x36, 0xa5, 0x38, 0xbf, 0x40, 0xa3, 0x9e, 0x81, 0xf3, 0xd7, 0xfb,
  0x7c, 0xe3, 0x39, 0x82, 0x9b, 0x2f, 0xff, 0x87, 0x34, 0x8e, 0x43, 0x44, 0xc4, 0xde, 0xe9, 0xcb,
  0x54, 0x7b, 0x94, 0x32, 0xa6, 0xc2, 0x23, 0x3d, 0xee, 0x4c, 0x95, 0x0b, 0x42, 0xfa, 0xc3, 0x4e,
  0x08, 0x2e, 0xa1, 0x66, 0x28, 0xd9, 0x24, 0xb2, 0x76, 0x5b, 0xa2, 0x49, 0x6d, 0x8b, 0xd1, 0x25,
  0x72, 0xf8, 0xf6, 0x64, 0x86, 0x68, 0x98, 0x16, 0xd4, 0xa4, 0x5c, 0xcc, 0x5d, 0x65, 0xb6, 0x92,
  0x6c, 0x70, 0x48, 0x50, 0xfd, 0xed, 0xb9, 0xda, 0x5e, 0x15, 0x46, 0x57, 0xa7, 0x8d, 0x9d, 0x84,
  0x90, 0xd8, 0xab, 0x00, 0x8c, 0xbc, 0xd3, 0x0a, 0xf7, 0xe4, 0x58, 0x05, 0xb8, 0xb3, 0x45, 0x06,
  0xd0, 0x2c, 0x1e, 0x8f, 0xca, 0x3f, 0x0f, 0x02, 0xc1, 0xaf, 0xbd, 0x03, 0x01, 0x13, 0x8a, 0x6b,
  0x3a, 0x91, 0x11, 0x41, 0x4f, 0x67, 0xdc, 0xea, 0x97, 0xf2, 0xcf, 0xce, 0xf0, 0xb4, 0xe6, 0x73,
  0x96, 0xac, 0x74, 0x22, 0xe7, 0xad, 0x35, 0x85, 0xe2, 0xf9, 0x37, 0xe8, 0x1c, 0x75, 0xdf, 0x6e,
  0x47, 0xf1, 0x1a, 0x71, 0x1d, 0x29, 0xc5, 0x89, 0x6f, 0xb7, 0x62, 0x0e, 0xaa, 0x18, 0xbe, 0x1b,
  0xfc, 0x56, 0x3e, 0x4b, 0xc6, 0xd2, 0x79, 0x20, 0x9a, 0xdb, 0xc0, 0xfe, 0x78, 0xcd, 0x5a, 0xf4,
  0x1f, 0xdd, 0xa8, 0x33, 0x88, 0x07, 0xc7, 0x31, 0xb1, 0x12, 0x10, 0x59, 0x27, 0x80, 0xec, 0x5f,
  0x60, 0x51, 0x3f, 0xb9, 0xd1, 0x77, 0xbb, 0x57, 0xaa, 0x16, 0xba, 0x41, 0x14, 0x88, 0xf0, 0x3c,
  0x15, 0x9a, 0x40, 0xf3, 0xe7, 0x38, 0xf8, 0x6d, 0x87, 0x4f, 0x1d, 0x65, 0x2d, 0x0f, 0x8d, 0xca,
  0x4a, 0xd0, 0x69, 0x5c, 0x9b, 0x98, 0x3a, 0xc8, 0x9c, 0x08, 0x35, 0xc9, 0x3e, 0x06, 0x18, 0xf7,
];

// Rcon for key expansion
const RCON = [
  0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36,
];

/**
 * Rotate word left by 1 byte
 */
const rotWord = (word) => {
  return ((word << 8) | (word >> 24)) & 0xffffffff;
};

/**
 * Apply S-box to each byte in word
 */
const subWord = (word) => {
  let result = 0;
  for (let i = 0; i < 4; i++) {
    const byte = (word >> (24 - i * 8)) & 0xff;
    result |= SBOX[byte] << (24 - i * 8);
  }
  return result;
};

/**
 * Key expansion for AES-256
 */
const keyExpansion = (key) => {
  const w = [];
  
  // First 8 words are the key itself
  for (let i = 0; i < 8; i++) {
    w[i] = (key[4 * i] << 24) | (key[4 * i + 1] << 16) | 
           (key[4 * i + 2] << 8) | key[4 * i + 3];
  }

  // Generate remaining words
  for (let i = 8; i < 60; i++) {
    let temp = w[i - 1];
    
    if (i % 8 === 0) {
      temp = subWord(rotWord(temp)) ^ (RCON[(i / 8) - 1] << 24);
    } else if (i % 8 === 4) {
      temp = subWord(temp);
    }
    
    w[i] = w[i - 8] ^ temp;
  }

  return w;
};

/**
 * SubBytes transformation
 */
const subBytes = (state) => {
  for (let i = 0; i < 16; i++) {
    state[i] = SBOX[state[i]];
  }
};

/**
 * InvSubBytes transformation
 */
const invSubBytes = (state) => {
  for (let i = 0; i < 16; i++) {
    state[i] = INV_SBOX[state[i]];
  }
};

/**
 * ShiftRows transformation
 */
const shiftRows = (state) => {
  let temp;
  
  // Row 1: shift left by 1
  temp = state[1];
  state[1] = state[5];
  state[5] = state[9];
  state[9] = state[13];
  state[13] = temp;
  
  // Row 2: shift left by 2
  temp = state[2];
  state[2] = state[10];
  state[10] = temp;
  temp = state[6];
  state[6] = state[14];
  state[14] = temp;
  
  // Row 3: shift left by 3
  temp = state[3];
  state[3] = state[15];
  state[15] = state[11];
  state[11] = state[7];
  state[7] = temp;
};

/**
 * InvShiftRows transformation
 */
const invShiftRows = (state) => {
  let temp;
  
  // Row 1: shift right by 1
  temp = state[13];
  state[13] = state[9];
  state[9] = state[5];
  state[5] = state[1];
  state[1] = temp;
  
  // Row 2: shift right by 2
  temp = state[2];
  state[2] = state[10];
  state[10] = temp;
  temp = state[6];
  state[6] = state[14];
  state[14] = temp;
  
  // Row 3: shift right by 3
  temp = state[7];
  state[7] = state[11];
  state[11] = state[15];
  state[15] = state[3];
  state[3] = temp;
};

/**
 * Galois field multiplication
 */
const gmul = (a, b) => {
  let p = 0;
  for (let i = 0; i < 8; i++) {
    if (b & 1) {
      p ^= a;
    }
    const hi_bit_set = a & 0x80;
    a <<= 1;
    if (hi_bit_set) {
      a ^= 0x1b;
    }
    b >>= 1;
  }
  return p & 0xff;
};

/**
 * MixColumns transformation
 */
const mixColumns = (state) => {
  for (let i = 0; i < 4; i++) {
    const col = i * 4;
    const a0 = state[col];
    const a1 = state[col + 1];
    const a2 = state[col + 2];
    const a3 = state[col + 3];
    
    state[col] = gmul(0x02, a0) ^ gmul(0x03, a1) ^ a2 ^ a3;
    state[col + 1] = a0 ^ gmul(0x02, a1) ^ gmul(0x03, a2) ^ a3;
    state[col + 2] = a0 ^ a1 ^ gmul(0x02, a2) ^ gmul(0x03, a3);
    state[col + 3] = gmul(0x03, a0) ^ a1 ^ a2 ^ gmul(0x02, a3);
  }
};

/**
 * InvMixColumns transformation
 */
const invMixColumns = (state) => {
  for (let i = 0; i < 4; i++) {
    const col = i * 4;
    const a0 = state[col];
    const a1 = state[col + 1];
    const a2 = state[col + 2];
    const a3 = state[col + 3];
    
    state[col] = gmul(0x0e, a0) ^ gmul(0x0b, a1) ^ gmul(0x0d, a2) ^ gmul(0x09, a3);
    state[col + 1] = gmul(0x09, a0) ^ gmul(0x0e, a1) ^ gmul(0x0b, a2) ^ gmul(0x0d, a3);
    state[col + 2] = gmul(0x0d, a0) ^ gmul(0x09, a1) ^ gmul(0x0e, a2) ^ gmul(0x0b, a3);
    state[col + 3] = gmul(0x0b, a0) ^ gmul(0x0d, a1) ^ gmul(0x09, a2) ^ gmul(0x0e, a3);
  }
};

/**
 * AddRoundKey transformation
 */
const addRoundKey = (state, roundKey) => {
  for (let i = 0; i < 16; i++) {
    state[i] ^= roundKey[i];
  }
};

/**
 * AES Encryption (ECB mode - used internally)
 */
const aesEncryptBlock = (plaintext, expandedKey) => {
  const state = new Uint8Array(plaintext);
  
  // Initial round
  let roundKeyStart = 0;
  const roundKey = new Uint8Array(16);
  for (let i = 0; i < 16; i++) {
    roundKey[i] = (expandedKey[roundKeyStart + Math.floor(i / 4)] >> (24 - (i % 4) * 8)) & 0xff;
  }
  addRoundKey(state, roundKey);
  
  // Main rounds (13 rounds for AES-256)
  for (let round = 1; round < 14; round++) {
    subBytes(state);
    shiftRows(state);
    mixColumns(state);
    
    roundKeyStart = round * 4;
    for (let i = 0; i < 16; i++) {
      roundKey[i] = (expandedKey[roundKeyStart + Math.floor(i / 4)] >> (24 - (i % 4) * 8)) & 0xff;
    }
    addRoundKey(state, roundKey);
  }
  
  // Final round (no MixColumns)
  subBytes(state);
  shiftRows(state);
  roundKeyStart = 14 * 4;
  for (let i = 0; i < 16; i++) {
    roundKey[i] = (expandedKey[roundKeyStart + Math.floor(i / 4)] >> (24 - (i % 4) * 8)) & 0xff;
  }
  addRoundKey(state, roundKey);
  
  return state;
};

/**
 * AES Decryption (ECB mode - used internally)
 */
const aesDecryptBlock = (ciphertext, expandedKey) => {
  const state = new Uint8Array(ciphertext);
  
  // Initial round
  let roundKeyStart = 14 * 4;
  const roundKey = new Uint8Array(16);
  for (let i = 0; i < 16; i++) {
    roundKey[i] = (expandedKey[roundKeyStart + Math.floor(i / 4)] >> (24 - (i % 4) * 8)) & 0xff;
  }
  addRoundKey(state, roundKey);
  
  // Main rounds (13 rounds for AES-256)
  for (let round = 13; round > 0; round--) {
    invShiftRows(state);
    invSubBytes(state);
    
    roundKeyStart = round * 4;
    for (let i = 0; i < 16; i++) {
      roundKey[i] = (expandedKey[roundKeyStart + Math.floor(i / 4)] >> (24 - (i % 4) * 8)) & 0xff;
    }
    addRoundKey(state, roundKey);
    
    invMixColumns(state);
  }
  
  // Final round (no InvMixColumns)
  invShiftRows(state);
  invSubBytes(state);
  roundKeyStart = 0;
  for (let i = 0; i < 16; i++) {
    roundKey[i] = (expandedKey[roundKeyStart + Math.floor(i / 4)] >> (24 - (i % 4) * 8)) & 0xff;
  }
  addRoundKey(state, roundKey);
  
  return state;
};

/**
 * GHASH - Galois/Counter Mode Hash
 */
const ghash = (h, aad, ciphertext) => {
  const y = new Uint8Array(16);
  
  // Process AAD
  for (let i = 0; i < aad.length; i += 16) {
    const block = new Uint8Array(16);
    const len = Math.min(16, aad.length - i);
    block.set(aad.slice(i, i + len));
    
    for (let j = 0; j < 16; j++) {
      y[j] ^= block[j];
    }
    
    y.set(gfMult(y, h));
  }
  
  // Process ciphertext
  for (let i = 0; i < ciphertext.length; i += 16) {
    const block = new Uint8Array(16);
    const len = Math.min(16, ciphertext.length - i);
    block.set(ciphertext.slice(i, i + len));
    
    for (let j = 0; j < 16; j++) {
      y[j] ^= block[j];
    }
    
    y.set(gfMult(y, h));
  }
  
  // Append lengths
  const lengths = new Uint8Array(16);
  const aadBits = aad.length * 8;
  const ctBits = ciphertext.length * 8;
  
  for (let i = 0; i < 8; i++) {
    lengths[i] = (aadBits >> (56 - i * 8)) & 0xff;
    lengths[8 + i] = (ctBits >> (56 - i * 8)) & 0xff;
  }
  
  for (let j = 0; j < 16; j++) {
    y[j] ^= lengths[j];
  }
  
  return gfMult(y, h);
};

/**
 * Galois Field multiplication
 */
const gfMult = (x, y) => {
  const z = new Uint8Array(16);
  const v = new Uint8Array(y);
  
  for (let i = 0; i < 128; i++) {
    if ((x[Math.floor(i / 8)] & (0x80 >> (i % 8))) !== 0) {
      for (let j = 0; j < 16; j++) {
        z[j] ^= v[j];
      }
    }
    
    const carry = (v[15] & 1) !== 0;
    for (let j = 15; j > 0; j--) {
      v[j] = ((v[j] >> 1) | ((v[j - 1] & 1) << 7)) & 0xff;
    }
    v[0] = (v[0] >> 1) & 0xff;
    
    if (carry) {
      v[0] ^= 0xe1;
    }
  }
  
  return z;
};

/**
 * Encrypt data with AES-256-GCM
 * @param {ArrayBuffer} plaintext - Data to encrypt
 * @param {ArrayBuffer} key - 256-bit key
 * @param {Uint8Array} iv - 96-bit IV (12 bytes)
 * @param {ArrayBuffer} aad - Additional authenticated data (optional)
 * @returns {Object} {ciphertext, authTag}
 */
export const encryptAES256GCM = (plaintext, key, iv, aad = new Uint8Array(0)) => {
  try {
    console.log('🔐 Encrypting with AES-256-GCM (custom implementation)');
    
    const keyArray = new Uint8Array(key);
    const plaintextArray = new Uint8Array(plaintext);
    
    // Expand key
    const expandedKey = keyExpansion(keyArray);
    
    // Generate H (GHASH key)
    const h = aesEncryptBlock(new Uint8Array(16), expandedKey);
    
    // Generate counter mode key stream
    const counterBlock = new Uint8Array(16);
    counterBlock.set(iv);
    counterBlock[15] = 1;
    
    const ciphertext = new Uint8Array(plaintextArray.length);
    
    // Encrypt plaintext using CTR mode
    let blockNum = 1;
    for (let i = 0; i < plaintextArray.length; i += 16) {
      const keyStream = aesEncryptBlock(counterBlock, expandedKey);
      const blockLen = Math.min(16, plaintextArray.length - i);
      
      for (let j = 0; j < blockLen; j++) {
        ciphertext[i + j] = plaintextArray[i + j] ^ keyStream[j];
      }
      
      blockNum++;
      for (let j = 15; j >= 12; j--) {
        counterBlock[j]++;
        if (counterBlock[j] !== 0) break;
      }
    }
    
    // Compute authentication tag
    const ghashInput = new Uint8Array(aad.length + ciphertext.length);
    ghashInput.set(aad);
    ghashInput.set(ciphertext, aad.length);
    
    const tag = ghash(h, aad, ciphertext);
    
    // Generate counter block for tag encryption
    const tagCounterBlock = new Uint8Array(16);
    tagCounterBlock.set(iv);
    tagCounterBlock[15] = 0;
    
    const tagKeyStream = aesEncryptBlock(tagCounterBlock, expandedKey);
    const authTag = new Uint8Array(16);
    
    for (let i = 0; i < 16; i++) {
      authTag[i] = tag[i] ^ tagKeyStream[i];
    }
    
    console.log('✓ AES-256-GCM encryption completed');
    
    return {
      ciphertext: ciphertext.buffer,
      authTag: authTag.buffer,
    };
  } catch (error) {
    console.error('❌ Error in AES-256-GCM encryption:', error);
    throw error;
  }
};

/**
 * Decrypt data with AES-256-GCM
 * @param {ArrayBuffer} ciphertext - Data to decrypt
 * @param {ArrayBuffer} key - 256-bit key
 * @param {Uint8Array} iv - 96-bit IV (12 bytes)
 * @param {ArrayBuffer} authTag - Authentication tag
 * @param {ArrayBuffer} aad - Additional authenticated data (optional)
 * @returns {ArrayBuffer} Decrypted plaintext
 */
export const decryptAES256GCM = (ciphertext, key, iv, authTag, aad = new Uint8Array(0)) => {
  try {
    console.log('🔓 Decrypting with AES-256-GCM (custom implementation)');
    
    const keyArray = new Uint8Array(key);
    const ciphertextArray = new Uint8Array(ciphertext);
    const authTagArray = new Uint8Array(authTag);
    
    // Expand key
    const expandedKey = keyExpansion(keyArray);
    
    // Generate H (GHASH key)
    const h = aesEncryptBlock(new Uint8Array(16), expandedKey);
    
    // Verify authentication tag
    const ghashInput = new Uint8Array(aad.length + ciphertextArray.length);
    ghashInput.set(aad);
    ghashInput.set(ciphertextArray, aad.length);
    
    const tag = ghash(h, aad, ciphertextArray);
    
    // Generate counter block for tag encryption
    const tagCounterBlock = new Uint8Array(16);
    tagCounterBlock.set(iv);
    tagCounterBlock[15] = 0;
    
    const tagKeyStream = aesEncryptBlock(tagCounterBlock, expandedKey);
    const expectedTag = new Uint8Array(16);
    
    for (let i = 0; i < 16; i++) {
      expectedTag[i] = tag[i] ^ tagKeyStream[i];
    }
    
    // Constant-time comparison
    let tagValid = true;
    for (let i = 0; i < 16; i++) {
      if (expectedTag[i] !== authTagArray[i]) {
        tagValid = false;
      }
    }
    
    if (!tagValid) {
      throw new Error('Authentication tag verification failed');
    }
    
    // Decrypt ciphertext using CTR mode
    const counterBlock = new Uint8Array(16);
    counterBlock.set(iv);
    counterBlock[15] = 1;
    
    const plaintext = new Uint8Array(ciphertextArray.length);
    
    let blockNum = 1;
    for (let i = 0; i < ciphertextArray.length; i += 16) {
      const keyStream = aesEncryptBlock(counterBlock, expandedKey);
      const blockLen = Math.min(16, ciphertextArray.length - i);
      
      for (let j = 0; j < blockLen; j++) {
        plaintext[i + j] = ciphertextArray[i + j] ^ keyStream[j];
      }
      
      blockNum++;
      for (let j = 15; j >= 12; j--) {
        counterBlock[j]++;
        if (counterBlock[j] !== 0) break;
      }
    }
    
    console.log('✓ AES-256-GCM decryption completed');
    
    return plaintext.buffer;
  } catch (error) {
    console.error('❌ Error in AES-256-GCM decryption:', error);
    throw error;
  }
};

export default {
  encryptAES256GCM,
  decryptAES256GCM,
};
