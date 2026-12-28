const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'isolated-test-jwt-secret-key-12345';
process.env.ENCRYPTION_KEY = 'isolated-test-encryption-key-12345';

const app = require('../server');
const Session = require('../src/models/Session');

let mongod;
let server;
let baseUrl;

const api = async (path, { method = 'GET', token = null, body = null } = {}) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
};

describe('API Auth, Isolation, Session Lifecycle & Admin RBAC (mongodb-memory-server)', () => {
    let tokenA;
    let tokenB;
    let userAId;
    let sessionAId;

    before(async () => {
        mongod = await MongoMemoryServer.create();
        await mongoose.connect(mongod.getUri());
        server = app.listen(0);
        await new Promise((resolve) => server.once('listening', resolve));
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
    });

    after(async () => {
        await new Promise((resolve) => server.close(resolve));
        await mongoose.disconnect();
        await mongod.stop();
    });

    it('registers two isolated users and rejects invalid login credentials', async () => {
        const regA = await api('/api/auth/register', {
            method: 'POST',
            body: { name: 'Alice Test', email: 'alice@example.test', password: 'Password123!' },
        });
        assert.equal(regA.status, 201);
        assert.ok(regA.data.token);
        assert.equal(regA.data.user.passwordHash, undefined);
        tokenA = regA.data.token;
        userAId = regA.data.user._id || regA.data.user.id;

        const regB = await api('/api/auth/register', {
            method: 'POST',
            body: { name: 'Bob Test', email: 'bob@example.test', password: 'Password123!' },
        });
        assert.equal(regB.status, 201);
        tokenB = regB.data.token;

        const badLogin = await api('/api/auth/login', {
            method: 'POST',
            body: { email: 'alice@example.test', password: 'WrongPassword!' },
        });
        assert.equal(badLogin.status, 401);
    });

    it('blocks unauthenticated requests and student access to admin endpoints', async () => {
        assert.equal((await api('/api/auth/me')).status, 401);
        assert.equal((await api('/api/session/history')).status, 401);
        assert.equal((await api('/api/admin/overview', { token: tokenA })).status, 403);
    });

    it('prevents cross-user IDOR on interview sessions and supports pause/resume/delete', async () => {
        const s = await Session.create({
            userId: userAId,
            topic: 'Arrays',
            subject: 'DSA',
            role: 'Backend Developer',
            interviewType: 'technical',
            difficulty: 'intermediate',
            questionCountTarget: 5,
            currentQuestion: 'Explain array vs linked list.',
            status: 'in-progress',
        });
        sessionAId = String(s._id);

        // User B must not read, pause, or delete User A's session
        assert.equal((await api(`/api/session/${sessionAId}`, { token: tokenB })).status, 403);
        assert.equal(
            (await api('/api/session/end', { method: 'POST', token: tokenB, body: { sessionId: sessionAId, pause: true, durationSeconds: 10 } })).status,
            403
        );
        assert.equal((await api(`/api/session/${sessionAId}`, { method: 'DELETE', token: tokenB })).status, 403);

        // User A pauses and resumes with active duration preserved
        const paused = await api('/api/session/end', {
            method: 'POST',
            token: tokenA,
            body: { sessionId: sessionAId, pause: true, durationSeconds: 95 },
        });
        assert.equal(paused.status, 200);
        assert.equal(paused.data.status, 'in-progress');
        assert.equal(paused.data.durationSeconds, 95);

        const active = await api('/api/session/active', { token: tokenA });
        assert.equal(active.status, 200);
        assert.equal(active.data.session.id, sessionAId);
        assert.equal(active.data.session.durationSeconds, 95);

        // User A deletes own session
        const del = await api(`/api/session/${sessionAId}`, { method: 'DELETE', token: tokenA });
        assert.equal(del.status, 200);
        assert.equal((await api(`/api/session/${sessionAId}`, { token: tokenA })).status, 404);
    });

    it('returns safe BYOK status booleans without exposing keys', async () => {
        const res = await api('/api/user/ai/providers', { token: tokenA });
        assert.equal(res.status, 200);
        assert.ok(Array.isArray(res.data.providers));
        assert.equal(res.data.providers.length, 8);
        assert.equal(JSON.stringify(res.data).includes('apiKeyEncrypted'), false);
    });
});
