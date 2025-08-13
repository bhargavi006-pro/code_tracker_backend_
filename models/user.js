const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  currentSkill: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
    default: 'Beginner'
  },
  skillMetrics: {
    codeQuality: { type: Number, default: 0 },
    problemSolving: { type: Number, default: 0 },
    efficiency: { type: Number, default: 0 },
    focusScore: { type: Number, default: 0 }
  },
  totalSessions: { type: Number, default: 0 },
  totalCodingTime: { type: Number, default: 0 },
  favoriteLanguages: [String],
  achievements: [{
    name: String,
    description: String,
    earnedAt: { type: Date, default: Date.now },
    icon: String
  }],
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  const rounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
  this.password = await bcrypt.hash(this.password, rounds);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Update skill level based on metrics
userSchema.methods.updateSkillLevel = function() {
  const avgScore = (this.skillMetrics.codeQuality + 
                   this.skillMetrics.problemSolving + 
                   this.skillMetrics.efficiency + 
                   this.skillMetrics.focusScore) / 4;
  
  if (avgScore >= 80) this.currentSkill = 'Expert';
  else if (avgScore >= 60) this.currentSkill = 'Advanced';
  else if (avgScore >= 40) this.currentSkill = 'Intermediate';
  else this.currentSkill = 'Beginner';
};

module.exports = mongoose.model('User', userSchema);