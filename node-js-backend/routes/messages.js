const express = require('express');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/auth');
const { body, param, validationResult } = require('express-validator');

const router = express.Router();

// @route   GET /api/messages/candidate/:candidateId
// @desc    Get all messages for a candidate
// @access  Private
router.get('/candidate/:candidateId', 
  authenticateToken,
  param('candidateId').isMongoId().withMessage('Invalid candidate ID'),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Invalid candidate ID' });
      }

      const { candidateId } = req.params;
      const { page = 1, limit = 50 } = req.query;

      const messages = await Message.find({ candidate: candidateId })
        .populate('author', 'name email')
        .populate('mentions.user', 'name email')
        .sort({ createdAt: 1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

      res.json({
        messages,
        pagination: {
          currentPage: parseInt(page),
          hasMore: messages.length === parseInt(limit)
        }
      });
    } catch (error) {
      console.error('Get messages error:', error);
      res.status(500).json({ error: 'Failed to fetch messages' });
    }
  }
);

// @route   POST /api/messages
// @desc    Create a new message
// @access  Private
router.post('/',
  authenticateToken,
  [
    body('content')
      .trim()
      .isLength({ min: 1, max: 1000 })
      .withMessage('Message content must be between 1 and 1000 characters'),
    body('candidateId')
      .isMongoId()
      .withMessage('Invalid candidate ID')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          error: 'Validation failed',
          details: errors.array()
        });
      }

      const { content, candidateId } = req.body;

      // Create the message
      const message = new Message({
        content,
        author: req.user._id,
        candidate: candidateId
      });

      await message.save();

      // Populate the message before sending
      await message.populate('author', 'name email');

      // Create notifications for mentioned users
      if (message.mentions.length > 0) {
        const notifications = await Promise.all(
          message.mentions.map(async (mention) => {
            if (mention.user.toString() !== req.user._id.toString()) {
              const notification = new Notification({
                user: mention.user,
                message: message._id,
                candidate: candidateId,
                type: 'mention'
              });
              await notification.save();
              return notification;
            }
            return null;
          })
        );

        // Emit socket events for notifications
        const io = req.app.get('io');
        notifications.filter(n => n).forEach(notification => {
          io.to(`user_${notification.user}`).emit('new-notification', {
            _id: notification._id,
            type: notification.type,
            candidate: candidateId,
            message: message._id,
            createdAt: notification.createdAt
          });
        });
      }

      // Emit the new message to all users in the candidate room
      const io = req.app.get('io');
      io.to(`candidate_${candidateId}`).emit('new-message', {
        _id: message._id,
        content: message.content,
        author: message.author,
        candidate: message.candidate,
        mentions: message.mentions,
        createdAt: message.createdAt
      });

      res.status(201).json({
        message: 'Message created successfully',
        data: message
      });
    } catch (error) {
      console.error('Create message error:', error);
      res.status(500).json({ error: 'Failed to create message' });
    }
  }
);

// @route   PUT /api/messages/:messageId
// @desc    Edit a message
// @access  Private (only message author)
router.put('/:messageId',
  authenticateToken,
  [
    param('messageId').isMongoId().withMessage('Invalid message ID'),
    body('content')
      .trim()
      .isLength({ min: 1, max: 1000 })
      .withMessage('Message content must be between 1 and 1000 characters')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          error: 'Validation failed',
          details: errors.array()
        });
      }

      const { messageId } = req.params;
      const { content } = req.body;

      const message = await Message.findById(messageId);

      if (!message) {
        return res.status(404).json({ error: 'Message not found' });
      }

      // Check if user is the author of the message
      if (message.author.toString() !== req.user._id.toString()) {
        return res.status(403).json({ error: 'Not authorized to edit this message' });
      }

      // Update the message
      message.content = content;
      message.isEdited = true;
      message.editedAt = new Date();

      await message.save();
      await message.populate('author', 'name email');

      // Emit the updated message to all users in the candidate room
      const io = req.app.get('io');
      io.to(`candidate_${message.candidate}`).emit('message-updated', {
        _id: message._id,
        content: message.content,
        isEdited: message.isEdited,
        editedAt: message.editedAt
      });

      res.json({
        message: 'Message updated successfully',
        data: message
      });
    } catch (error) {
      console.error('Update message error:', error);
      res.status(500).json({ error: 'Failed to update message' });
    }
  }
);

// @route   DELETE /api/messages/:messageId
// @desc    Delete a message
// @access  Private (only message author or admin)
router.delete('/:messageId',
  authenticateToken,
  param('messageId').isMongoId().withMessage('Invalid message ID'),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Invalid message ID' });
      }

      const { messageId } = req.params;

      const message = await Message.findById(messageId);

      if (!message) {
        return res.status(404).json({ error: 'Message not found' });
      }

      // Check if user is the author or admin
      if (message.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized to delete this message' });
      }

      await message.deleteOne();

      // Delete related notifications
      await Notification.deleteMany({ message: messageId });

      // Emit the deleted message to all users in the candidate room
      const io = req.app.get('io');
      io.to(`candidate_${message.candidate}`).emit('message-deleted', {
        messageId: messageId
      });

      res.json({ message: 'Message deleted successfully' });
    } catch (error) {
      console.error('Delete message error:', error);
      res.status(500).json({ error: 'Failed to delete message' });
    }
  }
);

// @route   GET /api/messages/search/users
// @desc    Search users for @mention autocomplete
// @access  Private
router.get('/search/users',
  authenticateToken,
  async (req, res) => {
    try {
      const { q } = req.query;

      if (!q || q.length < 1) {
        return res.json({ users: [] });
      }

      const users = await User.find({
        name: { $regex: q, $options: 'i' },
        _id: { $ne: req.user._id }, // Exclude current user
        isActive: true
      })
      .select('name email')
      .limit(10);

      res.json({ users });
    } catch (error) {
      console.error('Search users error:', error);
      res.status(500).json({ error: 'Failed to search users' });
    }
  }
);

module.exports = router;
