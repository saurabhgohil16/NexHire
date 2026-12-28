const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const {
    getDashboard,
    getTopics,
    startAttempt,
    getAttemptById,
    saveAttemptProgress,
    submitAttempt,
    getHistory,
} = require('../controllers/aptitudeController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validate');

router.get('/dashboard', protect, getDashboard);
router.get('/topics', protect, getTopics);
router.get('/history', protect, getHistory);

router.post(
    '/start',
    protect,
    [
        body('mode').optional().isIn(['topic', 'mock', 'company']).withMessage('Invalid mode'),
        body('questionCount').optional().isInt({ min: 1, max: 24 }).withMessage('Invalid question count'),
        body('durationMinutes').optional().isInt({ min: 1, max: 60 }).withMessage('Invalid duration'),
        body('difficulty').optional().isIn(['', 'easy', 'medium', 'hard']).withMessage('Invalid difficulty'),
    ],
    handleValidationErrors,
    startAttempt
);

router.get('/attempts/:id', protect, getAttemptById);
router.patch('/attempts/:id/save', protect, saveAttemptProgress);
router.post('/attempts/:id/submit', protect, submitAttempt);

module.exports = router;
