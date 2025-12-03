const jwt = require('jsonwebtoken');

// Generate JWT token
const generateToken = (userId, expiresIn = '30d') => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn
  });
};

// Verify JWT token
const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    throw new Error(`Token verification failed: ${error.message}`);
  }
};

// Decode JWT token without verification
const decodeToken = (token) => {
  return jwt.decode(token);
};

module.exports = {
  generateToken,
  verifyToken,
  decodeToken
};
