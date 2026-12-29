/**
 * 阅读模块服务
 * 提供分级阅读材料、词汇标注、草稿持久化与理解测验判分功能
 */

const READING_HISTORY_KEY = 'reading_history';
const BOOKMARKED_WORDS_KEY = 'bookmarked_words';
const QUIZ_DRAFT_PREFIX = 'reading_quiz_draft_';

const READING_MATERIALS = {
  beginner: [
    {
      id: 'beginner_001',
      title: 'My First Day at School',
      level: 'A1',
      difficulty: 'beginner',
      category: 'daily_life',
      content: `It was my first day at school. I was nervous but excited.

My mother walked with me to the school gate. "Have a good day!" she said.

The classroom was big and bright. My teacher, Ms. Smith, smiled at me. "Welcome to our class!"

There were many other children. Some were reading books. Some were playing with blocks.

I sat at a small desk. The desk had a red chair. I liked my desk.

At lunchtime, I ate a sandwich and an apple. It was delicious.

After school, my mother was waiting for me. "How was your day?" she asked.

"It was great!" I said. "I made new friends!"

School is fun. I can't wait to go back tomorrow.`,
      vocabulary: [
        { word: 'nervous', definition: 'feeling worried or slightly afraid', example: 'I was nervous before the test.' },
        { word: 'excited', definition: 'very happy and enthusiastic', example: 'The children were excited about the trip.' },
        { word: 'classroom', definition: 'a room where students have lessons', example: 'Our classroom has many windows.' },
        { word: 'delicious', definition: 'very pleasant to taste', example: 'The cake was delicious.' },
      ],
      questions: [
        { question: 'How did the student feel on the first day?', answer: 'Nervous but excited' },
        { question: "What was the teacher's name?", answer: 'Ms. Smith' },
        { question: 'What did the student eat for lunch?', answer: 'A sandwich and an apple' },
      ],
      audioUrl: null,
      estimatedTime: 5,
    },
    {
      id: 'beginner_002',
      title: 'A Trip to the Zoo',
      level: 'A1',
      difficulty: 'beginner',
      category: 'animals',
      content: `Last Sunday, my family and I went to the zoo.

The weather was sunny and warm. We took a bus to get there.

First, we saw the monkeys. They were jumping from tree to tree. One monkey was eating a banana.

Next, we visited the lions. The big lion was sleeping in the sun. The small lions were playing with a ball.

Then we went to the elephant area. The elephants were huge! One elephant was taking a shower with its trunk.

We also saw colorful birds. Some birds could talk! They said "Hello" to us.

My favorite animal was the panda. It was black and white and very cute. It was eating bamboo.

We stayed at the zoo for four hours. I took many photos with my phone.

Before leaving, we bought ice cream. Mine was chocolate flavor.

The zoo visit was wonderful. I want to go again soon!`,
      vocabulary: [
        { word: 'weather', definition: 'the condition of the atmosphere', example: 'The weather is nice today.' },
        { word: 'monkey', definition: 'a small to medium-sized primate', example: 'Monkeys like to eat bananas.' },
        { word: 'elephant', definition: 'a very large mammal with a trunk', example: 'Elephants are intelligent animals.' },
        { word: 'favorite', definition: 'preferred above all others', example: 'Blue is my favorite color.' },
      ],
      questions: [
        { question: 'What day did they go to the zoo?', answer: 'Last Sunday' },
        { question: "What was the writer's favorite animal?", answer: 'The panda' },
        { question: 'How long did they stay at the zoo?', answer: 'Four hours' },
      ],
      audioUrl: null,
      estimatedTime: 6,
    },
  ],
  intermediate: [
    {
      id: 'intermediate_001',
      title: 'The Benefits of Reading',
      level: 'B1',
      difficulty: 'intermediate',
      category: 'education',
      content: `Reading is one of the most valuable skills we can develop. It opens doors to new worlds, ideas, and perspectives. In today's digital age, the importance of reading has not diminished; if anything, it has become even more crucial.

When we read regularly, our vocabulary expands significantly. Research shows that people who read daily learn approximately 4,000 to 12,000 new words each year. This vocabulary growth doesn't just improve our communication skills; it also enhances our ability to think and express complex ideas.

Reading also improves our concentration and focus. In a world filled with distractions, the ability to concentrate on a single task for an extended period is increasingly rare. When we read a book, we train our minds to focus on one thing for hours at a time. This skill transfers to other areas of our lives, making us more productive and effective.

Moreover, reading develops critical thinking skills. When we engage with different viewpoints and arguments, we learn to analyze information, question assumptions, and form our own opinions. This mental exercise strengthens our cognitive abilities and makes us more informed citizens.

The emotional benefits of reading are equally important. Reading fiction, in particular, has been shown to increase empathy. By putting ourselves in characters' shoes, we develop a better understanding of human emotions and motivations. This increased empathy can improve our relationships and make us more compassionate individuals.

Reading also serves as a form of mental exercise. Just like physical exercise keeps our bodies healthy, reading keeps our minds sharp. Studies suggest that regular reading can help prevent cognitive decline as we age, potentially reducing the risk of conditions like Alzheimer's disease.

In conclusion, reading is not just a hobby or a way to pass time; it's a powerful tool for personal growth. Whether you prefer fiction, non-fiction, news, or poetry, making reading a daily habit will enrich your life in countless ways.`,
      vocabulary: [
        { word: 'valuable', definition: 'very useful or important', example: 'Time is a valuable resource.' },
        { word: 'diminished', definition: 'became or made smaller', example: 'The resources diminished over time.' },
        { word: 'concentration', definition: "the action of focusing one's attention", example: 'The task requires great concentration.' },
        { word: 'cognitive', definition: 'relating to mental processes', example: 'Reading improves cognitive abilities.' },
        { word: 'empathy', definition: "the ability to understand others' feelings", example: 'Reading fiction can increase empathy.' },
      ],
      questions: [
        { question: 'How many new words can daily readers learn per year?', answer: '4,000 to 12,000' },
        { question: 'What skill does reading help improve besides vocabulary?', answer: 'Concentration and focus' },
        { question: 'What emotional benefit does reading fiction provide?', answer: 'It increases empathy' },
      ],
      audioUrl: null,
      estimatedTime: 8,
    },
    {
      id: 'intermediate_002',
      title: 'Building Sustainable Study Habits',
      level: 'B1',
      difficulty: 'intermediate',
      category: 'productivity',
      content: `Many language learners begin with intense enthusiasm, studying for three hours on the first weekend and then abandoning their plan by Thursday. Sustainable progress rarely comes from occasional bursts of willpower; instead, it grows out of small routines that fit naturally into an ordinary day.

One practical method is habit stacking, where a new study task is attached to an existing daily anchor. For instance, listening to a five-minute English summary right after making morning coffee removes the need to decide when to study. Over several weeks, the cue becomes automatic and requires very little mental effort.

Equally important is measuring practice with honest feedback rather than vague impressions. Keeping a concise log of passages finished, new phrases reviewed, and sentences spoken aloud reveals patterns that memory alone can hide. Learners often discover that twenty focused minutes five times a week produces clearer recall than a single exhausted weekend session.

Finally, planning for imperfect days protects momentum. When travel, deadlines, or fatigue disrupt a normal schedule, switching to a minimum viable session of five minutes preserves the habit without causing burnout. Consistency beats perfection whenever the goal is long-term fluency.`,
      vocabulary: [
        { word: 'sustainable', definition: 'able to be maintained steadily over a long period', example: 'A realistic schedule makes daily practice sustainable.' },
        { word: 'enthusiasm', definition: 'strong excitement and eager interest', example: 'She approached the new project with genuine enthusiasm.' },
        { word: 'anchor', definition: 'a reliable routine used to trigger a new habit', example: 'Morning tea served as the anchor for her vocabulary review.' },
        { word: 'momentum', definition: 'the strength or energy gained by ongoing progress', example: 'Short daily sessions helped him keep his momentum.' },
        { word: 'burnout', definition: 'physical or mental exhaustion caused by prolonged overwork', example: 'Unrealistic study targets often lead to burnout.' },
      ],
      questions: [
        { question: 'What is habit stacking in language learning?', answer: 'Attaching a new study task to an existing daily routine' },
        { question: 'What does a concise practice log help learners discover?', answer: 'Short regular sessions beat a single exhausted weekend session' },
        { question: 'How should learners protect momentum on busy days?', answer: 'Switch to a five-minute minimum viable session' },
      ],
      audioUrl: null,
      estimatedTime: 7,
    },
  ],
  advanced: [
    {
      id: 'advanced_001',
      title: 'Designing Resilient Urban Mobility Systems',
      level: 'C1',
      difficulty: 'advanced',
      category: 'urban_planning',
      content: `Modern metropolitan regions face a persistent structural dilemma: expanding road capacity rarely eliminates congestion for long, because additional lanes induce fresh private vehicle demand. Urban planners increasingly treat mobility not as a single-mode highway problem, but as an integrated network combining high-frequency rail, protected cycling corridors, reliable bus rapid transit, and walkable neighborhood streets.

Resilience in such a network depends on graceful redundancy rather than peak throughput alone. When extreme weather or maintenance disrupts one transit artery, commuters require transparent real-time routing and seamless fare transfers so demand can redistribute across alternative modes without gridlock. Cities that standardize open timetable feeds allow independent transit applications to surface detours within minutes.

Policy design is equally decisive in shaping everyday behavior. Congestion pricing zones, when paired with visible reinvestment into suburban shuttle buses and off-peak discounts, have repeatedly reduced rush-hour traffic while improving air quality. Conversely, pricing schemes introduced without dependable public alternatives risk eroding public trust and disproportionately burdening shift workers.

Ultimately, durable mobility reform aligns physical infrastructure with human incentives. Sidewalks shaded by trees, well-lit transfer stations, and predictable five-minute headways persuade residents more effectively than abstract environmental slogans ever could. When the cleanest option is also the most punctual and dignified commute, adoption follows organically.`,
      vocabulary: [
        { word: 'dilemma', definition: 'a difficult situation requiring a choice between competing trade-offs', example: 'Planners face a dilemma between short-term relief and long-term sustainability.' },
        { word: 'induce', definition: 'to bring about or stimulate an additional effect', example: 'Wider highways often induce higher private car usage.' },
        { word: 'redundancy', definition: 'backup capacity that keeps a system operating when one part fails', example: 'Multiple transit lines provide vital redundancy during storms.' },
        { word: 'artery', definition: 'a major route in a transport network', example: 'The northern rail corridor serves as the main commuter artery.' },
        { word: 'disproportionately', definition: 'to an extent that is out of proportion compared with other groups', example: 'Higher parking fees can disproportionately affect hourly workers.' },
        { word: 'headway', definition: 'the time interval between consecutive vehicles on a transit route', example: 'Five-minute headways remove the need to memorize timetables.' },
      ],
      questions: [
        { question: 'Why does expanding road capacity rarely solve congestion permanently?', answer: 'Additional lanes induce new private vehicle demand' },
        { question: 'What helps commuters redistribute smoothly when one transit route is disrupted?', answer: 'Graceful redundancy with real-time routing and seamless fare transfers' },
        { question: 'What risk arises if congestion pricing is launched without reliable public transit?', answer: 'It erodes public trust and burdens shift workers' },
        { question: 'According to the passage, what persuades residents to adopt sustainable commutes most effectively?', answer: 'Making the cleanest option punctual, safe, and dignified' },
      ],
      audioUrl: null,
      estimatedTime: 10,
    },
    {
      id: 'advanced_002',
      title: 'The Economics of Asynchronous Remote Teams',
      level: 'C1',
      difficulty: 'advanced',
      category: 'management',
      content: `Distributed organizations frequently import office-era habits into digital tools, replacing hallway conversations with relentless video calendars and instant messaging pings. While synchronous meetings excel at resolving ambiguous emotional conflicts or rapid crisis triage, overusing them fragments the uninterrupted blocks required for deep analytical work and penalizes colleagues across distant time zones.

High-performing asynchronous teams invert the default assumption: routine status updates, architectural proposals, and design reviews move into structured written documents before anyone schedules a call. Writing forces authors to clarify assumptions, enumerate trade-offs, and attach concrete evidence. Readers can then evaluate arguments at their own pace, leaving precise comments rather than reacting under conversational pressure.

Transitioning to written-first workflows does introduce an upfront coordination cost. Drafts take longer to prepare than off-the-cuff remarks, and poorly structured memos can trigger slow multi-day back-and-forth threads. Mature teams counter this friction by setting explicit response-time agreements, naming a single decision owner for each proposal, and reserving synchronous sessions strictly for unresolved forks in the road.

Over quarters rather than days, the compounding payoff becomes unmistakable. New engineers onboard faster by reading searchable decision logs, meetings shrink in both frequency and headcount, and hiring expands beyond a single commuting radius. Asynchronous discipline is less about avoiding human connection than about protecting collective attention as a scarce economic resource.`,
      vocabulary: [
        { word: 'asynchronous', definition: 'occurring independently in time without requiring immediate real-time presence', example: 'Asynchronous code reviews let teammates across time zones contribute calmly.' },
        { word: 'relentless', definition: 'continuing steadily without easing or pausing', example: 'Relentless notifications interrupt deep problem solving.' },
        { word: 'triage', definition: 'rapid prioritization of urgent tasks according to severity', example: 'A brief live call works well for incident triage.' },
        { word: 'enumerate', definition: 'to list items systematically one by one', example: 'The memo enumerates three migration risks and their mitigations.' },
        { word: 'friction', definition: 'unnecessary delay or effort inside a workflow', example: 'Clear templates reduce communication friction between teams.' },
        { word: 'compounding', definition: 'accumulating steadily so each improvement amplifies future gains', example: 'Searchable documentation delivers compounding value as a team grows.' },
      ],
      questions: [
        { question: 'What types of situations remain best suited for synchronous meetings?', answer: 'Ambiguous conflicts and rapid crisis triage' },
        { question: 'Why do asynchronous teams move proposals into structured written documents first?', answer: 'Writing clarifies assumptions, trade-offs, and concrete evidence' },
        { question: 'How do mature teams prevent slow multi-day back-and-forth threads?', answer: 'By setting response-time agreements and naming a single decision owner' },
        { question: 'What long-term onboarding advantage does written-first discipline create?', answer: 'New teammates can read searchable historical decision logs' },
      ],
      audioUrl: null,
      estimatedTime: 10,
    },
  ],
};

