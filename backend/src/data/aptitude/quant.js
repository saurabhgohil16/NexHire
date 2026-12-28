const TAGS = [
    ['TCS NQT Pattern', 'Infosys Pattern'],
    ['Infosys Pattern', 'Wipro Pattern'],
    ['Wipro Pattern', 'Cognizant Pattern'],
    ['Cognizant Pattern', 'Capgemini Pattern'],
    ['Capgemini Pattern', 'HCL Pattern'],
];

const q = (key, topic, difficulty, prompt, options, correctIndex, explanation, idx = 0) => ({
    key,
    category: 'Quantitative Aptitude',
    topic,
    difficulty,
    prompt,
    options,
    correctIndex,
    explanation,
    companyTags: TAGS[idx % TAGS.length],
});

// 30 mathematically verified Quantitative Aptitude MCQs
const QUANT_QUESTIONS = [
    q('qa-gen-1', 'Percentages', 'easy', 'What is 18% of 450?', ['72', '81', '85', '90'], 1, '0.18 × 450 = 81.', 0),
    q('qa-gen-2', 'Percentages', 'easy', 'If a salary of ₹25,000 increases by 12%, what is the new salary?', ['₹27,500', '₹28,000', '₹28,200', '₹29,000'], 1, '25,000 × 1.12 = ₹28,000.', 1),
    q('qa-gen-3', 'Percentages', 'medium', 'A number is increased by 20% and then decreased by 20%. What is the net change?', ['0%', '4% increase', '4% decrease', '2% decrease'], 2, '1.20 × 0.80 = 0.96, which is a 4% decrease.', 2),
    q('qa-gen-4', 'Percentages', 'medium', 'If 30% of X equals 45% of 200, what is X?', ['250', '280', '300', '320'], 2, '0.30X = 90 ⇒ X = 300.', 3),
    q('qa-gen-5', 'Profit & Loss', 'easy', 'A book bought for ₹400 is sold for ₹500. What is the profit percentage?', ['20%', '22.5%', '25%', '30%'], 2, '(500 − 400)/400 × 100 = 25%.', 4),
    q('qa-gen-6', 'Profit & Loss', 'easy', 'An item sold for ₹720 suffers a 10% loss. What was its cost price?', ['₹780', '₹792', '₹800', '₹820'], 2, 'CP = 720 / 0.90 = ₹800.', 0),
    q('qa-gen-7', 'Profit & Loss', 'medium', 'Two successive discounts of 20% and 10% equal a single discount of:', ['28%', '30%', '26%', '32%'], 0, '1 − (0.80 × 0.90) = 0.28 = 28%.', 1),
    q('qa-gen-8', 'Profit & Loss', 'hard', 'If the cost price of 15 pens equals the selling price of 12 pens, what is the profit percent?', ['20%', '25%', '30%', '18%'], 1, 'SP/CP = 15/12 = 1.25 ⇒ 25% profit.', 2),
    q('qa-gen-9', 'Time & Work', 'easy', 'A completes a job in 10 days. How much of the job is done in 4 days?', ['2/5', '1/2', '3/5', '1/4'], 0, '4/10 = 2/5 of the work.', 3),
    q('qa-gen-10', 'Time & Work', 'medium', 'A takes 15 days and B takes 30 days to finish a project. Working together, how many days do they need?', ['8 days', '9 days', '10 days', '12 days'], 2, 'Rate = 1/15 + 1/30 = 3/30 = 1/10 ⇒ 10 days.', 4),
    q('qa-gen-11', 'Time & Work', 'medium', '12 workers build a wall in 8 days. How many days will 16 workers take at the same rate?', ['5 days', '6 days', '7 days', '9 days'], 1, '12 × 8 / 16 = 6 days.', 0),
    q('qa-gen-12', 'Time & Work', 'hard', 'Pipe A fills a tank in 6 hours and Pipe B empties it in 12 hours. Opened together, when is the tank full?', ['8 hours', '10 hours', '12 hours', '14 hours'], 2, 'Net rate = 1/6 − 1/12 = 1/12 per hour ⇒ 12 hours.', 1),
    q('qa-gen-13', 'Time, Speed & Distance', 'easy', 'A car covers 240 km in 4 hours. What is its average speed?', ['55 km/h', '60 km/h', '65 km/h', '70 km/h'], 1, 'Speed = 240 / 4 = 60 km/h.', 2),
    q('qa-gen-14', 'Time, Speed & Distance', 'easy', 'Convert 90 km/h into m/s.', ['20 m/s', '22 m/s', '25 m/s', '30 m/s'], 2, '90 × 5/18 = 25 m/s.', 3),
    q('qa-gen-15', 'Time, Speed & Distance', 'medium', 'A cyclist travels equal distances at 20 km/h and 30 km/h. What is the average speed?', ['24 km/h', '25 km/h', '26 km/h', '22 km/h'], 0, '2×20×30 / (20+30) = 1200/50 = 24 km/h.', 4),
    q('qa-gen-16', 'Time, Speed & Distance', 'hard', 'A 200 m train crosses a 300 m bridge in 25 seconds. Find the train’s speed in km/h.', ['60 km/h', '68 km/h', '72 km/h', '75 km/h'], 2, 'Speed = 500/25 = 20 m/s = 72 km/h.', 0),
    q('qa-gen-17', 'Simple & Compound Interest', 'easy', 'Find the simple interest on ₹5,000 at 8% p.a. for 3 years.', ['₹1,000', '₹1,100', '₹1,200', '₹1,400'], 2, 'SI = (5000 × 8 × 3)/100 = ₹1,200.', 1),
    q('qa-gen-18', 'Simple & Compound Interest', 'medium', 'Find the compound interest on ₹10,000 at 10% p.a. compounded annually for 2 years.', ['₹2,000', '₹2,100', '₹2,200', '₹1,900'], 1, 'Amount = 10000 × 1.21 = 12100 ⇒ CI = ₹2,100.', 2),
    q('qa-gen-19', 'Simple & Compound Interest', 'hard', 'The difference between CI and SI on ₹4,000 at 5% p.a. for 2 years is:', ['₹5', '₹10', '₹15', '₹20'], 1, 'P × (R/100)^2 = 4000 × 0.0025 = ₹10.', 3),
    q('qa-gen-20', 'Ratio & Proportion', 'easy', 'Divide ₹900 in the ratio 2:3. What is the larger share?', ['₹360', '₹480', '₹540', '₹600'], 2, '3/5 × 900 = ₹540.', 4),
    q('qa-gen-21', 'Ratio & Proportion', 'medium', 'If A:B = 2:3 and B:C = 4:5, what is A:B:C?', ['8:12:15', '2:3:5', '4:6:10', '6:9:15'], 0, 'Scale A:B by 4 (8:12) and B:C by 3 (12:15) ⇒ 8:12:15.', 0),
    q('qa-gen-22', 'Averages', 'easy', 'What is the average of 12, 18, 24, 30, and 36?', ['22', '24', '26', '28'], 1, 'Arithmetic progression centered at 24.', 1),
    q('qa-gen-23', 'Averages', 'medium', 'The average of 5 numbers is 20. When a 6th number is added, the average becomes 22. What is the 6th number?', ['28', '30', '32', '34'], 2, '6×22 − 5×20 = 132 − 100 = 32.', 2),
    q('qa-gen-24', 'Probability', 'easy', 'A fair coin is tossed twice. What is the probability of getting at least one head?', ['1/4', '1/2', '3/4', '2/3'], 2, '1 − P(TT) = 1 − 1/4 = 3/4.', 3),
    q('qa-gen-25', 'Probability', 'medium', 'A bag has 4 red and 6 blue balls. One ball is drawn randomly. Probability it is red:', ['2/5', '3/5', '1/2', '4/6'], 0, '4/(4+6) = 4/10 = 2/5.', 4),
    q('qa-gen-26', 'Permutations & Combinations', 'easy', 'In how many ways can 4 distinct books be arranged on a shelf?', ['12', '16', '24', '36'], 2, '4! = 24 arrangements.', 0),
    q('qa-gen-27', 'Permutations & Combinations', 'medium', 'How many committees of 2 can be chosen from 6 students?', ['12', '15', '20', '30'], 1, 'C(6,2) = (6×5)/2 = 15.', 1),
    q('qa-gen-28', 'Number System', 'easy', 'What is the HCF of 36 and 48?', ['6', '8', '12', '16'], 2, 'Greatest common divisor of 36 and 48 is 12.', 2),
    q('qa-gen-29', 'Number System', 'medium', 'What is the LCM of 12, 15, and 20?', ['45', '60', '90', '120'], 1, 'LCM(12,15,20) = 60.', 3),
    q('qa-gen-30', 'Number System', 'hard', 'What is the unit digit of 7^23?', ['1', '3', '7', '9'], 1, 'Cycle of 7 is 7,9,3,1. 23 mod 4 = 3 ⇒ unit digit 3.', 4),
];

module.exports = QUANT_QUESTIONS;
