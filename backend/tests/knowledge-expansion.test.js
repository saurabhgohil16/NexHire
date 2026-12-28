const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../server');
const User = require('../src/models/User');
const KnowledgeTopic = require('../src/models/KnowledgeTopic');
const { SEED_KNOWLEDGE, ensureSeedKnowledge } = require('../src/data/seedKnowledge');
const { SEED_KNOWLEDGE_EXPANSION } = require('../src/data/seedKnowledgeExpansion');

let mongod;
let server;
let baseUrl;
let studentToken;
let adminToken;

const api = async (path, { method = 'GET', token, body } = {}) => {
    const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
};

describe('Knowledge Hub Phase 7 Expansion & Admin CRUD', () => {
    before(async () => {
        process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-knowledge-expansion';
        mongod = await MongoMemoryServer.create();
        await mongoose.connect(mongod.getUri());

        server = http.createServer(app);
        await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}/api`;

        const student = await User.create({
            name: 'Student Test',
            email: 'student-kh@example.com',
            passwordHash: 'hashed-pass',
            role: 'student',
        });
        const admin = await User.create({
            name: 'Admin Test',
            email: 'admin-kh@example.com',
            passwordHash: 'hashed-pass',
            role: 'admin',
        });

        studentToken = jwt.sign({ id: student._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
        adminToken = jwt.sign({ id: admin._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    });

    after(async () => {
        if (server) await new Promise((resolve) => server.close(resolve));
        await mongoose.disconnect();
        if (mongod) await mongod.stop();
    });

    it('seeds exactly 33 unique topics (21 original + 12 new) with valid metadata', async () => {
        assert.equal(SEED_KNOWLEDGE.length, 21);
        assert.equal(SEED_KNOWLEDGE_EXPANSION.length, 12);

        const allSlugs = [...SEED_KNOWLEDGE, ...SEED_KNOWLEDGE_EXPANSION].map((t) => t.slug);
        assert.equal(new Set(allSlugs).size, 33);

        const firstRun = await ensureSeedKnowledge();
        assert.equal(firstRun.count, 33);

        // Verify idempotency — second run inserts 0
        const secondRun = await ensureSeedKnowledge();
        assert.equal(secondRun.inserted, 0);
        assert.equal(secondRun.count, 33);

        // Verify all relatedSlugs point to real existing topics
        const slugSet = new Set(allSlugs);
        for (const item of SEED_KNOWLEDGE_EXPANSION) {
            assert.ok(Array.isArray(item.keyTakeaways) && item.keyTakeaways.length >= 3);
            assert.ok(Array.isArray(item.quiz) && item.quiz.length === 3);
            for (const rel of item.relatedSlugs) {
                assert.ok(slugSet.has(rel), `Invalid relatedSlug: ${rel} in ${item.slug}`);
            }
        }
    });

    it('does not overwrite admin-edited content when reseeding', async () => {
        const targetSlug = 'system-design-scalability-basics';
        await KnowledgeTopic.updateOne(
            { slug: targetSlug },
            { $set: { title: 'Custom Admin Edited Title' } }
        );

        await ensureSeedKnowledge();

        const afterReseed = await KnowledgeTopic.findOne({ slug: targetSlug }).lean();
        assert.equal(afterReseed.title, 'Custom Admin Edited Title');
    });

    it('returns new categories and resolved published relatedTopics to students', async () => {
        const dash = await api('/learn/dashboard', { token: studentToken });
        assert.equal(dash.status, 200);
        assert.equal(dash.data.totalTopics, 33);
        assert.ok(dash.data.categories.includes('System Design'));
        assert.ok(dash.data.categories.includes('Interview & Placement Prep'));

        const detail = await api('/learn/topics/arrays-prefix-sums-sliding-window', {
            token: studentToken,
        });
        assert.equal(detail.status, 200);
        assert.ok(detail.data.topic.keyTakeaways.length >= 3);
        assert.ok(detail.data.topic.relatedTopics.length >= 1);
    });

    it('enforces admin authorization and category validation on Knowledge CRUD', async () => {
        // Unauthenticated -> 401
        const unauth = await api('/admin/knowledge', { method: 'POST', body: {} });
        assert.equal(unauth.status, 401);

        // Student -> 403
        const forbidden = await api('/admin/knowledge', {
            method: 'POST',
            token: studentToken,
            body: { title: 'Hack' },
        });
        assert.equal(forbidden.status, 403);

        // Invalid category -> 400
        const badCat = await api('/admin/knowledge', {
            method: 'POST',
            token: adminToken,
            body: {
                title: 'Bad Category Topic',
                slug: 'bad-category-topic',
                category: 'NonExistentCategory',
                subject: 'Test',
                summary: 'Summary',
            },
        });
        assert.equal(badCat.status, 400);
    });

    it('supports admin draft creation, edit, publish, and hides drafts from students', async () => {
        const createRes = await api('/admin/knowledge', {
            method: 'POST',
            token: adminToken,
            body: {
                title: 'Distributed Locks Overview',
                slug: 'distributed-locks-overview',
                category: 'System Design',
                subject: 'System Design',
                level: 'advanced',
                summary: 'Draft topic explaining Redis Redlock and fencing tokens.',
                isPublished: false,
                keyTakeaways: ['Always use fencing tokens with lease-based locks.'],
                relatedSlugs: ['system-design-scalability-basics', 'does-not-exist-slug'],
                sections: [{ heading: 'Overview', body: 'Distributed locks coordinate nodes.' }],
            },
        });
        assert.equal(createRes.status, 201);
        assert.equal(createRes.data.topic.isPublished, false);
        // Invalid related slug is filtered out automatically
        assert.deepEqual(createRes.data.topic.relatedSlugs, ['system-design-scalability-basics']);

        const topicId = createRes.data.topic._id;

        // Draft must be invisible to students
        const hidden = await api('/learn/topics/distributed-locks-overview', {
            token: studentToken,
        });
        assert.equal(hidden.status, 404);

        // Admin can edit and publish
        const editRes = await api(`/admin/knowledge/${topicId}`, {
            method: 'PUT',
            token: adminToken,
            body: {
                title: 'Distributed Locks & Fencing Tokens',
                isPublished: true,
            },
        });
        assert.equal(editRes.status, 200);
        assert.equal(editRes.data.topic.isPublished, true);

        // Now visible to students
        const visible = await api('/learn/topics/distributed-locks-overview', {
            token: studentToken,
        });
        assert.equal(visible.status, 200);
        assert.equal(visible.data.topic.title, 'Distributed Locks & Fencing Tokens');
    });
});