/**
 * 获取所有级别的阅读材料
 * @returns {Array}
 */
export const getAllReadingMaterials = () => {
  return Object.values(READING_MATERIALS).flat();
};

/**
 * 根据用户级别获取阅读材料
 * @param {string} level - 用户级别 (beginner, intermediate, advanced, all)
 * @returns {Array} 阅读材料列表
 */
export const getReadingMaterials = (level = 'beginner') => {
  if (level === 'all') {
    return getAllReadingMaterials();
  }
  return READING_MATERIALS[level] || READING_MATERIALS.beginner;
};

/**
 * 获取特定的阅读材料
 * @param {string} materialId - 材料ID
 * @param {string} level - 用户级别
 * @returns {Object|null} 阅读材料
 */
export const getReadingMaterial = (materialId, level = 'beginner') => {
  const materials = getReadingMaterials(level);
  return (
    materials.find((material) => material.id === materialId) ||
    getAllReadingMaterials().find((material) => material.id === materialId) ||
    null
  );
};

/**
 * 根据类别获取阅读材料
 * @param {string} category - 类别
 * @param {string} level - 用户级别
 * @returns {Array} 过滤后的阅读材料列表
 */
export const getMaterialsByCategory = (category, level = 'beginner') => {
  const materials = getReadingMaterials(level);
  return materials.filter((material) => material.category === category);
};

