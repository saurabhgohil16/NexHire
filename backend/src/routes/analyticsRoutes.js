const express = require('express');
const { body, param } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validate');
const {
    getOverview,
    getRecommendations,
    getWeeklyPlan,
    generateWeeklyPlan,
    updateWeeklyPlanTask,
} = require('../controllers/analyticsController');

const router = express.Router();

router.use(protect);

router.get('/overview', getOverview);
router.get('/recommendations', getRecommendations);
router.get('/weekly-plan', getWeeklyPlan);
router.post('/weekly-plan/generate', generateWeeklyPlan);
router.patch(
    '/weekly-plan/tasks/:taskIndex',
    [
        param('taskIndex').isInt({ min: 0, max: 50 }).withMessage('Invalid task index'),
        body('completed').optional().isBoolean().withMessage('completed must be boolean'),
        body('note').optional().isString().isLength({ max: 300 }).withMessage('note too long'),
        body('weekStart')
            .optional()
            .matches(/^\d{4}-\d{2}-\d{2}$/)
            .withMessage('weekStart must be YYYY-MM-DD'),
    ],
    handleValidationErrors,
    updateWeeklyPlanTask
);

module.exports = router;
