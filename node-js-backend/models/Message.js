const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  content: {
    type: String,
    required: [true, 'Message content is required'],
    trim: true,
    maxlength: [1000, 'Message cannot exceed 1000 characters']
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  candidate: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Candidate',
    required: true
  },
  mentions: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    username: {
      type: String,
      required: true
    }
  }],
  isEdited: {
    type: Boolean,
    default: false
  },
  editedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes for better query performance
messageSchema.index({ candidate: 1, createdAt: -1 });
messageSchema.index({ author: 1 });
messageSchema.index({ 'mentions.user': 1 });

// Static method to find messages for a candidate
messageSchema.statics.findByCandidate = function(candidateId, limit = 50) {
  return this.find({ candidate: candidateId })
    .populate('author', 'name email')
    .populate('mentions.user', 'name email')
    .sort({ createdAt: -1 })
    .limit(limit);
};

// Method to extract mentions from content
messageSchema.methods.extractMentions = function() {
  const mentionRegex = /@(\w+)/g;
  const matches = [];
  let match;
  
  while ((match = mentionRegex.exec(this.content)) !== null) {
    matches.push(match[1]);
  }
  
  return matches;
};

// Pre-save middleware to detect mentions
messageSchema.pre('save', async function(next) {
  if (this.isNew || this.isModified('content')) {
    const mentionedUsernames = this.extractMentions();
    
    if (mentionedUsernames.length > 0) {
      const User = mongoose.model('User');
      const mentionedUsers = await User.find({
        name: { $in: mentionedUsernames.map(username => new RegExp(`^${username}$`, 'i')) }
      });
      
      this.mentions = mentionedUsers.map(user => ({
        user: user._id,
        username: user.name
      }));
    }
  }
  next();
});

module.exports = mongoose.model('Message', messageSchema);
