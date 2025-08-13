const mongoose = require('mongoose');

const progressSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: { type: Date, required: true },
  dailyStats: {
    totalTime: { type: Number, default: 0 },
    sessions: { type: Number, default: 0 },
    keystrokes: { type: Number, default: 0 },
    linesOfCode: { type: Number, default: 0 },
    errorCount: { type: Number, default: 0 },
    successfulRuns: { type: Number, default: 0 }
  },
  languageBreakdown: [{
    language: String,
    timeSpent: Number,
    linesWritten: Number
  }],
  skillProgress: {
    codeQuality: Number,
    problemSolving: Number,
    efficiency: Number,
    focusScore: Number
  },
  achievements: [String] // Achievement IDs earned on this date
}, {
  timestamps: true
});

// Ensure one record per user per date
progressSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Progress', progressSchema);