const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const {
    getOverview,
    getItems,
    getRandomItems,
    getItemById,
    toggleBookmark,
    updateProgress,
} = require('../controllers/prepHubController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validate');

router.get('/overview', protect, getOverview);
router.get('/items', protect, getItems);
router.get('/items/random', protect, getRandomItems);
router.get('/items/:contentId', protect, getItemById);
router.patch('/items/:contentId/bookmark', protect, toggleBookmark);
router.patch(
    '/items/:contentId/progress',
    protect,
    [
        body('status')
            .optional()
            .isIn(['unseen', 'practiced', 'completed', 'confident'])
            .withMessage('Invalid status value'),
        body('notes').optional().isString().isLength({ max: 4000 }).withMessage('Notes max 4000 chars'),
        body('incrementPractice').optional().isBoolean(),
    ],
    handleValidationErrors,
    updateProgress
);

module.exports = router;
