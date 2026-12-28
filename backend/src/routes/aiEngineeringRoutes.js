const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const {
    getCategories,
    getQuestions,
    getRandomQuestions,
    getQuestionById,
    toggleBookmark,
    updateProgress,
    getStats,
} = require('../controllers/aiEngineeringController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validate');

router.get('/categories', protect, getCategories);
router.get('/stats', protect, getStats);
router.get('/questions', protect, getQuestions);
router.get('/questions/random', protect, getRandomQuestions);
router.get('/questions/:questionId', protect, getQuestionById);
router.patch('/questions/:questionId/bookmark', protect, toggleBookmark);
router.patch(
    '/questions/:questionId/progress',
    protect,
    [
        body('status')
            .optional()
            .isIn(['unseen', 'practiced', 'confident'])
            .withMessage('Invalid status value'),
        body('notes').optional().isString().isLength({ max: 4000 }).withMessage('Notes max 4000 chars'),
        body('incrementPractice').optional().isBoolean(),
    ],
    handleValidationErrors,
    updateProgress
);

module.exports = router;
