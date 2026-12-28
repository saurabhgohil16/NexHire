const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { registerUser, loginUser, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiter');

router.post(
    '/register',
    authLimiter,
    [
        body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }).withMessage('Name is too long'),
        body('email').trim().isEmail().withMessage('Valid email is required'),
        body('password').isString().isLength({ min: 6, max: 128 }).withMessage('Password must be between 6 and 128 characters'),
    ],
    handleValidationErrors,
    registerUser
);

router.post(
    '/login',
    authLimiter,
    [
        body('email').trim().isEmail().withMessage('Valid email is required'),
        body('password').isString().notEmpty().withMessage('Password is required'),
    ],
    handleValidationErrors,
    loginUser
);

router.get('/me', protect, getMe);

module.exports = router;
