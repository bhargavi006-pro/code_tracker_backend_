const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  activeTime: { type: Number, required: true }, // in seconds
  language: { type: String, required: true },
  keystrokes: { type: Number, default: 0 },
  errorCount: { type: Number, default: 0 },
  codeExecutions: { type: Number, default: 0 },
  finalCode: { type: String, default: '' },
  skillMetrics: {
    codeQuality: { type: Number, default: 0 },
    problemSolving: { type: Number, default: 0 },
    efficiency: { type: Number, default: 0 },
    focusScore: { type: Number, default: 0 }
  },
  improvements: [{
    metric: String,
    before: Number,
    after: Number,
    improvement: Number
  }],
  mlAnalysis: {
    skillClassification: String,
    confidence: Number,
    recommendations: [String],
    codeComplexity: Number,
    patterns: [String]
  }
}, {
  timestamps: true
});

// Index for faster queries
sessionSchema.index({ userId: 1, createdAt: -1 });
sessionSchema.index({ userId: 1, language: 1 });

module.exports = mongoose.model('Session', sessionSchema);