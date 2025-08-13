const axios = require('axios');
const User = require('../models/User');
const Session = require('../models/Session');

// Run code with user tracking
const runCode = async (req, res) => {
  const { language, source, userId } = req.body;
  const PISTON_API_URL = process.env.PISTON_API_URL;

  console.log('Code execution request from user:', userId);

  if (!language || !source) {
    return res.status(400).json({ error: 'Language and source code are required.' });
  }

  // Determine version and filename based on language
  let version = '';
  let filename = '';
  switch (language) {
    case 'python3':
      version = '3.10.0';
      filename = 'main.py';
      break;
    case 'java':
      version = '15.0.2';
      filename = 'Main.java';
      break;
    case 'c':
      version = '10.2.0';
      filename = 'main.c';
      break;
    case 'cpp':
      version = '10.2.0';
      filename = 'main.cpp';
      break;
    case 'javascript':
      version = '18.15.0';
      filename = 'main.js';
      break;
    default:
      version = 'latest';
      filename = 'main.txt';
  }

  try {
    // Execute code via Piston API
    const response = await axios.post(PISTON_API_URL, {
      language: language,
      version: version,
      files: [{
        name: filename,
        content: source
      }],
    });

    const result = response.data;
    console.log('Piston API Response:', result);

    // Log execution for user if userId provided
    if (userId) {
      try {
        await User.findByIdAndUpdate(userId, {
          $inc: { 'stats.totalExecutions': 1 },
          $push: {
            'stats.recentLanguages': {
              $each: [language],
              $slice: -10 // Keep only last 10 languages
            }
          }
        });
      } catch (userUpdateError) {
        console.error('Failed to update user stats:', userUpdateError);
      }
    }

    res.json(result);

  } catch (error) {
    console.error('Code execution error:', error.response ? error.response.status : 'N/A', error.message);
    
    if (error.response && error.response.data) {
      console.error('Piston API Error Details:', error.response.data);
    }

    if (error.response) {
      res.status(error.response.status).json({
        error: 'Error from external code execution service',
        details: error.response.data || error.message
      });
    } else if (error.request) {
      res.status(500).json({
        error: 'No response received from external code execution service',
        details: 'The external API might be down or unreachable.'
      });
    } else {
      res.status(500).json({
        error: 'Internal server error during code execution request',
        details: error.message
      });
    }
  }
};

module.exports = {
  runCode
};