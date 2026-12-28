const { validationResult } = require('express-validator');

/**
 * Middleware to return consistent 400 validation errors from express-validator chains.
 */
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: errors.array()[0].msg || 'Validation failed',
            errors: errors.array().map((e) => ({
                field: e.path || e.param,
                message: e.msg,
            })),
        });
    }
    return next();
};

module.exports = { handleValidationErrors };
