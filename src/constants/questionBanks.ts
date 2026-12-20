import type { StudentLevel } from '../types';

export interface BankQuestion {
  question: string;
  hint: string;
  modelAnswer: string;
  tag?: string;
}

export const GENERAL_QUESTIONS: Record<StudentLevel, BankQuestion[]> = {
  junior: [
    {
      question: 'Please introduce yourself and tell me one thing you enjoy doing.',
      hint: 'Start with: "Good morning. My name is..." and name your hobby.',
      modelAnswer: 'Good morning. My name is Ananya and I study in Class 5. I enjoy drawing landscapes and playing badminton with my cousins in the evening.',
    },
    {
      question: 'Tell me about your favourite animal and why you like it.',
      hint: 'Try: "My favourite animal is... because..."',
      modelAnswer: 'My favourite animal is the elephant because it is gentle, intelligent, and takes good care of its family.',
    },
    {
      question: 'What did you do last weekend that made you smile?',
      hint: 'Begin with: "Last weekend, I went to..." or "I helped my..."',
      modelAnswer: 'Last weekend, I visited my grandmother and helped her water the terrace garden. We also made fresh lemon juice together.',
    },
    {
      question: 'Which subject in school do you find most interesting?',
      hint: 'Start with: "I enjoy ... because we learn about..."',
      modelAnswer: 'I enjoy Science the most because we do simple experiments and learn how plants, clouds, and magnets work.',
    },
    {
      question: 'If you could invent one helpful gadget, what would it do?',
      hint: 'Try: "I would invent a machine that helps..."',
      modelAnswer: 'I would invent a small bag sorter that reminds me which notebooks and water bottle I need before I leave for school.',
    },
    {
      question: 'Tell me about a time you helped a friend or classmate.',
      hint: 'Start with: "Once, my friend needed help with..."',
      modelAnswer: 'Once, my classmate forgot his colour pencils before art class. I shared my set so we could both finish our posters on time.',
    },
    {
      question: 'What book or story do you remember well?',
      hint: 'Try: "One story I liked was about..."',
      modelAnswer: 'I enjoyed reading Tenali Raman stories because he solves tricky problems using calm thinking and humour.',
    },
    {
      question: 'How do you spend your time after finishing homework?',
      hint: 'Say: "After homework, I usually..."',
      modelAnswer: 'After homework, I cycle around our lane for thirty minutes and then read a storybook before dinner.',
    },
    {
      question: 'Why is it important to be polite to elders and classmates?',
      hint: 'Begin with: "Being polite helps everyone..."',
      modelAnswer: 'Being polite shows respect and makes people feel happy and safe when they talk or work together.',
    },
    {
      question: 'Describe your favourite festival in three simple sentences.',
      hint: 'Start with the festival name, what you do, and what you eat.',
      modelAnswer: 'My favourite festival is Pongal. We decorate the doorway with kolam and thank farmers for the harvest. My family shares sweet pongal with neighbours.',
    },
    {
      question: 'What is something new you want to learn this year?',
      hint: 'Say: "This year, I would like to learn..."',
      modelAnswer: 'This year, I would like to learn swimming and how to play a few simple tunes on the keyboard.',
    },
    {
      question: 'Who inspires you in your family and why?',
      hint: 'Try: "My ... inspires me because..."',
      modelAnswer: 'My mother inspires me because she stays patient when things get busy and always encourages me to try again.',
    },
  ],
  school: [
    {
      question: 'Please introduce yourself.',
      hint: 'Share your name, class, two interests, and one personal goal.',
      modelAnswer: 'Good morning. I am Rohan, a Class 11 student passionate about science and school debating. I enjoy solving puzzles and volunteer with our eco-club. I hope to study engineering and build practical solutions.',
    },
    {
      question: 'Which school subject challenges you the most, and how are you improving?',
      hint: 'Name the subject and explain one habit you use to practice.',
      modelAnswer: 'Chemistry equations used to confuse me, so I began writing a one-page summary after each chapter and solving five practice problems every evening. My accuracy has improved steadily.',
    },
    {
      question: 'Describe a time you worked in a team and faced a disagreement.',
      hint: 'Use Situation, Action, Result in three short sentences.',
      modelAnswer: 'During our science exhibition, my partner and I disagreed on the poster layout. I suggested listing both ideas and voting on which explained the model more clearly. We combined the best parts and finished early.',
    },
    {
      question: 'What extracurricular activity has taught you the most?',
      hint: 'Try: "Participating in ... taught me..."',
      modelAnswer: 'Playing inter-school cricket taught me discipline and calm decision-making under pressure. Even after a narrow loss, reviewing our mistakes helped the team improve next match.',
    },
    {
      question: 'How do you manage your time between studies, hobbies, and rest?',
      hint: 'Mention a realistic routine or planning method.',
      modelAnswer: 'I keep a short daily checklist of three priority topics right after school, reserve an hour for sports, and avoid screens thirty minutes before sleep so I stay fresh.',
    },
    {
      question: 'Tell me about a mistake you made recently and what you learned.',
      hint: 'Stay honest and focus on the lesson you took forward.',
      modelAnswer: 'I started preparing for a history presentation too late and rushed my slides. Now I split assignments into milestones and rehearse aloud a day earlier.',
    },
    {
      question: 'Why do you think reading beyond textbooks matters?',
      hint: 'Connect reading to curiosity, vocabulary, or perspective.',
      modelAnswer: 'Reading newspapers and biographies builds vocabulary and shows how classroom concepts connect to real events, making my opinions better informed.',
    },
    {
      question: 'Who is a public figure or scientist you admire, and why?',
      hint: 'Name the person and highlight one specific quality.',
      modelAnswer: 'I admire Dr. A.P.J. Abdul Kalam because he combined deep scientific curiosity with humility and spent his life encouraging young students.',
    },
    {
      question: 'If you could change one rule at your school, what would it be?',
      hint: 'Give a balanced reason that helps students and teachers.',
      modelAnswer: 'I would introduce one weekly forty-minute maker period where students build simple hands-on projects related to what they studied that week.',
    },
    {
      question: 'Where do you see yourself in five years?',
      hint: 'Focus on learning, growth, and contribution rather than perfection.',
      modelAnswer: 'In five years, I hope to be completing my undergraduate degree with strong project experience, good communication skills, and clarity on the field where I can contribute.',
    },
    {
      question: 'How do you stay focused when distracted by your phone?',
      hint: 'Share a practical step you actually follow.',
      modelAnswer: 'I place my phone in another room during fifty-minute study blocks and keep notifications muted until my break.',
    },
    {
      question: 'What does leadership mean to you at your age?',
      hint: 'Start with: "To me, leadership is about..."',
      modelAnswer: 'To me, leadership means listening to quieter teammates, taking responsibility when something slips, and helping everyone move toward a shared goal.',
    },
  ],
  college: [
    {
      question: 'Please introduce yourself.',
      hint: 'Structure: Present background, key achievement, and motivation for this program.',
      modelAnswer: 'Good morning. I am Priya, an undergraduate in Electronics with a strong interest in embedded systems and clean energy. Last year, I led a four-member team that built a solar-powered irrigation controller. I am now keen to deepen my analytical foundation at your institute.',
    },
    {
      question: 'Why do you want to join this specific institute?',
      hint: 'Mention two concrete reasons: curriculum, labs/clubs, or peer learning.',
      modelAnswer: 'Your curriculum combines rigorous fundamentals with interdisciplinary projects. I am also drawn to the student-led research clubs and the opportunity to learn alongside diverse peers who challenge my thinking.',
    },
    {
      question: 'Tell me about a time you failed and how you responded.',
      hint: 'State the setback briefly, then highlight reflection and measurable change.',
      modelAnswer: 'In my second year, our robotics entry missed the finals because we neglected early calibration testing. Afterwards, I introduced weekly hardware test logs. In the next competition, our prototype worked reliably and placed top three.',
    },
    {
      question: 'What is one strength and one area you are actively improving?',
      hint: 'Back your strength with proof; pair your weakness with an action.',
      modelAnswer: 'My strength is breaking ambiguous problems into structured steps. An area I am improving is delegating earlier instead of redoing work myself—I now agree on clear checkpoints with teammates upfront.',
    },
    {
      question: 'Describe a complex concept from your field to a ten-year-old.',
      hint: 'Use a simple everyday analogy and short sentences.',
      modelAnswer: 'Think of electricity like water flowing through a garden pipe. Voltage is the push from the tap, current is how much water flows, and resistance is a gentle squeeze on the pipe slowing it down.',
    },
    {
      question: 'How would you handle a teammate who is not contributing?',
      hint: 'Show empathy first, then clear accountability.',
      modelAnswer: 'I would speak with them privately to understand if they are stuck or overloaded. Then we would split their part into smaller deliverables with agreed dates while keeping the rest of the team informed.',
    },
    {
      question: 'What recent national or global development caught your attention?',
      hint: 'Summarise the event in one line, then give a balanced viewpoint.',
      modelAnswer: 'India’s rapid expansion of digital public infrastructure interests me because it lowers friction for small merchants. The next key priority is strengthening user privacy and rural digital literacy alongside scale.',
    },
    {
      question: 'What distinguishes you from other applicants with similar grades?',
      hint: 'Highlight initiative, consistency, or a real-world project.',
      modelAnswer: 'Beyond academics, I consistently turn theory into small working tools—from tutoring younger students in math to building community utilities. That habit helps me learn quickly and stay grounded.',
    },
    {
      question: 'Tell me about a decision you made without complete information.',
      hint: 'Explain how you weighed risk and adapted after feedback.',
      modelAnswer: 'When our event sponsor backed out two days prior, I shifted the workshop online using free tools, cut optional sessions, and communicated early. Attendance remained strong and costs stayed minimal.',
    },
    {
      question: 'Where do you see yourself five years after graduating?',
      hint: 'Connect your short-term learning goal with long-term impact.',
      modelAnswer: 'Over the next five years, I aim to gain deep hands-on experience designing scalable technology for public-sector problems, eventually leading a cross-functional engineering team.',
    },
    {
      question: 'Is grades alone a fair measure of a student’s ability? Defend your view.',
      hint: 'Take a clear stand, then acknowledge one counter-argument.',
      modelAnswer: 'Grades measure consistency and exam readiness well, which are valuable, yet they rarely capture creativity, resilience, or teamwork. Combining grades with project portfolios gives a fairer picture.',
    },
    {
      question: 'Why should we select you over another strong candidate?',
      hint: 'Stay humble and connect your strengths to what you will contribute.',
      modelAnswer: 'I bring steady preparation, intellectual curiosity, and a habit of uplifting my peers. I will contribute actively inside classrooms and student initiatives while pushing myself to grow.',
    },
  ],
};

