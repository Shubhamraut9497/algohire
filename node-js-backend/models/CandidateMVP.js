const mongoose = require('mongoose');

// Simplified Candidate Schema for MVP
const candidateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Candidate name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Candidate email is required'],
    lowercase: true,
    trim: true,
    unique: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please enter a valid email'
    ]
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for better query performance
candidateSchema.index({ name: 1 });
candidateSchema.index({ email: 1 });
candidateSchema.index({ createdBy: 1 });
candidateSchema.index({ createdAt: -1 });

// Method to get candidate summary
candidateSchema.methods.getSummary = function() {
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    createdAt: this.createdAt
  };
};

module.exports = mongoose.model('Candidate', candidateSchema);
