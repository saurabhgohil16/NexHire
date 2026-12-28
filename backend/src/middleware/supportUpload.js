const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'support');

if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const ALLOWED_MIMES = new Map([
    ['image/png', '.png'],
    ['image/jpeg', '.jpg'],
    ['image/webp', '.webp'],
    ['application/pdf', '.pdf'],
    ['text/plain', '.txt'],
]);

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
        const ext = ALLOWED_MIMES.get(file.mimetype) || '.bin';
        const safeName = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
        cb(null, safeName);
    },
});

const fileFilter = (req, file, cb) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
        const err = new Error('Unsupported file type. Allowed: PNG, JPEG, WebP, PDF, TXT.');
        err.statusCode = 400;
        return cb(err, false);
    }
    return cb(null, true);
};

const supportUpload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 3,
    },
});

module.exports = { supportUpload, UPLOAD_DIR };
