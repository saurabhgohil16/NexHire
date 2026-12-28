const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const V2_PREFIX = 'v2:';
const GCM_IV_BYTES = 12; // NIST-recommended nonce length for AES-GCM

/**
 * Derive a 32-byte encryption key from ENCRYPTION_KEY.
 * In production, fail strictly if ENCRYPTION_KEY is missing.
 */
const getKeyBuffer = () => {
    const rawKey = process.env.ENCRYPTION_KEY;
    if (!rawKey || !rawKey.trim()) {
        if (process.env.NODE_ENV === 'production') {
            throw new Error('ENCRYPTION_KEY environment variable is required in production');
        }
        throw new Error('ENCRYPTION_KEY environment variable is not configured');
    }
    return crypto.createHash('sha256').update(rawKey).digest(); // 32 bytes
};

/**
 * Legacy static IV derivation — ONLY used for decrypting pre-v2 records (`ciphertext:tag`).
 * Never used for new encryptions.
 */
const getLegacyIvBuffer = () => {
    const rawIv = process.env.ENCRYPTION_IV;
    if (!rawIv || !rawIv.trim()) {
        throw new Error('ENCRYPTION_IV environment variable is required to decrypt legacy encrypted records');
    }
    return crypto.createHash('md5').update(rawIv).digest(); // 16 bytes (legacy)
};

/**
 * Check whether an encrypted payload already uses the v2 random-IV format.
 */
exports.isV2Format = (value) => typeof value === 'string' && value.startsWith(V2_PREFIX);

/**
 * Encrypt plaintext using AES-256-GCM with a unique cryptographically random 12-byte IV.
 * Output format: v2:<ivHex>:<ciphertextHex>:<authTagHex>
 */
exports.encrypt = (text) => {
    if (!text) return '';
    const key = getKeyBuffer();
    const iv = crypto.randomBytes(GCM_IV_BYTES);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const authTag = cipher.getAuthTag().toString('hex');

    return `${V2_PREFIX}${iv.toString('hex')}:${encrypted}:${authTag}`;
};

/**
 * Decrypt a v2 (`v2:<iv>:<ciphertext>:<tag>`) or legacy (`<ciphertext>:<tag>`) value.
 * Verifies the GCM authentication tag in both formats.
 */
exports.decrypt = (hash) => {
    if (!hash || typeof hash !== 'string') return '';

    const key = getKeyBuffer();

    if (hash.startsWith(V2_PREFIX)) {
        const parts = hash.slice(V2_PREFIX.length).split(':');
        if (parts.length !== 3) {
            throw new Error('Malformed v2 encrypted payload');
        }
        const [ivHex, encryptedHex, tagHex] = parts;
        const iv = Buffer.from(ivHex, 'hex');
        const authTag = Buffer.from(tagHex, 'hex');

        const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
        decipher.setAuthTag(authTag);

        let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        return decrypted;
    }

    // Legacy v1 format: <ciphertextHex>:<authTagHex> with static derived IV
    const legacyParts = hash.split(':');
    if (legacyParts.length !== 2) {
        throw new Error('Unsupported encrypted payload format');
    }

    const [encryptedHex, tagHex] = legacyParts;
    const legacyIv = getLegacyIvBuffer();
    const authTag = Buffer.from(tagHex, 'hex');

    const decipher = crypto.createDecipheriv(ALGORITHM, key, legacyIv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
};

/**
 * Helper for safe, opt-in re-encryption of legacy records.
 * Verifies decryption succeeds and re-encryption round-trips before returning the new payload.
 */
exports.reencryptToV2 = (legacyHash) => {
    if (!legacyHash || exports.isV2Format(legacyHash)) {
        return { changed: false, value: legacyHash };
    }
    const plaintext = exports.decrypt(legacyHash);
    const upgraded = exports.encrypt(plaintext);
    // Double-check round-trip before callers overwrite anything
    if (exports.decrypt(upgraded) !== plaintext) {
        throw new Error('Re-encryption verification failed');
    }
    return { changed: true, value: upgraded };
};
