const express = require('express');
const multer = require('multer');
const router = express.Router();
const {
    analyzeResume,
    getHistory,
    getAnalysisById,
    updateAnalysisState,
    deleteAnalysis,
} = require('../controllers/resumeController');
const { protect } = require('../middleware/authMiddleware');
const { aiSessionLimiter } = require('../middleware/rateLimiter');
const { MAX_FILE_SIZE_BYTES } = require('../services/ResumeParserService');

// Strictly in-memory storage — uploaded files are NEVER saved to disk or exposed via URLs
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_SIZE_BYTES },
});

const handleUpload = (req, res, next) => {
    upload.single('resume')(req, res, (err) => {
        if (err) {
            const msg =
                err.code === 'LIMIT_FILE_SIZE'
                    ? 'File exceeds the 5 MB size limit.'
                    : 'Invalid file upload.';
            return res.status(400).json({ success: false, message: msg });
        }
        return next();
    });
};

router.post('/analyze', protect, aiSessionLimiter, handleUpload, analyzeResume);
router.get('/history', protect, getHistory);
router.get('/:id', protect, getAnalysisById);
router.patch('/:id/apply', protect, updateAnalysisState);
router.delete('/:id', protect, deleteAnalysis);

module.exports = router;
