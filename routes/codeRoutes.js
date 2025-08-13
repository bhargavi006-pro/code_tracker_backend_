const express = require('express');
const router = express.Router();
const codeController = require('../controllers/codeController');
const { optionalAuth } = require('../middleware/auth');

// Code execution with optional user tracking
router.post('/run-code', optionalAuth, codeController.runCode);

module.exports = router;