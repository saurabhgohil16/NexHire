const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const {
    getDashboard,
    getTopics,
    getTopicBySlug,
    toggleBookmark,
    toggleComplete,
    submitQuiz,
} = require('../controllers/learnController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validate');

router.get('/dashboard', protect, getDashboard);
router.get('/topics', protect, getTopics);
router.get('/topics/:slug', protect, getTopicBySlug);
router.patch('/topics/:slug/bookmark', protect, toggleBookmark);
router.patch('/topics/:slug/complete', protect, toggleComplete);
router.post(
    '/topics/:slug/quiz',
    protect,
    [body('answers').isArray().withMessage('answers array is required')],
    handleValidationErrors,
    submitQuiz
);

module.exports = router;
