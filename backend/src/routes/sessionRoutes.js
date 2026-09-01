const express = require('express');
const router = express.Router();
const { startSession, answerSession, endSession } = require('../controllers/sessionController');
const { protect } = require('../middleware/authMiddleware');

router.post('/start', protect, startSession);
router.post('/answer', protect, answerSession);
router.post('/end', protect, endSession);

module.exports = router;