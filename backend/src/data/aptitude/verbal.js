const TAGS = [
    ['TCS NQT Pattern', 'Infosys Pattern'],
    ['Infosys Pattern', 'Wipro Pattern'],
    ['Wipro Pattern', 'Cognizant Pattern'],
    ['Cognizant Pattern', 'Capgemini Pattern'],
    ['Capgemini Pattern', 'HCL Pattern'],
];

const q = (key, topic, difficulty, prompt, options, correctIndex, explanation, idx = 0) => ({
    key,
    category: 'Verbal Ability',
    topic,
    difficulty,
    prompt,
    options,
    correctIndex,
    explanation,
    companyTags: TAGS[idx % TAGS.length],
});

// 30 verified Verbal Ability MCQs
const VERBAL_QUESTIONS = [
    q('va-gen-1', 'Synonyms', 'easy', 'Choose the closest synonym for "CONCISE".', ['Wordy', 'Brief', 'Confusing', 'Loud'], 1, 'Concise means expressing clearly in few words (brief).', 0),
    q('va-gen-2', 'Synonyms', 'easy', 'Choose the closest synonym for "DILIGENT".', ['Lazy', 'Careless', 'Hardworking', 'Timid'], 2, 'Diligent means showing steady, careful effort.', 1),
    q('va-gen-3', 'Synonyms', 'medium', 'Choose the closest synonym for "PRAGMATIC".', ['Idealistic', 'Practical', 'Reckless', 'Stubborn'], 1, 'Pragmatic means guided by practical considerations.', 2),
    q('va-gen-4', 'Synonyms', 'medium', 'Choose the closest synonym for "RESILIENT".', ['Fragile', 'Adaptable', 'Rigid', 'Indifferent'], 1, 'Resilient means able to recover quickly from difficulties.', 3),
    q('va-gen-5', 'Synonyms', 'hard', 'Choose the closest synonym for "UBIQUITOUS".', ['Rare', 'Hidden', 'Everywhere', 'Temporary'], 2, 'Ubiquitous means present or found everywhere.', 4),
    q('va-gen-6', 'Antonyms', 'easy', 'Choose the antonym for "OPTIMISTIC".', ['Hopeful', 'Cheerful', 'Pessimistic', 'Confident'], 2, 'Pessimistic is the direct opposite of optimistic.', 0),
    q('va-gen-7', 'Antonyms', 'easy', 'Choose the antonym for "EXPAND".', ['Grow', 'Contract', 'Spread', 'Extend'], 1, 'To contract means to shrink or reduce in size.', 1),
    q('va-gen-8', 'Antonyms', 'medium', 'Choose the antonym for "AMBIGUOUS".', ['Vague', 'Unclear', 'Explicit', 'Complex'], 2, 'Explicit means clearly and unambiguously stated.', 2),
    q('va-gen-9', 'Antonyms', 'medium', 'Choose the antonym for "MITIGATE".', ['Ease', 'Worsen', 'Reduce', 'Soften'], 1, 'Mitigate reduces severity; worsen increases it.', 3),
    q('va-gen-10', 'Antonyms', 'hard', 'Choose the antonym for "EPHEMERAL".', ['Fleeting', 'Brief', 'Permanent', 'Sudden'], 2, 'Ephemeral means short-lived; permanent is lasting.', 4),
    q('va-gen-11', 'Grammar', 'easy', 'Fill in the blank: Neither the manager nor the interns ___ present.', ['is', 'were', 'was', 'has'], 1, 'With "neither...nor", the verb agrees with the nearer subject ("interns").', 0),
    q('va-gen-12', 'Grammar', 'easy', 'Choose the correct sentence:', ['She don’t like coffee.', 'She doesn’t likes coffee.', 'She doesn’t like coffee.', 'She not like coffee.'], 2, 'Third-person singular uses "doesn’t" + base verb "like".', 1),
    q('va-gen-13', 'Grammar', 'easy', 'Fill in the blank: The team ___ working on the release since Monday.', ['is', 'has been', 'are', 'have'], 1, 'Ongoing action starting in the past with "since" takes "has been".', 2),
    q('va-gen-14', 'Grammar', 'medium', 'Fill in the blank: He is good ___ solving complex graph problems.', ['in', 'on', 'at', 'with'], 2, 'Correct idiom: "good at" doing something.', 3),
    q('va-gen-15', 'Grammar', 'medium', 'Choose the grammatically correct sentence:', ['Each of the boys have a book.', 'Each of the boys has a book.', 'Each of the boy has a book.', 'Each of the boys are having a book.'], 1, '"Each" is singular and requires "has".', 4),
    q('va-gen-16', 'Grammar', 'medium', 'Fill in the blank: I prefer reading ___ watching television.', ['than', 'over', 'to', 'from'], 2, 'Standard idiom: "prefer X to Y".', 0),
    q('va-gen-17', 'Grammar', 'hard', 'Identify the correct conditional: If I ___ harder, I would have passed.', ['studied', 'had studied', 'study', 'would study'], 1, 'Third conditional uses "If + past perfect".', 1),
    q('va-gen-18', 'Sentence Completion', 'easy', 'The instructions were so ___ that every new hire finished setup in five minutes.', ['confusing', 'clear', 'lengthy', 'vague'], 1, 'Clear instructions explain the fast completion.', 2),
    q('va-gen-19', 'Sentence Completion', 'easy', 'Despite the heavy rain, the match continued without ___.', ['players', 'interruption', 'referee', 'crowd'], 1, '"Despite" signals continuation without interruption.', 3),
    q('va-gen-20', 'Sentence Completion', 'medium', 'Good documentation reduces onboarding time and ___ avoidable bugs.', ['encourages', 'prevents', 'ignores', 'delays'], 1, 'Clear docs help prevent mistakes.', 4),
    q('va-gen-21', 'Sentence Completion', 'medium', 'Because the deadline was tight, the team prioritized ___ features first.', ['optional', 'essential', 'deprecated', 'cosmetic'], 1, 'Tight schedules require shipping essential features first.', 0),
    q('va-gen-22', 'Sentence Completion', 'hard', 'His argument was logically sound; ___, it lacked empirical evidence.', ['moreover', 'however', 'therefore', 'likewise'], 1, '"However" marks the contrast between logic and missing evidence.', 1),
    q('va-gen-23', 'Idioms & Phrases', 'easy', 'What does "break the ice" mean?', ['End a friendship', 'Start a friendly conversation', 'Cause damage', 'Leave early'], 1, 'It means easing tension to begin talking.', 2),
    q('va-gen-24', 'Idioms & Phrases', 'medium', 'What does "once in a blue moon" mean?', ['Every month', 'Very rarely', 'At midnight', 'Always'], 1, 'It refers to an event happening very rarely.', 3),
    q('va-gen-25', 'Idioms & Phrases', 'medium', 'What does "cut corners" mean?', ['Take a shorter route safely', 'Do something cheaply/carelessly to save time', 'Improve precision', 'Design neatly'], 1, 'Cutting corners sacrifices quality for speed or cost.', 4),
    q('va-gen-26', 'Idioms & Phrases', 'hard', 'What does "hit the nail on the head" mean?', ['Make a mistake', 'Identify the exact truth or cause', 'Work manually', 'Finish late'], 1, 'It means describing the exact point accurately.', 0),
    q('va-gen-27', 'Spelling & Vocabulary', 'easy', 'Choose the correctly spelled word:', ['Accomodate', 'Accommodate', 'Acommodate', 'Accomodatte'], 1, '"Accommodate" has double "c" and double "m".', 1),
    q('va-gen-28', 'Spelling & Vocabulary', 'medium', 'Choose the correctly spelled word:', ['Recieve', 'Receive', 'Receeve', 'Recive'], 1, 'Follows "i before e except after c": receive.', 2),
    q('va-gen-29', 'Reading Logic', 'medium', 'Statement: "Regular code reviews catch defects earlier." Which inference is best supported?', ['Testing is unnecessary', 'Reviews reduce late-stage bug risk', 'Only seniors should write code', 'Reviews always slow delivery'], 1, 'Catching defects earlier lowers late-stage risk.', 3),
    q('va-gen-30', 'Reading Logic', 'hard', 'Statement: "Automation speeds regression checks but cannot replace exploratory testing." Best summary:', ['Stop using automation', 'Exploratory testing is obsolete', 'Both automation and human exploration add distinct value', 'Manual tests are always faster'], 2, 'The statement balances complementary roles.', 4),
];

module.exports = VERBAL_QUESTIONS;
