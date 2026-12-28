const jwt = require('jsonwebtoken');
const User = require('../models/User');

const SAFE_USER_PROJECTION = '-passwordHash -geminiApiKeyEncrypted -openaiApiKeyEncrypted -aiProviderConfigs';

const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            if (!token) {
                return res.status(401).json({ success: false, message: 'Not authorized, no token provided' });
            }

            if (!process.env.JWT_SECRET) {
                console.error('Auth configuration error: JWT_SECRET is missing');
                return res.status(500).json({ success: false, message: 'Server authentication misconfigured' });
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.user = await User.findById(decoded.id).select(SAFE_USER_PROJECTION);

            if (!req.user) {
                return res.status(401).json({ success: false, message: 'Not authorized, user not found' });
            }

            if (req.user.isActive === false) {
                return res.status(403).json({
                    success: false,
                    message: 'Account is deactivated. Please contact an administrator.',
                });
            }

            return next();
        } catch {
            return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
        }
    }

    return res.status(401).json({ success: false, message: 'Not authorized, no token provided' });
};

const requireAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Admin access required for this action',
        });
    }
    return next();
};

module.exports = { protect, requireAdmin, SAFE_USER_PROJECTION };
