/**
 * 用户配置、本地学习记录、真实进度统计与校验导入/导出服务
 */

export const USER_PROFILE_KEY = 'english_learning_user_profile';
export const LEARNING_SESSION_KEY = 'english_learning_session';
export const READING_HISTORY_KEY = 'reading_history';
export const BOOKMARKED_WORDS_KEY = 'bookmarked_words';
export const QUIZ_DRAFT_PREFIX = 'reading_quiz_draft_';
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB

export const VALID_LEVELS = ['beginner', 'intermediate', 'advanced'];
export const VALID_LANGUAGES = ['en-US', 'en-GB', 'en-AU', 'en-CA'];
export const VALID_MODULE_TYPES = ['reading', 'speaking', 'conversation'];

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const DEFAULT_PREFERENCES = {
  theme: 'light',
  voiceSpeed: 1.0,
  voiceURI: '',
  autoPlay: true,
  language: 'en-US',
  dailyGoal: 30,
  notifications: {
    daily: true,
    achievements: true,
    reminders: false,
  },
  localControls: {
    autoSaveDrafts: true,
    confirmBeforeLeave: true,
  },
};

export const ACHIEVEMENT_DEFINITIONS = [
  {
    id: 'first_step',
    name: '初学者',
    description: '完成首次有效学习会话',
    icon: '🎯',
  },
  {
    id: 'thirty_minutes',
    name: '坚持者',
    description: '累计学习达到 30 分钟',
    icon: '⏰',
  },
  {
    id: 'week_streak',
    name: '七日连学',
    description: '连续 7 天保持学习记录',
    icon: '🔥',
  },
  {
    id: 'ten_hours',
    name: '英语达人',
    description: '累计学习达到 10 小时（600 分钟）',
    icon: '⭐',
  },
  {
    id: 'all_rounder',
    name: '全面练习者',
    description: '在阅读、口语与对话三个模块各完成至少 1 次练习',
    icon: '🧭',
  },
  {
    id: 'high_scorer',
    name: '高分表现',
    description: '任意单次练习得分达到 90 分及以上',
    icon: '🏆',
  },
];

const MODULE_META = {
  reading: { label: '阅读理解', color: '#1565c0' },
  speaking: { label: '口语跟读', color: '#c62828' },
  conversation: { label: '情景对话', color: '#2e7d32' },
};

const ALLOWED_TOP_PREF_KEYS = new Set([
  'theme',
  'voiceSpeed',
  'voiceURI',
  'autoPlay',
  'language',
  'dailyGoal',
]);

const ALLOWED_NESTED_PREF_KEYS = {
  notifications: new Set(['daily', 'achievements', 'reminders']),
  localControls: new Set(['autoSaveDrafts', 'confirmBeforeLeave']),
};

/**
 * 递归剥离危险原型键，防止原型链污染
 */
export const sanitizeDangerousKeys = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeDangerousKeys(item));
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const key of Object.keys(value)) {
      if (FORBIDDEN_KEYS.has(key)) continue;
      clean[key] = sanitizeDangerousKeys(value[key]);
    }
    return clean;
  }
  return value;
};

const clampNumber = (value, min, max, fallback) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
};

const sanitizeEntityId = (rawId, fallback) => {
  if (typeof rawId === 'string') {
    const trimmed = rawId.trim();
    if (trimmed.length > 0) return trimmed.slice(0, 128);
  }
  if (typeof rawId === 'number' && Number.isFinite(rawId)) {
    return rawId;
  }
  return fallback;
};

/**
 * 规范化偏好对象（永不允许出现空键名 preferences[""]）
 */