/**
 * 获取所有类别
 * @param {string} level - 用户级别
 * @returns {Array} 类别列表
 */
export const getCategories = (level = 'beginner') => {
  const materials = getReadingMaterials(level);
  const categories = new Set(materials.map((material) => material.category));
  return Array.from(categories);
};

/**
 * 搜索阅读材料
 * @param {string} query - 搜索关键词
 * @param {string} level - 用户级别
 * @returns {Array} 搜索结果
 */
export const searchMaterials = (query, level = 'beginner') => {
  const materials = getReadingMaterials(level);
  const searchQuery = String(query ?? '').trim().toLowerCase();
  if (!searchQuery) return materials;

  return materials.filter((material) => {
    return (
      material.title.toLowerCase().includes(searchQuery) ||
      material.content.toLowerCase().includes(searchQuery) ||
      material.category.toLowerCase().includes(searchQuery) ||
      material.vocabulary.some(
        (vocab) =>
          vocab.word.toLowerCase().includes(searchQuery) ||
          vocab.definition.toLowerCase().includes(searchQuery)
      )
    );
  });
};

/**
 * 在文章中查找指定单词所在的上下文句子和出现次数
 * @param {string} content - 文章正文
 * @param {string} word - 单词
 * @returns {{ sentence: string, occurrences: number }}
 */
