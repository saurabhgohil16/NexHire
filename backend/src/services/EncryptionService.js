const crypto = require('crypto');

const algorithm = 'aes-256-gcm';

// Helper functions to get properly sized Buffers from env variables or fallbacks
const getKeyBuffer = () => {
    const rawKey = process.env.ENCRYPTION_KEY || 'default_prepai_encryption_secret_key_32_bytes';
    return crypto.createHash('sha256').update(rawKey).digest(); // Exactly 32 bytes
};

const getIvBuffer = () => {
    const rawIv = process.env.ENCRYPTION_IV || 'default_prepai_iv';
    return crypto.createHash('md5').update(rawIv).digest(); // Exactly 16 bytes
};

// Encrypt text (e.g., API Key)
exports.encrypt = (text) => {
    if (!text) return '';
    const key = getKeyBuffer();
    const iv = getIvBuffer();
    const cipher = crypto.createCipheriv(algorithm, key, iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const tag = cipher.getAuthTag().toString('hex');
    return `${encrypted}:${tag}`;
};

// Decrypt text
exports.decrypt = (hash) => {
    if (!hash) return '';
    const parts = hash.split(':');
    if (parts.length !== 2) return hash; // Return raw text if unencrypted
    const [encrypted, tag] = parts;
    const key = getKeyBuffer();
    const iv = getIvBuffer();
    const decipher = crypto.createDecipheriv(algorithm, key, iv);
    decipher.setAuthTag(Buffer.from(tag, 'hex'));
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
};