export const normalizePreferences = (rawPrefs = {}, fallbackDailyGoal = 30) => {
  const safe = rawPrefs && typeof rawPrefs === 'object' ? sanitizeDangerousKeys(rawPrefs) : {};
  const rawNotif =
    safe.notifications && typeof safe.notifications === 'object' ? safe.notifications : {};
  const rawLocal =
    safe.localControls && typeof safe.localControls === 'object' ? safe.localControls : {};

  const dailyGoal = Math.round(clampNumber(safe.dailyGoal, 10, 120, clampNumber(fallbackDailyGoal, 10, 120, 30)));
  const voiceSpeed = Math.round(clampNumber(safe.voiceSpeed, 0.5, 2.0, 1.0) * 10) / 10;
  const language = VALID_LANGUAGES.includes(safe.language) ? safe.language : 'en-US';
  const theme = safe.theme === 'dark' ? 'dark' : 'light';
  const voiceURI =
    typeof safe.voiceURI === 'string'
      ? safe.voiceURI
      : typeof safe.voiceId === 'string'
        ? safe.voiceId
        : '';

  return {
    theme,
    voiceSpeed,
    voiceURI,
    autoPlay: typeof safe.autoPlay === 'boolean' ? safe.autoPlay : true,
    language,
    dailyGoal,
    notifications: {
      daily: typeof rawNotif.daily === 'boolean' ? rawNotif.daily : true,
      achievements: typeof rawNotif.achievements === 'boolean' ? rawNotif.achievements : true,
      reminders: typeof rawNotif.reminders === 'boolean' ? rawNotif.reminders : false,
    },
    localControls: {
      autoSaveDrafts: typeof rawLocal.autoSaveDrafts === 'boolean' ? rawLocal.autoSaveDrafts : true,
      confirmBeforeLeave:
        typeof rawLocal.confirmBeforeLeave === 'boolean' ? rawLocal.confirmBeforeLeave : true,
    },
  };
};

/**
 * 创建默认用户配置
 */
export const createDefaultProfile = () => ({
  level: 'beginner',
  dailyGoal: DEFAULT_PREFERENCES.dailyGoal,
  totalMinutes: 0,
  streak: 0,
  lastActiveDate: null,
  sessions: [],
  achievements: [],
  preferences: { ...DEFAULT_PREFERENCES },
});

/**
 * 规范化完整用户配置，同步顶层 dailyGoal 与 preferences.dailyGoal
 */
export const normalizeUserProfile = (rawProfile) => {
  if (!rawProfile || typeof rawProfile !== 'object') {
    return createDefaultProfile();
  }
  const safe = sanitizeDangerousKeys(rawProfile);
  const level = VALID_LEVELS.includes(safe.level) ? safe.level : 'beginner';
  const fallbackGoal = clampNumber(safe.dailyGoal, 10, 120, DEFAULT_PREFERENCES.dailyGoal);
  const preferences = normalizePreferences(safe.preferences, fallbackGoal);

  const sessions = Array.isArray(safe.sessions)
    ? safe.sessions
        .filter((s) => s && typeof s === 'object' && VALID_MODULE_TYPES.includes(s.type))
        .map((s, idx) => ({
          id: sanitizeEntityId(s.id, Date.now() + idx),
          type: s.type,
          startTime:
            typeof s.startTime === 'string' && !Number.isNaN(Date.parse(s.startTime))
              ? s.startTime
              : new Date().toISOString(),
          endTime:
            typeof s.endTime === 'string' && !Number.isNaN(Date.parse(s.endTime))
              ? s.endTime
              : null,
          duration: Math.max(0, Math.round(clampNumber(s.duration, 0, 600, 0))),
          completed: Boolean(s.completed),
          score:
            typeof s.score === 'number' && Number.isFinite(s.score)
              ? Math.round(clampNumber(s.score, 0, 100, 0))
              : null,
        }))
    : [];

  const validAchievementIds = new Set(ACHIEVEMENT_DEFINITIONS.map((def) => def.id));
  const seenAchievements = new Set();
  const achievements = Array.isArray(safe.achievements)
    ? safe.achievements
        .filter((a) => a && typeof a === 'object' && validAchievementIds.has(a.id))
        .filter((a) => {
          if (seenAchievements.has(a.id)) return false;
          seenAchievements.add(a.id);
          return true;
        })
        .map((a) => {
          const def = ACHIEVEMENT_DEFINITIONS.find((d) => d.id === a.id);
          return {
            id: def.id,
            name: def.name,
            description: def.description,
            icon: def.icon,
            unlockedAt:
              typeof a.unlockedAt === 'string' && !Number.isNaN(Date.parse(a.unlockedAt))
                ? a.unlockedAt
                : new Date().toISOString(),
          };
        })
    : [];

  return {
    level,
    dailyGoal: preferences.dailyGoal,
    totalMinutes: Math.max(0, Math.round(clampNumber(safe.totalMinutes, 0, 1_000_000, 0))),
    streak: Math.max(0, Math.round(clampNumber(safe.streak, 0, 10_000, 0))),
    lastActiveDate:
      typeof safe.lastActiveDate === 'string' && !Number.isNaN(Date.parse(safe.lastActiveDate))
        ? safe.lastActiveDate
        : null,
    sessions,
    achievements,
    preferences,
  };
};