export const SUBJECT_QUESTIONS: Record<string, BankQuestion[]> = {
  Maths: [
    { question: 'How would you explain the difference between permutation and combination?', hint: 'Focus on whether order matters.', modelAnswer: 'In permutations, order matters—like a PIN code. In combinations, order does not matter—like picking three cricket players from eleven.' },
    { question: 'Why is division by zero undefined in arithmetic?', hint: 'Think about multiplying back by zero.', modelAnswer: 'If a divided by 0 equalled k, then k times 0 would have to equal a, which is impossible when a is non-zero.' },
    { question: 'What does standard deviation tell us beyond the average?', hint: 'Talk about spread or consistency.', modelAnswer: 'It measures how tightly or widely numbers cluster around the mean. Two classes can share an average of 70 yet differ greatly in spread.' },
    { question: 'Give a real-life example where exponential growth appears.', hint: 'Compound interest or cell division.', modelAnswer: 'Compound interest grows exponentially because each year’s interest earns further interest on itself.' },
    { question: 'What is the geometric meaning of a derivative at a point?', hint: 'Slope of the tangent line.', modelAnswer: 'It is the slope of the tangent line to the curve at that point, representing the instantaneous rate of change.' },
    { question: 'Explain conditional probability using an everyday weather example.', hint: 'Compare chance of rain generally vs when skies are cloudy.', modelAnswer: 'It is the probability of event A given B occurred—like the chance of rain given heavy grey clouds have already gathered.' },
  ],
  Physics: [
    { question: 'Why do passengers lurch forward when a moving bus brakes suddenly?', hint: 'State Newton’s first law (inertia).', modelAnswer: 'Due to inertia of motion, the lower body stops with the bus while the upper body continues moving forward briefly.' },
    { question: 'Why does the sky appear blue during the day and reddish at sunset?', hint: 'Mention Rayleigh scattering and wavelength.', modelAnswer: 'Short blue wavelengths scatter more strongly across the atmosphere during midday. At sunset, light travels further, leaving longer red wavelengths.' },
    { question: 'How does a pressure cooker cook food faster?', hint: 'Connect pressure to boiling point.', modelAnswer: 'Trapped steam raises pressure inside, elevating water’s boiling point above 100°C so food absorbs heat faster.' },
    { question: 'What is the difference between speed and velocity?', hint: 'Scalar vs vector.', modelAnswer: 'Speed is scalar—distance per unit time. Velocity is vector—displacement per unit time with direction.' },
    { question: 'Why is AC preferred over DC for long-distance power transmission?', hint: 'Transformers and heat loss.', modelAnswer: 'AC voltage can be easily stepped up using transformers, lowering current and drastically cutting I²R heat losses in wires.' },
    { question: 'Why do astronauts float inside an orbiting space station?', hint: 'Free fall, not zero gravity.', modelAnswer: 'Gravity is still strong there, but both the station and astronauts are in continuous free fall around Earth, creating weightlessness.' },
  ],
  Chemistry: [
    { question: 'Why does salt melt ice on roads during cold winters?', hint: 'Freezing point depression.', modelAnswer: 'Dissolved salt disrupts crystal formation, lowering the freezing point of water so ice melts at temperatures below 0°C.' },
    { question: 'What distinguishes an ionic bond from a covalent bond?', hint: 'Transfer vs sharing of electrons.', modelAnswer: 'Ionic bonds form by electron transfer between metals and non-metals; covalent bonds involve sharing electron pairs between atoms.' },
    { question: 'Why do cut apples turn brown when left in air?', hint: 'Enzymatic oxidation.', modelAnswer: 'Enzymes react with oxygen in the air to oxidize polyphenols in the apple, producing brown pigments.' },
    { question: 'Explain the pH scale with one acidic and one basic everyday example.', hint: '0–14 scale around neutral 7.', modelAnswer: 'pH runs from 0 to 14 with 7 neutral. Lemon juice is acidic around pH 2, while baking soda solution is basic around pH 9.' },
    { question: 'What is a catalyst, and does it get used up?', hint: 'Speeds reaction by lowering activation energy.', modelAnswer: 'A catalyst lowers activation energy to speed up a reaction without being permanently consumed.' },
    { question: 'Why is water called a universal solvent?', hint: 'Polarity and hydrogen bonding.', modelAnswer: 'Water is strongly polar, allowing it to surround and dissolve many ionic and polar substances.' },
  ],
  Biology: [
    { question: 'Why are mitochondria called the powerhouse of the cell?', hint: 'Mention ATP generation.', modelAnswer: 'They convert glucose and oxygen into ATP molecules, which power almost every cellular process.' },
    { question: 'What is the difference between arteries and veins?', hint: 'Direction of flow and wall thickness.', modelAnswer: 'Arteries carry blood away from the heart under higher pressure with thicker walls; veins return blood to the heart with valves.' },
    { question: 'How do vaccines prepare the immune system without causing severe illness?', hint: 'Immune memory.', modelAnswer: 'They introduce a harmless fragment or weakened form of a pathogen so the body builds memory cells to respond rapidly later.' },
    { question: 'Explain photosynthesis in two simple sentences.', hint: 'Inputs and outputs.', modelAnswer: 'Plants use sunlight, water, and carbon dioxide inside chlorophyll to produce glucose for energy and release oxygen.' },
    { question: 'Why is biodiversity vital for a healthy ecosystem?', hint: 'Resilience and food webs.', modelAnswer: 'Diverse species keep food webs stable and help ecosystems recover faster from disease or climate shifts.' },
    { question: 'What distinguishes mitosis from meiosis?', hint: 'Growth vs gametes.', modelAnswer: 'Mitosis produces two identical diploid cells for growth and repair; meiosis produces four genetically varied haploid gametes.' },
  ],
  English: [
    { question: 'What makes a speech persuasive without sounding aggressive?', hint: 'Balance logic, empathy, and clear structure.', modelAnswer: 'Combining clear evidence, respectful acknowledgement of other views, and steady pacing makes an argument convincing.' },
    { question: 'Give an example of a metaphor and explain how it differs from a simile.', hint: 'Like/as vs direct comparison.', modelAnswer: '“Time is a thief” is a metaphor equating two things directly; a simile uses “like” or “as”, such as “as brave as a lion”.' },
    { question: 'Why is active voice usually clearer in interviews?', hint: 'Subject performs the action.', modelAnswer: 'Active voice puts the doer first, making answers shorter, direct, and more accountable.' },
    { question: 'How do you tackle an unfamiliar word during reading comprehension?', hint: 'Use context clues.', modelAnswer: 'I examine surrounding sentences, tone, and root prefixes or suffixes to infer the likely meaning.' },
    { question: 'Describe a book that changed how you look at people.', hint: 'Give the title and one takeaway.', modelAnswer: 'Reading Malgudi Days taught me how small everyday kindnesses reveal deep character.' },
    { question: 'What is the difference between “affect” and “effect”?', hint: 'Verb vs noun.', modelAnswer: '“Affect” is usually a verb meaning to influence, while “effect” is usually a noun meaning the result.' },
  ],
  'Computer Science': [
    { question: 'Explain the difference between RAM and permanent storage.', hint: 'Short-term desk vs filing cabinet.', modelAnswer: 'RAM holds active data temporarily for fast CPU access, whereas SSDs keep files permanently after power-off.' },
    { question: 'What is time complexity, and why does O(log n) scale well?', hint: 'Halving the search space.', modelAnswer: 'Time complexity estimates how steps grow with input size. O(log n) halves the remaining work each step, staying fast even for millions of items.' },
    { question: 'What is the difference between a stack and a queue?', hint: 'LIFO vs FIFO.', modelAnswer: 'A stack is Last-In-First-Out like stacked plates; a queue is First-In-First-Out like a ticket counter line.' },
    { question: 'Why should passwords always be hashed with a salt?', hint: 'Protect against leaks and identical hashes.', modelAnswer: 'Hashing avoids storing plaintext, and per-user salts ensure identical passwords produce different hashes.' },
    { question: 'How does the internet deliver a webpage when you type a URL?', hint: 'DNS, TCP/HTTPS request, HTML render.', modelAnswer: 'DNS translates the name to an IP address, the browser fetches resources over HTTPS, and the engine renders HTML, CSS, and scripts.' },
    { question: 'When would you choose recursion over a loop?', hint: 'Trees and divide-and-conquer.', modelAnswer: 'Recursion shines on naturally hierarchical problems like tree traversal, while simple loops avoid stack overhead for linear tasks.' },
  ],
  'Commerce / Economics': [
    { question: 'Explain supply and demand using onion or mango prices.', hint: 'Short supply pushes price up.', modelAnswer: 'When monsoon rains shrink onion supply while household demand stays constant, prices rise until supply recovers or buyers switch substitutes.' },
    { question: 'What is inflation, and why is moderate inflation sometimes healthy?', hint: 'Purchasing power vs spending incentive.', modelAnswer: 'Inflation is a sustained rise in average prices. Low steady inflation encourages spending and investment rather than hoarding cash.' },
    { question: 'Distinguish between revenue and profit.', hint: 'Top line vs bottom line.', modelAnswer: 'Revenue is total money earned from sales; profit is what remains after subtracting all costs and taxes.' },
    { question: 'What is opportunity cost? Give a student example.', hint: 'Next best alternative given up.', modelAnswer: 'It is the value of the best alternative you give up—such as studying for an exam instead of watching a cricket match.' },
    { question: 'Why do central banks raise interest rates when inflation rises?', hint: 'Cost of borrowing.', modelAnswer: 'Higher rates make borrowing costlier and saving more attractive, cooling excess demand and slowing price rises.' },
    { question: 'Explain the difference between direct and indirect taxes.', hint: 'Income tax vs GST.', modelAnswer: 'Direct taxes like income tax are paid by the person earning the income; indirect taxes like GST are collected through goods and services.' },
  ],
  'General Awareness': [
    { question: 'Should cities prioritise public transport over wider flyovers?', hint: 'Weigh induced demand and accessibility.', modelAnswer: 'Prioritising reliable buses and metros moves far more people per lane, cuts emissions, and stays sustainable longer than adding road lanes.' },
    { question: 'How has digital payment adoption changed small businesses in India?', hint: 'Speed, records, credit access.', modelAnswer: 'Instant QR payments remove cash-handling delays, build transaction histories, and help small vendors access formal micro-loans.' },
    { question: 'Why is renewable energy storage just as important as solar panels?', hint: 'Intermittency at night.', modelAnswer: 'Solar and wind fluctuate with weather and daylight, so batteries or pumped hydro are essential to guarantee reliable evening supply.' },
    { question: 'What responsibility comes with using social media as a student?', hint: 'Fact-checking and kindness.', modelAnswer: 'Verifying news before sharing, protecting privacy, and communicating respectfully keep online spaces trustworthy.' },
    { question: 'Why does rainwater harvesting matter in fast-growing towns?', hint: 'Groundwater recharge.', modelAnswer: 'Concrete roads prevent natural seepage; harvesting replenishes groundwater and eases summer shortages.' },
    { question: 'How can young citizens contribute to cleaner local neighbourhoods?', hint: 'Waste segregation and community habits.', modelAnswer: 'Segregating wet and dry waste, avoiding single-use plastics, and joining local clean-up drives make immediate measurable impact.' },
  ],
};

