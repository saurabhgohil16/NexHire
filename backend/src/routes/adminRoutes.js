const express = require('express');
const { body, param } = require('express-validator');
const { protect, requireAdmin } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validate');
const {
    getOverview,
    listUsers,
    getUserDetail,
    updateUserStatus,
    updateUserRole,
    deleteUser,
    listContent,
    toggleContentPublish,
    getKnowledgeTopicAdmin,
    createKnowledgeTopic,
    updateKnowledgeTopic,
    getMonitoring,
    getAuditLogs,
    getSettings,
    updateSettings,
} = require('../controllers/adminController');

const router = express.Router();

// Every admin route requires valid JWT + admin role enforced server-side
router.use(protect, requireAdmin);

router.get('/overview', getOverview);
router.get('/users', listUsers);
router.get('/users/:id', [param('id').isMongoId().withMessage('Invalid user ID')], handleValidationErrors, getUserDetail);
router.patch(
    '/users/:id/status',
    [
        param('id').isMongoId().withMessage('Invalid user ID'),
        body('isActive').isBoolean().withMessage('isActive must be boolean'),
    ],
    handleValidationErrors,
    updateUserStatus
);
router.patch(
    '/users/:id/role',
    [
        param('id').isMongoId().withMessage('Invalid user ID'),
        body('role').isIn(['student', 'admin']).withMessage('Role must be student or admin'),
    ],
    handleValidationErrors,
    updateUserRole
);
router.delete(
    '/users/:id',
    [param('id').isMongoId().withMessage('Invalid user ID')],
    handleValidationErrors,
    deleteUser
);

router.get('/content/:type', listContent);
router.patch(
    '/content/:type/:id/publish',
    [
        param('id').isMongoId().withMessage('Invalid content ID'),
        body('isPublished').isBoolean().withMessage('isPublished must be boolean'),
    ],
    handleValidationErrors,
    toggleContentPublish
);

router.get(
    '/knowledge/:id',
    [param('id').isMongoId().withMessage('Invalid topic ID')],
    handleValidationErrors,
    getKnowledgeTopicAdmin
);
router.post('/knowledge', createKnowledgeTopic);
router.put(
    '/knowledge/:id',
    [param('id').isMongoId().withMessage('Invalid topic ID')],
    handleValidationErrors,
    updateKnowledgeTopic
);

router.get('/monitoring', getMonitoring);
router.get('/audit-logs', getAuditLogs);
router.get('/settings', getSettings);
router.put(
    '/settings',
    [
        body('platformName').optional().isString().isLength({ min: 2, max: 60 }),
        body('tagline').optional().isString().isLength({ max: 140 }),
        body('registrationEnabled').optional().isBoolean(),
        body('maintenanceMode').optional().isBoolean(),
        body('maintenanceMessage').optional().isString().isLength({ max: 300 }),
        body('supportEmail').optional().isString().isLength({ max: 120 }),
        body('defaultDifficulty').optional().isIn(['beginner', 'intermediate', 'advanced']),
    ],
    handleValidationErrors,
    updateSettings
);

module.exports = router;
