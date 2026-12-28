const fs = require('fs');
const path = require('path');
const AIInterviewQuestion = require('../models/AIInterviewQuestion');

const DATA_PATH = path.join(__dirname, 'ai-engineering', 'ai-engineering-questions.json');

let cachedDataset = null;
let seedPromise = null;

function loadAIEngineeringDataset() {
    if (cachedDataset) return cachedDataset;
    const raw = fs.readFileSync(DATA_PATH, 'utf8').replace(/^\uFEFF/, '');
    cachedDataset = JSON.parse(raw);
    return cachedDataset;
}

/**
 * Idempotently seeds all AI Engineering interview questions from the extracted JSON.
 * Never overwrites supplementaryExplanation or user progress records.
 */
async function ensureSeedAIEngineering({ force = false } = {}) {
    if (seedPromise && !force) return seedPromise;

    seedPromise = (async () => {
        const dataset = loadAIEngineeringDataset();
        const expected = dataset.questions.length;

        if (!force) {
            const existingCount = await AIInterviewQuestion.countDocuments();
            if (existingCount >= expected) {
                return { seeded: false, total: existingCount, expected };
            }
        }

        const ops = dataset.questions.map((q) => ({
            updateOne: {
                filter: { questionId: q.questionId },
                update: {
                    $set: {
                        question: q.question,
                        answer: q.answer ?? null,
                        answerAvailability: q.answerAvailability,
                        category: q.category,
                        categorySlug: q.categorySlug,
                        subcategory: q.subcategory,
                        difficulty: q.difficulty,
                        difficultySource: q.difficultySource || 'nexhire_inferred',
                        referenceLinks: q.referenceLinks || [],
                        sourceRepository: q.sourceRepository,
                        attribution: q.attribution,
                        order: q.order,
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

        await AIInterviewQuestion.bulkWrite(ops, { ordered: false });
        const finalCount = await AIInterviewQuestion.countDocuments();
        return { seeded: true, total: finalCount, expected };
    })();

    try {
        return await seedPromise;
    } finally {
        seedPromise = null;
    }
}

module.exports = {
    loadAIEngineeringDataset,
    ensureSeedAIEngineering,
};
