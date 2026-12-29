import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  CardActionArea,
  Typography,
  Button,
  IconButton,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  AlertTitle,
  CircularProgress,
  Stack,
  TextField,
  Divider,
} from '@mui/material';
import {
  Mic,
  MicOff,
  VolumeUp,
  VolumeOff,
  Refresh,
  CheckCircle,
  School,
  Timer,
  Speed,
  TrendingUp,
  Keyboard,
  LockOutlined,
} from '@mui/icons-material';

import {
  startSpeechRecognition,
  stopSpeechRecognition,
  abortSpeechRecognition,
  textToSpeech,
  cancelSpeechSynthesis,
  checkSpeechSupport,
  getPronunciationMaterials,
  analyzeShadowReading,
} from '../services/speechService';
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

const Speaking = ({ userProfile, updateUserProfile }) => {
  const [selectedLevel, setSelectedLevel] = useState(userProfile?.level || 'beginner');
  const [materials, setMaterials] = useState([]);
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recognitionResult, setRecognitionResult] = useState('');
  const [manualTranscript, setManualTranscript] = useState('');
  const [pronunciationScore, setPronunciationScore] = useState(null);
  const [error, setError] = useState('');
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [speechSupport, setSpeechSupport] = useState({
    speechRecognition: false,
    speechSynthesis: false,
  });
  const [recordingTime, setRecordingTime] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);
  const [attemptCount, setAttemptCount] = useState(0);
  const [bestScore, setBestScore] = useState(0);

  // 使用 ref 保存计时起点与识别实例，彻底避免回调闭包读到旧 startTime 或卸载泄漏
  const startTimeRef = useRef(null);
  const recognitionRef = useRef(null);
  const resultTimerRef = useRef(null);
  const completedRef = useRef(false);
  const isComposingRef = useRef(false);

  useEffect(() => {
    const support = checkSpeechSupport();
    setSpeechSupport(support);
  }, []);

  useEffect(() => {
    setSelectedLevel(userProfile?.level || 'beginner');
  }, [userProfile?.level]);

  useEffect(() => {
    setMaterials(getPronunciationMaterials(selectedLevel));
  }, [selectedLevel]);

  // 组件卸载清理：强制停止语音识别、合成与定时器
  useEffect(() => {
    return () => {
      abortSpeechRecognition(recognitionRef.current);
      recognitionRef.current = null;
      cancelSpeechSynthesis();
      if (resultTimerRef.current) {
        clearTimeout(resultTimerRef.current);
      }
    };
  }, []);

  // 录音计时
  useEffect(() => {
    if (!isRecording) return undefined;
    const interval = setInterval(() => {
      if (startTimeRef.current) {
        setRecordingTime(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }
    }, 200);
    return () => clearInterval(interval);
  }, [isRecording]);

  // 练习中断保护
  useEffect(() => {
    if (!selectedMaterial || (!isRecording && attemptCount === 0)) return undefined;
    const handleBeforeUnload = (event) => {
      if (userProfile?.preferences?.localControls?.confirmBeforeLeave === false) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [selectedMaterial, isRecording, attemptCount, userProfile]);

  const handleMaterialSelect = (material) => {
    completedRef.current = false;
    cancelSpeechSynthesis();
    abortSpeechRecognition(recognitionRef.current);
    recognitionRef.current = null;
    startLearningSession('speaking');
    setSelectedMaterial(material);
    setRecognitionResult('');
    setManualTranscript('');
    setPronunciationScore(null);
    setError('');
    setPermissionDenied(false);
    setShowResults(false);
    setAttemptCount(0);
    setBestScore(0);
    setRecordingTime(0);
    startTimeRef.current = null;
  };

  const handlePlayText = async () => {
    if (!selectedMaterial) return;

    if (isPlaying) {
      cancelSpeechSynthesis();
      setIsPlaying(false);
      return;
    }

    try {
      setError('');
      setIsPlaying(true);
      await textToSpeech(selectedMaterial.text, {
        rate: userProfile?.preferences?.voiceSpeed || 1.0,
        lang: userProfile?.preferences?.language || 'en-US',
        voiceURI: userProfile?.preferences?.voiceURI || '',
      });
      setIsPlaying(false);
    } catch (err) {
      setError(err?.message || '示范朗读播放失败，请检查系统音频设备。');
      setIsPlaying(false);
    }
  };

  const evaluateTranscript = (transcriptText, startedAt, finishedAt) => {
    if (!selectedMaterial || !transcriptText) return;
    const analysis = analyzeShadowReading(
      selectedMaterial.text,
      transcriptText,
      startedAt,
      finishedAt
    );

    setPronunciationScore(analysis);
    setAttemptCount((prev) => prev + 1);
    setBestScore((prev) => Math.max(prev, analysis.score));

    if (resultTimerRef.current) {
      clearTimeout(resultTimerRef.current);
    }
    resultTimerRef.current = setTimeout(() => {
      setShowResults(true);
    }, 250);
  };

  const handleStopRecording = (finalResult = null) => {
    if (recognitionRef.current) {
      stopSpeechRecognition(recognitionRef.current);
      recognitionRef.current = null;
    }
    setIsRecording(false);

    // 显式类型守卫，避免意外传入事件对象导致 "[object Object]"
    const transcript = typeof finalResult === 'string' ? finalResult.trim() : '';
    const startedAt = startTimeRef.current || Date.now() - 1500;
    const endedAt = Date.now();

    if (transcript && selectedMaterial) {
      evaluateTranscript(transcript, startedAt, endedAt);
    } else if (!transcript) {
      setRecognitionResult('');
    }

    startTimeRef.current = null;
    setRecordingTime(0);
  };

  const handleStartRecording = () => {
    if (!speechSupport.speechRecognition) {
      setError('当前浏览器不支持 Web Speech 语音识别，可使用下方「键盘转写校对」模式继续练习。');
      return;
    }

    setError('');
    setPermissionDenied(false);
    cancelSpeechSynthesis();
    setIsPlaying(false);

    startTimeRef.current = Date.now();
    setRecordingTime(0);

    const instance = startSpeechRecognition(
      (result) => {
        setRecognitionResult(result.transcript);
        if (result.isFinal) {
          handleStopRecording(result.transcript);
        }
      },
      (err) => {
        if (err?.permissionDenied) {
          setPermissionDenied(true);
        }
        setError(err?.message || '语音识别出现异常，请重试或改用键盘校对模式。');
        handleStopRecording();
      },
      {
        lang: userProfile?.preferences?.language || 'en-US',
        onEnd: () => {
          setIsRecording(false);
        },
      }
    );

    if (instance) {
      recognitionRef.current = instance;
      setIsRecording(true);
    }
  };

  const handleManualEvaluate = () => {
    const text = manualTranscript.trim();
    if (!text || !selectedMaterial) return;
    setRecognitionResult(text);
    const wordCount = Math.max(1, text.split(/\s+/).length);
    const simulatedDurationMs = Math.max(1500, wordCount * 450);
    const now = Date.now();
    evaluateTranscript(text, now - simulatedDurationMs, now);
  };

  const handleRetry = () => {
    setRecognitionResult('');
    setManualTranscript('');
    setPronunciationScore(null);
    setShowResults(false);
  };

  const handleCompletePractice = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    abortSpeechRecognition(recognitionRef.current);
    recognitionRef.current = null;
    cancelSpeechSynthesis();
    setIsPlaying(false);

    const finalScore = bestScore || pronunciationScore?.score || 0;
    const updatedProfile = endLearningSession(finalScore);
    if (updatedProfile) {
      updateUserProfile(updatedProfile);
    }

    setSelectedMaterial(null);
    setRecognitionResult('');
    setManualTranscript('');
    setPronunciationScore(null);
    setShowResults(false);
    setAttemptCount(0);
    setBestScore(0);
    startTimeRef.current = null;
  };

  const handleRequestLeave = () => {
    const shouldConfirm =
      userProfile?.preferences?.localControls?.confirmBeforeLeave !== false &&
      (isRecording || attemptCount > 0);
    if (shouldConfirm) {
      setShowLeaveDialog(true);
    } else {
      handleConfirmLeave();
    }
  };

  const handleConfirmLeave = () => {
    abortSpeechRecognition(recognitionRef.current);
    recognitionRef.current = null;
    cancelSpeechSynthesis();
    cancelLearningSession();
    setIsRecording(false);
    setIsPlaying(false);
    setShowLeaveDialog(false);
    setSelectedMaterial(null);
    setRecognitionResult('');
    setManualTranscript('');
    setPronunciationScore(null);
    setShowResults(false);
    setAttemptCount(0);
    setBestScore(0);
    startTimeRef.current = null;
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getScoreColor = (score) => {
    if (score >= 90) return 'success';
    if (score >= 75) return 'warning';
    if (score >= 60) return 'info';
    return 'error';
  };

  if (!selectedMaterial) {
    return (
      <Box>
        <Typography variant="h4" component="h1" gutterBottom>
          口语跟读练习
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph>
          基于浏览器原生 Web Speech API 提供示范朗读与转写匹配参考评分（按词面重合度、词序、完整度与语速计算，不进行声学音素级诊断）。
        </Typography>

        {!speechSupport.speechRecognition && (
          <Alert severity="info" sx={{ mb: 2.5 }}>
            当前浏览器环境未启用 Web Speech 语音识别（推荐 Chrome / Edge 并授权麦克风）。您仍可正常听示范朗读，并在练习页使用「键盘转写校对」模式获取完整匹配分析。
          </Alert>
        )}

        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap mb={3}>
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

        <Grid container spacing={2.5}>
          {materials.map((material) => (
            <Grid item xs={12} sm={6} md={4} key={material.id}>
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
                  <CardContent sx={{ flex: 1, width: '100%' }}>
                    <Box display="flex" justifyContent="space-between" alignItems="flex-start" gap={1} mb={1.5}>
                      <Typography variant="h6" component="h2" sx={{ fontSize: '1.05rem', fontWeight: 700 }}>
                        跟读练习 {material.id.replace('pron_', '#')}
                      </Typography>
                      <Chip label={material.difficulty} size="small" color="primary" variant="outlined" />
                    </Box>

                    <Typography variant="body1" paragraph sx={{ fontStyle: 'italic', minHeight: 56 }}>
                      "{material.text}"
                    </Typography>

                    <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                      <Chip icon={<School />} label={material.category} size="small" variant="outlined" />
                      <Typography variant="caption" color="text.secondary">
                        重点词：{material.focusWords?.join(', ')}
                      </Typography>
                    </Stack>
                  </CardContent>
                </CardActionArea>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>
        口语跟读练习
      </Typography>

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                flexWrap="wrap"
                gap={1}
                mb={2.5}
              >
                <Typography variant="h5" component="h2" fontWeight={700}>
                  跟读练习 {selectedMaterial.id.replace('pron_', '#')}
                </Typography>
                <Stack direction="row" spacing={1}>
                  {attemptCount > 0 && (
                    <Button variant="contained" color="success" size="small" onClick={handleCompletePractice}>
                      保存本次练习
                    </Button>
                  )}
                  <Button variant="outlined" size="small" onClick={handleRequestLeave}>
                    返回列表
                  </Button>
                </Stack>
              </Box>

              {/* 目标跟读句子 */}
              <Paper variant="outlined" sx={{ p: 2.5, mb: 3, bgcolor: 'grey.50' }}>
                <Typography variant="subtitle2" gutterBottom color="primary" fontWeight={700}>
                  目标示范句：
                </Typography>
                <Typography variant="body1" sx={{ fontSize: '1.15rem', lineHeight: 1.8 }}>
                  {selectedMaterial.text}
                </Typography>
              </Paper>

              {/* 朗读与录音控制区 */}
              <Box display="flex" justifyContent="center" alignItems="center" gap={2} mb={2.5} flexWrap="wrap">
                <IconButton
                  size="large"
                  aria-label={isPlaying ? '停止示范朗读' : '播放示范朗读'}
                  onClick={handlePlayText}
                  disabled={isRecording}
                  color={isPlaying ? 'error' : 'primary'}
                  sx={{ width: 56, height: 56, border: '1px solid', borderColor: 'divider' }}
                >
                  {isPlaying ? <VolumeOff /> : <VolumeUp />}
                </IconButton>

                <IconButton
                  size="large"
                  aria-label={isRecording ? '停止跟读录音' : '开始跟读录音'}
                  onClick={() => (isRecording ? handleStopRecording() : handleStartRecording())}
                  disabled={!speechSupport.speechRecognition}
                  color={isRecording ? 'error' : 'success'}
                  sx={{ width: 72, height: 72, border: '2px solid', borderColor: isRecording ? 'error.main' : 'success.main' }}
                >
                  {isRecording ? <MicOff fontSize="large" /> : <Mic fontSize="large" />}
                </IconButton>

                {pronunciationScore && (
                  <IconButton
                    size="large"
                    aria-label="重置本次评分结果"
                    onClick={handleRetry}
                    color="warning"
                    sx={{ width: 56, height: 56, border: '1px solid', borderColor: 'divider' }}
                  >
                    <Refresh />
                  </IconButton>
                )}
              </Box>

              {/* 实时状态 */}
              <Box display="flex" justifyContent="center" alignItems="center" gap={2} mb={2}>
                {isRecording && (
                  <Box display="flex" alignItems="center" gap={1}>
                    <CircularProgress size={18} color="error" />
                    <Typography variant="body2" color="error">
                      录音识别中 {formatTime(recordingTime)}（说完停顿或再点一次停止）
                    </Typography>
                  </Box>
                )}
                {isPlaying && (
                  <Typography variant="body2" color="primary">
                    正在播放示范朗读...
                  </Typography>
                )}
              </Box>

              {/* 麦克风无权限（permission_denied）恢复引导 */}
              {permissionDenied && (
                <Alert
                  severity="error"
                  role="alert"
                  icon={<LockOutlined />}
                  sx={{ mb: 2.5 }}
                  action={
                    <Button color="inherit" size="small" onClick={handleStartRecording}>
                      重新申请权限
                    </Button>
                  }
                >
                  <AlertTitle>麦克风权限不足（permission_denied）</AlertTitle>
                  请点击浏览器地址栏左侧的站点权限图标，将「麦克风」切换为允许后重试；您也可以直接使用下方免麦克风校对模式继续练习。
                </Alert>
              )}

              {/* 普通错误提示 */}
              {error && !permissionDenied && (
                <Alert severity="error" role="alert" sx={{ mb: 2.5 }} onClose={() => setError('')}>
                  {error}
                </Alert>
              )}

              {/* 识别结果展示（使用合法浅蓝主题背景，修复无效 'blue.50'） */}
              {recognitionResult && (
                <Paper
                  variant="outlined"
                  sx={{ p: 2, mb: 2.5, bgcolor: '#e3f2fd', borderColor: 'primary.light' }}
                >
                  <Typography variant="subtitle2" gutterBottom color="primary.dark" fontWeight={700}>
                    最近一次转写文本：
                  </Typography>
                  <Typography variant="body1" sx={{ overflowWrap: 'anywhere' }}>
                    "{recognitionResult}"
                  </Typography>
                  {pronunciationScore && (
                    <Box mt={1.5} display="flex" alignItems="center" gap={1.5} flexWrap="wrap">
                      <Chip
                        label={`参考分：${pronunciationScore.score}`}
                        color={getScoreColor(pronunciationScore.score)}
                        size="small"
                      />
                      <Chip label={`完整度：${pronunciationScore.completeness}%`} size="small" variant="outlined" />
                      <Button size="small" onClick={() => setShowResults(true)}>
                        查看详细反馈
                      </Button>
                    </Box>
                  )}
                </Paper>
              )}

              <Divider sx={{ my: 2.5 }} />

              {/* 免麦克风 / 权限受限时的键盘转写校对模式 */}
              <Box>
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <Keyboard fontSize="small" color="primary" />
                  <Typography variant="subtitle2" fontWeight={700}>
                    免麦克风听写 / 键盘转写校对模式
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" display="block" mb={1.5}>
                  在静音环境、离线状态或麦克风未授权时，可先听示范朗读，再输入你听到的英文句子进行词面与完整度评分。
                </Typography>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="输入你听到的完整英文句子..."
                    value={manualTranscript}
                    onChange={(e) => setManualTranscript(e.target.value)}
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
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleManualEvaluate();
                      }
                    }}
                  />
                  <Button
                    variant="contained"
                    disabled={!manualTranscript.trim()}
                    onClick={handleManualEvaluate}
                    sx={{ flexShrink: 0 }}
                  >
                    校对评分
                  </Button>
                </Stack>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6" component="h3" gutterBottom>
                练习建议
              </Typography>
              <List dense disablePadding>
                <ListItem disableGutters>
                  <ListItemText primary="• 先点击喇叭听 1-2 遍示范朗读，注意停顿与重音" />
                </ListItem>
                <ListItem disableGutters>
                  <ListItemText primary="• 保持自然清晰语速（建议 110-160 WPM）" />
                </ListItem>
                <ListItem disableGutters>
                  <ListItemText primary="• 可在设置页切换不同英语口音或放慢至 0.8x" />
                </ListItem>
              </List>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h6" component="h3" gutterBottom>
                参考评分说明
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                分数由 Web Speech 转写结果与目标句的词面重合度、词序、完整度及语速计算，帮助你发现漏词和词序问题；不替代专业声学音素测评。
              </Typography>
              <List dense disablePadding>
                <ListItem disableGutters>
                  <ListItemText primary="90-100（优秀）" secondary="词汇与语序高度一致" />
                </ListItem>
                <ListItem disableGutters>
                  <ListItemText primary="75-89（良好）" secondary="主体准确，个别连读可微调" />
                </ListItem>
                <ListItem disableGutters>
                  <ListItemText primary="60-74（部分匹配）" secondary="存在少量漏词或误识" />
                </ListItem>
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* 评分详情对话框 */}
      <Dialog open={showResults && Boolean(pronunciationScore)} onClose={() => setShowResults(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Box display="flex" alignItems="center" gap={1}>
            <Typography variant="h6" component="span" fontWeight={700}>
              转写匹配参考结果
            </Typography>
            <Typography variant="h5" component="span">
              {pronunciationScore?.feedback?.emoji}
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          {pronunciationScore && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Box textAlign="center" mb={2}>
                  <Typography variant="h2" color={`${getScoreColor(pronunciationScore.score)}.main`} fontWeight={700}>
                    {pronunciationScore.score}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    转写匹配参考分
                  </Typography>
                </Box>

                <LinearProgress
                  variant="determinate"
                  value={pronunciationScore.score}
                  sx={{ height: 8, borderRadius: 4, mb: 2 }}
                  color={getScoreColor(pronunciationScore.score)}
                />

                <Typography variant="subtitle1" gutterBottom fontWeight={600}>
                  {pronunciationScore.feedback?.message}
                </Typography>

                <Box display="flex" justifyContent="space-between" mt={2}>
                  <Typography variant="body2">本次尝试：{attemptCount} 次</Typography>
                  <Typography variant="body2">本句最佳：{bestScore} 分</Typography>
                </Box>
              </Grid>

              <Grid item xs={12} md={6}>
                <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                  详细指标
                </Typography>
                <List dense disablePadding>
                  <ListItem disableGutters>
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      <Timer color="primary" fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="朗读时长" secondary={`${pronunciationScore.duration} 秒`} />
                  </ListItem>
                  <ListItem disableGutters>
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      <Speed color="primary" fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary="估算语速"
                      secondary={`${pronunciationScore.speed?.wpm || 0} WPM（${pronunciationScore.speed?.grade || '适中'}）`}
                    />
                  </ListItem>
                  <ListItem disableGutters>
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      <TrendingUp color="primary" fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="词数完整度" secondary={`${pronunciationScore.completeness}%`} />
                  </ListItem>
                  <ListItem disableGutters>
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      <CheckCircle color="primary" fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="词面相似度" secondary={`${pronunciationScore.similarity}%`} />
                  </ListItem>
                </List>

                {pronunciationScore.suggestions?.length > 0 && (
                  <Box mt={2}>
                    <Typography variant="subtitle2" gutterBottom color="text.secondary">
                      改进建议：
                    </Typography>
                    {pronunciationScore.suggestions.map((suggestion) => (
                      <Typography key={suggestion} variant="body2" color="text.secondary">
                        • {suggestion}
                      </Typography>
                    ))}
                  </Box>
                )}
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowResults(false)}>继续重读</Button>
          <Button onClick={handleCompletePractice} variant="contained" color="primary">
            完成并记录成绩
          </Button>
        </DialogActions>
      </Dialog>

      {/* 离开确认对话框 */}
      <Dialog open={showLeaveDialog} onClose={() => setShowLeaveDialog(false)}>
        <DialogTitle>确认离开当前跟读练习？</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            当前已有跟读记录但尚未点击「完成并记录成绩」。直接返回将取消本次未保存会话。
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowLeaveDialog(false)}>继续练习</Button>
          <Button color="warning" variant="contained" onClick={handleConfirmLeave}>
            放弃并返回
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Speaking;
