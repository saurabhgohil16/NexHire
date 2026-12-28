const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const {
    getCodingDashboard,
    getProblems,
    getProblemBySlug,
    runCode,
    submitCode,
    getSubmissions,
    getSubmissionById,
} = require('../controllers/codingController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validate');
const { aiSessionLimiter } = require('../middleware/rateLimiter');

const execValidators = [
    body('slug').isString().trim().notEmpty().withMessage('Problem slug is required'),
    body('language')
        .isIn(['python', 'cpp', 'java'])
        .withMessage('Language must be python, cpp, or java'),
    body('code')
        .isString()
        .notEmpty()
        .withMessage('Source code is required')
        .isLength({ max: 65000 })
        .withMessage('Code exceeds maximum size limit'),
];

router.get('/dashboard', protect, getCodingDashboard);
router.get('/problems', protect, getProblems);
router.get('/problems/:slug', protect, getProblemBySlug);
router.post('/run', protect, aiSessionLimiter, execValidators, handleValidationErrors, runCode);
router.post('/submit', protect, aiSessionLimiter, execValidators, handleValidationErrors, submitCode);
router.get('/submissions', protect, getSubmissions);
router.get('/submissions/:id', protect, getSubmissionById);

module.exports = router;

