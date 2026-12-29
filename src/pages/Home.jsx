import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Grid,
  Card,
  CardContent,
  CardActionArea,
  Typography,
  Button,
  LinearProgress,
  Avatar,
  Chip,
  Container,
  Stack,
  Alert,
  Link as MuiLink,
} from '@mui/material';
import {
  MenuBook as BookOpen,
  Mic,
  ChatBubbleOutline as MessageCircle,
  TrendingUp,
  CalendarToday as Calendar,
  AccessTime as Clock,
  Star,
  VerifiedUser,
} from '@mui/icons-material';

import { getLearningStats, ACHIEVEMENT_DEFINITIONS } from '../services/userService';
import ProCompanionBanner from '../components/ProCompanionBanner.jsx';

const Home = ({ userProfile }) => {
  const navigate = useNavigate();

  const stats = useMemo(() => getLearningStats(), [userProfile]);

  const dailyGoal = userProfile?.dailyGoal || userProfile?.preferences?.dailyGoal || 30;

  const todayMinutes = useMemo(() => {
    const today = new Date().toDateString();
    return (userProfile?.sessions || [])
      .filter((session) => new Date(session.startTime).toDateString() === today)
      .reduce((total, session) => total + (Number(session.duration) || 0), 0);
  }, [userProfile]);

  const dailyProgress = Math.min(100, Math.round((todayMinutes / Math.max(1, dailyGoal)) * 100));

  const motivationalMessage = useMemo(() => {
    const streak = userProfile?.streak || 0;
    if (streak >= 30) return '已坚持超过 30 天，继续用稳定的日常输入输出巩固英语流利度。';
    if (streak >= 14) return '连续两周打卡练习，你的英语语感正在稳步积累。';
    if (streak >= 7) return '连续一周保持练习节奏，非常适合挑战进阶材料。';
    if (streak >= 3) return '连续 3 天练习，良好学习习惯已经起步。';
    if (streak >= 1) return '今日已进入练习状态，再完成一个小节就能拉满进度。';
    return '100% 浏览器原生运行：免注册、零 API 费用，选择一个模块即可立即开始练习。';
  }, [userProfile?.streak]);

  const modules = [
    {
      id: 'reading',
      title: '阅读理解',
      description: '内置 A1 / B1 / C1 分级英文短文、词汇上下文标注、草稿续答与理解测验。',
      cta: '开始阅读',
      path: '/reading',
      color: 'primary',
      icon: <BookOpen />,
    },
    {
      id: 'speaking',
      title: '口语跟读',
      description: '浏览器原生 Web Speech 示范朗读与跟读转写参考评分，支持免麦克风键盘校对。',
      cta: '开始跟读',
      path: '/speaking',
      color: 'secondary',
      icon: <Mic />,
    },
    {
      id: 'conversation',
      title: '情景对话',
      description: '5 大日常与职场结构化英文剧本，支持键盘与语音输入，不依赖外部大模型。',
      cta: '开始对话',
      path: '/conversation',
      color: 'success',
      icon: <MessageCircle />,
    },
    {
      id: 'progress',
      title: '学习进度',
      description: '查看真实分模块平均分、7 天学习趋势、可检索历史记录与成就解锁情况。',
      cta: '查看统计',
      path: '/progress',
      color: 'info',
      icon: <TrendingUp />,
    },
  ];

  return (
    <Container maxWidth="lg" disableGutters>
      {/* 欢迎与透明定位区 */}
      <Box mb={3}>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap mb={1}>
          <Chip
            icon={<VerifiedUser />}
            label="100% 浏览器原生 · 零外部 API 费用"
            size="small"
            color="primary"
            variant="outlined"
          />
          <Chip label="100% 本地隐私存储" size="small" color="success" variant="outlined" />
        </Stack>
        <Typography variant="h4" component="h1" gutterBottom>
          English Practice Studio
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {motivationalMessage}
        </Typography>
      </Box>

      {/* 核心指标概览 */}
      <Grid container spacing={2.5} mb={3}>
        <Grid item xs={6} md={3}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <Calendar color="primary" fontSize="small" />
                <Typography variant="subtitle2" color="text.secondary">
                  连续学习
                </Typography>
              </Box>
              <Typography variant="h4" color="primary" fontWeight={700}>
                {userProfile?.streak || 0} 天
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={6} md={3}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <Clock color="primary" fontSize="small" />
                <Typography variant="subtitle2" color="text.secondary">
                  总学习时长
                </Typography>
              </Box>
              <Typography variant="h4" color="primary" fontWeight={700}>
                {Math.floor((userProfile?.totalMinutes || 0) / 60)}h {(userProfile?.totalMinutes || 0) % 60}m
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={6} md={3}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <TrendingUp color="primary" fontSize="small" />
                <Typography variant="subtitle2" color="text.secondary">
                  真实均分
                </Typography>
              </Box>
              <Typography variant="h4" color="primary" fontWeight={700}>
                {stats.scoredSessionsCount > 0 ? `${stats.averageScore}%` : '—'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={6} md={3}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <Star color="primary" fontSize="small" />
                <Typography variant="subtitle2" color="text.secondary">
                  已解锁成就
                </Typography>
              </Box>
              <Typography variant="h4" color="primary" fontWeight={700}>
                {userProfile?.achievements?.length || 0} / {ACHIEVEMENT_DEFINITIONS.length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* 今日目标进度 */}
      <Card sx={{ mb: 3.5 }}>
        <CardContent>
          <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} mb={1}>
            <Typography variant="h6" component="h2">
              今日学习目标（{todayMinutes} / {dailyGoal} 分钟）
            </Typography>
            <Typography variant="body2" fontWeight={700} color={dailyProgress >= 100 ? 'success.main' : 'primary.main'}>
              {dailyProgress}%
            </Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={dailyProgress}
            color={dailyProgress >= 100 ? 'success' : 'primary'}
            sx={{ height: 10, borderRadius: 5 }}
          />
        </CardContent>
      </Card>

      {/* 学习模块入口 */}
      <Typography variant="h5" component="h2" fontWeight={700} gutterBottom>
        开始练习
      </Typography>
      <Grid container spacing={2.5}>
        {modules.map((mod) => (
          <Grid item xs={12} sm={6} md={3} key={mod.id}>
            <Card
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                '&:hover': {
                  transform: 'translateY(-3px)',
                  boxShadow: 4,
                },
              }}
            >
              <CardActionArea
                onClick={() => navigate(mod.path)}
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'stretch',
                }}
              >
                <CardContent
                  sx={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    p: 2.5,
                  }}
                >
                  <Avatar sx={{ bgcolor: `${mod.color}.main`, mb: 2, width: 52, height: 52 }}>
                    {mod.icon}
                  </Avatar>
                  <Typography variant="h6" component="h3" gutterBottom>
                    {mod.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2, flex: 1 }}>
                    {mod.description}
                  </Typography>
                  <Button
                    component="span"
                    variant="contained"
                    color={mod.color}
                    size="small"
                    tabIndex={-1}
                  >
                    {mod.cta}
                  </Button>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* 最近成就或空状态提示 */}
      <Box mt={4}>
        <Typography variant="h5" component="h2" fontWeight={700} gutterBottom>
          成就进度
        </Typography>
        {userProfile?.achievements && userProfile.achievements.length > 0 ? (
          <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
            {userProfile.achievements.slice(-6).map((achievement) => (
              <Chip
                key={achievement.id}
                avatar={<Avatar>{achievement.icon}</Avatar>}
                label={`${achievement.name} · ${achievement.description}`}
                variant="outlined"
                color="primary"
              />
            ))}
          </Stack>
        ) : (
          <Alert severity="info">
            还没有解锁成就。完成 1 篇阅读测验、口语跟读或情景对话后，将自动解锁「初学者」成就并计入今日进度。
          </Alert>
        )}
      </Box>

      {/* 免费核心 vs Waffo 纯数字进阶练习包 */}
      <ProCompanionBanner />

      {/* 底部合规导航 */}
      <Box mt={4} pt={2} borderTop="1px solid" borderColor="divider" display="flex" justifyContent="space-between" flexWrap="wrap" gap={1.5}>
        <Typography variant="caption" color="text.secondary">
          English Practice Studio · 浏览器原生英语学习工作台 · 联系支持：tony@zturnsgo.com
        </Typography>
        <Stack direction="row" spacing={2}>
          <MuiLink component="button" type="button" variant="caption" onClick={() => navigate('/privacy')}>
            隐私政策
          </MuiLink>
          <MuiLink component="button" type="button" variant="caption" onClick={() => navigate('/terms')}>
            使用条款
          </MuiLink>
          <MuiLink component="button" type="button" variant="caption" onClick={() => navigate('/refund')}>
            退款说明
          </MuiLink>
        </Stack>
      </Box>
    </Container>
  );
};

export default Home;
