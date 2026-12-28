const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const {
    getApiKeyStatus,
    saveApiKey,
    deleteApiKey,
    getAIProviders,
    saveProviderKey,
    deleteProviderKey,
    validateProviderKey,
    updateAIPreferences,
    getAIUsage,
    completeOnboarding,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validate');
const { PROVIDER_IDS, CREDENTIAL_POLICIES } = require('../services/ai/registry');

// Legacy backward-compatible BYOK routes
router.get('/apikey/status', protect, getApiKeyStatus);

router.post(
    '/apikey',
    protect,
    [
        body('geminiApiKey')
            .optional()
            .isString()
            .trim()
            .isLength({ min: 15, max: 256 })
            .withMessage('Valid Gemini API key is required'),
        body('openaiApiKey')
            .optional()
            .isString()
            .trim()
            .isLength({ min: 15, max: 256 })
            .withMessage('Valid OpenAI API key is required'),
        body('preferredAIProvider')
            .optional()
            .isIn(PROVIDER_IDS)
            .withMessage('Unsupported AI provider'),
        body('aiCredentialPolicy')
            .optional()
            .isIn(CREDENTIAL_POLICIES)
            .withMessage('Invalid credential policy'),
        body('usePersonalKeyOnly')
            .optional()
            .isBoolean()
            .withMessage('usePersonalKeyOnly must be a boolean'),
    ],
    handleValidationErrors,
    saveApiKey
);

router.delete('/apikey/:provider', protect, deleteApiKey);

// Universal Multi-Provider AI Gateway routes
router.get('/ai/providers', protect, getAIProviders);

router.post(
    '/ai/providers/:provider/key',
    protect,
    [
        body('apiKey')
            .isString()
            .trim()
            .isLength({ min: 15, max: 256 })
            .withMessage('Valid API key is required'),
    ],
    handleValidationErrors,
    saveProviderKey
);

router.delete('/ai/providers/:provider/key', protect, deleteProviderKey);

router.post(
    '/ai/providers/:provider/validate',
    protect,
    [
        body('apiKey').optional().isString().trim().isLength({ max: 256 }),
        body('model').optional().isString().trim().isLength({ max: 120 }),
    ],
    handleValidationErrors,
    validateProviderKey
);

router.put(
    '/ai/preferences',
    protect,
    [
        body('preferredAIProvider').optional().isIn(PROVIDER_IDS),
        body('preferredAIModel').optional().isString().trim().isLength({ max: 120 }),
        body('aiCredentialPolicy').optional().isIn(CREDENTIAL_POLICIES),
    ],
    handleValidationErrors,
    updateAIPreferences
);

router.get('/ai/usage', protect, getAIUsage);

router.post(
    '/onboarding',
    protect,
    [
        body('targetCompanies').optional().isArray({ max: 20 }).withMessage('targetCompanies must be an array'),
        body('preparationLevel')
            .optional()
            .isIn(['beginner', 'intermediate', 'advanced'])
            .withMessage('Invalid preparation level'),
        body('currentSemester')
            .optional()
            .isInt({ min: 1, max: 12 })
            .withMessage('currentSemester must be between 1 and 12'),
        body('resumeText')
            .optional()
            .isString()
            .isLength({ max: 3000 })
            .withMessage('resumeText cannot exceed 3000 characters'),
    ],
    handleValidationErrors,
    completeOnboarding
);

module.exports = router;
