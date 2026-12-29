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
  TextField,
  List,
  ListItem,
  ListItemText,
  Avatar,
  Chip,
  Paper,
  Fab,
  InputAdornment,
  Alert,
  AlertTitle,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
} from '@mui/material';
import {
  Send,
  Mic,
  MicOff,
  VolumeUp,
  VolumeOff,
  Person,
  Forum,
  Refresh,
  LockOutlined,
} from '@mui/icons-material';

import {
  startSpeechRecognition,
  stopSpeechRecognition,
  abortSpeechRecognition,
  textToSpeech,
  cancelSpeechSynthesis,
  checkSpeechSupport,
} from '../services/speechService';
import {
  startLearningSession,
  endLearningSession,
  cancelLearningSession,
} from '../services/userService';

const SCENARIOS = [
  {
    id: 'restaurant',
    title: '餐厅点餐',
    description: '练习在餐厅询问推荐菜品、点单与结账的常用英语表达',
    difficulty: 'beginner',
    context: 'You are a customer at a neighborhood bistro. The server is ready to take your order.',
    starterMessage: 'Welcome to our restaurant! Would you like to hear today’s specials or start with a drink?',
    icon: '🍽️',
    vocabulary: ['menu', 'order', 'recommend', 'allergy', 'check'],
    scriptedReplies: [
      'Great choice! Would you like still or sparkling water to go with your meal?',
      'Our grilled salmon and seasonal roasted vegetables are the chef’s recommendation today. Do you have any food allergies?',
      'Certainly, I will make sure the sauce is served on the side. Would you like an appetizer as well?',
      'Thank you! Your order will be ready in about fifteen minutes. Please let me know if you need anything else.',
      'Here is your check whenever you are ready. Thank you for dining with us!',
    ],
  },
  {
    id: 'airport',
    title: '机场问询',
    description: '练习值机、安检路线、登机口查询与改签沟通',
    difficulty: 'intermediate',
    context: 'You are at an international terminal and need directions to your boarding gate.',
    starterMessage: 'Hello! Welcome to the airport information desk. How can I assist you today?',
    icon: '✈️',
    vocabulary: ['gate', 'boarding', 'security', 'departure', 'luggage'],
    scriptedReplies: [
      'Your flight departs from Gate B27. Please proceed through the north security checkpoint first.',
      'Boarding begins forty-five minutes before departure, so you have plenty of time to grab coffee.',
      'Carry-on laptops and liquids should be placed in separate trays at security.',
      'After security, turn right and follow the blue signs for Concourse B—it is about a seven-minute walk.',
      'Safe travels! Let us know if you need gate transfer updates.',
    ],
  },
  {
    id: 'job_interview',
    title: '求职面试',
    description: '练习英文自我介绍、项目成果陈述与反问面试官',
    difficulty: 'advanced',
    context: 'You are interviewing for a product engineering role. Share concise impact examples.',
    starterMessage: 'Good morning! Thank you for joining us today. Could you briefly introduce your recent work?',
    icon: '💼',
    vocabulary: ['experience', 'architecture', 'trade-off', 'collaboration', 'impact'],
    scriptedReplies: [
      'Thanks for that overview. Could you walk me through a tough technical trade-off you handled recently?',
      'That sounds well-structured. How did you measure success and align stakeholders across teams?',
      'Very clear explanation. What kind of engineering culture helps you do your best work?',
      'We appreciate your thoughtful answers. Do you have any questions about our roadmap or team rituals?',
      'Thank you for your time today! We will follow up with next steps by the end of the week.',
    ],
  },
  {
    id: 'doctor_visit',
    title: '诊所问诊',
    description: '练习清晰描述症状、持续时间、用药史与注意事项',
    difficulty: 'intermediate',
    context: 'You are visiting a clinic for a routine consultation. Describe how you have been feeling.',
    starterMessage: 'Hello! Take a seat. What symptoms bring you to the clinic today?',
    icon: '🏥',
    vocabulary: ['symptoms', 'fever', 'prescription', 'dosage', 'recovery'],
    scriptedReplies: [
      'I understand. How many days have you noticed these symptoms, and do they feel worse at night?',
      'Have you taken any over-the-counter medicine or do you have any known medication allergies?',
      'Let me check your temperature and listen to your breathing. Please take a slow deep breath.',
      'It looks like a mild seasonal infection. Rest, warm fluids, and the prescribed dosage twice daily should help.',
      'If symptoms do not improve within three days, please book a follow-up visit.',
    ],
  },
  {
    id: 'hotel_checkin',
    title: '酒店入住',
    description: '练习确认预订、房型需求、早餐时间与退房安排',
    difficulty: 'beginner',
    context: 'You have just arrived at a hotel front desk after a long flight.',
    starterMessage: 'Welcome! Do you have a reservation with us under your name?',
    icon: '🏨',
    vocabulary: ['reservation', 'check-in', 'quiet', 'breakfast', 'checkout'],
    scriptedReplies: [
      'Thank you! I see your three-night reservation for a quiet room on an upper floor.',
      'Here are your two key cards for Room 512. Elevators are right behind the lounge.',
      'Breakfast is served from 7:00 AM to 10:00 AM on the second floor, and Wi-Fi details are inside the card folder.',
      'Standard checkout is at noon, and we can gladly store your luggage if your evening flight is later.',
      'Enjoy your stay! Dial 0 anytime if you need extra towels or directions.',
    ],
  },
];