export const PYQ_STYLE_QUESTIONS: Record<string, BankQuestion[]> = {
  IIT: [
    { question: 'Walk me through why you enjoy solving unfamiliar problems rather than textbook exercises.', hint: 'Give one real example where you got stuck and tried a new angle.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'Unfamiliar problems reveal gaps in first principles. When a mechanics problem stumped me, redrawing free-body diagrams from scratch uncovered a missing friction force.' },
    { question: 'How would you estimate the number of tea stalls in your city without searching online?', hint: 'Use population, average stalls per neighbourhood, and sanity-check.', tag: 'PYQ-style · Analytical', modelAnswer: 'I would start with city population, divide by average households per street, assume roughly one stall per 1,000 people, and adjust for transit hubs.' },
    { question: 'If a bicycle stays upright better while moving fast, what physics idea helps explain it?', hint: 'Mention steering corrections and angular momentum.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'Both steering geometry (caster effect) and angular momentum help redirect the front wheel under the rider’s center of mass whenever it leans.' },
    { question: 'What branch of engineering interests you most, and what real problem would you tackle with it?', hint: 'Stay specific and grounded in curiosity.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'Electrical and clean-energy systems interest me, especially reducing energy losses in rural microgrids.' },
    { question: 'Explain a theorem you love without writing a single equation.', hint: 'Focus on intuition.', tag: 'PYQ-style · Conceptual', modelAnswer: 'The Pythagorean theorem means the square area built on the longest side of a right triangle exactly matches the combined areas built on its two shorter sides.' },
  ],
  IIM: [
    { question: 'Why an MBA now, and how does it connect to your past work or studies?', hint: 'Link Past → Present Gap → Future Goal.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'My technical training taught me how to build products; now I need structured grounding in finance, strategy, and operations to lead commercial decisions.' },
    { question: 'Tell me about an ethical dilemma you faced and the principle that guided you.', hint: 'Focus on transparency and fairness.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'When a team reported inflated volunteer hours to win points, I insisted on correcting the log because trust matters far more than a trophy.' },
    { question: 'What is one major economic challenge facing India today, and what first step would you recommend?', hint: 'Offer balanced reasoning and trade-offs.', tag: 'PYQ-style · Current Affairs', modelAnswer: 'Generating productive jobs for graduates requires aligning vocational training with manufacturing and green-tech demand.' },
    { question: 'Describe a leader whose management style you admire and one flaw they had.', hint: 'Show balanced judgment, not hero-worship.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'I admire leaders who delegate ownership clearly, while recognising that moving too fast without feedback loops can exhaust teams.' },
    { question: 'If you had to launch a small business near campus with ₹25,000, what would it be?', hint: 'Identify customer pain, cost, and repeat demand.', tag: 'PYQ-style · Analytical', modelAnswer: 'A late-evening healthy tiffin subscription serving hostel students—low inventory risk using pre-orders and predictable weekly margins.' },
  ],
  NIT: [
    { question: 'Tell me about your favourite project or practical lab and what went wrong during testing.', hint: 'Debugging story shows real hands-on skill.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'Our sensor circuit gave noisy readings until we added a simple capacitor filter and shortened the jumper wires.' },
    { question: 'How do you decide between learning a new tool deeply versus covering multiple basics?', hint: 'T-shaped learning approach.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'I build strong fundamentals across core topics first, then go deep on the one area closest to my project goals.' },
    { question: 'What recent engineering innovation in India excites you most?', hint: 'Name one real domain like space, EVs, or UPI.', tag: 'PYQ-style · Current Affairs', modelAnswer: 'Low-cost satellite launch engineering demonstrates how frugal design and rigorous testing achieve global reliability.' },
    { question: 'Explain a tradeoff between speed, cost, and quality using a real example.', hint: 'Everyday product or software choice.', tag: 'PYQ-style · Conceptual', modelAnswer: 'In bridge maintenance, rapid cheap patching saves money now but raises long-term safety and repair costs.' },
  ],
  ISB: [
    { question: 'What single professional or academic moment changed how you define success?', hint: 'Shift from personal credit to team impact.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'After leading a cross-functional launch, I realised success is enabling others to deliver confidently rather than doing everything alone.' },
    { question: 'Describe a time you influenced peers without formal authority.', hint: 'Use data and empathy.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'By sharing pilot numbers in a short briefing, I convinced two hesitant clubs to merge schedules and double turnout.' },
    { question: 'What perspective will you bring to a diverse cohort of classmates?', hint: 'Mention your background plus curiosity.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'I bring practical experience solving resource-constrained problems and a habit of listening closely before debating.' },
  ],
  Medical: [
    { question: 'Why do you want to become a doctor, considering the long years of training?', hint: 'Balance empathy with realistic awareness of pressure.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'I am drawn to combining biology with human care. Volunteering at a health camp showed me the patience and commitment required, and strengthened my resolve.' },
    { question: 'How would you deliver difficult health news kindly to a worried family?', hint: 'Clarity, empathy, pause for questions.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'I would speak calmly in plain language, acknowledge their feelings, share the next steps clearly, and invite their questions.' },
    { question: 'Why is preventive medicine as important as curative treatment?', hint: 'Sanitation, vaccination, lifestyle.', tag: 'PYQ-style · Conceptual', modelAnswer: 'Preventing illness through vaccines, clean water, and early screening reduces suffering and lowers burden on hospitals.' },
  ],
  'Top School': [
    { question: 'What makes you excited to come to school each morning?', hint: 'Be genuine—friends, labs, sports, or stories.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'I look forward to learning new ideas with my teachers, group projects, and playing on the school field.' },
    { question: 'How do you react when someone in your class disagrees with your idea?', hint: 'Show listening and kindness.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'I listen to their reason calmly and see if we can mix the best parts of both ideas.' },
    { question: 'Tell us about one habit you are proud of.', hint: 'Give a simple daily example.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'I pack my school bag and finish reading ten pages every night before bed.' },
  ],
  'Study Abroad': [
    { question: 'Why study abroad rather than completing this degree at home?', hint: 'Highlight specific academic exposure and diversity.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'I want exposure to interdisciplinary lab coursework and global peer perspectives that complement my foundation at home.' },
    { question: 'How will you adapt when living far from family and encountering a new culture?', hint: 'Show independence and openness.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'I plan to join student societies early, manage a realistic budget, ask questions openly, and stay connected with home regularly.' },
    { question: 'What do you hope to bring back or contribute after graduating?', hint: 'Connect degree to future impact.', tag: 'PYQ-style · Frequently asked', modelAnswer: 'I aim to apply modern research practices to solve practical education and sustainability challenges.' },
  ],
};

export function buildQuestionPool(
  category: 'general' | 'subject' | 'pyq' | 'custom',
  level: StudentLevel,
  goal: string | null,
  subject: string | undefined,
  customQuestions: Array<{ question: string; idealNote: string; subject: string }>,
): BankQuestion[] {
  const intro: BankQuestion = {
    question:
      level === 'junior'
        ? 'Good morning, please have a seat. To begin, please introduce yourself.'
        : 'Please introduce yourself.',
    hint: 'Share your name, what you are currently studying, and one key interest.',
    modelAnswer: GENERAL_QUESTIONS[level][0].modelAnswer,
  };

  let pool: BankQuestion[] = [];
  if (category === 'subject' && subject && SUBJECT_QUESTIONS[subject]) {
    pool = [...SUBJECT_QUESTIONS[subject], ...GENERAL_QUESTIONS[level].slice(1, 7)];
  } else if (category === 'pyq') {
    const key = goal && PYQ_STYLE_QUESTIONS[goal] ? goal : level === 'junior' ? 'Top School' : 'IIT';
    pool = [...PYQ_STYLE_QUESTIONS[key], ...GENERAL_QUESTIONS[level].slice(1, 8)];
  } else if (category === 'custom' && customQuestions.length > 0) {
    pool = [
      ...customQuestions.map((c) => ({
        question: c.question,
        hint: 'Take a calm breath and structure your answer with one clear example.',
        modelAnswer: c.idealNote || 'A clear, structured answer with a concrete example works best.',
        tag: `Custom · ${c.subject}`,
      })),
      ...GENERAL_QUESTIONS[level].slice(1),
    ];
  } else {
    pool = [...GENERAL_QUESTIONS[level].slice(1)];
  }

  return [intro, ...pool];
}
