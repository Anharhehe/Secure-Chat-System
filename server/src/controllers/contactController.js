/**
 * Contact Controller
 * Handles contact management
 */

const logger = require('../utils/logger');
const ErrorResponse = require('../utils/errorResponse');
const Contact = require('../models/Contact');
const User = require('../models/User');

const getClientIp = (req) => {
  return req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;
};

/**
 * @desc    Add contact
 * @route   POST /api/contacts
 * @access  Private
 */
const addContact = async (req, res, next) => {
  try {
    const { contactId } = req.body;
    const userId = req.user._id;

    logger.info('Add contact attempt', {
      userId,
      contactId,
      ip: getClientIp(req),
    });

    // Validation
    if (!contactId) {
      return next(new ErrorResponse('Contact ID is required', 400));
    }

    // Verify contact exists
    const contact = await User.findById(contactId);
    if (!contact) {
      logger.warn('Add contact to non-existent user', {
        userId,
        contactId,
        ip: getClientIp(req),
      });
      return next(new ErrorResponse('Contact not found', 404));
    }

    // Prevent self-contact
    if (userId.toString() === contactId.toString()) {
      return next(new ErrorResponse('Cannot add yourself as contact', 400));
    }

    // Add or update contact
    const savedContact = await Contact.addContact(
      userId,
      contactId,
      contact.name || contact.email,
      contact.email
    );

    logger.info('Contact added', {
      userId,
      contactId,
      ip: getClientIp(req),
    });

    res.status(201).json({
      success: true,
      message: 'Contact added',
      data: savedContact,
    });
  } catch (error) {
    logger.error('Error in addContact', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

/**
 * @desc    Get all contacts (users the current user has chatted with)
 * @route   GET /api/contacts
 * @access  Private
 */
const getContacts = async (req, res, next) => {
  try {
    const userId = req.user._id;

    logger.info('Get contacts attempt', {
      userId,
      ip: getClientIp(req),
    });

    // Get contacts from Contact model (only users we've chatted with)
    const contactRecords = await Contact.find({
      userId,
      status: { $ne: 'ARCHIVED' }
    }).populate('contactId', '_id name email username').select('contactId lastMessageAt');

    // Extract contact user data
    const contacts = contactRecords
      .filter(c => c.contactId) // Filter out deleted users
      .map(c => ({
        _id: c.contactId._id,
        name: c.contactId.name,
        email: c.contactId.email,
        username: c.contactId.username,
        lastMessageAt: c.lastMessageAt,
      }));

    logger.info('Contacts fetched', {
      userId,
      count: contacts.length,
      contacts: contacts.map(c => ({ id: c._id, name: c.name, email: c.email })),
      ip: getClientIp(req),
    });

    res.status(200).json({
      success: true,
      data: contacts,
    });
  } catch (error) {
    logger.error('Error in getContacts', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

/**
 * @desc    Get single contact
 * @route   GET /api/contacts/:contactId
 * @access  Private
 */
const getContact = async (req, res, next) => {
  try {
    const { contactId } = req.params;
    const userId = req.user._id;

    const contact = await Contact.findOne({
      userId,
      contactId,
    }).populate('contactId', 'name email');

    if (!contact) {
      return next(new ErrorResponse('Contact not found', 404));
    }

    res.status(200).json({
      success: true,
      data: contact,
    });
  } catch (error) {
    logger.error('Error in getContact', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

/**
 * @desc    Delete contact
 * @route   DELETE /api/contacts/:contactId
 * @access  Private
 */
const deleteContact = async (req, res, next) => {
  try {
    const { contactId } = req.params;
    const userId = req.user._id;

    logger.info('Delete contact attempt', {
      userId,
      contactId,
      ip: getClientIp(req),
    });

    const contact = await Contact.findOne({
      userId,
      contactId,
    });

    if (!contact) {
      return next(new ErrorResponse('Contact not found', 404));
    }

    // Archive instead of delete
    contact.status = 'ARCHIVED';
    await contact.save();

    logger.info('Contact deleted', {
      userId,
      contactId,
      ip: getClientIp(req),
    });

    res.status(200).json({
      success: true,
      message: 'Contact deleted',
    });
  } catch (error) {
    logger.error('Error in deleteContact', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

/**
 * @desc    Update last message
 * @route   PUT /api/contacts/:contactId/last-message
 * @access  Private
 */
const updateLastMessage = async (req, res, next) => {
  try {
    const { contactId } = req.params;
    const { preview } = req.body;
    const userId = req.user._id;

    const contact = await Contact.updateLastMessage(userId, contactId, preview);

    if (!contact) {
      return next(new ErrorResponse('Contact not found', 404));
    }

    res.status(200).json({
      success: true,
      data: contact,
    });
  } catch (error) {
    logger.error('Error in updateLastMessage', {
      error: error.message,
      userId: req.user._id,
      ip: getClientIp(req),
    });
    next(error);
  }
};

module.exports = {
  addContact,
  getContacts,
  getContact,
  deleteContact,
  updateLastMessage,
};
