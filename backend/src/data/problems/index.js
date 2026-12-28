const arraysStrings = require('./arraysStrings');
const searchHashTwoPtr = require('./searchHashTwoPtr');
const linearRecursion = require('./linearRecursion');
const treesDpGreedyMath = require('./treesDpGreedyMath');

const SEED_PROBLEMS_100 = [
    ...arraysStrings,
    ...searchHashTwoPtr,
    ...linearRecursion,
    ...treesDpGreedyMath,
].map((problem, idx) => ({
    ...problem,
    order: idx + 1,
}));

module.exports = { SEED_PROBLEMS_100 };
