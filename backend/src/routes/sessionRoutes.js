const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const {
    startSession,
    answerSession,
    endSession,
    deleteSession,
    getActiveSession,
    getSessionHistory,
    getSessionById,
} = require('../controllers/sessionController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validate');
const { aiSessionLimiter } = require('../middleware/rateLimiter');
const { PROVIDER_IDS } = require('../services/ai/registry');

router.get('/active', protect, getActiveSession);
router.get('/history', protect, getSessionHistory);
router.get('/:id', protect, getSessionById);
router.delete('/:id', protect, deleteSession);

router.post(
    '/start',
    protect,
    aiSessionLimiter,
    [
        body('topic').trim().notEmpty().withMessage('Topic is required').isLength({ max: 120 }),
        body('subject')
            .trim()
            .toUpperCase()
            .isIn(['DSA', 'OS', 'DBMS', 'CN', 'OOP', 'HR'])
            .withMessage('Invalid subject'),
        body('role').optional().isString().trim().isLength({ max: 80 }),
        body('interviewType')
            .optional()
            .isIn(['technical', 'hr', 'behavioral', 'mixed'])
            .withMessage('Invalid interview type'),
        body('difficulty')
            .optional()
            .isIn(['beginner', 'intermediate', 'advanced'])
            .withMessage('Invalid difficulty level'),
        body('questionCount')
            .optional()
            .isIn([5, 10, 15, '5', '10', '15'])
            .withMessage('Question count must be 5, 10, or 15'),
        body('topics')
            .optional()
            .isArray({ min: 1, max: 20 })
            .withMessage('Select between 1 and 20 topics'),
        body('topics.*')
            .optional()
            .isString()
            .trim()
            .notEmpty()
            .isLength({ max: 120 }),
        body('topicDistribution')
            .optional()
            .isIn(['balanced', 'weighted', 'sequential'])
            .withMessage('Invalid topic distribution mode'),
        body('jobDescription').optional().isString().isLength({ max: 2000 }),
        body('customInstructions').optional().isString().isLength({ max: 600 }),
        body('provider').optional().isIn(PROVIDER_IDS).withMessage('Invalid AI provider'),
    ],
    handleValidationErrors,
    startSession
);

router.post(
    '/answer',
    protect,
    aiSessionLimiter,
    [
        body('sessionId').isString().trim().notEmpty().withMessage('sessionId is required'),
        body('questionText').isString().trim().notEmpty().withMessage('questionText is required'),
        body('userAnswer').isString().trim().notEmpty().withMessage('userAnswer is required').isLength({ max: 10000 }),
    ],
    handleValidationErrors,
    answerSession
);

router.post(
    '/end',
    protect,
    [
        body('sessionId').isString().trim().notEmpty().withMessage('sessionId is required'),
        body('abandoned').optional().isBoolean(),
        body('pause').optional().isBoolean(),
        body('durationSeconds').optional().isNumeric(),
    ],
    handleValidationErrors,
    endSession
);

module.exports = router;