/**
 * 安全更新单个顶层偏好字段（拒绝空键或非法键）
 */
export const updatePreference = (preferences, key, value) => {
  const normalized = normalizePreferences(preferences);
  if (typeof key !== 'string' || !ALLOWED_TOP_PREF_KEYS.has(key)) {
    return normalized;
  }
  return normalizePreferences({ ...normalized, [key]: value }, normalized.dailyGoal);
};

/**
 * 安全更新分组偏好字段（notifications / localControls）
 */
export const updateNestedPreference = (preferences, group, key, value) => {
  const normalized = normalizePreferences(preferences);
  const allowedSet = ALLOWED_NESTED_PREF_KEYS[group];
  if (!allowedSet || !allowedSet.has(key)) {
    return normalized;
  }
  return normalizePreferences(
    {
      ...normalized,
      [group]: {
        ...normalized[group],
        [key]: Boolean(value),
      },
    },
    normalized.dailyGoal
  );
};

/**
 * 将新偏好应用到用户配置并保持顶层 dailyGoal 同步
 */
export const applyProfilePreferences = (profile, nextPreferences) => {
  const base = normalizeUserProfile(profile);
  const normalizedPrefs = normalizePreferences(nextPreferences, base.dailyGoal);
  return {
    ...base,
    dailyGoal: normalizedPrefs.dailyGoal,
    preferences: normalizedPrefs,
  };
};

/**
 * 加载用户配置
 * @returns {Object|null}
 */
export const loadUserProfile = () => {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(USER_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return normalizeUserProfile(parsed);
  } catch (error) {
    console.error('Error loading user profile:', error);
    return null;
  }
};

/**
 * 保存用户配置
 * @param {Object} profile
 */
export const saveUserProfile = (profile) => {
  try {
    if (typeof localStorage === 'undefined') return;
    const normalized = normalizeUserProfile(profile);
    localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(normalized));
  } catch (error) {
    console.error('Error saving user profile:', error);
  }
};

/**
 * 开始学习会话（仅允许 reading / speaking / conversation）
 * @param {string} type
 * @returns {Object|null}
 */
export const startLearningSession = (type) => {
  if (!VALID_MODULE_TYPES.includes(type)) {
    return null;
  }
  const session = {
    id: Date.now(),
    type,
    startTime: new Date().toISOString(),
    duration: 0,
    completed: false,
    score: null,
  };

  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(LEARNING_SESSION_KEY, JSON.stringify(session));
  }
  return session;
};

/**
 * 取消当前未完成的学习会话
 */
export const cancelLearningSession = () => {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(LEARNING_SESSION_KEY);
  }
};

/**
 * 结束学习会话并原子写入记录与成就（完成短会话至少计 1 分钟，确保首次成就正常解锁）
 * @param {number} score - 会话得分 (0-100)
 * @returns {Object|null} 更新后的用户配置
 */
export const endLearningSession = (score) => {
  try {
    if (typeof localStorage === 'undefined') return null;
    const sessionData = localStorage.getItem(LEARNING_SESSION_KEY);
    const userProfile = loadUserProfile();

    if (!sessionData || !userProfile) {
      return null;
    }

    const session = JSON.parse(sessionData);
    if (!VALID_MODULE_TYPES.includes(session.type)) {
      localStorage.removeItem(LEARNING_SESSION_KEY);
      return null;
    }

    const endTime = new Date();
    const elapsedMinutes = (endTime.getTime() - new Date(session.startTime).getTime()) / 60000;
    const duration = Math.max(1, Math.round(Number.isFinite(elapsedMinutes) ? elapsedMinutes : 1));
    const safeScore =
      typeof score === 'number' && Number.isFinite(score)
        ? Math.round(clampNumber(score, 0, 100, 0))
        : null;

    const completedSession = {
      ...session,
      endTime: endTime.toISOString(),
      duration,
      score: safeScore,
      completed: true,
    };

    const updatedProfile = {
      ...userProfile,
      totalMinutes: (userProfile.totalMinutes || 0) + duration,
      sessions: [...(userProfile.sessions || []), completedSession],
    };

    const today = endTime.toDateString();
    const lastActive = userProfile.lastActiveDate
      ? new Date(userProfile.lastActiveDate).toDateString()
      : null;

    if (lastActive === today) {
      updatedProfile.streak = Math.max(1, userProfile.streak || 1);
    } else if (isYesterday(userProfile.lastActiveDate, endTime)) {
      updatedProfile.streak = (userProfile.streak || 0) + 1;
    } else {
      updatedProfile.streak = 1;
    }

    updatedProfile.lastActiveDate = endTime.toISOString();
    updatedProfile.achievements = checkAchievements(updatedProfile);

    saveUserProfile(updatedProfile);
    localStorage.removeItem(LEARNING_SESSION_KEY);

    return updatedProfile;
  } catch (error) {
    console.error('Error ending learning session:', error);
    return null;
  }
};

