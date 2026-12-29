import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  CardActionArea,
  Typography,
  Button,
  Chip,
  IconButton,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  ListItemButton,
  ListItemIcon,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Paper,
  Avatar,
  Stepper,
  Step,
  StepLabel,
  Alert,
  Stack,
  Pagination,
  InputAdornment,
  Divider,
} from '@mui/material';
import {
  VolumeUp,
  VolumeOff,
  Bookmark,
  BookmarkBorder,
  ArrowBack,
  ArrowForward,
  CheckCircle,
  RadioButtonUnchecked,
  School,
  Timer,
  Search,
  DeleteOutline,
  Close,
  Drafts,
} from '@mui/icons-material';

import {
  getReadingMaterials,
  saveReadingRecord,
  generateComprehensionQuestions,
  scoreComprehensionQuiz,
  getBookmarkedWords,
  saveBookmarkedWords,
  getQuizDraft,
  saveQuizDraft,
  clearQuizDraft,
  findWordContext,
} from '../services/readingService';
import { textToSpeech, cancelSpeechSynthesis } from '../services/speechService';
import {
  startLearningSession,
  endLearningSession,
  cancelLearningSession,
} from '../services/userService';

const LEVEL_TABS = [
  { value: 'all', label: '全部级别' },
  { value: 'beginner', label: '初级 A1' },
  { value: 'intermediate', label: '中级 B1' },
  { value: 'advanced', label: '高级 C1' },
];

const BOOKMARKS_PAGE_SIZE = 6;

