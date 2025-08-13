const User = require('../models/User');
const Session = require('../models/Session');
const Progress = require('../models/Progress');

// Simple ML-based skill analysis (can be replaced with actual ML service)
const analyzeSkill = async (req, res) => {
  try {
    const { userId, code, metrics, sessionData } = req.body;

    // Get user for context
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Simple rule-based ML simulation
    const analysis = performSkillAnalysis(code, metrics, sessionData, user);
    
    // Update user metrics
    await User.findByIdAndUpdate(userId, {
      skillMetrics: analysis.updatedMetrics,
      $inc: { 'stats.totalAnalyses': 1 }
    });

    // Update skill level
    user.skillMetrics = analysis.updatedMetrics;
    user.updateSkillLevel();
    await user.save();

    res.json({
      analysis: analysis.classification,
      confidence: analysis.confidence,
      updatedMetrics: analysis.updatedMetrics,
      detailed: analysis.detailed,
      improvements: analysis.improvements
    });

  } catch (error) {
    console.error('Skill analysis error:', error);
    res.status(500).json({ error: 'Analysis failed' });
  }
};

// Generate personalized recommendations
const getRecommendations = async (req, res) => {
  try {
    const { userId, skillData, currentSkill, language } = req.body;

    const user = await User.findById(userId).populate('sessions').limit(5);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const recommendations = generateRecommendations(skillData, currentSkill, language, user);

    res.json(recommendations);

  } catch (error) {
    console.error('Recommendations error:', error);
    res.status(500).json({ error: 'Failed to generate recommendations' });
  }
};

// Save session data
const saveSession = async (req, res) => {
  try {
    const sessionData = req.body;

    // Create new session record
    const session = new Session({
      userId: sessionData.userId,
      startTime: new Date(sessionData.startTime),
      endTime: new Date(sessionData.endTime),
      activeTime: sessionData.activeTime,
      keystrokes: sessionData.keystrokes,
      errorCount: sessionData.errorCount,
      codeExecutions: sessionData.codeExecutions,
      language: sessionData.language,
      finalCode: sessionData.finalCode,
      skillMetrics: sessionData.skillMetrics
    });

    await session.save();

    // Update user statistics
    await User.findByIdAndUpdate(sessionData.userId, {
      $inc: {
        totalSessions: 1,
        totalCodingTime: sessionData.activeTime
      },
      $addToSet: {
        favoriteLanguages: sessionData.language
      }
    });

    // Update daily progress
    await updateDailyProgress(sessionData);

    res.json({ message: 'Session saved successfully', sessionId: session._id });

  } catch (error) {
    console.error('Session save error:', error);
    res.status(500).json({ error: 'Failed to save session' });
  }
};

// Get user progress data
const getUserProgress = async (req, res) => {
  try {
    const { userId } = req.params;
    const { days = 30 } = req.query;

    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    // Get progress data
    const progressData = await Progress.find({
      userId,
      date: { $gte: startDate, $lte: endDate }
    }).sort({ date: 1 });

    // Get recent sessions
    const recentSessions = await Session.find({ userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('language activeTime skillMetrics createdAt errorCount codeExecutions');

    // Get user statistics
    const user = await User.findById(userId);

    res.json({
      progressData,
      recentSessions,
      userStats: {
        totalSessions: user.totalSessions,
        totalCodingTime: user.totalCodingTime,
        currentSkill: user.currentSkill,
        skillMetrics: user.skillMetrics,
        achievements: user.achievements
      }
    });

  } catch (error) {
    console.error('Progress fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch progress data' });
  }
};

// Export user data
const exportUserData = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId).select('-password');
    const sessions = await Session.find({ userId });
    const progress = await Progress.find({ userId });

    const exportData = {
      user,
      sessions,
      progress,
      exportDate: new Date(),
      totalRecords: {
        sessions: sessions.length,
        progressEntries: progress.length
      }
    };

    res.json(exportData);

  } catch (error) {
    console.error('Data export error:', error);
    res.status(500).json({ error: 'Failed to export data' });
  }
};

// Helper Functions

function performSkillAnalysis(code, metrics, sessionData, user) {
  // Simple ML simulation - replace with actual ML model
  const codeLength = code.length;
  const linesOfCode = code.split('\n').length;
  const errorRate = sessionData.codeExecutions > 0 ? 
    sessionData.errorCount / sessionData.codeExecutions : 0;

  // Analyze code complexity
  const complexity = analyzeCodeComplexity(code);
  
  // Calculate updated metrics
  const updatedMetrics = {
    codeQuality: Math.min(metrics.codeQuality + (complexity.score * 0.1), 100),
    problemSolving: Math.min(metrics.problemSolving + ((1 - errorRate) * 5), 100),
    efficiency: Math.min(metrics.efficiency + calculateEfficiencyBoost(sessionData), 100),
    focusScore: Math.min(metrics.focusScore + calculateFocusBoost(sessionData), 100)
  };

  // Determine skill classification
  const avgScore = Object.values(updatedMetrics).reduce((a, b) => a + b, 0) / 4;
  let classification;
  if (avgScore >= 80) classification = 'Expert';
  else if (avgScore >= 60) classification = 'Advanced';
  else if (avgScore >= 40) classification = 'Intermediate';
  else classification = 'Beginner';

  return {
    classification,
    confidence: Math.min(avgScore / 100, 0.95),
    updatedMetrics,
    detailed: `Based on your coding session, you show ${classification.toLowerCase()} level skills with ${Math.round(avgScore)}% overall proficiency.`,
    improvements: calculateImprovements(metrics, updatedMetrics),
    complexity: complexity
  };
}