const Conversation = ({ userProfile, updateUserProfile }) => {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isPartnerTyping, setIsPartnerTyping] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentScenario, setCurrentScenario] = useState(null);
  const [speechSupport, setSpeechSupport] = useState({
    speechRecognition: false,
    speechSynthesis: false,
  });
  const [error, setError] = useState('');
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [summaryBanner, setSummaryBanner] = useState('');
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);
  const [sessionStats, setSessionStats] = useState({
    messageCount: 0,
    startTime: null,
  });

  const messagesEndRef = useRef(null);
  const startTimeRef = useRef(null);
  const recognitionRef = useRef(null);
  const replyTimerRef = useRef(null);
  const ttsTimerRef = useRef(null);
  const turnIndexRef = useRef(0);
  const isComposingRef = useRef(false);

  useEffect(() => {
    setSpeechSupport(checkSpeechSupport());
  }, []);

  // 卸载清理：停止识别、语音播放与未完成定时器
  useEffect(() => {
    return () => {
      abortSpeechRecognition(recognitionRef.current);
      recognitionRef.current = null;
      cancelSpeechSynthesis();
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
      if (ttsTimerRef.current) clearTimeout(ttsTimerRef.current);
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isPartnerTyping]);

  // 进行中会话的中断保护
  useEffect(() => {
    if (!currentScenario || sessionStats.messageCount === 0) return undefined;
    const handleBeforeUnload = (event) => {
      if (userProfile?.preferences?.localControls?.confirmBeforeLeave === false) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [currentScenario, sessionStats.messageCount, userProfile]);

  const handlePlayText = async (text) => {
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
    } catch {
      setIsPlaying(false);
    }
  };

  const handleScenarioSelect = (scenario) => {
    cancelSpeechSynthesis();
    abortSpeechRecognition(recognitionRef.current);
    recognitionRef.current = null;
    if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    if (ttsTimerRef.current) clearTimeout(ttsTimerRef.current);

    startLearningSession('conversation');
    startTimeRef.current = Date.now();
    turnIndexRef.current = 0;

    setSummaryBanner('');
    setError('');
    setPermissionDenied(false);
    setCurrentScenario(scenario);
    setInputText('');
    setIsPartnerTyping(false);

    const starter = {
      id: Date.now(),
      sender: 'partner',
      text: `${scenario.starterMessage}`,
      timestamp: new Date(),
    };
    setMessages([starter]);
    setSessionStats({
      messageCount: 0,
      startTime: new Date(),
    });

    if (userProfile?.preferences?.autoPlay) {
      ttsTimerRef.current = setTimeout(() => {
        handlePlayText(scenario.starterMessage);
      }, 300);
    }
  };

  const buildScriptedReply = (userText, scenario) => {
    const replies = scenario?.scriptedReplies || [
      'Thank you for sharing! Could you expand on that with one more detail?',
    ];
    const normalized = userText.toLowerCase();
    const usedVocab = (scenario?.vocabulary || []).filter((word) => normalized.includes(word));
    const reply = replies[turnIndexRef.current % replies.length];
    turnIndexRef.current += 1;

    if (usedVocab.length > 0) {
      return `${reply}\n\n[练习提示：已成功运用场景关键词 ${usedVocab.join(', ')}]`;
    }
    return reply;
  };

  const handleSendMessage = (overrideText) => {
    const raw = typeof overrideText === 'string' ? overrideText : inputText;
    const textToSend = raw.trim();
    if (!textToSend || !currentScenario) return;

    const userMessage = {
      id: Date.now(),
      sender: 'user',
      text: textToSend,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsPartnerTyping(true);
    setSessionStats((prev) => ({
      ...prev,
      messageCount: prev.messageCount + 1,
    }));

    const activeScenario = currentScenario;
    if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    replyTimerRef.current = setTimeout(() => {
      const replyText = buildScriptedReply(textToSend, activeScenario);
      const partnerMessage = {
        id: Date.now() + 1,
        sender: 'partner',
        text: replyText,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, partnerMessage]);
      setIsPartnerTyping(false);

      if (userProfile?.preferences?.autoPlay) {
        const spokenPart = replyText.split('\n\n[')[0];
        ttsTimerRef.current = setTimeout(() => {
          handlePlayText(spokenPart);
        }, 250);
      }
    }, 450);
  };

  const handleStopRecording = () => {
    if (recognitionRef.current) {
      stopSpeechRecognition(recognitionRef.current);
      recognitionRef.current = null;
    }
    setIsRecording(false);
  };

  const handleStartRecording = () => {
    if (!speechSupport.speechRecognition) {
      setError('当前浏览器不支持语音识别，可直接使用键盘输入英文练习。');
      return;
    }

    setError('');
    setPermissionDenied(false);
    cancelSpeechSynthesis();
    setIsPlaying(false);

    const instance = startSpeechRecognition(
      (result) => {
        setInputText(result.transcript);
        if (result.isFinal) {
          handleStopRecording();
          // 直接将最终转写文本传入发送函数，避免闭包读到旧的 inputText
          if (result.transcript.trim()) {
            handleSendMessage(result.transcript);
          }
        }
      },
      (err) => {
        if (err?.permissionDenied) {
          setPermissionDenied(true);
        }
        setError(err?.message || '语音识别出错，您可直接使用键盘输入。');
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

  const handleKeyDown = (e) => {
    if (
      e.nativeEvent?.isComposing ||
      e.isComposing ||
      e.keyCode === 229 ||
      isComposingRef.current
    ) {
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleEndConversation = () => {
    cancelSpeechSynthesis();
    abortSpeechRecognition(recognitionRef.current);
    recognitionRef.current = null;
    if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    if (ttsTimerRef.current) clearTimeout(ttsTimerRef.current);

    const now = Date.now();
    const durationMinutes = Math.max(1, Math.round((now - (startTimeRef.current || now)) / 60000));
    const messageScore = Math.min(100, sessionStats.messageCount * 20);
    const durationScore = Math.min(100, Math.round((durationMinutes / 5) * 100));
    const finalScore = sessionStats.messageCount > 0 ? Math.round((messageScore + durationScore) / 2) : 0;

    const updatedProfile = endLearningSession(finalScore);
    if (updatedProfile) {
      updateUserProfile(updatedProfile);
    }

    setSummaryBanner(
      `已完成「${currentScenario?.title}」情景对话：共发送 ${sessionStats.messageCount} 句，记录时长 ${durationMinutes} 分钟，参与度参考分 ${finalScore} 分。`
    );
    setCurrentScenario(null);
    setMessages([]);
    setInputText('');
    setIsPartnerTyping(false);
    startTimeRef.current = null;
    setSessionStats({ messageCount: 0, startTime: null });
  };

  const handleRequestSwitchScenario = () => {
    const shouldConfirm =
      userProfile?.preferences?.localControls?.confirmBeforeLeave !== false &&
      sessionStats.messageCount > 0;
    if (shouldConfirm) {
      setShowLeaveDialog(true);
    } else {
      handleConfirmSwitchScenario();
    }
  };

  const handleConfirmSwitchScenario = () => {
    cancelSpeechSynthesis();
    abortSpeechRecognition(recognitionRef.current);
    recognitionRef.current = null;
    cancelLearningSession();
    setShowLeaveDialog(false);
    setCurrentScenario(null);
    setMessages([]);
    setInputText('');
    setIsPartnerTyping(false);
    startTimeRef.current = null;
    setSessionStats({ messageCount: 0, startTime: null });
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!currentScenario) {
    return (
      <Box>
        <Typography variant="h4" component="h1" gutterBottom>
          情景剧本对话
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph>
          选择以下日常或职场英文场景开始多轮练习。本模块使用本地结构化预设剧本（不调用外部大模型，零 API 费用），全程支持键盘与浏览器语音输入。
        </Typography>

        {summaryBanner && (
          <Alert severity="success" sx={{ mb: 2.5 }} onClose={() => setSummaryBanner('')}>
            {summaryBanner}
          </Alert>
        )}

        <Grid container spacing={2.5}>
          {SCENARIOS.map((scenario) => (
            <Grid item xs={12} sm={6} md={4} key={scenario.id}>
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
                  onClick={() => handleScenarioSelect(scenario)}
                  sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
                >
                  <CardContent sx={{ flex: 1, width: '100%' }}>
                    <Box display="flex" alignItems="center" gap={1.5} mb={1.5}>
                      <Typography variant="h4" component="span" aria-hidden="true">
                        {scenario.icon}
                      </Typography>
                      <Box>
                        <Typography variant="h6" component="h2" fontWeight={700}>
                          {scenario.title}
                        </Typography>
                        <Chip label={scenario.difficulty} size="small" color="primary" variant="outlined" />
                      </Box>
                    </Box>

                    <Typography variant="body2" color="text.secondary" paragraph>
                      {scenario.description}
                    </Typography>

                    <Box mt={1.5}>
                      <Typography variant="caption" color="primary" fontWeight={600}>
                        建议练习词汇：
                      </Typography>
                      <Stack direction="row" flexWrap="wrap" gap={0.5} mt={0.75}>
                        {scenario.vocabulary.map((word) => (
                          <Chip
                            key={word}
                            label={word}
                            size="small"
                            variant="outlined"
                            sx={{ fontSize: '0.72rem', height: 22 }}
                          />
                        ))}
                      </Stack>
                    </Box>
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
      {/* 响应式对话头部（320px/390px 自动换行） */}
      <Box
        mb={2.5}
        display="flex"
        justifyContent="space-between"
        alignItems="flex-start"
        flexWrap="wrap"
        gap={1.5}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h4" component="h1" sx={{ fontSize: { xs: '1.4rem', sm: '2rem' } }}>
            {currentScenario.icon} {currentScenario.title}
          </Typography>
          <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap" useFlexGap mt={0.75}>
            <Chip label={currentScenario.difficulty} size="small" color="primary" variant="outlined" />
            <Chip label="本地结构化剧本" size="small" variant="outlined" />
            {sessionStats.startTime && (
              <Typography variant="caption" color="text.secondary">
                开始于 {formatTime(sessionStats.startTime)}
              </Typography>
            )}
          </Stack>
        </Box>

        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Button variant="outlined" size="small" startIcon={<Refresh />} onClick={handleRequestSwitchScenario}>
            更换场景
          </Button>
          <Button variant="contained" size="small" color="primary" onClick={handleEndConversation}>
            结束并计分
          </Button>
        </Stack>
      </Box>

      <Grid container spacing={2.5}>
        <Grid item xs={12} md={8}>
          <Card
            sx={{
              height: 'min(600px, calc(100dvh - 220px))',
              minHeight: 360,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <CardContent
              sx={{
                flex: 1,
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
                p: { xs: 1.5, sm: 2 },
              }}
            >
              {/* 消息区 */}
              <Box sx={{ flex: 1, overflowY: 'auto', mb: 1.5, pr: 0.5 }}>
                {messages.map((message) => (
                  <Box
                    key={message.id}
                    sx={{
                      display: 'flex',
                      justifyContent: message.sender === 'user' ? 'flex-end' : 'flex-start',
                      mb: 1.5,
                    }}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        maxWidth: { xs: '90%', sm: '78%' },
                        gap: 1,
                      }}
                    >
                      {message.sender === 'partner' && (
                        <Avatar sx={{ bgcolor: 'primary.main', width: 30, height: 30, flexShrink: 0 }}>
                          <Forum fontSize="small" />
                        </Avatar>
                      )}
                      <Paper
                        elevation={0}
                        sx={{
                          p: 1.5,
                          bgcolor: message.sender === 'user' ? 'primary.main' : 'grey.100',
                          color: message.sender === 'user' ? 'primary.contrastText' : 'text.primary',
                          borderRadius:
                            message.sender === 'user' ? '14px 4px 14px 14px' : '4px 14px 14px 14px',
                          overflowWrap: 'anywhere',
                          wordBreak: 'break-word',
                        }}
                      >
                        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>
                          {message.text}
                        </Typography>
                        <Typography variant="caption" sx={{ opacity: 0.72, mt: 0.5, display: 'block' }}>
                          {formatTime(message.timestamp)}
                        </Typography>
                      </Paper>
                      {message.sender === 'user' && (
                        <Avatar sx={{ bgcolor: 'secondary.main', width: 30, height: 30, flexShrink: 0 }}>
                          <Person fontSize="small" />
                        </Avatar>
                      )}
                    </Box>
                  </Box>
                ))}

                {isPartnerTyping && (
                  <Box
                    sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}
                    aria-busy="true"
                    aria-label="正在生成下一轮情景回复"
                  >
                    <Avatar sx={{ bgcolor: 'primary.main', width: 30, height: 30 }}>
                      <Forum fontSize="small" />
                    </Avatar>
                    <Paper elevation={0} sx={{ px: 2, py: 1.5, bgcolor: 'grey.100' }}>
                      <Box display="flex" alignItems="center" gap={0.75}>
                        <Box
                          sx={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            bgcolor: 'text.secondary',
                            animation: 'pulse 1.4s infinite',
                          }}
                        />
                        <Box
                          sx={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            bgcolor: 'text.secondary',
                            animation: 'pulse 1.4s infinite 0.2s',
                          }}
                        />
                        <Box
                          sx={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            bgcolor: 'text.secondary',
                            animation: 'pulse 1.4s infinite 0.4s',
                          }}
                        />
                      </Box>
                    </Paper>
                  </Box>
                )}

                <div ref={messagesEndRef} />
              </Box>

              {permissionDenied && (
                <Alert severity="error" role="alert" icon={<LockOutlined />} sx={{ mb: 1 }}>
                  <AlertTitle>麦克风权限被拒绝（permission_denied）</AlertTitle>
                  请在浏览器站点权限中允许麦克风，或直接使用下方文本框键入英文完成对话练习。
                </Alert>
              )}

              {error && !permissionDenied && (
                <Alert severity="warning" role="alert" sx={{ mb: 1 }} onClose={() => setError('')}>
                  {error}
                </Alert>
              )}

              {/* CJK IME 安全的输入栏 */}
              <Box display="flex" gap={1} alignItems="flex-end">
                <TextField
                  fullWidth
                  multiline
                  maxRows={3}
                  size="small"
                  placeholder="输入英文回复（Enter 发送，Shift+Enter 换行）..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onCompositionStart={() => {
                    isComposingRef.current = true;
                  }}
                  onCompositionEnd={() => {
                    isComposingRef.current = false;
                  }}
                  onKeyDown={handleKeyDown}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <IconButton
                          aria-label={isPlaying ? '停止朗读最近回复' : '朗读最近回复'}
                          onClick={() =>
                            messages.length > 0 && handlePlayText(messages[messages.length - 1].text)
                          }
                          disabled={messages.length === 0}
                          size="small"
                        >
                          {isPlaying ? <VolumeOff fontSize="small" /> : <VolumeUp fontSize="small" />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={{ flex: 1 }}
                />
                <IconButton
                  color={isRecording ? 'error' : 'primary'}
                  aria-label={isRecording ? '停止语音输入' : '开始语音输入'}
                  onClick={() => (isRecording ? handleStopRecording() : handleStartRecording())}
                  disabled={!speechSupport.speechRecognition}
                >
                  {isRecording ? <MicOff /> : <Mic />}
                </IconButton>
                <Fab
                  color="primary"
                  aria-label="发送消息"
                  onClick={() => handleSendMessage()}
                  disabled={!inputText.trim() || isRecording}
                  size="small"
                  sx={{ flexShrink: 0 }}
                >
                  <Send fontSize="small" />
                </Fab>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6" component="h2" gutterBottom>
                场景说明
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                {currentScenario.context}
              </Typography>
              <Typography variant="subtitle2" gutterBottom color="primary">
                本场建议词汇（点选可插入输入框）：
              </Typography>
              <Stack direction="row" flexWrap="wrap" gap={0.75}>
                {currentScenario.vocabulary.map((word) => (
                  <Chip
                    key={word}
                    label={word}
                    size="small"
                    clickable
                    variant="outlined"
                    onClick={() => setInputText((prev) => (prev ? `${prev} ${word}` : word))}
                  />
                ))}
              </Stack>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" gutterBottom>
                本次会话统计
              </Typography>
              <List dense disablePadding>
                <ListItem disableGutters>
                  <ListItemText primary="已发送句数" secondary={`${sessionStats.messageCount} 条`} />
                </ListItem>
                <ListItem disableGutters>
                  <ListItemText
                    primary="计分说明"
                    secondary="结合互动句数与练习时长计算参与度参考分（不代表语法水平评测）"
                  />
                </ListItem>
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* 放弃未保存对话确认 */}
      <Dialog open={showLeaveDialog} onClose={() => setShowLeaveDialog(false)}>
        <DialogTitle>确认放弃当前对话并切换场景？</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            您已在本场景发送 {sessionStats.messageCount} 条消息。直接切换不会记录本次练习；如需保留成绩请先点击「结束并计分」。
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowLeaveDialog(false)}>继续当前对话</Button>
          <Button color="warning" variant="contained" onClick={handleConfirmSwitchScenario}>
            放弃并切换
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Conversation;
