const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { authenticateToken } = require('../middleware/auth');

// All analytics routes require authentication
router.use(authenticateToken);

router.post('/analyze-skill', analyticsController.analyzeSkill);
router.post('/get-recommendations', analyticsController.getRecommendations);
router.post('/save-session', analyticsController.saveSession);
router.get('/user-progress/:userId', analyticsController.getUserProgress);
router.get('/export-data/:userId', analyticsController.exportUserData);

module.exports = router;