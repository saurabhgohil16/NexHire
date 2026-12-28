const fs = require('fs');
const path = require('path');
const PrepContentItem = require('../models/PrepContentItem');

const DATA_PATH = path.join(__dirname, 'prep-hub', 'prep-hub-items.json');

let cachedPayload = null;
let seedPromise = null;

function loadPrepHubDataset() {
    if (cachedPayload) return cachedPayload;
    const raw = fs.readFileSync(DATA_PATH, 'utf8').replace(/^\uFEFF/, '');
    cachedPayload = JSON.parse(raw);
    return cachedPayload;
}

/**
 * Idempotently seeds all unified Preparation Hub items (1,011 records).
 * Never overwrites supplementaryExplanation or user progress records.
 */
async function ensureSeedPrepHub({ force = false } = {}) {
    if (seedPromise && !force) return seedPromise;

    seedPromise = (async () => {
        const dataset = loadPrepHubDataset();
        const expected = dataset.items.length;

        if (!force) {
            const existing = await PrepContentItem.countDocuments();
            if (existing >= expected) {
                return { seeded: false, total: existing, expected };
            }
        }

        const ops = dataset.items.map((item) => ({
            updateOne: {
                filter: { contentId: item.contentId },
                update: {
                    $set: {
                        hubSection: item.hubSection,
                        contentType: item.contentType,
                        title: item.title,
                        description: item.description || '',
                        bodyMarkdown: item.bodyMarkdown ?? null,
                        answer: item.answer ?? null,
                        answerAvailability: item.answerAvailability,
                        category: item.category,
                        categorySlug: item.categorySlug,
                        subcategory: item.subcategory || '',
                        difficulty: item.difficulty ?? 'intermediate',
                        difficultyOrigin: item.difficultyOrigin || 'nexhire_inferred',
                        tags: item.tags || [],
                        referenceLinks: item.referenceLinks || [],
                        sources: item.sources || [],
                        license: item.license,
                        attribution: item.attribution,
                        importStatus: item.importStatus,
                        order: item.order || 0,
                        isPublished: true,
                    },
                    $setOnInsert: {
                        supplementaryExplanation: {
                            content: null,
                            origin: null,
                            generatedAt: null,
                        },
                        createdAt: new Date(),
                    },
                },
                upsert: true,
            },
        }));

        await PrepContentItem.bulkWrite(ops, { ordered: false });
        const finalCount = await PrepContentItem.countDocuments();
        return { seeded: true, total: finalCount, expected };
    })();

    try {
        return await seedPromise;
    } finally {
        seedPromise = null;
    }
}

module.exports = {
    loadPrepHubDataset,
    ensureSeedPrepHub,
};
