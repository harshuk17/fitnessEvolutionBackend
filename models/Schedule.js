const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true
  },
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date,
    required: true
  },
  scheduleSubject: {
    type: String,
    required: true
  },
  scheduleDescription: {
    type: String
  },
  scheduleImg: { // You might use this for workout images, etc.
    type: String
  },
  affectedArea: {
    type: String
  },
  status: {
    type: String,
    default: 'waitingToApproval', // Defaulting to your specific status
    enum: ['pending', 'completed', 'waitingToApproval', 'confirmed', 'cancelled'] // Added more statuses for future use
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  trainerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // --- This is the corrected 'scheduleLink' field ---
  scheduleLink: { // The meeting link added by the trainer later
    type: String,
    default: null 
  },
}, { 
  // --- ADDED THIS ---
  // This automatically adds `createdAt` and `updatedAt` fields
  timestamps: true 
});

const Schedule = mongoose.model('Schedule', scheduleSchema);

// --- This is the corrected export statement ---
module.exports = Schedule; // Removed the extra 'l'
