/**
 * Centralized Express error handler.
 * Never exposes stack traces or internal secrets in API responses.
 */
const errorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    const statusCode = err.statusCode && Number.isInteger(err.statusCode)
        ? err.statusCode
        : 500;

    if (process.env.NODE_ENV !== 'test') {
        console.error(`[Error] ${req.method} ${req.originalUrl} -> ${statusCode}: ${err.message}`);
    }

    // Handle malformed JSON bodies cleanly
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({
            success: false,
            message: 'Invalid JSON request body',
        });
    }

    const isProduction = process.env.NODE_ENV === 'production';
    const safeMessage =
        statusCode < 500 || !isProduction
            ? (err.publicMessage || 'Internal server error')
            : 'Internal server error';

    return res.status(statusCode).json({
        success: false,
        message: safeMessage,
    });
};

module.exports = errorHandler;