function analyzeCodeComplexity(code) {
  let score = 0;
  const patterns = [];

  // Check for loops
  if (/for\s*\(|while\s*\(|forEach/.test(code)) {
    score += 15;
    patterns.push('loops');
  }

  // Check for functions/methods
  if (/function\s+\w+|def\s+\w+|\w+\s*\(.*\)\s*{/.test(code)) {
    score += 20;
    patterns.push('functions');
  }

  // Check for conditionals
  if (/if\s*\(|else|switch/.test(code)) {
    score += 10;
    patterns.push('conditionals');
  }

  // Check for data structures
  if (/\[.*\]|{.*}|new\s+\w+/.test(code)) {
    score += 15;
    patterns.push('data_structures');
  }

  // Check for error handling
  if (/try\s*{|catch|except|throw/.test(code)) {
    score += 25;
    patterns.push('error_handling');
  }

  return { score: Math.min(score, 100), patterns };
}

function calculateEfficiencyBoost(sessionData) {
  const timePerKeystroke = sessionData.activeTime / Math.max(sessionData.keystrokes, 1);
  if (timePerKeystroke > 0.5 && timePerKeystroke < 2) return 3;
  return 1;
}

function calculateFocusBoost(sessionData) {
  const focusRatio = sessionData.activeTime / Math.max(sessionData.keystrokes * 2, 60);
  if (focusRatio > 0.8 && focusRatio < 1.5) return 4;
  return 1;
}

function calculateImprovements(oldMetrics, newMetrics) {
  const improvements = [];
  for (const [key, newValue] of Object.entries(newMetrics)) {
    const oldValue = oldMetrics[key] || 0;
    const improvement = newValue - oldValue;
    if (improvement > 0) {
      improvements.push({
        metric: key,
        before: oldValue,
        after: newValue,
        improvement: improvement
      });
    }
  }
  return improvements;
}

function generateRecommendations(skillData, currentSkill, language, user) {
  const tips = [];
  const exercises = [];
  const resources = [];

  // Skill-specific recommendations
  if (skillData.codeQuality < 50) {
    tips.push("Focus on writing cleaner code with meaningful variable names");
    tips.push("Add more comments to explain your code logic");
    exercises.push("Practice refactoring existing code to improve readability");
  }

  if (skillData.problemSolving < 50) {
    tips.push("Break down complex problems into smaller steps");
    tips.push("Practice debugging techniques to reduce errors");
    exercises.push("Solve coding challenges on platforms like LeetCode or HackerRank");
  }

  if (skillData.efficiency < 50) {
    tips.push("Learn keyboard shortcuts for faster coding");
    tips.push("Practice touch typing to improve coding speed");
    exercises.push("Time yourself while solving coding problems");
  }

  if (skillData.focusScore < 50) {
    tips.push("Take regular breaks to maintain concentration");
    tips.push("Eliminate distractions in your coding environment");
    exercises.push("Practice coding in focused 25-minute sessions (Pomodoro technique)");
  }

  // Language-specific resources
  const languageResources = {
    python3: [
      { title: "Python.org Official Tutorial", url: "https://docs.python.org/3/tutorial/" },
      { title: "Automate the Boring Stuff", url: "https://automatetheboringstuff.com/" }
    ],
    javascript: [
      { title: "MDN JavaScript Guide", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide" },
      { title: "JavaScript.info", url: "https://javascript.info/" }
    ],
    java: [
      { title: "Oracle Java Tutorials", url: "https://docs.oracle.com/javase/tutorial/" },
      { title: "Java Code Geeks", url: "https://www.javacodegeeks.com/" }
    ]
  };

  resources.push(...(languageResources[language] || []));

  // Skill level specific recommendations
  if (currentSkill === 'Beginner') {
    exercises.push("Complete basic syntax exercises in your chosen language");
    exercises.push("Build simple projects like a calculator or to-do list");
  } else if (currentSkill === 'Intermediate') {
    exercises.push("Implement data structures like linked lists and trees");
    exercises.push("Practice algorithm challenges (sorting, searching)");
  } else if (currentSkill === 'Advanced') {
    exercises.push("Contribute to open-source projects");
    exercises.push("Design and implement complex systems");
  }

  return { tips, exercises, resources };
}

async function updateDailyProgress(sessionData) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  try {
    await Progress.findOneAndUpdate(
      { userId: sessionData.userId, date: today },
      {
        $inc: {
          'dailyStats.totalTime': sessionData.activeTime,
          'dailyStats.sessions': 1,
          'dailyStats.keystrokes': sessionData.keystrokes,
          'dailyStats.errorCount': sessionData.errorCount,
          'dailyStats.successfulRuns': Math.max(0, sessionData.codeExecutions - sessionData.errorCount)
        },
        $set: {
          'skillProgress': sessionData.skillMetrics
        },
        $push: {
          'languageBreakdown': {
            $each: [{
              language: sessionData.language,
              timeSpent: sessionData.activeTime,
              linesWritten: sessionData.finalCode.split('\n').length
            }]
          }
        }
      },
      { upsert: true, new: true }
    );
  } catch (error) {
    console.error('Failed to update daily progress:', error);
  }
}

module.exports = {
  analyzeSkill,
  getRecommendations,
  saveSession,
  getUserProgress,
  exportUserData
};