const isYesterday = (dateString, referenceDate = new Date()) => {
  if (!dateString) return false;
  const date = new Date(dateString);
  const yesterday = new Date(referenceDate);
  yesterday.setDate(yesterday.getDate() - 1);
  return date.toDateString() === yesterday.toDateString();
};

/**
 * 依据真实会话统计计算已解锁成就
 * @param {Object} profile
 * @returns {Array}
 */
export const checkAchievements = (profile) => {
  const existing = Array.isArray(profile.achievements) ? [...profile.achievements] : [];
  const unlockedIds = new Set(existing.map((a) => a.id));
  const sessions = Array.isArray(profile.sessions) ? profile.sessions : [];
  const distinctModules = new Set(sessions.map((s) => s.type).filter((t) => VALID_MODULE_TYPES.includes(t)));
  const maxScore = sessions.reduce(
    (max, s) => (typeof s.score === 'number' && Number.isFinite(s.score) ? Math.max(max, s.score) : max),
    0
  );

  const unlockConditions = {
    first_step: (profile.totalMinutes || 0) >= 1 || sessions.length >= 1,
    thirty_minutes: (profile.totalMinutes || 0) >= 30,
    week_streak: (profile.streak || 0) >= 7,
    ten_hours: (profile.totalMinutes || 0) >= 600,
    all_rounder: distinctModules.size >= 3,
    high_scorer: maxScore >= 90,
  };

  for (const def of ACHIEVEMENT_DEFINITIONS) {
    if (unlockConditions[def.id] && !unlockedIds.has(def.id)) {
      existing.push({
        ...def,
        unlockedAt: new Date().toISOString(),
      });
      unlockedIds.add(def.id);
    }
  }

  return existing;
};

/**
 * 按模块计算真实完成次数、时长与平均得分（无数据时恒返回数组 []）
 * @param {Array} sessions
 * @returns {Array<{ type: string, label: string, color: string, count: number, totalMinutes: number, scoredCount: number, averageScore: number|null }>}
 */
export const computeModuleBreakdown = (sessions = []) => {
  if (!Array.isArray(sessions) || sessions.length === 0) {
    return [];
  }

  const buckets = new Map();
  for (const session of sessions) {
    if (!session || !VALID_MODULE_TYPES.includes(session.type)) continue;
    if (!buckets.has(session.type)) {
      const meta = MODULE_META[session.type] || { label: session.type, color: '#607d8b' };
      buckets.set(session.type, {
        type: session.type,
        label: meta.label,
        color: meta.color,
        count: 0,
        totalMinutes: 0,
        scoreSum: 0,
        scoredCount: 0,
      });
    }
    const bucket = buckets.get(session.type);
    bucket.count += 1;
    bucket.totalMinutes += Number.isFinite(Number(session.duration)) ? Number(session.duration) : 0;
    if (typeof session.score === 'number' && Number.isFinite(session.score)) {
      bucket.scoreSum += session.score;
      bucket.scoredCount += 1;
    }
  }

  return Array.from(buckets.values()).map((bucket) => ({
    type: bucket.type,
    label: bucket.label,
    color: bucket.color,
    count: bucket.count,
    totalMinutes: Math.round(bucket.totalMinutes),
    scoredCount: bucket.scoredCount,
    averageScore:
      bucket.scoredCount > 0 ? Math.round(bucket.scoreSum / bucket.scoredCount) : null,
  }));
};

/**
 * 获取学习统计
 */
