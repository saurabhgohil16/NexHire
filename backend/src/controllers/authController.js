const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { SAFE_USER_PROJECTION } = require('../middleware/authMiddleware');
const PlatformSettings = require('../models/PlatformSettings');
const AuditLog = require('../models/AuditLog');

const serializeAuthUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role || 'student',
    isActive: user.isActive !== false,
    onboardingComplete: Boolean(user.onboardingComplete),
    preparationLevel: user.preparationLevel,
    preferredAIProvider: user.preferredAIProvider,
});

// @desc    Register a new user
// @route   POST /api/auth/register
exports.registerUser = async (req, res) => {
    try {
        const settings = await PlatformSettings.findOne({ key: 'global' }).lean();
        if (settings && settings.registrationEnabled === false) {
            return res.status(403).json({
                success: false,
                message: 'New registrations are currently disabled by the administrator.',
            });
        }

        const name = String(req.body.name || '').trim();
        const email = String(req.body.email || '').trim().toLowerCase();
        const password = String(req.body.password || '');

        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ success: false, message: 'User already exists' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = await User.create({
            name,
            email,
            passwordHash: hashedPassword,
        });

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
            expiresIn: '7d',
        });

        return res.status(201).json({
            token,
            user: serializeAuthUser(user),
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ success: false, message: 'User already exists' });
        }
        console.error('[AuthController] registerUser error:', error.message);
        return res.status(500).json({ success: false, message: 'Registration failed. Please try again.' });
    }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
exports.loginUser = async (req, res) => {
    try {
        const email = String(req.body.email || '').trim().toLowerCase();
        const password = String(req.body.password || '');

        const user = await User.findOne({ email });

        if (user && (await bcrypt.compare(password, user.passwordHash))) {
            if (user.isActive === false) {
                return res.status(403).json({
                    success: false,
                    message: 'Your account has been deactivated. Please contact an administrator.',
                });
            }

            user.lastLoginAt = new Date();
            await user.save();

            if (user.role === 'admin') {
                await AuditLog.create({
                    actorId: user._id,
                    actorEmail: user.email,
                    actorRole: 'admin',
                    action: 'ADMIN_LOGIN',
                    resourceType: 'auth',
                    resourceId: String(user._id),
                    summary: `Admin signed in: ${user.email}`,
                    ip: req.ip || '',
                }).catch(() => {});
            }

            const rememberMe =
                typeof req.body.rememberMe === 'boolean' ? req.body.rememberMe : null;
            const expiresIn =
                rememberMe === true ? '30d' : rememberMe === false ? '1d' : '7d';

            const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
                expiresIn,
            });

            return res.json({
                token,
                user: serializeAuthUser(user),
            });
        }

        return res.status(401).json({ success: false, message: 'Invalid email or password' });
    } catch (error) {
        console.error('[AuthController] loginUser error:', error.message);
        return res.status(500).json({ success: false, message: 'Login failed. Please try again.' });
    }
};

// @desc    Get user profile
// @route   GET /api/auth/me
exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select(SAFE_USER_PROJECTION);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        return res.json(user);
    } catch (error) {
        console.error('[AuthController] getMe error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load user profile' });
    }
};
