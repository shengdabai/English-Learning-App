/**
 * 浏览器原生 Web Speech API 语音识别与朗读服务
 * 提供标准朗读示范、转写匹配参考评分与影子跟读练习材料
 */

const SPEECH_RECOGNITION_CONFIG = {
  lang: 'en-US',
  continuous: false,
  interimResults: true,
  maxAlternatives: 3,
};

const PRONUNCIATION_CRITERIA = {
  excellent: { min: 90, max: 100, message: '转写匹配度优秀！语序与完整度表现出色。', emoji: '🎉' },
  good: { min: 75, max: 89, message: '转写匹配良好！继续打磨连读与重音。', emoji: '😊' },
  fair: { min: 60, max: 74, message: '部分转写匹配，建议先听示范再分段跟读。', emoji: '📝' },
  needs_improvement: { min: 0, max: 59, message: '匹配度偏低，请对照原句放慢语速练习。', emoji: '🎧' },
};

/**
 * 检查浏览器语音支持
 * @returns {{ speechRecognition: boolean, speechSynthesis: boolean }}
 */
export const checkSpeechSupport = () => {
  if (typeof window === 'undefined') {
    return { speechRecognition: false, speechSynthesis: false };
  }
  return {
    speechRecognition: 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window,
    speechSynthesis: 'speechSynthesis' in window,
  };
};

/**
 * 取消当前正在播放的语音合成
 */
export const cancelSpeechSynthesis = () => {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser synthesis cancel errors on teardown.
    }
  }
};

/**
 * 开始语音识别
 * @param {Function} onResult - 识别结果回调
 * @param {Function} onError - 错误回调
 * @param {Object} options - 配置选项
 * @returns {Object|null} 识别器实例
 */
export const startSpeechRecognition = (onResult, onError, options = {}) => {
  try {
    if (typeof window === 'undefined') {
      throw new Error('Speech recognition is only available in a browser');
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      throw new Error('当前浏览器不支持 Web Speech 语音识别');
    }

    const recognition = new SpeechRecognition();
    recognition.lang = options.lang || SPEECH_RECOGNITION_CONFIG.lang;
    recognition.continuous = SPEECH_RECOGNITION_CONFIG.continuous;
    recognition.interimResults = SPEECH_RECOGNITION_CONFIG.interimResults;
    recognition.maxAlternatives = SPEECH_RECOGNITION_CONFIG.maxAlternatives;

    recognition.onresult = (event) => {
      const results = Array.from(event.results);
      const transcript = results.map((result) => result[0]?.transcript || '').join(' ');
      const firstResult = results[0];
      const alternatives = firstResult
        ? Array.from(firstResult).map((alt) => ({
            transcript: alt.transcript,
            confidence: alt.confidence,
          }))
        : [];

      onResult({
        transcript: transcript.trim(),
        confidence: firstResult?.[0]?.confidence || 0,
        isFinal: Boolean(event.results[event.results.length - 1]?.isFinal),
        alternatives,
      });
    };

    recognition.onerror = (event) => {
      const permissionErrors = new Set(['not-allowed', 'service-not-allowed', 'audio-capture']);
      const errorMessages = {
        'no-speech': '未检测到语音输入，请靠近麦克风重试。',
        'audio-capture': '未检测到可用麦克风设备，请检查系统音频输入权限。',
        'not-allowed': '麦克风权限已被浏览器拒绝，请在地址栏站点设置中允许麦克风访问。',
        'service-not-allowed': '浏览器语音识别服务被禁用，请检查站点权限设置。',
        network: '浏览器语音识别服务需要网络连接，当前处于离线或网络受限状态。',
        aborted: '语音识别已取消。',
      };

      const message = errorMessages[event.error] || `语音识别错误：${event.error}`;
      onError({
        type: event.error,
        message,
        permissionDenied: permissionErrors.has(event.error),
      });
    };

    recognition.onend = () => {
      if (typeof options.onEnd === 'function') {
        options.onEnd();
      }
    };

    recognition.start();
    return recognition;
  } catch (error) {
    onError({
      type: 'init_error',
      message: error?.message || '无法启动语音识别',
      permissionDenied: false,
    });
    return null;
  }
};

/**
 * 停止语音识别
 * @param {Object} recognition - 识别器实例
 */
export const stopSpeechRecognition = (recognition) => {
  if (!recognition) return;
  try {
    if (typeof recognition.stop === 'function') {
      recognition.stop();
    }
  } catch {
    // Ignore stop calls on already-inactive instances.
  }
};

/**
 * 立即中断语音识别（用于页面卸载或用户取消）
 * @param {Object} recognition - 识别器实例
 */
