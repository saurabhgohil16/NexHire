const TAGS = [
    ['TCS NQT Pattern', 'Infosys Pattern'],
    ['Infosys Pattern', 'Wipro Pattern'],
    ['Wipro Pattern', 'Cognizant Pattern'],
    ['Cognizant Pattern', 'Capgemini Pattern'],
    ['Capgemini Pattern', 'HCL Pattern'],
];

const q = (key, topic, difficulty, prompt, options, correctIndex, explanation, idx = 0) => ({
    key,
    category: 'Logical Reasoning',
    topic,
    difficulty,
    prompt,
    options,
    correctIndex,
    explanation,
    companyTags: TAGS[idx % TAGS.length],
});

// 30 verified Logical Reasoning MCQs
const LOGICAL_QUESTIONS = [
    q('lr-gen-1', 'Number Series', 'easy', 'Next number: 2, 6, 12, 20, 30, ?', ['38', '40', '42', '44'], 2, 'Differences are +4, +6, +8, +10, +12 ⇒ 42.', 0),
    q('lr-gen-2', 'Number Series', 'easy', 'Next number: 5, 10, 20, 40, ?', ['60', '70', '80', '90'], 2, 'Each term doubles: 40 × 2 = 80.', 1),
    q('lr-gen-3', 'Number Series', 'easy', 'Next number: 1, 4, 9, 16, 25, ?', ['32', '34', '36', '49'], 2, 'Consecutive perfect squares: 6² = 36.', 2),
    q('lr-gen-4', 'Number Series', 'medium', 'Find the missing term: 4, 9, 19, 39, ?', ['69', '75', '79', '81'], 2, 'Each term = previous × 2 + 1: 39×2+1 = 79.', 3),
    q('lr-gen-5', 'Number Series', 'medium', 'Next term: 1, 1, 2, 3, 5, 8, 13, ?', ['18', '19', '20', '21'], 3, 'Fibonacci sum: 8 + 13 = 21.', 4),
    q('lr-gen-6', 'Number Series', 'hard', 'Next term: 2, 3, 5, 9, 17, 33, ?', ['55', '61', '65', '67'], 2, 'Differences double: +1, +2, +4, +8, +16, +32 ⇒ 65.', 0),
    q('lr-gen-7', 'Coding-Decoding', 'easy', 'If CAT = 24 (C=3, A=1, T=20), then DOG = ?', ['24', '26', '28', '30'], 1, 'D(4) + O(15) + G(7) = 26.', 1),
    q('lr-gen-8', 'Coding-Decoding', 'easy', 'Shift each letter of "JAVA" forward by 1: ', ['KBWB', 'KBWA', 'JCWB', 'IBWB'], 0, 'J→K, A→B, V→W, A→B gives KBWB.', 2),
    q('lr-gen-9', 'Coding-Decoding', 'medium', 'If "APPLE" is reversed to "ELPPA", what is "LOGIC" reversed?', ['CIGOL', 'CLOGI', 'GICOL', 'CIGLO'], 0, 'Direct character reversal gives CIGOL.', 3),
    q('lr-gen-10', 'Coding-Decoding', 'medium', 'In a code, A=1, B=2, ..., Z=26. What is the sum of letters in "DATA"?', ['24', '26', '28', '30'], 1, 'D(4)+A(1)+T(20)+A(1) = 26.', 4),
    q('lr-gen-11', 'Coding-Decoding', 'hard', 'If each consonant shifts +1 and each vowel stays fixed, "BYTE" becomes:', ['CZUE', 'CZUF', 'CZTE', 'CYUE'], 0, 'B→C, Y→Z, T→U, E→E gives CZUE.', 0),
    q('lr-gen-12', 'Directions', 'easy', 'Facing North, you turn right twice. Which direction are you facing?', ['North', 'East', 'South', 'West'], 2, 'Two 90° right turns equal 180°, facing South.', 1),
    q('lr-gen-13', 'Directions', 'easy', 'A person walks 3 km East and 4 km North. Shortest distance from start:', ['5 km', '6 km', '7 km', '4.5 km'], 0, '√(3² + 4²) = 5 km.', 2),
    q('lr-gen-14', 'Directions', 'medium', 'Meera walks 10 m South, turns left and walks 5 m, turns left and walks 10 m. Where is she from start?', ['5 m East', '5 m West', '10 m East', '10 m North'], 0, 'South/North cancel; left of South is East by 5 m.', 3),
    q('lr-gen-15', 'Directions', 'medium', 'If South-East becomes North, what does North-East become?', ['West', 'South', 'South-West', 'East'], 0, 'Rotating 135° counter-clockwise maps NE to West.', 4),
    q('lr-gen-16', 'Blood Relations', 'easy', 'Your mother’s brother is your:', ['Grandfather', 'Uncle', 'Cousin', 'Brother'], 1, 'A mother’s brother is your maternal uncle.', 0),
    q('lr-gen-17', 'Blood Relations', 'medium', 'A is B’s sister. C is B’s mother. D is C’s father. How is A related to D?', ['Granddaughter', 'Daughter', 'Sister', 'Niece'], 0, 'C is A’s mother; D is C’s father, so A is D’s granddaughter.', 1),
    q('lr-gen-18', 'Blood Relations', 'medium', 'Pointing to a man, Priya said "He is the only son of my father’s father." Who is he?', ['Brother', 'Father', 'Uncle', 'Cousin'], 1, 'Only son of Priya’s paternal grandfather is her father.', 2),
    q('lr-gen-19', 'Odd One Out', 'easy', 'Choose the odd one out: 2, 3, 5, 7, 9, 11', ['2', '5', '9', '11'], 2, '9 is composite; all others are prime.', 3),
    q('lr-gen-20', 'Odd One Out', 'easy', 'Choose the odd one out: Circle, Triangle, Square, Cube', ['Circle', 'Triangle', 'Square', 'Cube'], 3, 'Cube is 3D; the others are 2D shapes.', 4),
    q('lr-gen-21', 'Odd One Out', 'medium', 'Choose the odd one out: 16, 25, 36, 48, 64', ['16', '25', '48', '64'], 2, '48 is not a perfect square.', 0),
    q('lr-gen-22', 'Syllogisms', 'medium', 'All pens are books. All books are papers. Conclusion: All pens are papers.', ['True', 'False', 'Uncertain', 'Cannot say'], 0, 'Transitivity: pens ⊂ books ⊂ papers.', 1),
    q('lr-gen-23', 'Syllogisms', 'medium', 'No dog is a cat. All cats are pets. Which MUST be true?', ['No dog is a pet', 'Some pets are cats', 'All pets are cats', 'All dogs are pets'], 1, 'If all cats are pets (non-empty), some pets are cats.', 2),
    q('lr-gen-24', 'Syllogisms', 'hard', 'Some doctors are engineers. All engineers are coders. Which follows?', ['All doctors are coders', 'Some doctors are coders', 'No doctor is a coder', 'All coders are doctors'], 1, 'The doctors who are engineers must also be coders.', 3),
    q('lr-gen-25', 'Ranking & Order', 'easy', 'Rahul ranks 7th from the top and 14th from the bottom. How many students are in the class?', ['19', '20', '21', '22'], 1, '7 + 14 − 1 = 20 students.', 4),
    q('lr-gen-26', 'Ranking & Order', 'medium', 'In a row of 30 students, Aman is 12th from the left. What is his position from the right?', ['17th', '18th', '19th', '20th'], 2, '30 − 12 + 1 = 19th.', 0),
    q('lr-gen-27', 'Clocks & Calendars', 'medium', 'What is the angle between clock hands at 3:00?', ['60°', '75°', '90°', '120°'], 2, 'Hour at 3, minute at 12 ⇒ 90°.', 1),
    q('lr-gen-28', 'Clocks & Calendars', 'medium', 'If today is Monday, what day will it be after 10 days?', ['Wednesday', 'Thursday', 'Friday', 'Saturday'], 1, '10 mod 7 = 3; Monday + 3 days = Thursday.', 2),
    q('lr-gen-29', 'Analogies', 'easy', 'Book : Reading :: Fork : ?', ['Drawing', 'Writing', 'Eating', 'Running'], 2, 'A book is used for reading; a fork is used for eating.', 3),
    q('lr-gen-30', 'Analogies', 'hard', 'Compiler : Source Code :: Translator : ?', ['Language', 'Hardware', 'Memory', 'Network'], 0, 'A compiler converts source code; a translator converts language.', 4),
];

module.exports = LOGICAL_QUESTIONS;
