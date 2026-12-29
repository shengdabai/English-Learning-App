import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  getReadingMaterials,
  generateComprehensionQuestions,
  findWordContext,
  saveQuizDraft,
  getQuizDraft,
  clearQuizDraft,
  saveBookmarkedWords,
  getBookmarkedWords,
} from '../src/services/readingService.js';
import {
  getPronunciationMaterials,
  getAvailableVoices,
  analyzeShadowReading,
} from '../src/services/speechService.js';
import {
  MAX_IMPORT_BYTES,
  ACHIEVEMENT_DEFINITIONS,
  createDefaultProfile,
  normalizeUserProfile,
  updatePreference,
  updateNestedPreference,
  applyProfilePreferences,
  startLearningSession,
  endLearningSession,
  computeModuleBreakdown,
  getLearningStats,
  buildBackupPayload,
  validateImportBackup,
  applyValidatedBackup,
  clearAppLocalStorage,
  USER_PROFILE_KEY,
  LEARNING_SESSION_KEY,
  READING_HISTORY_KEY,
  BOOKMARKED_WORDS_KEY,
  QUIZ_DRAFT_PREFIX,
} from '../src/services/userService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function withMockLocalStorage(fn) {
  const store = new Map();
  const prev = globalThis.localStorage;
  globalThis.localStorage = {
    get length() {
      return store.size;
    },
    key: (index) => Array.from(store.keys())[index] ?? null,
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
  try {
    return fn(store);
  } finally {
    if (prev === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prev;
  }
}

test('readingService provides authentic advanced C1 passages with unique questions', () => {
  const beginner = getReadingMaterials('beginner');
  const advanced = getReadingMaterials('advanced');

  assert.ok(advanced.length >= 2);
  assert.notEqual(advanced[0].id, beginner[0].id);

  for (const passage of advanced) {
    assert.equal(passage.level, 'C1');
    assert.equal(passage.difficulty, 'advanced');
    assert.ok(passage.vocabulary.length >= 5);
    const questions = generateComprehensionQuestions(passage.content);
    assert.equal(questions.length, passage.questions.length);
    questions.forEach((q, idx) => {
      assert.equal(q.options[q.correctAnswer], passage.questions[idx].answer);
      assert.equal(new Set(q.options).size, q.options.length);
    });
  }

  const ctx = findWordContext(advanced[0].content, 'resilience');
  assert.ok(ctx.occurrences >= 1);
  assert.match(ctx.sentence, /resilience/i);
});

test('readingService persists quiz drafts and normalized bookmarks cleanly', () => {
  withMockLocalStorage(() => {
    saveQuizDraft('advanced_001', {
      questions: [{ id: 'q1', options: ['A', 'B'], correctAnswer: 0 }],
      selectedAnswers: { 0: 0 },
      quizStep: 0,
    });
    const loaded = getQuizDraft('advanced_001');
    assert.equal(loaded.selectedAnswers[0], 0);
    clearQuizDraft('advanced_001');
    assert.equal(getQuizDraft('advanced_001'), null);

    saveBookmarkedWords([' Empathy ', 'empathy', 'Resilience', '']);
    assert.deepEqual(getBookmarkedWords(), ['empathy', 'resilience']);
  });
});

test('speechService provides advanced C1 drills and uses standard voiceURI', () => {
  const beginner = getPronunciationMaterials('beginner');
  const advanced = getPronunciationMaterials('advanced');
  assert.ok(advanced.length >= 3);
  assert.notEqual(advanced[0].id, beginner[0].id);
  assert.ok(advanced.every((item) => item.level === 'advanced' && item.difficulty === 'hard'));

  const prevWindow = globalThis.window;
  globalThis.window = {
    speechSynthesis: {
      getVoices: () => [
        { voiceURI: 'com.apple.voice.samantha', name: 'Samantha', lang: 'en-US', localService: true },
        { voiceURI: 'com.apple.voice.daniel', name: 'Daniel', lang: 'en-GB', localService: true },
        { voiceURI: 'com.apple.voice.tingting', name: 'Tingting', lang: 'zh-CN', localService: true },
      ],
    },
  };
  try {
    const voices = getAvailableVoices();
    assert.equal(voices.length, 2);
    assert.equal(voices[0].voiceURI, 'com.apple.voice.samantha');
    assert.equal('voiceId' in voices[0], false);
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }

  const analysis = analyzeShadowReading(
    'Hello, how are you today?',
    'hello how are you today',
    1000,
    1000
  );
  assert.equal(analysis.score, 100);
  assert.ok(Number.isFinite(analysis.speed.wpm) && analysis.speed.wpm > 0);
  assert.ok(Number.isFinite(analysis.duration) && analysis.duration >= 0.5);
});

test('Settings preference updates write real keys, never preferences[""], and sync dailyGoal', () => {
  const base = createDefaultProfile();
  let prefs = updatePreference(base.preferences, 'dailyGoal', 45);
  prefs = updatePreference(prefs, 'language', 'en-GB');
  prefs = updatePreference(prefs, 'voiceSpeed', 1.3);
  prefs = updatePreference(prefs, 'voiceURI', 'com.apple.voice.daniel');
  prefs = updatePreference(prefs, 'autoPlay', false);
  prefs = updatePreference(prefs, '', 999); // ignored safely
  prefs = updateNestedPreference(prefs, 'notifications', 'daily', false);

  assert.equal(Object.prototype.hasOwnProperty.call(prefs, ''), false);
  assert.equal(prefs.dailyGoal, 45);
  assert.equal(prefs.language, 'en-GB');
  assert.equal(prefs.voiceSpeed, 1.3);
  assert.equal(prefs.voiceURI, 'com.apple.voice.daniel');
  assert.equal(prefs.autoPlay, false);
  assert.equal(prefs.notifications.daily, false);

  const updatedProfile = applyProfilePreferences(base, prefs);
  assert.equal(updatedProfile.dailyGoal, 45);
  assert.equal(updatedProfile.preferences.dailyGoal, 45);

  const sanitizedLegacy = normalizeUserProfile({
    level: 'advanced',
    dailyGoal: 30,
    preferences: { '': 'corrupted', dailyGoal: 60 },
  });
  assert.equal(Object.prototype.hasOwnProperty.call(sanitizedLegacy.preferences, ''), false);
  assert.equal(sanitizedLegacy.dailyGoal, 60);
});

test('JSON import enforces <= 2MB cap, schema validation, strips __proto__, and restores history & bookmarks', () => {
  const oversized = 'a'.repeat(MAX_IMPORT_BYTES + 10);
  assert.equal(validateImportBackup(oversized, oversized.length).ok, false);
  assert.equal(validateImportBackup('{broken json', 12).ok, false);
  assert.equal(validateImportBackup('{"hello":"world"}', 17).ok, false);
  assert.equal(
    validateImportBackup(JSON.stringify({ profile: { level: 'expert' } }), 40).ok,
    false
  );

  const maliciousRaw =
    '{"profile":{"level":"advanced","dailyGoal":50,"totalMinutes":40,"streak":3,"sessions":[],"achievements":[],"__proto__":{"polluted":"yes"},"constructor":{"bad":1}},"preferences":{"voiceSpeed":1.2,"dailyGoal":50},"readingHistory":[{"title":"Test Passage","status":"completed","score":90}],"bookmarkedWords":["Resilience","empathy"]}';

  const validated = validateImportBackup(maliciousRaw, maliciousRaw.length);
  assert.equal(validated.ok, true);
  assert.equal(({}).polluted, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(validated.data.profile, '__proto__'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(validated.data.profile, 'constructor'), false);
  assert.equal(validated.data.profile.level, 'advanced');
  assert.equal(validated.data.profile.dailyGoal, 50);
  assert.deepEqual(validated.data.bookmarkedWords, ['resilience', 'empathy']);
  assert.equal(validated.data.readingHistory.length, 1);

  withMockLocalStorage(() => {
    const restored = applyValidatedBackup(validated.data);
    assert.equal(restored.level, 'advanced');
    assert.equal(JSON.parse(localStorage.getItem(READING_HISTORY_KEY)).length, 1);
    assert.deepEqual(JSON.parse(localStorage.getItem(BOOKMARKED_WORDS_KEY)), [
      'resilience',
      'empathy',
    ]);

    const exported = buildBackupPayload(
      restored,
      JSON.parse(localStorage.getItem(READING_HISTORY_KEY)),
      JSON.parse(localStorage.getItem(BOOKMARKED_WORDS_KEY))
    );
    assert.equal(exported.schemaVersion, 2);
    assert.equal(exported.readingHistory.length, 1);
    assert.deepEqual(exported.bookmarkedWords, ['resilience', 'empathy']);
  });
});

test('Speaking & Conversation sessions record >= 1 min, unlock first_step, and compute real per-module averages', () => {
  withMockLocalStorage(() => {
    const fresh = createDefaultProfile();
    localStorage.setItem('english_learning_user_profile', JSON.stringify(fresh));

    // Orphan progress session is rejected
    assert.equal(startLearningSession('progress'), null);

    // Speaking session 1: 60
    assert.ok(startLearningSession('speaking'));
    let profile = endLearningSession(60);
    assert.equal(profile.sessions.length, 1);
    assert.ok(profile.sessions[0].duration >= 1);
    assert.ok(profile.achievements.some((a) => a.id === 'first_step'));

    // Speaking session 2: 100 -> speaking avg = 80
    assert.ok(startLearningSession('speaking'));
    profile = endLearningSession(100);
    assert.ok(profile.achievements.some((a) => a.id === 'high_scorer'));

    // Conversation session: 90
    assert.ok(startLearningSession('conversation'));
    profile = endLearningSession(90);

    // Reading session: 70 -> unlocks all_rounder
    assert.ok(startLearningSession('reading'));
    profile = endLearningSession(70);
    assert.ok(profile.achievements.some((a) => a.id === 'all_rounder'));

    const stats = getLearningStats();
    assert.equal(stats.totalSessions, 4);
    assert.equal(stats.averageScore, 80); // (60+100+90+70)/4

    const byType = Object.fromEntries(stats.moduleBreakdown.map((m) => [m.type, m]));
    assert.equal(byType.speaking.averageScore, 80);
    assert.equal(byType.conversation.averageScore, 90);
    assert.equal(byType.reading.averageScore, 70);

    // Empty sessions return array [], never {}
    assert.deepEqual(computeModuleBreakdown([]), []);
    assert.equal(Array.isArray(computeModuleBreakdown(null)), true);
  });

  assert.equal(ACHIEVEMENT_DEFINITIONS.length, 6);
  assert.equal(
    ACHIEVEMENT_DEFINITIONS.some((def) => def.name.includes('一周勇士')),
    false
  );
});

test('clearAppLocalStorage removes only app-owned keys and preserves unrelated same-origin keys', () => {
  withMockLocalStorage(() => {
    localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(createDefaultProfile()));
    localStorage.setItem(LEARNING_SESSION_KEY, JSON.stringify({ id: 1, type: 'reading' }));
    localStorage.setItem(READING_HISTORY_KEY, JSON.stringify([{ title: 'A' }]));
    localStorage.setItem(BOOKMARKED_WORDS_KEY, JSON.stringify(['resilience']));
    localStorage.setItem(`${QUIZ_DRAFT_PREFIX}beginner_001`, JSON.stringify({ quizStep: 1 }));
    localStorage.setItem(`${QUIZ_DRAFT_PREFIX}advanced_002`, JSON.stringify({ quizStep: 2 }));
    localStorage.setItem('other_app_state', JSON.stringify({ keep: true }));
    localStorage.setItem('another_repo_theme', 'dark');

    const removed = clearAppLocalStorage();
    assert.equal(removed.length, 6);
    assert.equal(localStorage.getItem(USER_PROFILE_KEY), null);
    assert.equal(localStorage.getItem(LEARNING_SESSION_KEY), null);
    assert.equal(localStorage.getItem(READING_HISTORY_KEY), null);
    assert.equal(localStorage.getItem(BOOKMARKED_WORDS_KEY), null);
    assert.equal(localStorage.getItem(`${QUIZ_DRAFT_PREFIX}beginner_001`), null);
    assert.equal(localStorage.getItem(`${QUIZ_DRAFT_PREFIX}advanced_002`), null);

    // Unrelated same-origin keys must remain untouched
    assert.equal(localStorage.getItem('other_app_state'), JSON.stringify({ keep: true }));
    assert.equal(localStorage.getItem('another_repo_theme'), 'dark');
  });
});

test('import validation rejects object-typed ids and preserves valid primitive ids', () => {
  const payload = JSON.stringify({
    profile: {
      level: 'intermediate',
      dailyGoal: 30,
      totalMinutes: 10,
      streak: 1,
      sessions: [
        { id: { nested: 'object-id' }, type: 'reading', startTime: '2026-12-29T00:00:00.000Z', duration: 5, score: 80, completed: true },
        { id: 'session-ok-2', type: 'speaking', startTime: '2026-12-29T01:00:00.000Z', duration: 5, score: 90, completed: true },
        { id: 42, type: 'conversation', startTime: '2026-12-29T02:00:00.000Z', duration: 5, score: 75, completed: true },
      ],
      achievements: [],
    },
    readingHistory: [
      { id: { evil: true }, title: 'Passage A', status: 'completed', score: 88 },
      { id: '   ', title: 'Passage B', status: 'completed', score: 77 },
      { id: 'hist-valid', title: 'Passage C', status: 'completed', score: 92 },
    ],
  });

  const validated = validateImportBackup(payload, payload.length);
  assert.equal(validated.ok, true);
  assert.equal(typeof validated.data.profile.sessions[0].id, 'number');
  assert.equal(validated.data.profile.sessions[1].id, 'session-ok-2');
  assert.equal(validated.data.profile.sessions[2].id, 42);
  assert.equal(typeof validated.data.readingHistory[0].id, 'number');
  assert.equal(typeof validated.data.readingHistory[1].id, 'number');
  assert.equal(validated.data.readingHistory[2].id, 'hist-valid');
});

test('Static safety, honest positioning, and GEO/CI deliverables hold across repo', () => {
  const walk = (dir) => {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'build') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walk(full));
      else out.push(full);
    }
    return out;
  };

  const repoFiles = walk(ROOT).filter((f) =>
    /\.(jsx?|mjs|html|css|md|json|txt|xml|yml)$/.test(f) && !f.endsWith('package-lock.json')
  );

  // Exclude this test file itself when checking forbidden strings
  const checkedFiles = repoFiles.filter((f) => path.resolve(f) !== path.resolve(__filename));

  const forbiddenPatterns = [
    /\.innerHTML\b/,
    /AI发音|AI对话|AI驱动|AI英语|AI-powered|AI学习|AI回复|AI辅助/i,
    /一周勇士/,
    /本周目标\s*80%/,
    /北京|上海|深圳|杭州|广州/,
  ];

  for (const file of checkedFiles) {
    const content = fs.readFileSync(file, 'utf8');
    for (const pattern of forbiddenPatterns) {
      assert.equal(
        pattern.test(content),
        false,
        `Forbidden pattern ${pattern} matched in ${path.relative(ROOT, file)}`
      );
    }
    if (file.includes(`${path.sep}src${path.sep}`)) {
      assert.equal(/window\.confirm\s*\(/.test(content), false, `window.confirm in ${file}`);
      assert.equal(/window\.location\.href\s*=/.test(content), false, `window.location.href in ${file}`);
      assert.equal(/localStorage\.clear\s*\(/.test(content), false, `localStorage.clear() in ${file}`);
      assert.equal(/label="85%"/.test(content), false, `Hardcoded 85% in ${file}`);
    }
  }

  // Required public GEO/static assets and CI workflow
  const requiredFiles = [
    'public/favicon.svg',
    'public/og-card.svg',
    'public/manifest.json',
    'public/llms.txt',
    'public/robots.txt',
    'public/sitemap.xml',
    '.github/workflows/ci.yml',
  ];
  for (const rel of requiredFiles) {
    assert.equal(fs.existsSync(path.join(ROOT, rel)), true, `Missing required file: ${rel}`);
  }

  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/manifest.json'), 'utf8'));
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0);
  for (const icon of manifest.icons) {
    const iconPath = path.join(ROOT, 'public', icon.src.replace(/^\//, ''));
    assert.equal(fs.existsSync(iconPath), true, `Broken manifest icon: ${icon.src}`);
  }

  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(indexHtml, /rel="canonical"/);
  assert.match(indexHtml, /"@type": "WebApplication"/);
  assert.match(indexHtml, /"@type": "FAQPage"/);
  assert.equal(/og:url"\s+content=""/.test(indexHtml), false);
});