export const abortSpeechRecognition = (recognition) => {
  if (!recognition) return;
  try {
    if (typeof recognition.abort === 'function') {
      recognition.abort();
    } else if (typeof recognition.stop === 'function') {
      recognition.stop();
    }
  } catch {
    // Ignore abort errors during cleanup.
  }
};

/**
 * 文本转语音（使用标准 voice.voiceURI / voice.name 选择音色）
 * @param {string} text - 要朗读的文本
 * @param {Object} options - 语音选项
 * @returns {Promise<void>}
 */
export const textToSpeech = (text, options = {}) => {
  return new Promise((resolve, reject) => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        reject(new Error('当前浏览器不支持语音朗读（speechSynthesis）'));
        return;
      }

      const synth = window.speechSynthesis;
      synth.cancel();

      const utterance = new SpeechSynthesisUtterance(String(text ?? ''));
      const targetLang = options.lang || 'en-US';
      const rawRate = Number(options.rate);
      utterance.lang = targetLang;
      utterance.rate = Number.isFinite(rawRate) ? Math.min(2.0, Math.max(0.5, rawRate)) : 1.0;
      utterance.pitch = Number.isFinite(Number(options.pitch)) ? Number(options.pitch) : 1.0;
      utterance.volume = Number.isFinite(Number(options.volume)) ? Number(options.volume) : 1.0;

      const voices = typeof synth.getVoices === 'function' ? synth.getVoices() : [];
      const requestedVoiceURI = options.voiceURI || '';
      if (voices.length > 0) {
        let matched = null;
        if (requestedVoiceURI) {
          matched = voices.find(
            (v) => v.voiceURI === requestedVoiceURI || v.name === requestedVoiceURI
          );
        }
        if (!matched) {
          matched =
            voices.find((v) => v.lang === targetLang) ||
            voices.find((v) => v.lang?.toLowerCase().startsWith(targetLang.slice(0, 2).toLowerCase()));
        }
        if (matched) {
          utterance.voice = matched;
        }
      }

      utterance.onend = () => resolve();
      utterance.onerror = (event) => {
        if (event.error === 'canceled' || event.error === 'interrupted') {
          resolve();
          return;
        }
        reject(new Error(`语音朗读错误：${event.error}`));
      };

      synth.speak(utterance);
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * 获取可用英语语音列表（严格使用标准 voice.voiceURI 与 voice.name）
 * @returns {Array<{ voiceURI: string, name: string, lang: string, localService: boolean, displayName: string }>}
 */
export const getAvailableVoices = () => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  const synth = window.speechSynthesis;
  const voices = typeof synth.getVoices === 'function' ? synth.getVoices() : [];
  const seen = new Set();

  return voices
    .filter((voice) => voice && typeof voice.lang === 'string' && voice.lang.toLowerCase().includes('en'))
    .map((voice) => {
      const voiceURI = voice.voiceURI || voice.name || `${voice.lang}-default`;
      return {
        voiceURI,
        name: voice.name || voiceURI,
        lang: voice.lang,
        localService: Boolean(voice.localService),
        displayName: `${voice.name || voiceURI} (${voice.lang})`,
      };
    })
    .filter((voice) => {
      if (seen.has(voice.voiceURI)) return false;
      seen.add(voice.voiceURI);
      return true;
    });
};

/**
 * 规范化英文词序列（忽略标点差异，避免 ASR 省去标点导致的误扣分）
 * @param {string} text
 * @returns {Array<string>}
 */