export const findWordContext = (content, word) => {
  const clean = String(word ?? '').trim().toLowerCase();
  if (!content || !clean) {
    return { sentence: '', occurrences: 0 };
  }
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const wordRegex = new RegExp(`\\b${escaped}\\b`, 'gi');
  const matches = content.match(wordRegex);
  const occurrences = matches ? matches.length : 0;

  const sentences = content
    .replace(/\r?\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const sentence = sentences.find((s) => new RegExp(`\\b${escaped}\\b`, 'i').test(s)) || '';
  return { sentence, occurrences };
};

/**
 * 获取用户阅读历史
 * @returns {Array} 阅读历史记录
 */
export const getReadingHistory = () => {
  try {
    if (typeof localStorage === 'undefined') return [];
    const history = localStorage.getItem(READING_HISTORY_KEY);
    const parsed = history ? JSON.parse(history) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Error loading reading history:', error);
    return [];
  }
};

/**
 * 保存阅读记录
 * @param {Object} record - 阅读记录
 */
export const saveReadingRecord = (record) => {
  try {
    if (typeof localStorage === 'undefined') return;
    const history = getReadingHistory();
    const newRecord = {
      ...record,
      timestamp: new Date().toISOString(),
      id: Date.now(),
    };
    history.unshift(newRecord);
    const trimmedHistory = history.slice(0, 100);
    localStorage.setItem(READING_HISTORY_KEY, JSON.stringify(trimmedHistory));
  } catch (error) {
    console.error('Error saving reading record:', error);
  }
};

/**
 * 获取收藏词汇列表
 * @returns {Array<string>}
 */
export const getBookmarkedWords = () => {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(BOOKMARKED_WORDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((w) => typeof w === 'string' && w.trim().length > 0)
      : [];
  } catch (error) {
    console.error('Error loading bookmarks:', error);
    return [];
  }
};

/**
 * 保存收藏词汇列表
 * @param {Array<string>|Set<string>} words
 */
export const saveBookmarkedWords = (words) => {
  try {
    if (typeof localStorage === 'undefined') return;
    const normalized = Array.from(
      new Set(
        Array.from(words || [])
          .map((w) => String(w).trim().toLowerCase())
          .filter(Boolean)
      )
    );
    localStorage.setItem(BOOKMARKED_WORDS_KEY, JSON.stringify(normalized));
  } catch (error) {
    console.error('Error saving bookmarks:', error);
  }
};

/**
 * 读取未完成的测验草稿
 * @param {string} materialId
 * @returns {Object|null}
 */
export const getQuizDraft = (materialId) => {
  try {
    if (typeof localStorage === 'undefined' || !materialId) return null;
    const raw = localStorage.getItem(`${QUIZ_DRAFT_PREFIX}${materialId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.questions)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

/**
 * 保存未完成的测验草稿
 * @param {string} materialId
 * @param {{ questions: Array, selectedAnswers: Object, quizStep: number }} draft
 */
export const saveQuizDraft = (materialId, draft) => {
  try {
    if (typeof localStorage === 'undefined' || !materialId) return;
    localStorage.setItem(
      `${QUIZ_DRAFT_PREFIX}${materialId}`,
      JSON.stringify({
        ...draft,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    // Ignore storage quota errors for optional drafts.
  }
};

/**
 * 清除已完成或放弃的测验草稿
 * @param {string} materialId
 */
export const clearQuizDraft = (materialId) => {
  try {
    if (typeof localStorage === 'undefined' || !materialId) return;
    localStorage.removeItem(`${QUIZ_DRAFT_PREFIX}${materialId}`);
  } catch {
    // Ignore cleanup errors.
  }
};

/**
 * 生成阅读理解题
 * @param {string} content - 文章内容
 * @returns {Array} 生成的题目
 */
export const generateComprehensionQuestions = (content) => {
  const material = getAllReadingMaterials().find((item) => item.content === content);
  if (!material) return [];

  const options = material.questions.map((item) => item.answer);
  return material.questions.map((item, index) => {
    const choices = [...options];
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [choices[i], choices[j]] = [choices[j], choices[i]];
    }
    return {
      id: `${material.id}_${index}`,
      type: 'detail',
      question: item.question,
      options: choices,
      correctAnswer: choices.indexOf(item.answer),
    };
  });
};

/** Score the same question set shown to the learner. Unanswered items are wrong. */
export const scoreComprehensionQuiz = (questions, answers) => {
  const correctAnswers = questions.filter(
    (question, index) =>
      Number.isInteger(answers[index]) && answers[index] === question.correctAnswer
  ).length;
  return {
    score: questions.length ? Math.round((correctAnswers / questions.length) * 100) : 0,
    correctAnswers,
    totalQuestions: questions.length,
  };
};
