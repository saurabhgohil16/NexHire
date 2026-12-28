const Company = require('../models/Company');
const CompanyQuestion = require('../models/CompanyQuestion');

const DEFAULT_ROADMAP = (skills) => [
    {
        step: 1,
        title: 'Foundations & Aptitude',
        tasks: ['Revise Quantitative, Logical & Verbal basics', 'Attempt 2 timed aptitude mocks in NexHire'],
    },
    {
        step: 2,
        title: 'Core CS & Coding Practice',
        tasks: [`Strengthen core skills: ${skills.slice(0, 3).join(', ')}`, 'Solve 10+ relevant problems in Coding Arena'],
    },
    {
        step: 3,
        title: 'Mock Interviews & HR Prep',
        tasks: ['Complete technical + HR mock interviews in AI Interview Studio', 'Prepare project deep-dive stories using STAR format'],
    },
    {
        step: 4,
        title: 'Final Revision & Resume Check',
        tasks: ['Review bookmarked questions and weak areas', 'Run Resume Analyzer against target role'],
    },
];

const DEFAULT_FAQS = (name) => [
    {
        question: `Are the rounds listed for ${name} official?`,
        answer: 'No. Rounds, skills, and roadmaps are general preparation guidance based on typical placement patterns. Always check the official careers page for current drives.',
    },
    {
        question: 'How should I practice effectively for this company?',
        answer: 'Follow the preparation roadmap step by step, bookmark tricky questions, and pair core revision with AI mock interviews and timed aptitude tests.',
    },
];

