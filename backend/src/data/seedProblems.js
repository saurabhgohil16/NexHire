const Problem = require('../models/Problem');
const { SEED_PROBLEMS_100 } = require('./problems');

const SEED_PROBLEMS = SEED_PROBLEMS_100;

/**
 * Idempotently upserts all 100 original coding problems by unique slug
 * using $setOnInsert so existing records, submissions, and user progress
 * are never overwritten or duplicated when rerun.
 */
const ensureSeedProblems = async ({ force = false } = {}) => {
    const existingCount = await Problem.countDocuments();
    if (!force && existingCount >= SEED_PROBLEMS.length) {
        return { seeded: false, inserted: 0, count: existingCount };
    }

    const ops = SEED_PROBLEMS.map((problem) => ({
        updateOne: {
            filter: { slug: problem.slug },
            update: { $setOnInsert: problem },
            upsert: true,
        },
    }));

    const result = await Problem.bulkWrite(ops, { ordered: false });
    const finalCount = await Problem.countDocuments();
    return {
        seeded: true,
        inserted: result.upsertedCount || 0,
        count: finalCount,
    };
};

module.exports = { SEED_PROBLEMS, ensureSeedProblems };
