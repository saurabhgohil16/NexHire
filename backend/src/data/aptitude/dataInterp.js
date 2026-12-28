const TAGS = [
    ['TCS NQT Pattern', 'Infosys Pattern'],
    ['Infosys Pattern', 'Wipro Pattern'],
    ['Wipro Pattern', 'Cognizant Pattern'],
    ['Cognizant Pattern', 'Capgemini Pattern'],
    ['Capgemini Pattern', 'HCL Pattern'],
];

const q = (key, topic, difficulty, prompt, options, correctIndex, explanation, idx = 0) => ({
    key,
    category: 'Data Interpretation',
    topic,
    difficulty,
    prompt,
    options,
    correctIndex,
    explanation,
    companyTags: TAGS[idx % TAGS.length],
});

// 30 verified Data Interpretation MCQs
const DI_QUESTIONS = [
    q('di-gen-1', 'Pie Charts', 'easy', 'A pie chart allocates 25% to R&D out of a ₹4,00,000 budget. How much goes to R&D?', ['₹80,000', '₹1,00,000', '₹1,20,000', '₹90,000'], 1, '25% of ₹4,00,000 = ₹1,00,000.', 0),
    q('di-gen-2', 'Pie Charts', 'easy', 'What central angle in a pie chart represents 20% of the total?', ['36°', '60°', '72°', '90°'], 2, '0.20 × 360° = 72°.', 1),
    q('di-gen-3', 'Pie Charts', 'medium', 'If a sector measures 108°, what percentage of the total does it represent?', ['25%', '30%', '35%', '40%'], 1, '108 / 360 × 100 = 30%.', 2),
    q('di-gen-4', 'Pie Charts', 'medium', 'Total students = 600. CS = 40%, IT = 25%, ECE = 35%. How many more CS than IT students?', ['60', '75', '90', '120'], 2, '(40% − 25%) of 600 = 15% of 600 = 90.', 3),
    q('di-gen-5', 'Pie Charts', 'hard', 'Expenses: Rent 30%, Food 25%, Travel 15%, Savings rest. If income is ₹80,000, what are monthly savings?', ['₹20,000', '₹22,000', '₹24,000', '₹26,000'], 2, 'Savings = 30% of ₹80,000 = ₹24,000.', 4),
    q('di-gen-6', 'Bar Graphs', 'easy', 'Bar heights for Q1–Q4 sales (in lakhs): 10, 15, 20, 25. What is total annual sales?', ['60 lakhs', '65 lakhs', '70 lakhs', '75 lakhs'], 2, '10 + 15 + 20 + 25 = 70 lakhs.', 0),
    q('di-gen-7', 'Bar Graphs', 'easy', 'Units produced: Mon=40, Tue=50, Wed=60. What is the daily average?', ['45', '50', '55', '48'], 1, '(40+50+60)/3 = 50.', 1),
    q('di-gen-8', 'Bar Graphs', 'medium', 'Revenue rose from ₹80 Cr to ₹100 Cr. What is the percentage growth?', ['20%', '22%', '25%', '30%'], 2, '(100−80)/80 × 100 = 25%.', 2),
    q('di-gen-9', 'Bar Graphs', 'medium', 'Exports dropped from 250 units to 200 units. What is the percentage decrease?', ['15%', '20%', '25%', '30%'], 1, '(250−200)/250 × 100 = 20%.', 3),
    q('di-gen-10', 'Bar Graphs', 'hard', 'Profit in 2023 was ₹40L, growing 25% in 2024 and 20% in 2025. Find 2025 profit.', ['₹56L', '₹58L', '₹60L', '₹62L'], 2, '40 × 1.25 × 1.20 = ₹60L.', 4),
    q('di-gen-11', 'Tables', 'easy', 'Table: Store A sold 120 items, Store B sold 180 items. What fraction did Store B sell?', ['2/5', '3/5', '1/2', '3/4'], 1, '180/(120+180) = 180/300 = 3/5.', 0),
    q('di-gen-12', 'Tables', 'easy', 'Table: Boys=60, Girls=40. What percent of total students are girls?', ['35%', '40%', '45%', '50%'], 1, '40/100 × 100 = 40%.', 1),
    q('di-gen-13', 'Tables', 'medium', 'Dept X: 80 hired, 60 retained. Dept Y: 120 hired, 90 retained. Combined retention rate?', ['70%', '72%', '75%', '78%'], 2, '(60+90)/(80+120) = 150/200 = 75%.', 2),
    q('di-gen-14', 'Tables', 'medium', 'Exam scores: A=70, B=80, C=90, D=60. By how many points does C exceed the average?', ['10', '15', '20', '25'], 1, 'Average = 75; 90 − 75 = 15.', 3),
    q('di-gen-15', 'Tables', 'hard', 'Product X costs ₹200 and sells at ₹260 (10 units). Total profit earned?', ['₹400', '₹500', '₹600', '₹700'], 2, '10 × (260 − 200) = ₹600.', 4),
    q('di-gen-16', 'Line Graphs', 'easy', 'Active users: Week 1=1000, Week 2=1200, Week 3=1400. If linear, Week 4?', ['1500', '1600', '1700', '1800'], 1, 'Increases by +200 each week ⇒ 1600.', 0),
    q('di-gen-17', 'Line Graphs', 'medium', 'Latency dropped from 200 ms to 150 ms. Percentage improvement?', ['20%', '25%', '30%', '33%'], 1, '(200−150)/200 × 100 = 25%.', 1),
    q('di-gen-18', 'Line Graphs', 'medium', 'Orders: Jan=40, Feb=60, Mar=80, Apr=100. Ratio of Jan+Feb to Mar+Apr:', ['5:9', '4:9', '1:2', '2:3'], 0, '100 : 180 = 5 : 9.', 2),
    q('di-gen-19', 'Line Graphs', 'hard', 'Website visits: 2022=50k, 2023=75k, 2024=100k. Overall growth from 2022 to 2024:', ['50%', '75%', '100%', '125%'], 2, '(100−50)/50 × 100 = 100%.', 3),
    q('di-gen-20', 'Averages & Charts', 'easy', 'Marks in 4 tests: 75, 85, 90, 70. Mean score?', ['78', '80', '82', '84'], 1, '320 / 4 = 80.', 4),
    q('di-gen-21', 'Averages & Charts', 'easy', 'Daily signups for 5 days average 30. Total signups?', ['120', '140', '150', '160'], 2, '30 × 5 = 150.', 0),
    q('di-gen-22', 'Averages & Charts', 'medium', 'Class A (20 students) avg = 70. Class B (30 students) avg = 80. Combined average?', ['74', '75', '76', '77'], 2, '(1400+2400)/50 = 3800/50 = 76.', 1),
    q('di-gen-23', 'Averages & Charts', 'medium', 'If median of sorted [10, 20, X, 40, 50] is 32, what is X?', ['30', '32', '34', '36'], 1, 'The middle element of 5 sorted numbers is X = 32.', 2),
    q('di-gen-24', 'Averages & Charts', 'hard', 'Server errors: 12, 18, 15, 21, 14. What is the difference between mean and minimum?', ['2', '3', '4', '5'], 2, 'Mean = 80/5 = 16; 16 − 12 = 4.', 3),
    q('di-gen-25', 'Percentage Comparisons', 'easy', '60 out of 150 applicants passed Round 1. Pass percentage?', ['35%', '40%', '45%', '50%'], 1, '60/150 × 100 = 40%.', 4),
    q('di-gen-26', 'Percentage Comparisons', 'medium', 'Team A completed 45/50 tasks; Team B completed 36/45 tasks. Higher completion rate?', ['Team A (90%)', 'Team B (80%)', 'Both equal', 'Cannot compare'], 0, 'A = 90%, B = 80%.', 0),
    q('di-gen-27', 'Percentage Comparisons', 'medium', 'If 240 is 80% of a target quota, what is the full quota?', ['280', '300', '320', '360'], 1, '240 / 0.80 = 300.', 1),
    q('di-gen-28', 'Ratios in Charts', 'easy', 'A chart shows Male:Female = 3:2 out of 250 employees. Number of females?', ['90', '100', '110', '120'], 1, '2/5 × 250 = 100.', 2),
    q('di-gen-29', 'Ratios in Charts', 'medium', 'Two teams share ₹1,50,000 bonus in ratio 7:3. Difference between their shares?', ['₹45,000', '₹50,000', '₹60,000', '₹70,000'], 2, '(7−3)/10 × 150000 = ₹60,000.', 3),
    q('di-gen-30', 'Ratios in Charts', 'hard', 'Coffee:Tea:Juice = 5:3:2 in a survey of 400 people. How many chose Coffee or Juice?', ['240', '260', '280', '300'], 2, '(5+2)/10 × 400 = 280.', 4),
];

module.exports = DI_QUESTIONS;