const SEED_COMPANIES = [
    {
        slug: 'tcs',
        name: 'TCS',
        shortCode: 'TC',
        accentColor: '#2563EB',
        industry: 'IT Services & Consulting',
        website: 'https://www.tcs.com/careers',
        category: 'Service-based',
        difficulty: 'easy',
        roles: ['Systems Engineer', 'Software Developer', 'Digital Engineer'],
        skills: ['C/Java/Python', 'SQL', 'OOP', 'Aptitude', 'DSA Basics'],
        overview: 'Tata Consultancy Services is a global IT services and consulting leader known for large-scale campus hiring across foundational and digital engineering tracks.',
    },
    {
        slug: 'infosys',
        name: 'Infosys',
        shortCode: 'IN',
        accentColor: '#0284C7',
        industry: 'IT Services & Digital Consulting',
        website: 'https://www.infosys.com/careers.html',
        category: 'Service-based',
        difficulty: 'easy',
        roles: ['Systems Engineer', 'Digital Specialist Engineer', 'Specialist Programmer'],
        skills: ['Python/Java', 'DBMS', 'Pseudocode', 'DSA', 'Communication'],
        overview: 'Infosys offers global technology consulting, cloud, and enterprise software roles with structured fresher training programs.',
    },
    {
        slug: 'wipro',
        name: 'Wipro',
        shortCode: 'WP',
        accentColor: '#7C3AED',
        industry: 'IT Services & Engineering',
        website: 'https://careers.wipro.com',
        category: 'Service-based',
        difficulty: 'easy',
        roles: ['Project Engineer', 'Software Engineer', 'Full Stack Trainee'],
        skills: ['Java/C++', 'SQL', 'OS Basics', 'Aptitude', 'Problem Solving'],
        overview: 'Wipro delivers IT consulting, cloud, and engineering services globally with regular campus hiring focused on fundamentals and communication.',
    },
    {
        slug: 'accenture',
        name: 'Accenture',
        shortCode: 'AC',
        accentColor: '#9333EA',
        industry: 'Consulting & Technology',
        website: 'https://www.accenture.com/in-en/careers',
        category: 'MNC',
        difficulty: 'medium',
        roles: ['Associate Software Engineer', 'App Development Associate', 'Analyst'],
        skills: ['Pseudocode', 'Cloud Basics', 'Networking', 'MS Office/SQL', 'Behavioral'],
        overview: 'Accenture combines strategy consulting and enterprise engineering, frequently assessing cognitive ability, pseudocode logic, and communication.',
    },
    {
        slug: 'capgemini',
        name: 'Capgemini',
        shortCode: 'CG',
        accentColor: '#0891B2',
        industry: 'IT Consulting & Digital Transformation',
        website: 'https://www.capgemini.com/careers/',
        category: 'Service-based',
        difficulty: 'easy',
        roles: ['Software Analyst', 'Junior Software Engineer', 'QA Analyst'],
        skills: ['Pseudocode', 'DSA Basics', 'OOP', 'DBMS', 'English Communication'],
        overview: 'Capgemini is a European multinational consulting firm recruiting engineers across application development, cloud, and testing tracks.',
    },
    {
        slug: 'cognizant',
        name: 'Cognizant',
        shortCode: 'CT',
        accentColor: '#1D4ED8',
        industry: 'IT Services & Healthcare Tech',
        website: 'https://careers.cognizant.com',
        category: 'Service-based',
        difficulty: 'easy',
        roles: ['Programmer Analyst Trainee', 'Software Engineer', 'Data Analyst'],
        skills: ['Java/Python', 'SQL', 'HTML/CSS/JS', 'OOP', 'Aptitude'],
        overview: 'Cognizant focuses on digital modernization, enterprise applications, and data engineering with well-known fresher development tracks.',
    },
    {
        slug: 'ibm',
        name: 'IBM',
        shortCode: 'IB',
        accentColor: '#0F172A',
        industry: 'Enterprise Cloud & AI',
        website: 'https://www.ibm.com/careers',
        category: 'MNC',
        difficulty: 'medium',
        roles: ['Associate System Engineer', 'Software Developer', 'Data Engineer'],
        skills: ['Python/Java', 'DSA', 'SQL', 'Linux/OS', 'REST APIs'],
        overview: 'IBM builds hybrid cloud, enterprise software, and AI platforms, emphasizing strong problem-solving fundamentals and practical engineering.',
    },
    {
        slug: 'deloitte',
        name: 'Deloitte',
        shortCode: 'DL',
        accentColor: '#059669',
        industry: 'Consulting & Risk Advisory',
        website: 'https://www2.deloitte.com/ui/en/careers.html',
        category: 'MNC',
        difficulty: 'medium',
        roles: ['Technology Analyst', 'Data Analyst', 'Software Consultant'],
        skills: ['SQL', 'Python', 'Data Analytics', 'Communication', 'Case Thinking'],
        overview: 'Deloitte hires technology and analytics graduates to advise global enterprises on software modernization, data, and cybersecurity.',
    },
    {
        slug: 'amazon',
        name: 'Amazon',
        shortCode: 'AM',
        accentColor: '#D97706',
        industry: 'E-commerce & Cloud Computing',
        website: 'https://www.amazon.jobs',
        category: 'Product-based',
        difficulty: 'hard',
        roles: ['SDE-1', 'SDE Intern', 'Data Engineer'],
        skills: ['DSA', 'System Design Basics', 'OOP', 'OS', 'Leadership Principles'],
        overview: 'Amazon places heavy emphasis on optimal data structures and algorithms, clean object-oriented code, and behavioral storytelling aligned to leadership principles.',
    },
    {
        slug: 'microsoft',
        name: 'Microsoft',
        shortCode: 'MS',
        accentColor: '#0284C7',
        industry: 'Software, Cloud & AI',
        website: 'https://careers.microsoft.com',
        category: 'Product-based',
        difficulty: 'hard',
        roles: ['Software Engineer', 'Explore Intern', 'Cloud Engineer'],
        skills: ['DSA', 'Problem Solving', 'OS/CN', 'System Design', 'Collaboration'],
        overview: 'Microsoft evaluates algorithmic clarity, edge-case handling, code readability, and growth-mindset engineering collaboration.',
    },
    {
        slug: 'google',
        name: 'Google',
        shortCode: 'GG',
        accentColor: '#DC2626',
        industry: 'Search, Cloud & AI',
        website: 'https://careers.google.com',
        category: 'Product-based',
        difficulty: 'hard',
        roles: ['Software Engineer', 'STEP Intern', 'ML Engineer'],
        skills: ['Advanced DSA', 'Graphs & DP', 'Complexity Analysis', 'Design', 'Communication'],
        overview: 'Google focuses on deep algorithmic reasoning, optimal time/space trade-offs, clean abstractions, and collaborative problem decomposition.',
    },
    {
        slug: 'oracle',
        name: 'Oracle',
        shortCode: 'OR',
        accentColor: '#B91C1C',
        industry: 'Enterprise Databases & Cloud',
        website: 'https://www.oracle.com/careers/',
        category: 'Product-based',
        difficulty: 'medium',
        roles: ['Application Developer', 'Server Tech Engineer', 'Cloud Engineer'],
        skills: ['Java', 'SQL/DBMS', 'DSA', 'OS', 'Computer Networks'],
        overview: 'Oracle builds mission-critical database and cloud infrastructure products with strong emphasis on Java, DBMS internals, SQL, and DSA.',
    },
    {
        slug: 'zoho',
        name: 'Zoho',
        shortCode: 'ZH',
        accentColor: '#EA580C',
        industry: 'SaaS & Product Engineering',
        website: 'https://www.zoho.com/careers/',
        category: 'Product-based',
        difficulty: 'medium',
        roles: ['Software Developer', 'QA Engineer', 'UI Developer'],
        skills: ['C/Java', 'Problem Solving', 'LLD/OOP', 'Logic', 'Debugging'],
        overview: 'Zoho is well known for practical multi-round coding evaluations covering foundational logic, data structures, and low-level application design.',
    },
    {
        slug: 'tech-mahindra',
        name: 'Tech Mahindra',
        shortCode: 'TM',
        accentColor: '#DC2626',
        industry: 'Telecom & IT Services',
        website: 'https://careers.techmahindra.com',
        category: 'Service-based',
        difficulty: 'easy',
        roles: ['Associate Software Engineer', 'Network Engineer', 'Support Analyst'],
        skills: ['Java/Python', 'SQL', 'Computer Networks', 'Aptitude', 'Communication'],
        overview: 'Tech Mahindra provides digital transformation and telecom engineering services with structured campus hiring emphasizing fundamentals.',
    },
    {
        slug: 'ltimindtree',
        name: 'LTIMindtree',
        shortCode: 'LM',
        accentColor: '#4F46E5',
        industry: 'IT Consulting & Digital Solutions',
        website: 'https://www.ltimindtree.com/careers/',
        category: 'Service-based',
        difficulty: 'easy',
        roles: ['Graduate Engineer Trainee', 'Software Engineer', 'Cloud Trainee'],
        skills: ['Java/Python', 'DBMS/SQL', 'OOP', 'DSA Basics', 'Aptitude'],
        overview: 'LTIMindtree delivers enterprise digital and cloud consulting services with regular fresher recruitment across software engineering tracks.',
    },
];

