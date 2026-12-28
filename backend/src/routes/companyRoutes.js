const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const {
    getDashboard,
    getCompanies,
    getCompanyBySlug,
    toggleSaveCompany,
    toggleRoadmapStep,
    toggleQuestionFlag,
    adminGetAll,
    adminCreateCompany,
    adminUpdateCompany,
    adminAddQuestion,
    adminDeleteQuestion,
} = require('../controllers/companyController');
const { protect, requireAdmin } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validate');

// Student routes
router.get('/dashboard', protect, getDashboard);
router.get('/admin/all', protect, requireAdmin, adminGetAll);
router.get('/', protect, getCompanies);
router.get('/:slug', protect, getCompanyBySlug);
router.patch('/:slug/save', protect, toggleSaveCompany);
router.patch('/:slug/roadmap/:step', protect, toggleRoadmapStep);
router.patch('/:slug/questions/:questionId/:action', protect, toggleQuestionFlag);

// Admin-only routes
router.post(
    '/',
    protect,
    requireAdmin,
    [
        body('name').trim().notEmpty().withMessage('Company name is required'),
        body('overview').trim().notEmpty().withMessage('Overview is required'),
        body('category')
            .isIn(['Product-based', 'Service-based', 'Startup', 'MNC'])
            .withMessage('Invalid category'),
    ],
    handleValidationErrors,
    adminCreateCompany
);

router.put('/:id', protect, requireAdmin, adminUpdateCompany);

router.post(
    '/:slug/questions',
    protect,
    requireAdmin,
    [
        body('prompt').trim().notEmpty().withMessage('Question prompt is required'),
        body('explanation').trim().notEmpty().withMessage('Explanation is required'),
    ],
    handleValidationErrors,
    adminAddQuestion
);

router.delete('/:slug/questions/:questionId', protect, requireAdmin, adminDeleteQuestion);

module.exports = router;
