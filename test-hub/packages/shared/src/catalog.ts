// Seed catalogue. MCQs below are original demonstration questions (contentOrigin:'demonstration',
// verificationStatus:'unverified') so the engine can be exercised before an admin imports a verified bank.
// No past papers are seeded: historical papers must be uploaded by an admin with source/permission.
export const AUTHORITIES = [
  ['PPSC', 'Punjab Public Service Commission', 'Provincial recruitment for Punjab government posts.'],
  ['FPSC', 'Federal Public Service Commission', 'Federal recruitment including CSS and federal ministries.'],
  ['NTS', 'National Testing Service', 'Testing for admissions and recruitment across Pakistan.'],
  ['OTS', 'Open Testing Service', 'Recruitment testing for public and private organisations.'],
  ['PTS', 'Pakistan Testing Service', 'Recruitment and admission testing services.'],
  ['ETEA', 'Educational Testing and Evaluation Agency', 'Khyber Pakhtunkhwa testing agency.'],
  ['CTS', 'Candidates Testing Services', 'Recruitment testing services in Pakistan.'],
  ['SPSC', 'Sindh Public Service Commission', 'Provincial recruitment for Sindh government posts.'],
  ['KPPSC', 'Khyber Pakhtunkhwa Public Service Commission', 'Provincial recruitment for Khyber Pakhtunkhwa government posts.'],
  ['BPSC', 'Balochistan Public Service Commission', 'Provincial recruitment for Balochistan government posts.'],
  ['AJKPSC', 'Azad Jammu and Kashmir Public Service Commission', 'Recruitment for Azad Jammu and Kashmir government posts.'],
].map(([shortName, name, description]) => ({ id: `auth-${shortName.toLowerCase()}`, slug: shortName.toLowerCase(), shortName, name, description, status: 'published' }));

