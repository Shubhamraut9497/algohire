const Candidate = require('../models/Candidate');
const Message = require('../models/Message');
const User = require('../models/User');
const Notification = require('../models/Notification');

const socketHandlers = (socket, io) => {
  console.log(`Socket handlers initialized for user ${socket.userId}`);

  // Join candidate room
  socket.on('joinCandidateRoom', async (data) => {
    try {
      const { candidateId } = data;

      if (!candidateId) {
        socket.emit('error', { message: 'Candidate ID is required' });
        return;
      }

      // Verify user has access to this candidate
      const candidate = await Candidate.findById(candidateId);
      if (!candidate) {
        socket.emit('error', { message: 'Candidate not found' });
        return;
      }

      // In MVP, all authenticated users can access all candidates
      // This can be enhanced later with proper permission system
      const user = socket.user;

      // Join the candidate room
      socket.join(`candidate-${candidateId}`);
      
      // Notify others in the room that user joined
      socket.to(`candidate-${candidateId}`).emit('userJoinedRoom', {
        userId: user._id,
        userName: user.name,
        candidateId
      });

      socket.emit('joinedCandidateRoom', {
        candidateId,
        message: `Joined candidate room successfully`
      });

      console.log(`User ${user.name} joined candidate room: ${candidateId}`);
    } catch (error) {
      console.error('Join candidate room error:', error);
      socket.emit('error', { message: 'Failed to join candidate room' });
    }
  });

  // Leave candidate room
  socket.on('leaveCandidateRoom', (data) => {
    try {
      const { candidateId } = data;

      if (candidateId) {
        socket.leave(`candidate-${candidateId}`);
        
        // Notify others in the room that user left
        socket.to(`candidate-${candidateId}`).emit('userLeftRoom', {
          userId: socket.userId,
          userName: socket.user.name,
          candidateId
        });

        socket.emit('leftCandidateRoom', { candidateId });
        console.log(`User ${socket.user.name} left candidate room: ${candidateId}`);
      }
    } catch (error) {
      console.error('Leave candidate room error:', error);
    }
  });

  // Real-time message creation
  socket.on('createMessage', async (data) => {
    try {
      const { candidateId, content } = data;

      if (!candidateId || !content) {
        socket.emit('error', { message: 'Candidate ID and content are required' });
        return;
      }

      // Verify candidate exists
      const candidate = await Candidate.findById(candidateId);
      if (!candidate) {
        socket.emit('error', { message: 'Candidate not found' });
        return;
      }

      const user = socket.user;

      // Create message
      const message = new Message({
        content: content.trim(),
        author: user._id,
        candidate: candidateId
      });

      await message.save();
      await message.populate('author', 'name email role');

      // Emit to all users in the candidate room
      io.to(`candidate-${candidateId}`).emit('newMessage', message);

      console.log(`Message created by ${user.name} for candidate ${candidateId}`);
    } catch (error) {
      console.error('Create message error:', error);
      socket.emit('error', { message: 'Failed to create message' });
    }
  });

  // Real-time message update
  socket.on('updateMessage', async (data) => {
    try {
      const { messageId, content } = data;

      if (!messageId) {
        socket.emit('error', { message: 'Message ID is required' });
        return;
      }

      const message = await Message.findById(messageId);
      if (!message) {
        socket.emit('error', { message: 'Message not found' });
        return;
      }

      // Only author can edit (or admin)
      if (message.author.toString() !== socket.userId && socket.user.role !== 'admin') {
        socket.emit('error', { message: 'You can only edit your own messages' });
        return;
      }

      // Update message
      if (content !== undefined) {
        message.content = content;
        message.isEdited = true;
        message.editedAt = new Date();
      }

      await message.save();
      await message.populate('author', 'name email role');

      // Emit to all users in the candidate room
      io.to(`candidate-${message.candidate}`).emit('messageUpdated', message);

      console.log(`Message ${messageId} updated by ${socket.user.name}`);
    } catch (error) {
      console.error('Update message error:', error);
      socket.emit('error', { message: 'Failed to update message' });
    }
  });

  // Real-time message deletion
  socket.on('deleteMessage', async (data) => {
    try {
      const { messageId } = data;

      if (!messageId) {
        socket.emit('error', { message: 'Message ID is required' });
        return;
      }

      const message = await Message.findById(messageId);
      if (!message) {
        socket.emit('error', { message: 'Message not found' });
        return;
      }

      // Only author can delete (or admin)
      if (message.author.toString() !== socket.userId && socket.user.role !== 'admin') {
        socket.emit('error', { message: 'You can only delete your own messages' });
        return;
      }

      const candidateId = message.candidate;
      
      await Message.findByIdAndDelete(messageId);
      await Notification.deleteMany({ message: messageId });

      // Emit to all users in the candidate room
      io.to(`candidate-${candidateId}`).emit('messageDeleted', { messageId });

      console.log(`Message ${messageId} deleted by ${socket.user.name}`);
    } catch (error) {
      console.error('Delete message error:', error);
      socket.emit('error', { message: 'Failed to delete message' });
    }
  });

  // Real-time typing indicator
  socket.on('typing', (data) => {
    try {
      const { candidateId, isTyping } = data;

      if (candidateId) {
        socket.to(`candidate-${candidateId}`).emit('userTyping', {
          userId: socket.userId,
          userName: socket.user.name,
          isTyping,
          candidateId
        });
      }
    } catch (error) {
      console.error('Typing indicator error:', error);
    }
  });

  // Real-time presence (user online/offline)
  socket.on('updatePresence', (data) => {
    try {
      const { status } = data; // 'online', 'away', 'busy'
      
      socket.broadcast.emit('userPresenceUpdate', {
        userId: socket.userId,
        userName: socket.user.name,
        status,
        timestamp: new Date()
      });
    } catch (error) {
      console.error('Presence update error:', error);
    }
  });

  // Get online users in candidate room
  socket.on('getOnlineUsers', async (data) => {
    try {
      const { candidateId } = data;

      if (candidateId) {
        const room = io.sockets.adapter.rooms.get(`candidate-${candidateId}`);
        const onlineUsers = [];

        if (room) {
          for (const socketId of room) {
            const clientSocket = io.sockets.sockets.get(socketId);
            if (clientSocket && clientSocket.user) {
              onlineUsers.push({
                userId: clientSocket.userId,
                userName: clientSocket.user.name,
                email: clientSocket.user.email
              });
            }
          }
        }

        socket.emit('onlineUsers', {
          candidateId,
          users: onlineUsers
        });
      }
    } catch (error) {
      console.error('Get online users error:', error);
      socket.emit('error', { message: 'Failed to get online users' });
    }
  });

  // Mark notification as read
  socket.on('markNotificationRead', async (data) => {
    try {
      const { notificationId } = data;

      if (!notificationId) {
        socket.emit('error', { message: 'Notification ID is required' });
        return;
      }

      const notification = await Notification.findOne({
        _id: notificationId,
        recipient: socket.userId
      });

      if (!notification) {
        socket.emit('error', { message: 'Notification not found' });
        return;
      }

      if (!notification.isRead) {
        await notification.markAsRead();
        
        const newUnreadCount = await Notification.getUnreadCount(socket.userId);
        socket.emit('unreadCountUpdate', { unreadCount: newUnreadCount });
      }

      socket.emit('notificationMarkedRead', { notificationId });
    } catch (error) {
      console.error('Mark notification read error:', error);
      socket.emit('error', { message: 'Failed to mark notification as read' });
    }
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log(`User ${socket.user?.name || socket.userId} disconnected`);
    
    // Broadcast user offline status
    socket.broadcast.emit('userPresenceUpdate', {
      userId: socket.userId,
      userName: socket.user?.name,
      status: 'offline',
      timestamp: new Date()
    });
  });

  // Handle connection errors
  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error);
  });

  // Ping-pong for connection health check
  socket.on('ping', () => {
    socket.emit('pong', { timestamp: Date.now() });
  });
};

module.exports = socketHandlers;