export const getLearningStats = () => {
  const profile = loadUserProfile();
  if (!profile || !Array.isArray(profile.sessions) || profile.sessions.length === 0) {
    return {
      totalMinutes: profile?.totalMinutes || 0,
      totalSessions: 0,
      averageScore: 0,
      scoredSessionsCount: 0,
      sessionsByType: {},
      moduleBreakdown: [],
      recentActivity: [],
      allSessions: [],
      streak: profile?.streak || 0,
    };
  }

  const sessions = profile.sessions;
  const totalMinutes = profile.totalMinutes || 0;
  const totalSessions = sessions.length;
  const scoredSessions = sessions.filter(
    (s) => typeof s.score === 'number' && Number.isFinite(s.score)
  );
  const averageScore =
    scoredSessions.length > 0
      ? Math.round(
          scoredSessions.reduce((sum, session) => sum + session.score, 0) / scoredSessions.length
        )
      : 0;

  const sessionsByType = sessions.reduce((acc, session) => {
    acc[session.type] = (acc[session.type] || 0) + 1;
    return acc;
  }, {});

  const moduleBreakdown = computeModuleBreakdown(sessions);

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const sortedSessions = [...sessions].sort(
    (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
  );

  const recentActivity = sortedSessions.filter(
    (session) => new Date(session.startTime) >= sevenDaysAgo
  );

  return {
    totalMinutes,
    totalSessions,
    averageScore,
    scoredSessionsCount: scoredSessions.length,
    sessionsByType,
    moduleBreakdown,
    recentActivity,
    allSessions: sortedSessions,
    streak: profile.streak || 0,
  };
};

/**
 * 构建完整本地备份对象（包含 profile、preferences、reading_history、bookmarked_words）
 */
export const buildBackupPayload = (profile, readingHistory = [], bookmarkedWords = []) => {
  const normalizedProfile = normalizeUserProfile(profile);
  return {
    schemaVersion: 2,
    app: 'English Practice Studio',
    exportedAt: new Date().toISOString(),
    profile: normalizedProfile,
    preferences: normalizedProfile.preferences,
    readingHistory: Array.isArray(readingHistory) ? readingHistory.slice(0, 100) : [],
    bookmarkedWords: Array.isArray(bookmarkedWords)
      ? Array.from(
          new Set(
            bookmarkedWords
              .filter((w) => typeof w === 'string')
              .map((w) => w.trim().toLowerCase())
              .filter(Boolean)
          )
        )
      : [],
  };
};

/**
 * 严格校验导入的 JSON 备份文件（<= 2MB、防原型污染、校验核心 Schema）
 * @param {string} rawText
 * @param {number} [byteSize]
 * @returns {{ ok: boolean, data?: Object, error?: string }}
 */
export const validateImportBackup = (rawText, byteSize) => {
  if (typeof rawText !== 'string' || rawText.trim().length === 0) {
    return { ok: false, error: '导入文件为空，请选择有效的 JSON 备份文件。' };
  }

  const actualBytes = new TextEncoder().encode(rawText).byteLength;
  const declaredBytes = Number.isFinite(byteSize) ? byteSize : actualBytes;
  if (declaredBytes > MAX_IMPORT_BYTES || actualBytes > MAX_IMPORT_BYTES) {
    return { ok: false, error: '备份文件超过 2MB 上限，已拒绝导入。' };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText, (key, value) => {
      if (FORBIDDEN_KEYS.has(key)) return undefined;
      return value;
    });
  } catch {
    return { ok: false, error: 'JSON 格式损坏，无法解析备份文件。' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: '备份顶层结构无效，必须为 JSON 对象。' };
  }

  const sanitized = sanitizeDangerousKeys(parsed);
  if (!sanitized.profile || typeof sanitized.profile !== 'object' || Array.isArray(sanitized.profile)) {
    return { ok: false, error: '备份缺少有效的 profile 字段，请确认文件来源正确。' };
  }

  const rawProfile = sanitized.profile;
  if (rawProfile.level !== undefined && !VALID_LEVELS.includes(rawProfile.level)) {
    return { ok: false, error: '备份中的学习级别字段无效（仅支持 beginner / intermediate / advanced）。' };
  }
  if (rawProfile.sessions !== undefined && !Array.isArray(rawProfile.sessions)) {
    return { ok: false, error: '备份中的 sessions 字段格式无效，应为数组。' };
  }
  if (rawProfile.achievements !== undefined && !Array.isArray(rawProfile.achievements)) {
    return { ok: false, error: '备份中的 achievements 字段格式无效，应为数组。' };
  }
  if (
    sanitized.preferences !== undefined &&
    (typeof sanitized.preferences !== 'object' || sanitized.preferences === null || Array.isArray(sanitized.preferences))
  ) {
    return { ok: false, error: '备份中的 preferences 字段格式无效。' };
  }
  if (sanitized.readingHistory !== undefined && !Array.isArray(sanitized.readingHistory)) {
    return { ok: false, error: '备份中的 readingHistory 字段格式无效，应为数组。' };
  }
  if (sanitized.bookmarkedWords !== undefined && !Array.isArray(sanitized.bookmarkedWords)) {
    return { ok: false, error: '备份中的 bookmarkedWords 字段格式无效，应为字符串数组。' };
  }

  const mergedProfile = normalizeUserProfile({
    ...rawProfile,
    preferences: {
      ...(rawProfile.preferences && typeof rawProfile.preferences === 'object'
        ? rawProfile.preferences
        : {}),
      ...(sanitized.preferences || {}),
    },
  });

  const readingHistory = Array.isArray(sanitized.readingHistory)
    ? sanitized.readingHistory
        .filter((item) => item && typeof item === 'object' && typeof item.title === 'string')
        .slice(0, 100)
        .map((item, idx) => ({
          id: sanitizeEntityId(item.id, Date.now() + idx),
          materialId: typeof item.materialId === 'string' ? item.materialId : '',
          title: item.title.slice(0, 200),
          level: typeof item.level === 'string' ? item.level.slice(0, 32) : '',
          category: typeof item.category === 'string' ? item.category.slice(0, 64) : '',
          startTime:
            typeof item.startTime === 'string' && !Number.isNaN(Date.parse(item.startTime))
              ? item.startTime
              : new Date().toISOString(),
          endTime:
            typeof item.endTime === 'string' && !Number.isNaN(Date.parse(item.endTime))
              ? item.endTime
              : null,
          duration: Math.max(0, Math.round(clampNumber(item.duration, 0, 600, 0))),
          score:
            typeof item.score === 'number' && Number.isFinite(item.score)
              ? Math.round(clampNumber(item.score, 0, 100, 0))
              : 0,
          status: item.status === 'completed' ? 'completed' : 'started',
          timestamp:
            typeof item.timestamp === 'string' && !Number.isNaN(Date.parse(item.timestamp))
              ? item.timestamp
              : new Date().toISOString(),
        }))
    : null;

  const bookmarkedWords = Array.isArray(sanitized.bookmarkedWords)
    ? Array.from(
        new Set(
          sanitized.bookmarkedWords
            .filter((w) => typeof w === 'string')
            .map((w) => w.trim().toLowerCase())
            .filter((w) => w.length > 0 && w.length <= 64)
        )
      ).slice(0, 1000)
    : null;

  return {
    ok: true,
    data: {
      profile: mergedProfile,
      readingHistory,
      bookmarkedWords,
    },
  };
};

