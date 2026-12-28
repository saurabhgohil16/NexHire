const AptitudeQuestion = require('../models/AptitudeQuestion');
const quantQuestions = require('./aptitude/quant');
const logicalQuestions = require('./aptitude/logical');
const verbalQuestions = require('./aptitude/verbal');
const diQuestions = require('./aptitude/dataInterp');

/**
 * Original, independently authored aptitude MCQ bank across all 4 core categories.
 * Every answer index and explanation has been verified mathematically/logically.
 */
const SEED_APTITUDE = [
    // ── Quantitative Aptitude (6) ──────────────────────────────────────────────
    {
        key: 'qa-pct-1',
        category: 'Quantitative Aptitude',
        topic: 'Percentages',
        difficulty: 'easy',
        prompt: 'A laptop priced at ₹40,000 is increased in price by 15% and then discounted by 10%. What is the final price?',
        options: ['₹41,400', '₹42,000', '₹40,500', '₹41,000'],
        correctIndex: 0,
        explanation: 'After a 15% increase: 40,000 × 1.15 = ₹46,000. After a 10% discount: 46,000 × 0.90 = ₹41,400.',
        companyTags: ['TCS NQT Pattern', 'Infosys Pattern'],
    },
    {
        key: 'qa-tw-1',
        category: 'Quantitative Aptitude',
        topic: 'Time & Work',
        difficulty: 'medium',
        prompt: 'A can finish a task in 12 days and B can finish it in 18 days. Working together, how many days will they take to complete the task?',
        options: ['6.5 days', '7.2 days', '8 days', '7.5 days'],
        correctIndex: 1,
        explanation: 'Combined rate = 1/12 + 1/18 = (3 + 2)/36 = 5/36 per day. Time = 36/5 = 7.2 days.',
        companyTags: ['TCS NQT Pattern', 'Wipro Pattern'],
    },
    {
        key: 'qa-tsd-1',
        category: 'Quantitative Aptitude',
        topic: 'Time, Speed & Distance',
        difficulty: 'medium',
        prompt: 'A train 180 m long passes a pole in 9 seconds. What is its speed in km/h?',
        options: ['60 km/h', '64 km/h', '72 km/h', '80 km/h'],
        correctIndex: 2,
        explanation: 'Speed = 180 / 9 = 20 m/s. Convert to km/h: 20 × (18/5) = 72 km/h.',
        companyTags: ['Infosys Pattern', 'Cognizant Pattern'],
    },
    {
        key: 'qa-pl-1',
        category: 'Quantitative Aptitude',
        topic: 'Profit & Loss',
        difficulty: 'easy',
        prompt: 'An article sold for ₹660 yields a profit of 10%. What was its cost price?',
        options: ['₹594', '₹600', '₹610', '₹620'],
        correctIndex: 1,
        explanation: 'SP = 1.10 × CP ⇒ CP = 660 / 1.10 = ₹600.',
        companyTags: ['Wipro Pattern', 'HCL Pattern'],
    },
    {
        key: 'qa-prob-1',
        category: 'Quantitative Aptitude',
        topic: 'Probability',
        difficulty: 'medium',
        prompt: 'Two fair six-sided dice are rolled together. What is the probability that the sum is 9?',
        options: ['1/9', '1/6', '1/12', '5/36'],
        correctIndex: 0,
        explanation: 'Favorable outcomes: (3,6), (4,5), (5,4), (6,3) → 4 outcomes out of 36. Probability = 4/36 = 1/9.',
        companyTags: ['TCS NQT Pattern', 'Capgemini Pattern'],
    },
    {
        key: 'qa-ratio-1',
        category: 'Quantitative Aptitude',
        topic: 'Ratio & Proportion',
        difficulty: 'hard',
        prompt: 'The ratio of boys to girls in a club is 5:3. If 10 girls join, the ratio becomes 5:4. How many boys are in the club?',
        options: ['40', '45', '50', '60'],
        correctIndex: 2,
        explanation: 'Let boys = 5x, girls = 3x. Then 5x / (3x + 10) = 5 / 4 ⇒ 20x = 15x + 50 ⇒ x = 10. Boys = 5 × 10 = 50.',
        companyTags: ['Cognizant Pattern', 'Capgemini Pattern'],
    },

    // ── Logical Reasoning (6) ──────────────────────────────────────────────────
    {
        key: 'lr-seq-1',
        category: 'Logical Reasoning',
        topic: 'Number Series',
        difficulty: 'easy',
        prompt: 'Find the next number in the series: 3, 7, 15, 31, 63, ?',
        options: ['125', '126', '127', '128'],
        correctIndex: 2,
        explanation: 'Each term follows (previous × 2) + 1: 63 × 2 + 1 = 127.',
        companyTags: ['TCS NQT Pattern', 'Wipro Pattern'],
    },
    {
        key: 'lr-code-1',
        category: 'Logical Reasoning',
        topic: 'Coding-Decoding',
        difficulty: 'easy',
        prompt: 'If each letter in "CODE" is shifted forward by 2 positions in the alphabet, how is it written?',
        options: ['EQFG', 'EPFG', 'EQFH', 'DQFG'],
        correctIndex: 0,
        explanation: 'C→E, O→Q, D→F, E→G gives EQFG.',
        companyTags: ['Infosys Pattern', 'HCL Pattern'],
    },
    {
        key: 'lr-dir-1',
        category: 'Logical Reasoning',
        topic: 'Directions',
        difficulty: 'medium',
        prompt: 'Riya walks 6 km North, then turns right and walks 8 km East. How far is she from her starting point?',
        options: ['10 km', '12 km', '14 km', '9 km'],
        correctIndex: 0,
        explanation: 'By Pythagoras theorem: √(6² + 8²) = √(36 + 64) = √100 = 10 km.',
        companyTags: ['Cognizant Pattern', 'Wipro Pattern'],
    },
    {
        key: 'lr-br-1',
        category: 'Logical Reasoning',
        topic: 'Blood Relations',
        difficulty: 'medium',
        prompt: 'Pointing to a photograph, Arjun says, "She is the daughter of my grandfather’s only son." How is the girl related to Arjun?',
        options: ['Cousin', 'Sister', 'Aunt', 'Niece'],
        correctIndex: 1,
        explanation: 'Arjun’s grandfather’s only son is Arjun’s father. His father’s daughter is Arjun’s sister.',
        companyTags: ['TCS NQT Pattern', 'Capgemini Pattern'],
    },
    {
        key: 'lr-syl-1',
        category: 'Logical Reasoning',
        topic: 'Syllogisms',
        difficulty: 'hard',
        prompt: 'Statements: All routers are devices. Some devices are switches. Which conclusion definitely follows?',
        options: [
            'All switches are routers',
            'Some routers are switches',
            'Some devices are routers',
            'No router is a switch',
        ],
        correctIndex: 2,
        explanation: 'Since all routers are devices, the subset of routers guarantees that some devices are routers.',
        companyTags: ['Infosys Pattern', 'Cognizant Pattern'],
    },
    {
        key: 'lr-odd-1',
        category: 'Logical Reasoning',
        topic: 'Analogies & Odd One Out',
        difficulty: 'easy',
        prompt: 'Which number does not belong to the group: 16, 25, 36, 48, 64?',
        options: ['16', '25', '48', '64'],
        correctIndex: 2,
        explanation: '16 (4²), 25 (5²), 36 (6²), and 64 (8²) are perfect squares; 48 is not.',
        companyTags: ['HCL Pattern', 'Wipro Pattern'],
    },

    // ── Verbal Ability (6) ─────────────────────────────────────────────────────
    {
        key: 'va-syn-1',
        category: 'Verbal Ability',
        topic: 'Synonyms & Antonyms',
        difficulty: 'easy',
        prompt: 'Choose the word closest in meaning to "CONCISE":',
        options: ['Verbose', 'Brief', 'Confusing', 'Elaborate'],
        correctIndex: 1,
        explanation: '"Concise" means expressing much in few words; "Brief" is the closest synonym.',
        companyTags: ['TCS NQT Pattern', 'Infosys Pattern'],
    },
    {
        key: 'va-gram-1',
        category: 'Verbal Ability',
        topic: 'Grammar & Error Spotting',
        difficulty: 'easy',
        prompt: 'Choose the grammatically correct sentence:',
        options: [
            'Neither of the candidates have submitted the form.',
            'Neither of the candidates has submitted the form.',
            'Neither of the candidate has submitted the form.',
            'Neither of the candidates submitting the form.',
        ],
        correctIndex: 1,
        explanation: '"Neither" is singular and requires the singular verb "has" with the plural noun "candidates".',
        companyTags: ['Wipro Pattern', 'Cognizant Pattern'],
    },
    {
        key: 'va-fill-1',
        category: 'Verbal Ability',
        topic: 'Sentence Completion',
        difficulty: 'medium',
        prompt: 'Despite facing tight deadlines, the engineering team remained ____ and shipped a stable release.',
        options: ['composed', 'erratic', 'hesitant', 'negligent'],
        correctIndex: 0,
        explanation: 'The contrast word "Despite" requires a positive attribute: "composed" (calm and controlled).',
        companyTags: ['Capgemini Pattern', 'HCL Pattern'],
    },
    {
        key: 'va-para-1',
        category: 'Verbal Ability',
        topic: 'Para Jumbles',
        difficulty: 'medium',
        prompt: 'Arrange coherently: (P) Finally, we measured latency improvements. (Q) First, profiling identified the slow query. (R) Next, we added a composite index.',
        options: ['P-Q-R', 'Q-R-P', 'R-Q-P', 'Q-P-R'],
        correctIndex: 1,
        explanation: 'Temporal markers clearly order the steps: First (Q) → Next (R) → Finally (P).',
        companyTags: ['Infosys Pattern', 'TCS NQT Pattern'],
    },
    {
        key: 'va-ant-1',
        category: 'Verbal Ability',
        topic: 'Synonyms & Antonyms',
        difficulty: 'medium',
        prompt: 'Choose the best antonym for "MITIGATE":',
        options: ['Alleviate', 'Aggravate', 'Reduce', 'Soften'],
        correctIndex: 1,
        explanation: '"Mitigate" means to make less severe; "Aggravate" means to make worse.',
        companyTags: ['Cognizant Pattern', 'Capgemini Pattern'],
    },
    {
        key: 'va-rc-1',
        category: 'Verbal Ability',
        topic: 'Reading Comprehension',
        difficulty: 'hard',
        prompt: 'Passage: "Automated tests catch regressions early, though they cannot replace thoughtful design reviews." What is the author’s main point?',
        options: [
            'Design reviews make automated tests unnecessary.',
            'Automated tests are valuable but should complement design reviews.',
            'Manual testing is always faster than automation.',
            'Regressions only happen without design reviews.',
        ],
        correctIndex: 1,
        explanation: 'The passage acknowledges the value of automated tests while noting they do not replace design reviews.',
        companyTags: ['TCS NQT Pattern', 'Infosys Pattern'],
    },

    // ── Data Interpretation (6) ────────────────────────────────────────────────
    {
        key: 'di-tab-1',
        category: 'Data Interpretation',
        topic: 'Tables',
        difficulty: 'easy',
        prompt: 'Quarterly users (in thousands): Q1=20, Q2=25, Q3=35, Q4=40. What is the percentage increase from Q1 to Q4?',
        options: ['50%', '75%', '100%', '120%'],
        correctIndex: 2,
        explanation: 'Increase = (40 − 20) / 20 × 100 = 100%.',
        companyTags: ['TCS NQT Pattern', 'Wipro Pattern'],
    },
    {
        key: 'di-avg-1',
        category: 'Data Interpretation',
        topic: 'Averages & Charts',
        difficulty: 'easy',
        prompt: 'A team resolved tickets over 5 days: 12, 18, 15, 20, and 15. What is the daily average?',
        options: ['15', '16', '17', '18'],
        correctIndex: 1,
        explanation: 'Sum = 12 + 18 + 15 + 20 + 15 = 80. Average = 80 / 5 = 16.',
        companyTags: ['Infosys Pattern', 'HCL Pattern'],
    },
    {
        key: 'di-pie-1',
        category: 'Data Interpretation',
        topic: 'Pie Charts',
        difficulty: 'medium',
        prompt: 'Out of a ₹2,00,000 budget, 35% goes to cloud hosting and 25% to tooling. How much remains for other expenses?',
        options: ['₹60,000', '₹70,000', '₹80,000', '₹90,000'],
        correctIndex: 2,
        explanation: 'Remaining percentage = 100% − (35% + 25%) = 40%. 40% of ₹2,00,000 = ₹80,000.',
        companyTags: ['Cognizant Pattern', 'Capgemini Pattern'],
    },
    {
        key: 'di-bar-1',
        category: 'Data Interpretation',
        topic: 'Bar Graphs',
        difficulty: 'medium',
        prompt: 'Sales in 2024 were 120 units and in 2025 were 150 units. By what percentage did sales grow?',
        options: ['20%', '25%', '30%', '35%'],
        correctIndex: 1,
        explanation: 'Growth = (150 − 120) / 120 × 100 = 30 / 120 × 100 = 25%.',
        companyTags: ['TCS NQT Pattern', 'Infosys Pattern'],
    },
    {
        key: 'di-ratio-1',
        category: 'Data Interpretation',
        topic: 'Tables',
        difficulty: 'medium',
        prompt: 'Dept A has 45 engineers and 15 designers. Dept B has 30 engineers and 30 designers. What is the ratio of total engineers to total designers?',
        options: ['3:2', '5:3', '4:3', '2:1'],
        correctIndex: 1,
        explanation: 'Total engineers = 45 + 30 = 75. Total designers = 15 + 30 = 45. Ratio = 75:45 = 5:3.',
        companyTags: ['Wipro Pattern', 'Cognizant Pattern'],
    },
    {
        key: 'di-line-1',
        category: 'Data Interpretation',
        topic: 'Averages & Charts',
        difficulty: 'hard',
        prompt: 'App uptime requests succeeded: Mon=900/1000, Tue=950/1000, Wed=850/1000. What is the combined success rate across all three days?',
        options: ['88%', '90%', '91%', '92%'],
        correctIndex: 1,
        explanation: 'Total succeeded = 900 + 950 + 850 = 2,700 out of 3,000 requests ⇒ 2700/3000 × 100 = 90%.',
        companyTags: ['Capgemini Pattern', 'HCL Pattern'],
    },
];

const ALL_SEED_APTITUDE = [
    ...SEED_APTITUDE,
    ...quantQuestions,
    ...logicalQuestions,
    ...verbalQuestions,
    ...diQuestions,
];

const ensureSeedAptitude = async () => {
    const existingCount = await AptitudeQuestion.countDocuments();
    if (existingCount >= ALL_SEED_APTITUDE.length) {
        return { seeded: false, inserted: 0, count: existingCount };
    }

    const ops = ALL_SEED_APTITUDE.map((q) => ({
        updateOne: {
            filter: { key: q.key },
            update: { $setOnInsert: q },
            upsert: true,
        },
    }));

    const res = await AptitudeQuestion.bulkWrite(ops, { ordered: false });
    const total = await AptitudeQuestion.countDocuments();
    return { seeded: (res.upsertedCount || 0) > 0, inserted: res.upsertedCount || 0, count: total };
};

module.exports = { SEED_APTITUDE: ALL_SEED_APTITUDE, ensureSeedAptitude };
