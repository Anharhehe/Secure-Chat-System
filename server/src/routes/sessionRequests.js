const express = require('express');
const {
  sendSessionRequest,
  getPendingRequests,
  acceptSessionRequest,
  rejectSessionRequest,
} = require('../controllers/sessionRequestController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Protected routes
router.post('/', protect, sendSessionRequest);
router.get('/pending', protect, getPendingRequests);
router.put('/:requestId/accept', protect, acceptSessionRequest);
router.put('/:requestId/reject', protect, rejectSessionRequest);

module.exports = router;