const Reading = ({ userProfile, updateUserProfile }) => {
  const [selectedLevel, setSelectedLevel] = useState(userProfile?.level || 'beginner');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [readingMode, setReadingMode] = useState('list'); // list | reading | quiz
  const [isPlaying, setIsPlaying] = useState(false);
  const [ttsError, setTtsError] = useState('');
  const [currentWord, setCurrentWord] = useState(null);
  const [bookmarkedWords, setBookmarkedWords] = useState(() => new Set(getBookmarkedWords()));
  const [bookmarkSearch, setBookmarkSearch] = useState('');
  const [bookmarkPage, setBookmarkPage] = useState(1);

  const [quizStep, setQuizStep] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizResults, setQuizResults] = useState(null);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [pendingDraft, setPendingDraft] = useState(null);
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);

  const [startTime, setStartTime] = useState(null);
  const [readingTime, setReadingTime] = useState(0);

  const completionRef = useRef(false);
  const isComposingRef = useRef(false);

  useEffect(() => {
    setSelectedLevel(userProfile?.level || 'beginner');
  }, [userProfile?.level]);

  // 卸载时清理语音播放，避免切页后音频继续朗读
  useEffect(() => {
    return () => {
      cancelSpeechSynthesis();
    };
  }, []);

  // 阅读计时器
  useEffect(() => {
    if (readingMode !== 'reading' || !startTime) return undefined;
    const interval = setInterval(() => {
      setReadingTime(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [readingMode, startTime]);

  // 进行中会话的中断保护（beforeunload）
  useEffect(() => {
    const inActiveSession =
      (readingMode === 'reading' || (readingMode === 'quiz' && !quizResults)) &&
      Boolean(selectedMaterial);
    if (!inActiveSession) return undefined;

    const handleBeforeUnload = (event) => {
      if (userProfile?.preferences?.localControls?.confirmBeforeLeave === false) return;
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [readingMode, quizResults, selectedMaterial, userProfile]);

  const filteredMaterials = useMemo(() => {
    const base = getReadingMaterials(selectedLevel);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (material) =>
        material.title.toLowerCase().includes(q) ||
        material.content.toLowerCase().includes(q) ||
        material.category.toLowerCase().includes(q) ||
        material.vocabulary.some((v) => v.word.toLowerCase().includes(q))
    );
  }, [selectedLevel, searchQuery]);

  const filteredBookmarks = useMemo(() => {
    const all = Array.from(bookmarkedWords).sort();
    const q = bookmarkSearch.trim().toLowerCase();
    return q ? all.filter((word) => word.includes(q)) : all;
  }, [bookmarkedWords, bookmarkSearch]);

  const bookmarkPageCount = Math.max(1, Math.ceil(filteredBookmarks.length / BOOKMARKS_PAGE_SIZE));
  const paginatedBookmarks = useMemo(() => {
    const safePage = Math.min(bookmarkPage, bookmarkPageCount);
    const start = (safePage - 1) * BOOKMARKS_PAGE_SIZE;
    return filteredBookmarks.slice(start, start + BOOKMARKS_PAGE_SIZE);
  }, [filteredBookmarks, bookmarkPage, bookmarkPageCount]);

  const handleMaterialSelect = (material) => {
    completionRef.current = false;
    cancelSpeechSynthesis();
    setIsPlaying(false);
    setTtsError('');
    startLearningSession('reading');
    setSelectedMaterial(material);
    setReadingMode('reading');
    setStartTime(Date.now());
    setReadingTime(0);
    setQuizResults(null);

    const existingDraft = getQuizDraft(material.id);
    setPendingDraft(existingDraft);

    saveReadingRecord({
      materialId: material.id,
      title: material.title,
      level: material.level,
      category: material.category,
      startTime: new Date().toISOString(),
      status: 'started',
    });
  };

  const handleTextToSpeech = async (text) => {
    setTtsError('');
    if (isPlaying) {
      cancelSpeechSynthesis();
      setIsPlaying(false);
      return;
    }

    try {
      setIsPlaying(true);
      await textToSpeech(text, {
        rate: userProfile?.preferences?.voiceSpeed || 1.0,
        lang: userProfile?.preferences?.language || 'en-US',
        voiceURI: userProfile?.preferences?.voiceURI || '',
      });
      setIsPlaying(false);
    } catch (error) {
      setTtsError(error?.message || '当前浏览器无法播放语音朗读，请检查系统音频设置。');
      setIsPlaying(false);
    }
  };

  const handleBookmarkToggle = (word) => {
    const clean = String(word || '').trim().toLowerCase();
    if (!clean) return;
    const next = new Set(bookmarkedWords);
    if (next.has(clean)) {
      next.delete(clean);
    } else {
      next.add(clean);
    }
    setBookmarkedWords(next);
    saveBookmarkedWords(next);
  };

  const handleClearBookmarks = () => {
    setBookmarkedWords(new Set());
    saveBookmarkedWords([]);
    setBookmarkPage(1);
  };

  const handleStartQuiz = (resumeDraft = false) => {
    cancelSpeechSynthesis();
    setIsPlaying(false);

    if (resumeDraft && pendingDraft && pendingDraft.questions?.length > 0) {
      setQuizQuestions(pendingDraft.questions);
      setSelectedAnswers(pendingDraft.selectedAnswers || {});
      setQuizStep(Math.min(pendingDraft.quizStep || 0, pendingDraft.questions.length - 1));
      setQuizResults(null);
      setReadingMode('quiz');
      return;
    }

    const questions = generateComprehensionQuestions(selectedMaterial.content);
    if (questions.length > 0) {
      setQuizQuestions(questions);
      setReadingMode('quiz');
      setQuizStep(0);
      setSelectedAnswers({});
      setQuizResults(null);
      setPendingDraft(null);
      clearQuizDraft(selectedMaterial.id);
    } else {
      handleCompleteReading(0);
    }
  };

  const handleDiscardDraft = () => {
    if (selectedMaterial) {
      clearQuizDraft(selectedMaterial.id);
    }
    setPendingDraft(null);
  };

  const handleAnswerSelect = (questionIndex, answerIndex) => {
    const nextAnswers = {
      ...selectedAnswers,
      [questionIndex]: answerIndex,
    };
    setSelectedAnswers(nextAnswers);

    if (
      selectedMaterial &&
      userProfile?.preferences?.localControls?.autoSaveDrafts !== false
    ) {
      const draft = {
        questions: quizQuestions,
        selectedAnswers: nextAnswers,
        quizStep,
      };
      saveQuizDraft(selectedMaterial.id, draft);
      setPendingDraft(draft);
    }
  };

  const handleNextQuestion = () => {
    if (quizStep < quizQuestions.length - 1) {
      const nextStep = quizStep + 1;
      setQuizStep(nextStep);
      if (
        selectedMaterial &&
        userProfile?.preferences?.localControls?.autoSaveDrafts !== false
      ) {
        saveQuizDraft(selectedMaterial.id, {
          questions: quizQuestions,
          selectedAnswers,
          quizStep: nextStep,
        });
      }
    } else {
      const scored = scoreComprehensionQuiz(quizQuestions, selectedAnswers);
      setQuizResults({
        ...scored,
        completedAt: new Date().toISOString(),
      });
      if (selectedMaterial) {
        clearQuizDraft(selectedMaterial.id);
      }
      setPendingDraft(null);
    }
  };

  const handlePreviousQuestion = () => {
    if (quizStep > 0) {
      setQuizStep(quizStep - 1);
    }
  };

  const handleCompleteReading = (score = 0) => {
    if (completionRef.current) return;
    completionRef.current = true;
    cancelSpeechSynthesis();
    setIsPlaying(false);

    const endTime = Date.now();
    const duration = Math.max(1, Math.round((endTime - (startTime || endTime)) / 60000));

    saveReadingRecord({
      materialId: selectedMaterial.id,
      title: selectedMaterial.title,
      level: selectedMaterial.level,
      category: selectedMaterial.category,
      startTime: new Date(startTime || endTime).toISOString(),
      endTime: new Date(endTime).toISOString(),
      duration,
      score,
      status: 'completed',
    });

    clearQuizDraft(selectedMaterial.id);

    const updatedProfile = endLearningSession(score);
    if (updatedProfile) {
      updateUserProfile(updatedProfile);
    }

    setReadingMode('list');
    setSelectedMaterial(null);
    setStartTime(null);
    setReadingTime(0);
    setQuizResults(null);
    setQuizQuestions([]);
    setPendingDraft(null);
  };

  const handleRequestLeave = () => {
    const hasProgress = readingMode === 'quiz' && !quizResults && Object.keys(selectedAnswers).length > 0;
    const shouldConfirm =
      userProfile?.preferences?.localControls?.confirmBeforeLeave !== false &&
      (hasProgress || readingTime >= 5);

    if (shouldConfirm) {
      setShowLeaveDialog(true);
    } else {
      handleConfirmLeave();
    }
  };

  const handleConfirmLeave = () => {
    cancelSpeechSynthesis();
    cancelLearningSession();
    setIsPlaying(false);
    setShowLeaveDialog(false);
    setReadingMode('list');
    setSelectedMaterial(null);
    setStartTime(null);
    setReadingTime(0);
    setQuizResults(null);
    setQuizQuestions([]);
  };

  const formatReadingTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const glossarySet = useMemo(() => {
    if (!selectedMaterial?.vocabulary) return new Set();
    return new Set(selectedMaterial.vocabulary.map((v) => v.word.toLowerCase()));
  }, [selectedMaterial]);

  const renderWordWithHighlight = (text) => {
    const tokens = text.split(/(\s+|[,.!?;:"'()]|[\r\n]+)/);

    return tokens.map((token, index) => {
      if (!token || /^\s+$|^[,.!?;:"'()]+$|^[\r\n]+$/.test(token)) {
        return <React.Fragment key={index}>{token}</React.Fragment>;
      }

      const cleanWord = token.toLowerCase().replace(/[^\w'-]/g, '');
      if (!cleanWord) {
        return <React.Fragment key={index}>{token}</React.Fragment>;
      }

      const isBookmarked = bookmarkedWords.has(cleanWord);
      const isGlossary = glossarySet.has(cleanWord);
      const classNames = [
        'reading-word-btn',
        isBookmarked ? 'reading-word-btn--bookmarked' : '',
        isGlossary ? 'reading-word-btn--glossary' : '',
      ]
        .filter(Boolean)
        .join(' ');

      return (
        <button
          key={index}
          type="button"
          className={classNames}
          onClick={() => setCurrentWord(cleanWord)}
          aria-label={`查看单词 ${cleanWord} 详情`}
        >
          {token}
        </button>
      );
    });
  };

  const currentWordInfo = useMemo(() => {
    if (!currentWord || !selectedMaterial) return null;
    const glossaryEntry = selectedMaterial.vocabulary?.find(
      (v) => v.word.toLowerCase() === currentWord.toLowerCase()
    );
    const context = findWordContext(selectedMaterial.content, currentWord);
    return {
      word: currentWord,
      glossaryEntry,
      context,
    };
  }, [currentWord, selectedMaterial]);

  return (
    <Box>
      <Box mb={3}>
        <Typography variant="h4" component="h1" gutterBottom>
          阅读理解
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {readingMode === 'list' &&
            '涵盖初级 A1、中级 B1、高级 C1 分级英文短文；支持点击单词查上下文、收藏生词、朗读示范与测验草稿续答。'}
          {readingMode === 'reading' && '点击正文中任意英文单词即可查看释义或所在语境，并支持一键收藏与朗读。'}
          {readingMode === 'quiz' && '题目均源自当前文章内容，作答进度自动保存为本地草稿。'}
        </Typography>
      </Box>

      {ttsError && (
        <Alert severity="error" role="alert" sx={{ mb: 2 }} onClose={() => setTtsError('')}>
          {ttsError}
        </Alert>
      )}

      {readingMode === 'list' && (
        <>
          {/* 级别切换与检索栏 */}
          <Card sx={{ mb: 3 }}>
            <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} md={7}>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    {LEVEL_TABS.map((tab) => (
                      <Chip
                        key={tab.value}
                        label={tab.label}
                        clickable
                        color={selectedLevel === tab.value ? 'primary' : 'default'}
                        variant={selectedLevel === tab.value ? 'filled' : 'outlined'}
                        onClick={() => setSelectedLevel(tab.value)}
                      />
                    ))}
                  </Stack>
                </Grid>
                <Grid item xs={12} md={5}>
                  <TextField
                    fullWidth
                    size="small"
                    label="检索文章标题、主题或核心词汇"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onCompositionStart={() => {
                      isComposingRef.current = true;
                    }}
                    onCompositionEnd={() => {
                      isComposingRef.current = false;
                    }}
                    onKeyDown={(e) => {
                      if (
                        e.nativeEvent?.isComposing ||
                        e.isComposing ||
                        e.keyCode === 229 ||
                        isComposingRef.current
                      ) {
                        return;
                      }
                      if (e.key === 'Escape') {
                        setSearchQuery('');
                      }
                    }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Search fontSize="small" />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* 文章列表或空状态 */}
          {filteredMaterials.length === 0 ? (
            <Paper sx={{ p: 4, textAlign: 'center', mb: 3 }}>
              <Typography variant="h6" gutterBottom>
                暂无匹配的阅读材料
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                当前筛选条件「{searchQuery}」没有匹配文章，可清空关键词或切换到「全部级别」查看。
              </Typography>
              <Stack direction="row" spacing={1.5} justifyContent="center">
                <Button variant="outlined" onClick={() => setSearchQuery('')}>
                  清空搜索词
                </Button>
                <Button variant="contained" onClick={() => setSelectedLevel('all')}>
                  查看全部级别
                </Button>
              </Stack>
            </Paper>
          ) : (
            <Grid container spacing={2.5} mb={4}>
              {filteredMaterials.map((material) => {
                const draft = getQuizDraft(material.id);
                const draftAnswered = draft ? Object.keys(draft.selectedAnswers || {}).length : 0;
                return (
                  <Grid item xs={12} md={6} lg={4} key={material.id}>
                    <Card
                      sx={{
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                        '&:hover': { transform: 'translateY(-3px)', boxShadow: 4 },
                      }}
                    >
                      <CardActionArea
                        onClick={() => handleMaterialSelect(material)}
                        sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
                      >
                        <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column', width: '100%' }}>
                          <Box display="flex" justifyContent="space-between" alignItems="flex-start" gap={1} mb={1.5}>
                            <Typography variant="h6" component="h2" sx={{ fontSize: '1.05rem', fontWeight: 700 }}>
                              {material.title}
                            </Typography>
                            <Chip label={material.level} size="small" color="primary" variant="outlined" />
                          </Box>

                          <Typography variant="body2" color="text.secondary" sx={{ mb: 2, flex: 1 }}>
                            {material.content.slice(0, 125)}...
                          </Typography>

                          {draft && draftAnswered > 0 && (
                            <Chip
                              icon={<Drafts />}
                              label={`未完成测验草稿（${draftAnswered}/${draft.questions.length} 题）`}
                              size="small"
                              color="warning"
                              variant="outlined"
                              sx={{ mb: 1.5, alignSelf: 'flex-start' }}
                            />
                          )}

                          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap mb={1.5}>
                            <Chip icon={<Timer />} label={`${material.estimatedTime} 分钟`} size="small" variant="outlined" />
                            <Chip
                              icon={<School />}
                              label={material.category.replace('_', ' ')}
                              size="small"
                              variant="outlined"
                            />
                          </Stack>

                          <Box display="flex" justifyContent="space-between">
                            <Typography variant="caption" color="text.secondary">
                              核心词汇 {material.vocabulary?.length || 0} 个
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              理解题 {material.questions?.length || 0} 道
                            </Typography>
                          </Box>
                        </CardContent>
                      </CardActionArea>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          )}

          {/* 分页可检索收藏生词本（large_data + empty + disabled 状态） */}
          <Card>
            <CardContent>
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                flexWrap="wrap"
                gap={1.5}
                mb={2}
              >
                <Typography variant="h6" component="h2">
                  本地生词本（{bookmarkedWords.size} 词）
                </Typography>
                <Button
                  size="small"
                  color="error"
                  variant="outlined"
                  startIcon={<DeleteOutline />}
                  disabled={bookmarkedWords.size === 0}
                  onClick={handleClearBookmarks}
                >
                  清空生词本
                </Button>
              </Box>

              <TextField
                fullWidth
                size="small"
                label="检索已收藏单词"
                value={bookmarkSearch}
                onChange={(e) => {
                  setBookmarkSearch(e.target.value);
                  setBookmarkPage(1);
                }}
                onCompositionStart={() => {
                  isComposingRef.current = true;
                }}
                onCompositionEnd={() => {
                  isComposingRef.current = false;
                }}
                onKeyDown={(e) => {
                  if (
                    e.nativeEvent?.isComposing ||
                    e.isComposing ||
                    e.keyCode === 229 ||
                    isComposingRef.current
                  ) {
                    return;
                  }
                  if (e.key === 'Escape') {
                    setBookmarkSearch('');
                  }
                }}
                sx={{ mb: 2 }}
              />

              {filteredBookmarks.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  {bookmarkedWords.size === 0
                    ? '暂无收藏词汇。打开任意阅读文章并点击单词即可收藏到本地生词本。'
                    : '未找到包含该关键词的已收藏单词。'}
                </Typography>
              ) : (
                <>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap mb={2}>
                    {paginatedBookmarks.map((word) => (
                      <Chip
                        key={word}
                        label={word}
                        color="warning"
                        variant="outlined"
                        onClick={() => handleTextToSpeech(word)}
                        onDelete={() => handleBookmarkToggle(word)}
                      />
                    ))}
                  </Stack>
                  {bookmarkPageCount > 1 && (
                    <Box display="flex" justifyContent="center">
                      <Pagination
                        count={bookmarkPageCount}
                        page={Math.min(bookmarkPage, bookmarkPageCount)}
                        onChange={(_, page) => setBookmarkPage(page)}
                        color="primary"
                        size="small"
                      />
                    </Box>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {readingMode === 'reading' && selectedMaterial && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            {pendingDraft && Object.keys(pendingDraft.selectedAnswers || {}).length > 0 && (
              <Alert
                severity="info"
                sx={{ mb: 2 }}
                action={
                  <Stack direction="row" spacing={1}>
                    <Button color="inherit" size="small" onClick={() => handleStartQuiz(true)}>
                      继续草稿
                    </Button>
                    <Button color="inherit" size="small" onClick={handleDiscardDraft}>
                      放弃草稿
                    </Button>
                  </Stack>
                }
              >
                检测到未完成的测验草稿（已答 {Object.keys(pendingDraft.selectedAnswers).length} /{' '}
                {pendingDraft.questions.length} 题）。
              </Alert>
            )}

            <Card>
              <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                <Box
                  display="flex"
                  justifyContent="space-between"
                  alignItems="center"
                  flexWrap="wrap"
                  gap={1}
                  mb={2}
                >
                  <Box>
                    <Typography variant="h5" component="h2" fontWeight={700}>
                      {selectedMaterial.title}
                    </Typography>
                    <Stack direction="row" spacing={1} mt={0.75}>
                      <Chip label={selectedMaterial.level} size="small" color="primary" />
                      <Chip label={`已读 ${formatReadingTime(readingTime)}`} size="small" variant="outlined" />
                    </Stack>
                  </Box>

                  <Button
                    variant={isPlaying ? 'contained' : 'outlined'}
                    color={isPlaying ? 'error' : 'primary'}
                    startIcon={isPlaying ? <VolumeOff /> : <VolumeUp />}
                    onClick={() => handleTextToSpeech(selectedMaterial.content)}
                  >
                    {isPlaying ? '停止朗读' : '朗读全文'}
                  </Button>
                </Box>

                <Divider sx={{ mb: 2 }} />

                <Box mb={3}>
                  <Typography
                    variant="body1"
                    component="div"
                    sx={{ lineHeight: 1.9, whiteSpace: 'pre-line', fontSize: '1.05rem' }}
                  >
                    {renderWordWithHighlight(selectedMaterial.content)}
                  </Typography>
                </Box>

                <Box display="flex" justifyContent="space-between" flexWrap="wrap" gap={1.5}>
                  <Button variant="outlined" startIcon={<ArrowBack />} onClick={handleRequestLeave}>
                    返回列表
                  </Button>
                  <Button
                    variant="contained"
                    color="primary"
                    onClick={() => handleStartQuiz(false)}
                    endIcon={<ArrowForward />}
                  >
                    开始理解测验
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={4}>
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="h6" component="h3" gutterBottom>
                  本篇重点词汇
                </Typography>
                <List dense disablePadding>
                  {selectedMaterial.vocabulary?.map((vocab) => {
                    const key = vocab.word.toLowerCase();
                    const isMarked = bookmarkedWords.has(key);
                    return (
                      <ListItem key={vocab.word} disableGutters sx={{ py: 0.75, alignItems: 'flex-start' }}>
                        <ListItemText
                          secondaryTypographyProps={{ component: 'div' }}
                          primary={
                            <Box display="flex" alignItems="center" justifyContent="space-between">
                              <Typography variant="subtitle2" fontWeight={700}>
                                {vocab.word}
                              </Typography>
                              <Box>
                                <IconButton
                                  size="small"
                                  aria-label={`朗读单词 ${vocab.word}`}
                                  onClick={() => handleTextToSpeech(vocab.word)}
                                >
                                  <VolumeUp fontSize="small" />
                                </IconButton>
                                <IconButton
                                  size="small"
                                  aria-label={isMarked ? `取消收藏 ${vocab.word}` : `收藏单词 ${vocab.word}`}
                                  onClick={() => handleBookmarkToggle(key)}
                                  color={isMarked ? 'warning' : 'default'}
                                >
                                  {isMarked ? <Bookmark fontSize="small" /> : <BookmarkBorder fontSize="small" />}
                                </IconButton>
                              </Box>
                            </Box>
                          }
                          secondary={
                            <Box>
                              <Typography variant="body2" color="text.secondary">
                                {vocab.definition}
                              </Typography>
                              <Typography variant="caption" color="primary.main">
                                {vocab.example}
                              </Typography>
                            </Box>
                          }
                        />
                      </ListItem>
                    );
                  })}
                </List>
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Typography variant="h6" component="h3" gutterBottom>
                  阅读进度参考
                </Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  建议用时：{selectedMaterial.estimatedTime} 分钟
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={Math.min(100, ((readingTime / 60) / selectedMaterial.estimatedTime) * 100)}
                  sx={{ height: 8, borderRadius: 4 }}
                />
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                  已完成约 {Math.min(100, Math.round(((readingTime / 60) / selectedMaterial.estimatedTime) * 100))}%
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {readingMode === 'quiz' && selectedMaterial && (
        quizResults ? (
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 4 }}>
              <Avatar sx={{ bgcolor: 'success.main', mx: 'auto', mb: 2, width: 64, height: 64 }}>
                <CheckCircle sx={{ fontSize: 32 }} />
              </Avatar>
              <Typography variant="h4" gutterBottom color="primary">
                理解测验完成
              </Typography>
              <Typography variant="h5" gutterBottom fontWeight={700}>
                本次得分：{quizResults.score}%
              </Typography>
              <Typography variant="body1" color="text.secondary" paragraph>
                答对 {quizResults.correctAnswers} / {quizResults.totalQuestions} 题
              </Typography>
              <Button
                variant="contained"
                color="primary"
                onClick={() => handleCompleteReading(quizResults.score)}
                sx={{ mt: 1 }}
              >
                保存成绩并返回文章列表
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} mb={2}>
                <Typography variant="h5" component="h2" fontWeight={700}>
                  阅读理解测验
                </Typography>
                <Button size="small" variant="outlined" onClick={handleRequestLeave}>
                  暂存并退出
                </Button>
              </Box>

              <Stepper activeStep={quizStep} alternativeLabel sx={{ mb: 3 }}>
                {quizQuestions.map((q, index) => (
                  <Step key={q.id || index} completed={selectedAnswers[index] !== undefined}>
                    <StepLabel>第 {index + 1} 题</StepLabel>
                  </Step>
                ))}
              </Stepper>

              {quizQuestions[quizStep] && (
                <Box>
                  <Typography variant="h6" gutterBottom>
                    问题 {quizStep + 1}：{quizQuestions[quizStep].question}
                  </Typography>

                  <List>
                    {quizQuestions[quizStep].options.map((option, index) => (
                      <ListItem key={option} disablePadding sx={{ mb: 1 }}>
                        <ListItemButton
                          selected={selectedAnswers[quizStep] === index}
                          onClick={() => handleAnswerSelect(quizStep, index)}
                          sx={{
                            borderRadius: 1.5,
                            border: '1px solid',
                            borderColor: selectedAnswers[quizStep] === index ? 'primary.main' : 'divider',
                          }}
                        >
                          <ListItemIcon sx={{ minWidth: 36 }}>
                            {selectedAnswers[quizStep] === index ? (
                              <CheckCircle color="primary" />
                            ) : (
                              <RadioButtonUnchecked />
                            )}
                          </ListItemIcon>
                          <ListItemText primary={option} />
                        </ListItemButton>
                      </ListItem>
                    ))}
                  </List>

                  <Box display="flex" justifyContent="space-between" flexWrap="wrap" gap={1.5} mt={3}>
                    <Button
                      variant="outlined"
                      disabled={quizStep === 0}
                      onClick={handlePreviousQuestion}
                      startIcon={<ArrowBack />}
                    >
                      上一题
                    </Button>
                    <Button
                      variant="contained"
                      color="primary"
                      disabled={selectedAnswers[quizStep] === undefined}
                      onClick={handleNextQuestion}
                      endIcon={<ArrowForward />}
                    >
                      {quizStep === quizQuestions.length - 1 ? '提交并计分' : '下一题'}
                    </Button>
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>
        )
      )}

      {/* 词汇详情对话框（含非词汇表单词的真实上下文回退） */}
      <Dialog
        open={Boolean(currentWordInfo)}
        onClose={() => setCurrentWord(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Typography variant="h6" component="span" fontWeight={700}>
              单词详情：{currentWordInfo?.word}
            </Typography>
            <IconButton aria-label="关闭单词详情" onClick={() => setCurrentWord(null)} size="small">
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          {currentWordInfo?.glossaryEntry ? (
            <Box>
              <Chip label="本篇精选核心词" size="small" color="primary" sx={{ mb: 1.5 }} />
              <Typography variant="body1" gutterBottom fontWeight={600}>
                英文释义：{currentWordInfo.glossaryEntry.definition}
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                例句：{currentWordInfo.glossaryEntry.example}
              </Typography>
            </Box>
          ) : (
            <Box>
              <Chip label="文章上下文检索回退" size="small" variant="outlined" sx={{ mb: 1.5 }} />
              <Typography variant="body2" color="text.secondary" paragraph>
                该词未列入本篇精选词表（内置离线模式不调用外部词典接口）。以下为它在当前文章中的出现次数与原句语境：
              </Typography>
              <Typography variant="body2" gutterBottom>
                • 本篇出现次数：<strong>{currentWordInfo?.context?.occurrences || 1}</strong> 次（共{' '}
                {currentWordInfo?.word?.length || 0} 个字母）
              </Typography>
              {currentWordInfo?.context?.sentence && (
                <Paper variant="outlined" sx={{ p: 1.5, mt: 1, bgcolor: 'grey.50' }}>
                  <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                    原文语境：
                  </Typography>
                  <Typography variant="body2">{currentWordInfo.context.sentence}</Typography>
                </Paper>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            startIcon={
              currentWordInfo && bookmarkedWords.has(currentWordInfo.word) ? (
                <Bookmark />
              ) : (
                <BookmarkBorder />
              )
            }
            color={currentWordInfo && bookmarkedWords.has(currentWordInfo.word) ? 'warning' : 'inherit'}
            onClick={() => currentWordInfo && handleBookmarkToggle(currentWordInfo.word)}
          >
            {currentWordInfo && bookmarkedWords.has(currentWordInfo.word) ? '已收藏' : '收藏生词'}
          </Button>
          <Button
            startIcon={<VolumeUp />}
            onClick={() => currentWordInfo && handleTextToSpeech(currentWordInfo.word)}
          >
            朗读发音
          </Button>
          <Button variant="contained" onClick={() => setCurrentWord(null)}>
            关闭
          </Button>
        </DialogActions>
      </Dialog>

      {/* 中断确认对话框 */}
      <Dialog open={showLeaveDialog} onClose={() => setShowLeaveDialog(false)}>
        <DialogTitle>确认离开当前阅读练习？</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            当前阅读/测验尚未提交计分。如果此时离开，未完成的测验作答会保留在本地草稿中，但本次会话不会计入已完成统计。
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowLeaveDialog(false)}>继续练习</Button>
          <Button color="warning" variant="contained" onClick={handleConfirmLeave}>
            确认离开
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Reading;
