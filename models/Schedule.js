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
  scheduleLink: {
    type: String,
  },
  scheduleSubject: {
    type: String,
    required: true
  },
  scheduleDescription: {
    type: String
  },
  scheduleImg:{
    type: String
  },
  affectedArea:{
    type: String
  },
  status: {
    type: String,
    default: 'pending',
    enum: ['pending', 'completed','waitingToApproval']
  },
  // gender, fullName, user age will be fetched using userId
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  trainerId:{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  scheduleLink: { // The meeting link added by the trainer
    type: String,
    default: null 
  },
});

const Schedule = mongoose.model('Schedule', scheduleSchema);

module.exports = Schedule;
