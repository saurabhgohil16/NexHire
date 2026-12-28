const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';
process.env.ENCRYPTION_KEY = 'unit-test-encryption-key-do-not-use-in-prod';

const { encrypt, decrypt } = require('../src/services/EncryptionService');
const { redactSecrets, classifyProviderError } = require('../src/services/ai/errors');
const gateway = require('../src/services/ai/gateway');
const execService = require('../src/services/CodeExecutionService');
const { SEED_PROBLEMS_100 } = require('../src/data/problems');
const { SEED_APTITUDE } = require('../src/data/seedAptitude');

describe('BYOK Encryption & AI Gateway', () => {
    it('encrypts with AES-256-GCM v2 and rejects tampered ciphertext', () => {
        const plain = 'AIzaSyTestSecretKey1234567890abcdef';
        const enc = encrypt(plain);
        assert.ok(enc.startsWith('v2:'));
        assert.equal(decrypt(enc), plain);
        const tampered = enc.slice(0, -2) + (enc.endsWith('aa') ? 'bb' : 'aa');
        assert.throws(() => decrypt(tampered));
    });

    it('redacts provider secret prefixes from logs and error messages', () => {
        const raw = 'Failed with AIzaSyDummySecret1234567890abcdef and sk-ant-FakeSecret1234567890abcdef';
        const clean = redactSecrets(raw);
        assert.ok(!clean.includes('AIzaSy'));
        assert.ok(!clean.includes('sk-ant-'));
        assert.ok(clean.includes('[REDACTED]'));
    });

    it('classifies auth, quota, timeout, and transient errors accurately', () => {
        assert.equal(classifyProviderError({ status: 401, message: 'unauthorized' }).code, 'INVALID_KEY');
        assert.equal(classifyProviderError({ status: 429, message: 'insufficient_quota' }).code, 'QUOTA_OR_RATE_LIMIT');
        assert.equal(classifyProviderError({ name: 'AbortError', message: 'aborted' }).code, 'TIMEOUT');
        assert.equal(classifyProviderError({ status: 503, message: 'overloaded' }).code, 'PROVIDER_UNAVAILABLE');
    });

    it('honors all 4 explicit credential policies', () => {
        const savedGem = process.env.SYSTEM_GEMINI_KEY;
        const savedOpen = process.env.SYSTEM_OPENAI_KEY;
        process.env.SYSTEM_GEMINI_KEY = 'sys-gem-test';
        process.env.SYSTEM_OPENAI_KEY = 'sys-open-test';

        try {
            const baseUser = {
                preferredAIProvider: 'groq',
                preferredAIModel: 'llama-3.3-70b-versatile',
                aiProviderConfigs: {
                    groq: { apiKeyEncrypted: encrypt('gsk_FakeGroqKeyForTest123456789') },
                    gemini: { apiKeyEncrypted: encrypt('AIzaSyFakeGemKeyForTest12345678') },
                },
            };
            const mapOrder = (u) =>
                gateway._helpers.resolveCandidates(u).candidates.map((c) => `${c.provider}:${c.source}`);

            assert.deepEqual(mapOrder({ ...baseUser, aiCredentialPolicy: 'personal_only' }), [
                'groq:byok',
                'gemini:byok',
            ]);
            assert.deepEqual(mapOrder({ ...baseUser, aiCredentialPolicy: 'platform_only' }), [
                'gemini:platform',
                'openai:platform',
            ]);
            assert.deepEqual(mapOrder({ ...baseUser, aiCredentialPolicy: 'personal_preferred' }), [
                'groq:byok',
                'gemini:byok',
                'gemini:platform',
                'openai:platform',
            ]);
            assert.deepEqual(mapOrder({ ...baseUser, aiCredentialPolicy: 'platform_preferred' }), [
                'groq:byok',
                'gemini:platform',
                'gemini:byok',
                'openai:platform',
            ]);
        } finally {
            process.env.SYSTEM_GEMINI_KEY = savedGem;
            process.env.SYSTEM_OPENAI_KEY = savedOpen;
        }
    });
});

