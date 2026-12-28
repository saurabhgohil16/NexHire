const dns = require('dns');
if (process.env.FORCE_PUBLIC_DNS === 'true') {
    dns.setServers(['8.8.8.8', '8.8.4.4']);
}

const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
const connectDB = require('./src/config/db');
const { apiLimiter } = require('./src/middleware/rateLimiter');
const errorHandler = require('./src/middleware/errorHandler');

// Load environment variables from .env
dotenv.config();

const app = express();

// Security headers
app.use(helmet());

// CORS allowlist configured via FRONTEND_URL (comma-separated) with local dev defaults
const allowedOrigins = (
    process.env.FRONTEND_URL || 'http://localhost:5173,http://127.0.0.1:5173'
)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            // Allow non-browser requests (curl, server-to-server) and allowlisted origins
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            const err = new Error('Not allowed by CORS');
            err.statusCode = 403;
            err.publicMessage = 'Origin not allowed by CORS policy';
            return callback(err);
        },
        credentials: true,
    })
);

// Safe JSON body limit
app.use(express.json({ limit: '1mb' }));

// Global baseline API rate limit
app.use('/api', apiLimiter);

const authRoutes = require('./src/routes/authRoutes');
app.use('/api/auth', authRoutes);

const userRoutes = require('./src/routes/userRoutes');
app.use('/api/user', userRoutes);

const sessionRoutes = require('./src/routes/sessionRoutes');
app.use('/api/session', sessionRoutes);

const progressRoutes = require('./src/routes/progressRoutes');
app.use('/api/progress', progressRoutes);

const codingRoutes = require('./src/routes/codingRoutes');
app.use('/api/coding', codingRoutes);

const aptitudeRoutes = require('./src/routes/aptitudeRoutes');
app.use('/api/aptitude', aptitudeRoutes);

const learnRoutes = require('./src/routes/learnRoutes');
app.use('/api/learn', learnRoutes);

const resumeRoutes = require('./src/routes/resumeRoutes');
app.use('/api/resume', resumeRoutes);

const companyRoutes = require('./src/routes/companyRoutes');
app.use('/api/companies', companyRoutes);

const applicationRoutes = require('./src/routes/applicationRoutes');
app.use('/api/applications', applicationRoutes);

const analyticsRoutes = require('./src/routes/analyticsRoutes');
app.use('/api/analytics', analyticsRoutes);

const adminRoutes = require('./src/routes/adminRoutes');
app.use('/api/admin', adminRoutes);

const aiEngineeringRoutes = require('./src/routes/aiEngineeringRoutes');
app.use('/api/ai-engineering', aiEngineeringRoutes);

const prepHubRoutes = require('./src/routes/prepHubRoutes');
app.use('/api/prep-hub', prepHubRoutes);

const supportRoutes = require('./src/routes/supportRoutes');
app.use('/api/support', supportRoutes);

const adminSupportRoutes = require('./src/routes/adminSupportRoutes');
app.use('/api/admin/support', adminSupportRoutes);

// Public safe health-check endpoint (no secrets or env values exposed)
app.get('/api/health', (req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    const status = dbReady ? 'ok' : 'degraded';
    return res.status(dbReady ? 200 : 503).json({
        status,
        service: 'NexHire API',
        environment: process.env.NODE_ENV || 'development',
        database: dbReady ? 'connected' : 'disconnected',
        uptimeSeconds: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
    });
});

// Health / Test Route
app.get('/', (req, res) => {
    res.send('NexHire API is running...');
});

// Centralized error handler (must be registered after routes)
app.use(errorHandler);

if (require.main === module) {
    connectDB().then(async () => {
        try {
            const { ensureSeedProblems } = require('./src/data/seedProblems');
            const { ensureSeedAptitude } = require('./src/data/seedAptitude');
            const [pRes, aRes] = await Promise.all([ensureSeedProblems(), ensureSeedAptitude()]);
            console.log(`[Seed] Coding problems: ${pRes.count} (inserted ${pRes.inserted || 0}) | Aptitude questions: ${aRes.count} (inserted ${aRes.inserted || 0})`);
        } catch (err) {
            console.error('[Seed] Auto-seed error:', err.message);
        }
    });
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
        console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    });
}

module.exports = app;
