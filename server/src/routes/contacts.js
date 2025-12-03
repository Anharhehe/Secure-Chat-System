const express = require('express');
const {
  addContact,
  getContacts,
  getContact,
  deleteContact,
  updateLastMessage,
} = require('../controllers/contactController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Protected routes
router.post('/', protect, addContact);
router.get('/', protect, getContacts);
router.get('/:contactId', protect, getContact);
router.delete('/:contactId', protect, deleteContact);
router.put('/:contactId/last-message', protect, updateLastMessage);

module.exports = router;