const buildCompanyDoc = (c) => ({
    ...c,
    rounds: [
        { name: 'Online Assessment', description: 'Typically combines aptitude, CS fundamentals, and coding problems.', label: 'General Guidance' },
        { name: 'Technical Interview', description: 'Covers projects, DSA, OOP, DBMS/SQL, OS, and core language concepts.', label: 'General Guidance' },
        { name: 'HR / Managerial Round', description: 'Focuses on motivation, teamwork, adaptability, and career goals.', label: 'General Guidance' },
    ],
    prepTracks: {
        technical: c.skills.filter((s) => !s.toLowerCase().includes('aptitude') && !s.toLowerCase().includes('communication')),
        hr: ['Tell me about yourself', 'Project deep dive (STAR)', 'Why this company?', 'Conflict resolution'],
        aptitude: ['Quantitative Aptitude', 'Logical Reasoning', 'Verbal Ability', 'Data Interpretation'],
    },
    roadmap: DEFAULT_ROADMAP(c.skills),
    faqs: DEFAULT_FAQS(c.name),
    isPublished: true,
});

const buildQuestionsForCompany = (company) => [
    {
        key: `${company.slug}-q-dsa-1`,
        companyId: company._id,
        companySlug: company.slug,
        category: 'DSA',
        difficulty: company.difficulty,
        prompt: `Explain how you would optimize finding duplicate elements in a large dataset when preparing for a ${company.name} coding round.`,
        explanation: 'Use a hash set for O(n) average time and O(n) space, or sorting for O(n log n) time and O(1) extra space when memory is constrained.',
        sourceLabel: 'General Guidance',
    },
    {
        key: `${company.slug}-q-dbms-1`,
        companyId: company._id,
        companySlug: company.slug,
        category: 'DBMS & SQL',
        difficulty: 'easy',
        prompt: 'What is the difference between INNER JOIN and LEFT JOIN, and when would you index a column?',
        explanation: 'INNER JOIN returns matching rows only; LEFT JOIN preserves all left-table rows. Index columns frequently used in WHERE, JOIN, and ORDER BY clauses.',
        sourceLabel: 'General Guidance',
    },
    {
        key: `${company.slug}-q-hr-1`,
        companyId: company._id,
        companySlug: company.slug,
        category: 'HR',
        difficulty: 'easy',
        prompt: `Why are you interested in joining ${company.name}, and which project best demonstrates your engineering skills?`,
        explanation: 'Tie a specific aspect of the company’s domain to your strengths, then walk through one project using the STAR method (Situation, Task, Action, Result).',
        sourceLabel: 'General Guidance',
    },
];

const ensureSeedCompanies = async () => {
    const existing = await Company.countDocuments();
    if (existing >= SEED_COMPANIES.length && (await CompanyQuestion.countDocuments()) > 0) {
        return { seeded: false, count: existing };
    }

    let companiesInserted = 0;
    for (const raw of SEED_COMPANIES) {
        const res = await Company.updateOne(
            { slug: raw.slug },
            { $setOnInsert: buildCompanyDoc(raw) },
            { upsert: true }
        );
        if (res.upsertedCount > 0) companiesInserted += 1;
    }

    const allCompanies = await Company.find({ slug: { $in: SEED_COMPANIES.map((c) => c.slug) } });
    let questionsInserted = 0;
    for (const comp of allCompanies) {
        const qs = buildQuestionsForCompany(comp);
        for (const q of qs) {
            const qRes = await CompanyQuestion.updateOne(
                { key: q.key },
                { $setOnInsert: q },
                { upsert: true }
            );
            if (qRes.upsertedCount > 0) questionsInserted += 1;
        }
    }

    return {
        seeded: companiesInserted > 0 || questionsInserted > 0,
        companiesInserted,
        questionsInserted,
        count: await Company.countDocuments(),
    };
};

module.exports = { SEED_COMPANIES, ensureSeedCompanies };