const tokenizeWords = (text) => {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[^\w\s']/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 0);
};

/**
 * 转写匹配参考评分（透明声明：基于转写文本相似度、置信度与完整度，非声学音素级评测）
 * @param {string} targetText - 目标文本
 * @param {string} userText - 用户转写文本
 * @param {Object} analysis - 附加分析数据
 * @returns {Object} 参考评分结果
 */
export const calculatePronunciationScore = (targetText, userText, analysis = {}) => {
  targetText = String(targetText ?? '').trim();
  userText = String(userText ?? '').trim();

  const similarityScore = calculateTextSimilarity(targetText, userText);
  const confidence =
    analysis && typeof analysis.confidence === 'number' && Number.isFinite(analysis.confidence)
      ? Math.max(0, Math.min(1, analysis.confidence))
      : 1;
  const baseScore = similarityScore * (0.8 + 0.2 * confidence);

  let finalScore = baseScore;
  const targetTokens = tokenizeWords(targetText);
  const userTokens = tokenizeWords(userText);
  const completenessRatio = targetTokens.length ? userTokens.length / targetTokens.length : 0;

  if (completenessRatio < 0.5) {
    finalScore *= 0.7;
  } else if (completenessRatio > 1.5) {
    finalScore *= 0.8;
  }

  finalScore = Math.round(Math.min(100, Math.max(0, finalScore)));

  const grade =
    Object.keys(PRONUNCIATION_CRITERIA).find((key) => {
      const criteria = PRONUNCIATION_CRITERIA[key];
      return finalScore >= criteria.min && finalScore <= criteria.max;
    }) || 'needs_improvement';

  return {
    score: finalScore,
    grade,
    feedback: PRONUNCIATION_CRITERIA[grade],
    similarity: similarityScore,
    completeness: completenessRatio,
    suggestions: generateSuggestions(grade, userText, targetText),
  };
};

const calculateTextSimilarity = (text1, text2) => {
  const words1 = tokenizeWords(text1);
  const words2 = tokenizeWords(text2);

  if (words1.length === 0 || words2.length === 0) return 0;

  const counts = (words) =>
    words.reduce((map, word) => map.set(word, (map.get(word) || 0) + 1), new Map());
  const left = counts(words1);
  const right = counts(words2);
  const vocabulary = new Set([...left.keys(), ...right.keys()]);

  let intersection = 0;
  let union = 0;
  for (const word of vocabulary) {
    intersection += Math.min(left.get(word) || 0, right.get(word) || 0);
    union += Math.max(left.get(word) || 0, right.get(word) || 0);
  }
  const jaccardSimilarity = union > 0 ? intersection / union : 0;

  let matchedPairs = 0;
  for (let i = 0; i < Math.min(words1.length, words2.length); i++) {
    if (words1[i] === words2[i]) {
      matchedPairs++;
    }
  }
  const orderSimilarity = matchedPairs / Math.max(words1.length, words2.length);

  return Math.round((jaccardSimilarity * 0.7 + orderSimilarity * 0.3) * 100);
};

const generateSuggestions = (grade, userText, targetText) => {
  const suggestions = [];
  const userWords = tokenizeWords(userText);
  const targetWords = tokenizeWords(targetText);

  switch (grade) {
    case 'needs_improvement':
      suggestions.push('先点击示范朗读，逐词跟读再连成完整句子。');
      suggestions.push('放慢语速，确保每个关键词发音清晰。');
      break;
    case 'fair':
      suggestions.push('注意词尾辅音与重读音节，避免漏词。');
      suggestions.push('可调低朗读语速到 0.8x 进行分段跟读。');
      break;
    case 'good':
      suggestions.push('整体准确度较好，可继续练习自然停顿与语调起伏。');
      break;
    case 'excellent':
      suggestions.push('表现很棒！可以尝试更高难度的跟读句子。');
      break;
    default:
      break;
  }

  const missedWords = targetWords.filter((word) => !userWords.includes(word));
  if (missedWords.length > 0 && missedWords.length <= 5) {
    suggestions.push(`重点检查以下词汇：${Array.from(new Set(missedWords)).join(', ')}`);
  }

  if (targetWords.length > 0) {
    if (userWords.length > targetWords.length * 1.5) {
      suggestions.push('识别结果包含多余内容，建议在安静环境中重试。');
    } else if (userWords.length < targetWords.length * 0.5) {
      suggestions.push('识别内容偏短，请完整朗读整句后再停止。');
    }
  }

  return suggestions;
};

/**
 * 影子跟读参考分析
 * @param {string} targetText - 目标文本
 * @param {string} userText - 用户跟读转写结果
 * @param {number} startTime - 毫秒时间戳
 * @param {number} endTime - 毫秒时间戳
 * @returns {Object} 跟读分析结果
 */
export const analyzeShadowReading = (targetText, userText, startTime, endTime) => {
  const validRange =
    Number.isFinite(startTime) && Number.isFinite(endTime) && endTime > startTime;
  const duration = Math.max(0.5, validRange ? (endTime - startTime) / 1000 : 1);

  const targetWords = tokenizeWords(targetText);
  const userWords = tokenizeWords(userText);
  const wordsPerMinute = userWords.length > 0 ? (userWords.length / duration) * 60 : 0;

  const pronunciationScore = calculatePronunciationScore(targetText, userText);

  let speedGrade;
  if (wordsPerMinute < 95) {
    speedGrade = '偏慢';
  } else if (wordsPerMinute <= 160) {
    speedGrade = '适中';
  } else if (wordsPerMinute <= 200) {
    speedGrade = '偏快';
  } else {
    speedGrade = '过快';
  }

  const rhythmScore = calculateRhythmScore(targetText, userText);
  const completenessPercent =
    targetWords.length > 0 ? Math.min(100, Math.round((userWords.length / targetWords.length) * 100)) : 0;

  return {
    ...pronunciationScore,
    speed: {
      wpm: Math.round(wordsPerMinute),
      grade: speedGrade,
      targetWpm: 140,
    },
    rhythm: rhythmScore,
    duration: Math.round(duration * 10) / 10,
    completeness: completenessPercent,
  };
};

const calculateRhythmScore = (targetText, userText) => {
  const targetWords = tokenizeWords(targetText);
  const userWords = tokenizeWords(userText);
  const targetPattern = targetWords.map((word) => word.length);
  const userPattern = userWords.slice(0, targetWords.length).map((word) => word.length);

  let patternSimilarity = 0;
  const minLength = Math.min(targetPattern.length, userPattern.length);

  for (let i = 0; i < minLength; i++) {
    const diff = Math.abs(targetPattern[i] - userPattern[i]);
    const maxLen = Math.max(targetPattern[i], userPattern[i]);
    if (maxLen > 0) {
      patternSimilarity += 1 - diff / maxLen;
    }
  }

  const rhythmScore = minLength > 0 ? (patternSimilarity / minLength) * 100 : 0;

  return {
    score: Math.round(rhythmScore),
    pattern: userPattern,
    targetPattern,
  };
};

const PRONUNCIATION_MATERIALS = {
  beginner: [
    {
      id: 'pron_001',
      text: 'Hello, how are you today?',
      level: 'beginner',
      category: 'greetings',
      audioUrl: null,
      difficulty: 'easy',
      focusWords: ['hello', 'today'],
    },
    {
      id: 'pron_002',
      text: 'I like to read books in the quiet morning.',
      level: 'beginner',
      category: 'hobbies',
      audioUrl: null,
      difficulty: 'easy',
      focusWords: ['read', 'quiet', 'morning'],
    },
    {
      id: 'pron_003',
      text: 'The weather is sunny and warm today.',
      level: 'beginner',
      category: 'weather',
      audioUrl: null,
      difficulty: 'easy',
      focusWords: ['weather', 'sunny', 'warm'],
    },
  ],
  intermediate: [
    {
      id: 'pron_004',
      text: 'Clear communication is essential for teamwork and long-term success.',
      level: 'intermediate',
      category: 'business',
      audioUrl: null,
      difficulty: 'medium',
      focusWords: ['communication', 'essential', 'teamwork'],
    },
    {
      id: 'pron_005',
      text: 'Modern browser tools have transformed how learners practice speaking daily.',
      level: 'intermediate',
      category: 'technology',
      audioUrl: null,
      difficulty: 'medium',
      focusWords: ['browser', 'transformed', 'practice'],
    },
    {
      id: 'pron_006',
      text: 'Could you recommend a balanced itinerary for our three-day conference trip?',
      level: 'intermediate',
      category: 'travel',
      audioUrl: null,
      difficulty: 'medium',
      focusWords: ['recommend', 'balanced', 'itinerary'],
    },
  ],
  advanced: [
    {
      id: 'pron_007',
      text: 'Effective cross-functional leadership requires articulating architectural trade-offs with both precision and empathy.',
      level: 'advanced',
      category: 'leadership',
      audioUrl: null,
      difficulty: 'hard',
      focusWords: ['cross-functional', 'articulating', 'architectural', 'empathy'],
    },
    {
      id: 'pron_008',
      text: 'Although automated benchmarks provide reproducible baselines, qualitative user observation frequently uncovers subtle workflow bottlenecks.',
      level: 'advanced',
      category: 'engineering',
      audioUrl: null,
      difficulty: 'hard',
      focusWords: ['automated', 'reproducible', 'qualitative', 'bottlenecks'],
    },
    {
      id: 'pron_009',
      text: 'Sustainable resilience depends on transparent governance, iterative experimentation, and disciplined post-incident learning.',
      level: 'advanced',
      category: 'strategy',
      audioUrl: null,
      difficulty: 'hard',
      focusWords: ['sustainable', 'resilience', 'transparent', 'iterative'],
    },
  ],
};

/**
 * 获取口语跟读材料
 * @param {string} level - 难度级别 (beginner, intermediate, advanced, all)
 * @returns {Array} 练习材料
 */
export const getPronunciationMaterials = (level = 'beginner') => {
  if (level === 'all') {
    return Object.values(PRONUNCIATION_MATERIALS).flat();
  }
  return PRONUNCIATION_MATERIALS[level] || PRONUNCIATION_MATERIALS.beginner;
};