/**
 * 将已校验备份写入本地存储
 */
export const applyValidatedBackup = (validatedData) => {
  const normalizedProfile = normalizeUserProfile(validatedData.profile);
  saveUserProfile(normalizedProfile);

  if (typeof localStorage !== 'undefined') {
    if (Array.isArray(validatedData.readingHistory)) {
      localStorage.setItem(READING_HISTORY_KEY, JSON.stringify(validatedData.readingHistory));
    }
    if (Array.isArray(validatedData.bookmarkedWords)) {
      localStorage.setItem(BOOKMARKED_WORDS_KEY, JSON.stringify(validatedData.bookmarkedWords));
    }
  }

  return normalizedProfile;
};

/**
 * 精准清除本应用自有 localStorage 键，绝不误伤同源下其他应用的数据
 * @returns {Array<string>} 实际删除的键列表
 */
export const clearAppLocalStorage = () => {
  if (typeof localStorage === 'undefined') return [];

  const keysToDelete = new Set([
    USER_PROFILE_KEY,
    LEARNING_SESSION_KEY,
    READING_HISTORY_KEY,
    BOOKMARKED_WORDS_KEY,
  ]);

  try {
    if (typeof localStorage.length === 'number' && typeof localStorage.key === 'function') {
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (typeof key === 'string' && key.startsWith(QUIZ_DRAFT_PREFIX)) {
          keysToDelete.add(key);
        }
      }
    } else {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith(QUIZ_DRAFT_PREFIX)) {
          keysToDelete.add(key);
        }
      }
    }
  } catch {
    // Fallback to known static keys when enumeration is restricted.
  }

  const removed = [];
  for (const key of keysToDelete) {
    try {
      if (localStorage.getItem(key) !== null) {
        localStorage.removeItem(key);
        removed.push(key);
      }
    } catch {
      // Ignore individual key removal errors.
    }
  }
  return removed;
};