describe('OnlineCompiler.io Queue, Retry & Error Handling (mocked)', () => {
    const saved = {};
    beforeEach(() => {
        saved.key = process.env.ONLINECOMPILER_API_KEY;
        saved.conc = process.env.ONLINECOMPILER_MAX_CONCURRENCY;
        saved.ret = process.env.ONLINECOMPILER_MAX_RETRIES;
        saved.delay = process.env.ONLINECOMPILER_RETRY_BASE_DELAY;
        process.env.ONLINECOMPILER_API_KEY = 'mock-key-for-test';
        process.env.ONLINECOMPILER_MAX_CONCURRENCY = '2';
        process.env.ONLINECOMPILER_MAX_RETRIES = '2';
        process.env.ONLINECOMPILER_RETRY_BASE_DELAY = '30';
    });

    afterEach(() => {
        execService._helpers._setFetchImpl(null);
        process.env.ONLINECOMPILER_API_KEY = saved.key;
        process.env.ONLINECOMPILER_MAX_CONCURRENCY = saved.conc;
        process.env.ONLINECOMPILER_MAX_RETRIES = saved.ret;
        process.env.ONLINECOMPILER_RETRY_BASE_DELAY = saved.delay;
    });

    it('parses numeric and capped Retry-After headers', () => {
        assert.equal(execService._helpers.parseRetryAfterMs('2'), 2000);
        assert.equal(execService._helpers.parseRetryAfterMs('999'), 15000);
    });

    it('retries HTTP 429 and 5xx then succeeds without leaking hidden details', async () => {
        let calls = 0;
        execService._helpers._setFetchImpl(async () => {
            calls += 1;
            if (calls === 1) return { ok: false, status: 429, headers: { get: () => '0.02' } };
            if (calls === 2) return { ok: false, status: 503, headers: { get: () => null } };
            return {
                ok: true,
                status: 200,
                json: async () => ({ status: 'success', output: '42', error: '', exit_code: 0 }),
            };
        });
        const res = await execService.evaluateCode({
            language: 'python',
            code: 'print(42)',
            testCases: [{ input: 'secret', expectedOutput: '42' }],
            hideDetails: true,
        });
        assert.equal(res.status, 'accepted');
        assert.equal(calls, 3);
        assert.equal(res.results[0].input, undefined);
        assert.equal(res.results[0].expectedOutput, undefined);
    });

    it('does not retry compilation errors and returns TLE on timeout', async () => {
        let compileCalls = 0;
        execService._helpers._setFetchImpl(async () => {
            compileCalls += 1;
            return {
                ok: true,
                status: 200,
                json: async () => ({ status: 'error', output: '', error: 'code.cc:1:1: error: bad', exit_code: 1 }),
            };
        });
        const cRes = await execService.evaluateCode({
            language: 'cpp',
            code: 'bad',
            testCases: [
                { input: '', expectedOutput: '' },
                { input: '', expectedOutput: '' },
            ],
        });
        assert.equal(cRes.status, 'compilation_error');
        assert.equal(compileCalls, 1);

        execService._helpers._setFetchImpl(async () => {
            const err = new Error('aborted');
            err.name = 'AbortError';
            throw err;
        });
        const tRes = await execService.evaluateCode({
            language: 'python',
            code: 'while True: pass',
            testCases: [{ input: '', expectedOutput: '' }],
        });
        assert.equal(tRes.status, 'time_limit_exceeded');
    });

    it('caps concurrent outbound requests to ONLINECOMPILER_MAX_CONCURRENCY', async () => {
        let inFlight = 0;
        let peak = 0;
        execService._helpers._setFetchImpl(async () => {
            inFlight += 1;
            peak = Math.max(peak, inFlight);
            await new Promise((r) => setTimeout(r, 25));
            inFlight -= 1;
            return {
                ok: true,
                status: 200,
                json: async () => ({ status: 'success', output: 'ok', error: '', exit_code: 0 }),
            };
        });
        await Promise.all(
            Array.from({ length: 6 }, () =>
                execService.evaluateCode({
                    language: 'python',
                    code: 'print("ok")',
                    testCases: [{ input: '', expectedOutput: 'ok' }],
                })
            )
        );
        assert.ok(peak <= 2, `Expected peak <= 2, got ${peak}`);
    });
});

describe('Seed Data Integrity', () => {
    it('contains 100 unique coding problems (40/40/20) and 144 unique aptitude questions', () => {
        const codingSlugs = new Set(SEED_PROBLEMS_100.map((p) => p.slug));
        assert.equal(SEED_PROBLEMS_100.length, 100);
        assert.equal(codingSlugs.size, 100);

        const diff = { easy: 0, medium: 0, hard: 0 };
        for (const p of SEED_PROBLEMS_100) diff[p.difficulty] += 1;
        assert.deepEqual(diff, { easy: 40, medium: 40, hard: 20 });

        const aptKeys = new Set(SEED_APTITUDE.map((q) => q.key));
        assert.equal(SEED_APTITUDE.length, 144);
        assert.equal(aptKeys.size, 144);
    });
});