export const DEPARTMENTS = [
  'Punjab Police', 'NCCIA', 'FIA', 'FBR', 'NADRA', 'ASF', 'Rescue 1122', 'Education Department',
  'Health Department', 'Excise and Taxation', 'Pakistan Railways', 'WAPDA', 'Local Government', 'Agriculture Department',
  'Motorway Police', 'Anti Narcotics Force', 'Sindh Police', 'Khyber Pakhtunkhwa Police',
].map(name => ({ id: `dept-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, description: `Preparation resources, syllabus guidance and practice for ${name} recruitment. Always confirm eligibility and syllabus from the official advertisement.`, status: 'published' }));

const S = (name: string, topics: string[], description: string) => ({ id: `sub-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, description, topics, status: 'published' });
export const SUBJECTS = [
  S('General Knowledge', ['World General Knowledge', 'Pakistan General Knowledge', 'Geography', 'Capitals', 'International Organizations', 'Important Personalities', 'History', 'Countries and Currencies'], 'World and Pakistan general knowledge, geography, capitals, organisations and history for competitive exams.'),
  S('Pakistan Studies', ['Pakistan Movement', 'Historical Events', 'Constitution', 'Political History', 'Geography', 'Important Personalities'], 'Pakistan Movement, constitution, political history and geography.'),
  S('Current Affairs', ['Daily Current Affairs', 'Weekly Current Affairs', 'Monthly Current Affairs', 'Pakistan Affairs', 'International Affairs', 'Economy', 'International Relations'], 'Pakistan and international current affairs. Admin-published, source-referenced updates only.'),
  S('Islamic Studies', ['Quran', 'Hadith', 'Islamic History', 'Basic Islamic Knowledge', 'Important Islamic Events'], 'Quran, Hadith, Islamic history and basic Islamic knowledge.'),
  S('English', ['Grammar', 'Vocabulary', 'Synonyms', 'Antonyms', 'Idioms', 'Prepositions', 'Sentence Correction', 'Comprehension', 'Active and Passive Voice', 'Direct and Indirect Speech'], 'Grammar, vocabulary, synonyms, antonyms, idioms and sentence correction.'),
  S('Mathematics', ['Percentage', 'Average', 'Ratio', 'Profit and Loss', 'Time and Work', 'Speed and Distance', 'Algebra', 'Fractions', 'Number System', 'Basic Statistics'], 'Percentage, average, ratio, algebra and everyday quantitative reasoning.'),
  S('Analytical Reasoning', ['Logical Reasoning', 'Coding-Decoding', 'Number Series', 'Letter Series', 'Puzzles', 'Analogies', 'Directions', 'Blood Relations', 'Statement and Conclusion'], 'Logical reasoning, series, coding-decoding, analogies and puzzles.'),
  S('Computer Science', ['Programming Fundamentals', 'OOP', 'Data Structures', 'Algorithms', 'DBMS', 'Operating Systems', 'Computer Networks', 'Software Engineering', 'Web Development', 'Computer Architecture'], 'Programming, data structures, DBMS, operating systems, networks and software engineering.'),
  S('Information Technology', ['Computer Hardware', 'Software', 'Networking', 'Cybersecurity', 'MS Office', 'Internet', 'Cloud Computing', 'Artificial Intelligence', 'Databases', 'Information Systems'], 'Hardware, software, networking, cybersecurity, MS Office and cloud computing.'),
  S('Everyday Science', ['Physics', 'Chemistry', 'Biology', 'Environment', 'Scientific Discoveries'], 'Physics, chemistry, biology and environment in everyday life.'),
  S('Urdu', ['Urdu Grammar', 'Urdu Literature', 'Poets and Writers', 'Idioms and Proverbs', 'Comprehension'], 'Urdu grammar, literature, poets and writers, idioms and comprehension.'),
];

type Dist = [string, number][];
const J = (title: string, authority: string, department: string, distribution: Dist, pattern = '100 MCQs, 90 minutes (confirm from official advertisement)') => ({
  id: `job-${(department + '-' + title).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
  slug: (department + '-' + title).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  title, authoritySlug: authority.toLowerCase(), departmentSlug: department.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  overview: `Prepare for ${title} in ${department} (${authority}): syllabus-based subject distribution, topic-wise MCQs, mock tests and a guess-paper generator. Eligibility, age limits and the official syllabus must be verified from the latest official advertisement before applying.`,
  eligibility: 'Verify from the official advertisement (education, age, domicile and experience vary by post and year).',
  examPattern: pattern,
  syllabus: distribution.map(([subject, percentage]) => ({ subject, percentage })),
  status: 'published',
});
const GENERAL: Dist = [['English', 20], ['General Knowledge', 20], ['Pakistan Studies', 15], ['Islamic Studies', 10], ['Mathematics', 15], ['Analytical Reasoning', 10], ['Information Technology', 10]];
const TECH: Dist = [['Computer Science', 35], ['Information Technology', 20], ['English', 15], ['Analytical Reasoning', 15], ['General Knowledge', 15]];
export const JOBS = [
  J('Sub Inspector', 'PPSC', 'Punjab Police', GENERAL), J('Constable', 'Punjab Police', 'Punjab Police', GENERAL),
  J('Inspector', 'FPSC', 'NCCIA', TECH), J('Assistant Director', 'FPSC', 'NCCIA', TECH),
  J('Inspector', 'FPSC', 'FIA', GENERAL), J('Assistant Director', 'FPSC', 'FIA', GENERAL),
  J('Inspector', 'FPSC', 'FBR', [['English', 20], ['Mathematics', 25], ['General Knowledge', 20], ['Pakistan Studies', 15], ['Analytical Reasoning', 20]]),
  J('Junior Clerk', 'PPSC', 'Education Department', GENERAL), J('Senior Clerk', 'PPSC', 'Health Department', GENERAL),
  J('Computer Operator', 'PPSC', 'NADRA', TECH), J('Data Entry Operator', 'NTS', 'NADRA', TECH),
  J('Assistant', 'PPSC', 'Excise and Taxation', GENERAL), J('Lecturer', 'PPSC', 'Education Department', [['English', 20], ['General Knowledge', 20], ['Pakistan Studies', 20], ['Islamic Studies', 15], ['Analytical Reasoning', 15], ['Everyday Science', 10]]),
  J('Assistant Sub Inspector', 'PPSC', 'ASF', GENERAL), J('Rescue Officer', 'NTS', 'Rescue 1122', [['Everyday Science', 25], ['English', 20], ['General Knowledge', 20], ['Mathematics', 20], ['Analytical Reasoning', 15]]),
  J('Computer Operator', 'OTS', 'Pakistan Railways', TECH), J('Junior Clerk', 'ETEA', 'Local Government', GENERAL),
  J('Assistant Director', 'FPSC', 'Agriculture Department', GENERAL),
  J('Patrol Officer', 'FPSC', 'Motorway Police', GENERAL),
  J('Sub Inspector', 'FPSC', 'Anti Narcotics Force', GENERAL),
  J('Assistant Sub Inspector', 'SPSC', 'Sindh Police', GENERAL),
  J('Assistant Sub Inspector', 'KPPSC', 'Khyber Pakhtunkhwa Police', GENERAL),
  J('Lecturer', 'KPPSC', 'Education Department', [['English', 20], ['General Knowledge', 20], ['Pakistan Studies', 20], ['Islamic Studies', 15], ['Analytical Reasoning', 15], ['Everyday Science', 10]]),
  J('Assistant', 'BPSC', 'Local Government', GENERAL),
  J('Junior Clerk', 'AJKPSC', 'Education Department', GENERAL),
  J('Computer Operator', 'SPSC', 'Health Department', TECH),
];
// Fix the one non-authority slug above to a real testing route label.
JOBS[1].authoritySlug = 'ppsc';

// [subject, topic, question, options, correctIndex, explanation, difficulty]
type Row = [string, string, string, string[], number, string, string];
const ROWS: Row[] = [
  ['General Knowledge', 'Capitals', 'What is the capital of Australia?', ['Sydney', 'Canberra', 'Melbourne', 'Perth'], 1, 'Canberra is the capital city of Australia.', 'easy'],
  ['General Knowledge', 'Countries and Currencies', 'The currency of Japan is the:', ['Won', 'Yuan', 'Yen', 'Ringgit'], 2, 'Japan uses the yen.', 'easy'],
  ['General Knowledge', 'International Organizations', 'The headquarters of the United Nations is in:', ['Geneva', 'New York', 'Paris', 'Vienna'], 1, 'UN Headquarters is in New York City.', 'easy'],
  ['General Knowledge', 'Geography', 'Which is the largest ocean on Earth?', ['Atlantic', 'Indian', 'Arctic', 'Pacific'], 3, 'The Pacific Ocean is the largest.', 'easy'],
  ['General Knowledge', 'World General Knowledge', 'Which planet is known as the Red Planet?', ['Venus', 'Mars', 'Jupiter', 'Mercury'], 1, 'Mars appears red due to iron oxide on its surface.', 'easy'],
  ['General Knowledge', 'History', 'World War II ended in which year?', ['1943', '1944', '1945', '1947'], 2, 'World War II ended in 1945.', 'medium'],
  ['Pakistan Studies', 'Pakistan Movement', 'The Lahore Resolution was passed in:', ['1930', '1940', '1946', '1947'], 1, 'The Lahore Resolution was adopted on 23 March 1940.', 'easy'],
  ['Pakistan Studies', 'Constitution', 'The current Constitution of Pakistan was enforced in:', ['1956', '1962', '1973', '1985'], 2, 'The 1973 Constitution came into force on 14 August 1973.', 'easy'],
  ['Pakistan Studies', 'Geography', 'Which is the highest peak in Pakistan?', ['Nanga Parbat', 'K2', 'Broad Peak', 'Gasherbrum I'], 1, 'K2 (8,611 m) is the highest peak in Pakistan.', 'easy'],
  ['Pakistan Studies', 'Historical Events', 'Pakistan became an independent state on:', ['23 March 1940', '14 August 1947', '25 December 1947', '1 July 1948'], 1, 'Pakistan gained independence on 14 August 1947.', 'easy'],
  ['Pakistan Studies', 'Important Personalities', 'Who was the first Governor-General of Pakistan?', ['Liaquat Ali Khan', 'Muhammad Ali Jinnah', 'Khawaja Nazimuddin', 'Iskander Mirza'], 1, 'Quaid-e-Azam Muhammad Ali Jinnah was the first Governor-General.', 'easy'],
  ['Pakistan Studies', 'Political History', 'The Objectives Resolution was passed in:', ['1947', '1949', '1956', '1973'], 1, 'The Objectives Resolution was adopted in March 1949.', 'medium'],
  ['Islamic Studies', 'Quran', 'How many Surahs are there in the Holy Quran?', ['110', '114', '116', '120'], 1, 'The Holy Quran contains 114 Surahs.', 'easy'],
  ['Islamic Studies', 'Islamic History', 'The first caliph of Islam was:', ['Hazrat Umar (RA)', 'Hazrat Abu Bakr (RA)', 'Hazrat Usman (RA)', 'Hazrat Ali (RA)'], 1, 'Hazrat Abu Bakr Siddique (RA) was the first caliph.', 'easy'],
  ['Islamic Studies', 'Basic Islamic Knowledge', 'Zakat is obligatory on qualifying wealth at the rate of:', ['1%', '2.5%', '5%', '10%'], 1, 'Zakat is 2.5% of qualifying saved wealth.', 'easy'],
  ['Islamic Studies', 'Important Islamic Events', 'The Hijrah to Madinah took place in:', ['610 CE', '622 CE', '624 CE', '632 CE'], 1, 'The Hijrah occurred in 622 CE, year 1 AH.', 'medium'],
  ['English', 'Synonyms', 'Choose the synonym of "Candid":', ['Deceptive', 'Frank', 'Rude', 'Shy'], 1, 'Candid means frank and honest.', 'medium'],
  ['English', 'Antonyms', 'Choose the antonym of "Scarce":', ['Rare', 'Abundant', 'Meagre', 'Costly'], 1, 'Scarce means in short supply; abundant is its opposite.', 'easy'],
  ['English', 'Prepositions', 'He is good ___ mathematics.', ['in', 'at', 'on', 'for'], 1, 'The correct phrase is "good at".', 'easy'],
  ['English', 'Grammar', 'Choose the correct sentence:', ['She go to school daily.', 'She goes to school daily.', 'She going to school daily.', 'She gone to school daily.'], 1, 'Third-person singular takes "goes".', 'easy'],
  ['English', 'Idioms', '"To break the ice" means:', ['To start a conversation', 'To end a friendship', 'To make something cold', 'To work hard'], 0, 'It means to ease initial social awkwardness.', 'medium'],
  ['English', 'Active and Passive Voice', 'Passive voice of "She writes a letter" is:', ['A letter is written by her.', 'A letter was written by her.', 'A letter writes by her.', 'A letter is being write by her.'], 0, 'Present simple passive: is + past participle.', 'medium'],
  ['English', 'Vocabulary', 'A person who writes dictionaries is a:', ['Lexicographer', 'Calligrapher', 'Biographer', 'Cartographer'], 0, 'A lexicographer compiles dictionaries.', 'hard'],
  ['English', 'Sentence Correction', 'Choose the correct sentence:', ['Neither of the boys were present.', 'Neither of the boys was present.', 'Neither of the boys are present.', 'Neither of the boys have present.'], 1, '"Neither" takes a singular verb.', 'medium'],
  ['Mathematics', 'Percentage', 'What is 25% of 240?', ['40', '50', '60', '80'], 2, '240 × 0.25 = 60.', 'easy'],
  ['Mathematics', 'Average', 'The average of 10, 20 and 30 is:', ['15', '20', '25', '60'], 1, '(10+20+30)/3 = 20.', 'easy'],
  ['Mathematics', 'Ratio', 'If a:b = 2:3 and b:c = 3:4, then a:c is:', ['1:2', '2:4', '3:2', '4:2'], 0, 'a:b:c = 2:3:4, so a:c = 2:4 = 1:2.', 'medium'],
  ['Mathematics', 'Profit and Loss', 'An item bought for Rs. 800 is sold for Rs. 920. Profit percentage is:', ['10%', '12%', '15%', '20%'], 2, 'Profit 120 on 800 = 15%.', 'medium'],
  ['Mathematics', 'Speed and Distance', 'A car travels 180 km in 3 hours. Its average speed is:', ['50 km/h', '55 km/h', '60 km/h', '65 km/h'], 2, '180/3 = 60 km/h.', 'easy'],
  ['Mathematics', 'Algebra', 'If x + 7 = 15, then x equals:', ['6', '7', '8', '9'], 2, 'x = 15 − 7 = 8.', 'easy'],
  ['Mathematics', 'Fractions', '1/2 + 1/4 equals:', ['1/6', '2/6', '3/4', '1/8'], 2, '2/4 + 1/4 = 3/4.', 'easy'],
  ['Mathematics', 'Number System', 'Which of the following is a prime number?', ['21', '29', '33', '39'], 1, '29 has only two divisors: 1 and 29.', 'easy'],
  ['Analytical Reasoning', 'Number Series', '2, 6, 12, 20, 30, ___', ['36', '40', '42', '44'], 2, 'Differences increase by 2: next difference is 12, so 42.', 'medium'],
  ['Analytical Reasoning', 'Coding-Decoding', 'If CAT is coded as DBU, DOG is coded as:', ['EPH', 'FPI', 'EOG', 'DPH'], 0, 'Each letter shifts forward by one.', 'easy'],
  ['Analytical Reasoning', 'Analogies', 'Book is to Reading as Fork is to:', ['Drawing', 'Writing', 'Eating', 'Stirring'], 2, 'A fork is used for eating, as a book is for reading.', 'easy'],
  ['Analytical Reasoning', 'Directions', 'Facing north, you turn right twice. You now face:', ['North', 'East', 'South', 'West'], 2, 'Two right turns reverse direction to south.', 'easy'],
  ['Analytical Reasoning', 'Letter Series', 'A, C, F, J, O, ___', ['S', 'T', 'U', 'V'], 2, 'Gaps grow by one: +2,+3,+4,+5,+6 → U.', 'hard'],
  ['Analytical Reasoning', 'Logical Reasoning', 'All roses are flowers. Some flowers fade quickly. Therefore:', ['All roses fade quickly', 'Some roses fade quickly', 'No rose fades quickly', 'None of these necessarily follows'], 3, 'The premises do not guarantee any of the first three.', 'hard'],
  ['Computer Science', 'Data Structures', 'Which data structure uses LIFO order?', ['Queue', 'Stack', 'Array', 'Tree'], 1, 'A stack is Last-In-First-Out.', 'easy'],
  ['Computer Science', 'DBMS', 'In a relational database, a primary key:', ['Can be null', 'Uniquely identifies each row', 'Must be numeric', 'Duplicates values'], 1, 'A primary key uniquely identifies each record.', 'easy'],
  ['Computer Science', 'Operating Systems', 'Which of these is an operating system?', ['MS Word', 'Linux', 'Chrome', 'Photoshop'], 1, 'Linux is an operating system.', 'easy'],
  ['Computer Science', 'OOP', 'Encapsulation means:', ['Hiding internal state behind an interface', 'Copying code', 'Multiple inheritance', 'Compiling faster'], 0, 'Encapsulation bundles data with controlled access.', 'medium'],
  ['Computer Science', 'Algorithms', 'Binary search requires the data to be:', ['Unsorted', 'Sorted', 'Linked', 'Hashed'], 1, 'Binary search works on sorted data.', 'easy'],
  ['Computer Science', 'Computer Networks', 'Which layer of the OSI model handles routing?', ['Data link', 'Network', 'Session', 'Presentation'], 1, 'Routing is a network-layer function.', 'medium'],
  ['Computer Science', 'Programming Fundamentals', 'Which symbol starts a single-line comment in C++?', ['#', '//', '/*', '--'], 1, '// starts a single-line comment in C++.', 'easy'],
  ['Computer Science', 'Web Development', 'HTML stands for:', ['HyperText Markup Language', 'HighText Machine Language', 'Hyperlink Text Mode Language', 'Home Tool Markup Language'], 0, 'HTML = HyperText Markup Language.', 'easy'],
  ['Information Technology', 'MS Office', 'In MS Excel, a formula always begins with:', ['#', '=', '@', '$'], 1, 'Excel formulas begin with =.', 'easy'],
  ['Information Technology', 'Cybersecurity', 'Phishing is best described as:', ['A backup method', 'Fraudulent attempts to steal credentials', 'A firewall rule', 'Data compression'], 1, 'Phishing tricks users into revealing sensitive data.', 'easy'],
  ['Information Technology', 'Networking', 'What does IP stand for in IP address?', ['Internet Protocol', 'Internal Program', 'Input Port', 'Internet Provider'], 0, 'IP = Internet Protocol.', 'easy'],
  ['Information Technology', 'Computer Hardware', 'Which component is called the brain of the computer?', ['RAM', 'Hard disk', 'CPU', 'Monitor'], 2, 'The CPU processes instructions.', 'easy'],
  ['Information Technology', 'Cloud Computing', 'SaaS stands for:', ['Software as a Service', 'Storage as a Service', 'System as a Server', 'Software and Systems'], 0, 'SaaS = Software as a Service.', 'medium'],
  ['Information Technology', 'Internet', 'HTTPS differs from HTTP mainly by:', ['Speed', 'Encryption', 'Colour', 'File size'], 1, 'HTTPS encrypts traffic with TLS.', 'easy'],
  ['Everyday Science', 'Physics', 'The SI unit of force is:', ['Joule', 'Newton', 'Watt', 'Pascal'], 1, 'Force is measured in newtons.', 'easy'],
  ['Everyday Science', 'Chemistry', 'The chemical symbol for gold is:', ['Gd', 'Go', 'Au', 'Ag'], 2, 'Au comes from the Latin aurum.', 'medium'],
  ['Everyday Science', 'Biology', 'Which organ pumps blood through the body?', ['Liver', 'Lung', 'Heart', 'Kidney'], 2, 'The heart pumps blood.', 'easy'],
  ['Everyday Science', 'Environment', 'Which gas do plants absorb for photosynthesis?', ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Hydrogen'], 2, 'Plants absorb carbon dioxide.', 'easy'],
  ['Everyday Science', 'Physics', 'Water boils at sea level at:', ['90°C', '95°C', '100°C', '110°C'], 2, 'At standard pressure water boils at 100°C.', 'easy'],
  ['Current Affairs', 'Pakistan Affairs', 'Which body conducts federal recruitment examinations in Pakistan?', ['PPSC', 'FPSC', 'NTS', 'HEC'], 1, 'The FPSC conducts federal recruitment. (Demonstration question — verify current affairs from dated sources.)', 'easy'],
  ['Urdu', 'Poets and Writers', 'Who is known as the Poet of the East (Shair-e-Mashriq)?', ['Mir Taqi Mir', 'Allama Muhammad Iqbal', 'Faiz Ahmed Faiz', 'Ahmed Faraz'], 1, 'Allama Muhammad Iqbal is known as Shair-e-Mashriq.', 'easy'],
  ['Urdu', 'Urdu Literature', 'Who wrote the novel "Umrao Jan Ada"?', ['Mirza Hadi Ruswa', 'Premchand', 'Qurratulain Hyder', 'Saadat Hasan Manto'], 0, 'Umrao Jan Ada was written by Mirza Hadi Ruswa.', 'medium'],
  ['Urdu', 'Urdu Grammar', 'In Urdu grammar, a word that names a person, place or thing is called:', ['Fail (verb)', 'Ism (noun)', 'Harf (particle)', 'Sifat (adjective)'], 1, 'Ism is the noun in Urdu grammar.', 'easy'],
  ['Urdu', 'Idioms and Proverbs', 'The idiom "Aankh ka tara" means:', ['A bright star', 'Very dear / beloved', 'An eye disease', 'A distant hope'], 1, 'Aankh ka tara means someone very dear.', 'medium'],
];
export const DEMO_MCQS = ROWS.map(([subject, topic, question, options, correctIndex, explanation, difficulty], i) => ({
  id: `mcq-demo-${i + 1}`, question, options, correctIndex, explanation, difficulty,
  subjectSlug: subject.toLowerCase().replace(/[^a-z0-9]+/g, '-'), subject, topic,
  language: 'en', source: 'Test Hub original demonstration set', verificationStatus: 'unverified',
  contentOrigin: 'demonstration', status: 'published',
}));

export const TYPING_PASSAGES = {
  english: [
    { level: 'beginner', text: 'The quick brown fox jumps over the lazy dog. Practice every day and your speed will improve with time and patience.' },
    { level: 'intermediate', text: 'Competitive examinations reward consistency. A student who revises a little every day, practises past papers under timed conditions, and reviews every mistake will steadily outperform one who studies only at the last moment.' },
    { level: 'advanced', text: 'Effective preparation is a system, not an event: define the syllabus, divide it into weekly targets, measure performance with mock tests, analyse weak topics honestly, and adjust the plan before small gaps become serious weaknesses.' },
  ],
  urdu: [
    { level: 'beginner', text: 'محنت کامیابی کی کنجی ہے۔ روزانہ مشق کرنے سے رفتار اور درستگی دونوں بہتر ہوتی ہیں۔' },
    { level: 'intermediate', text: 'مقابلے کے امتحانات میں کامیابی کے لیے باقاعدہ مطالعہ، وقت کی پابندی اور پچھلے پرچوں کی مشق بہت ضروری ہے۔' },
    { level: 'advanced', text: 'ایک اچھا طالب علم اپنے کمزور موضوعات کی نشاندہی کرتا ہے، ان پر توجہ دیتا ہے اور ہر آزمائشی امتحان کے بعد اپنی غلطیوں کا جائزہ لیتا ہے۔' },
  ],
};
export const DAILY_QUIZ = { title: 'Daily Quiz', description: 'A short mixed-subject quiz drawn from the published question bank. Questions rotate by date.', questionCount: 10, durationMinutes: 10 };
