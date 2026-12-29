import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  LinearProgress,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Avatar,
  Chip,
  Button,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Alert,
  TextField,
  InputAdornment,
  Stack,
  CircularProgress,
} from '@mui/material';
import {
  TrendingUp,
  Schedule,
  MenuBook as BookOpen,
  EmojiEvents,
  CalendarToday,
  GpsFixed as Target,
  Assessment,
  Refresh,
  Search,
} from '@mui/icons-material';

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip as ChartTooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Line, Doughnut } from 'react-chartjs-2';
import { getLearningStats, ACHIEVEMENT_DEFINITIONS } from '../services/userService';
import { getReadingHistory } from '../services/readingService';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  ChartTooltip,
  Legend,
  ArcElement
);

const MODULE_LABELS = {
  reading: '阅读理解',
  speaking: '口语跟读',
  conversation: '情景对话',
};

const Progress = ({ userProfile }) => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [readingHistory, setReadingHistory] = useState([]);
  const [tabValue, setTabValue] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [historySearch, setHistorySearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  const isComposingRef = useRef(false);

  const loadData = () => {
    setStats(getLearningStats());
    setReadingHistory(getReadingHistory());
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [userProfile]);

  const formatDate = (dateString) => {
    const parsed = new Date(dateString);
    if (Number.isNaN(parsed.getTime())) return '—';
    return parsed.toLocaleDateString('zh-CN', {
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (minutes) => {
    const total = Math.max(0, Math.round(Number(minutes) || 0));
    const hours = Math.floor(total / 60);
    const mins = total % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const weeklyData = useMemo(() => {
    const last7Days = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      last7Days.push(date);
    }

    const recent = Array.isArray(stats?.recentActivity) ? stats.recentActivity : [];
    const dailyMinutes = last7Days.map((date) => {
      const dateStr = date.toDateString();
      return recent
        .filter((session) => new Date(session.startTime).toDateString() === dateStr)
        .reduce((total, session) => total + (Number(session.duration) || 0), 0);
    });

    return {
      labels: last7Days.map((date) => formatDate(date)),
      data: dailyMinutes,
    };
  }, [stats]);

  // 始终返回数组 []，绝不返回 {}，且均分为各模块真实计算结果
  const prepareModuleData = () => {
    if (!Array.isArray(stats?.moduleBreakdown)) {
      return [];
    }
    return stats.moduleBreakdown;
  };

  const moduleData = prepareModuleData();

  const filteredSessions = useMemo(() => {
    const all = Array.isArray(stats?.allSessions) ? stats.allSessions : [];
    const q = historySearch.trim().toLowerCase();
    return all.filter((session) => {
      if (moduleFilter !== 'all' && session.type !== moduleFilter) return false;
      if (!q) return true;
      const label = (MODULE_LABELS[session.type] || session.type).toLowerCase();
      const dateLabel = formatDate(session.startTime).toLowerCase();
      const scoreText = session.score !== null && session.score !== undefined ? `${session.score}%` : '';
      return label.includes(q) || dateLabel.includes(q) || scoreText.includes(q);
    });
  }, [stats, moduleFilter, historySearch]);

  const paginatedSessions = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredSessions.slice(start, start + rowsPerPage);
  }, [filteredSessions, page, rowsPerPage]);

  const unlockedMap = useMemo(() => {
    const map = new Map();
    for (const item of userProfile?.achievements || []) {
      map.set(item.id, item);
    }
    return map;
  }, [userProfile?.achievements]);

  const lockedAchievements = useMemo(
    () => ACHIEVEMENT_DEFINITIONS.filter((def) => !unlockedMap.has(def.id)),
    [unlockedMap]
  );

  const weeklyChartData = {
    labels: weeklyData.labels,
    datasets: [
      {
        label: '每日学习时长（分钟）',
        data: weeklyData.data,
        borderColor: '#1565c0',
        backgroundColor: 'rgba(21, 101, 192, 0.15)',
        tension: 0.2,
      },
    ],
  };

  const moduleChartData = {
    labels: moduleData.map((item) => item.label),
    datasets: [
      {
        data: moduleData.map((item) => item.count),
        backgroundColor: moduleData.map((item) => item.color),
        borderWidth: 2,
        borderColor: '#ffffff',
      },
    ],
  };

  const dailyGoal = userProfile?.dailyGoal || userProfile?.preferences?.dailyGoal || 30;
  const weeklyTotalMinutes = weeklyData.data.reduce((a, b) => a + b, 0);
  const weeklyGoalCompletion = Math.min(100, Math.round((weeklyTotalMinutes / Math.max(1, dailyGoal * 7)) * 100));

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh" gap={1.5} aria-busy="true">
        <CircularProgress size={28} />
        <Typography>正在加载学习进度...</Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5} mb={3}>
        <Box>
          <Typography variant="h4" component="h1">
            学习进度
          </Typography>
          <Typography variant="body2" color="text.secondary">
            所有时长、分模块均分与成就均由您的本地练习记录实时计算。
          </Typography>
        </Box>
        <Button variant="outlined" startIcon={<Refresh />} onClick={loadData}>
          刷新统计
        </Button>
      </Box>

      {/* 综合统计卡片 */}
      <Grid container spacing={2.5} mb={3}>
        <Grid item xs={6} md={3}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <Schedule color="primary" fontSize="small" />
                <Typography variant="subtitle2" color="text.secondary">
                  总学习时长
                </Typography>
              </Box>
              <Typography variant="h4" color="primary" fontWeight={700}>
                {formatTime(stats?.totalMinutes || 0)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                累计有效练习记录
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={6} md={3}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <BookOpen color="success" fontSize="small" />
                <Typography variant="subtitle2" color="text.secondary">
                  完成会话
                </Typography>
              </Box>
              <Typography variant="h4" color="success.main" fontWeight={700}>
                {stats?.totalSessions || 0}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                含阅读记录 {readingHistory.length} 条
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={6} md={3}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <Assessment color="warning" fontSize="small" />
                <Typography variant="subtitle2" color="text.secondary">
                  真实均分
                </Typography>
              </Box>
              <Typography variant="h4" color="warning.main" fontWeight={700}>
                {stats?.scoredSessionsCount > 0 ? `${stats.averageScore}%` : '—'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {stats?.scoredSessionsCount > 0
                  ? `基于 ${stats.scoredSessionsCount} 次已评分练习`
                  : '暂无已评分记录'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={6} md={3}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <Target color="info" fontSize="small" />
                <Typography variant="subtitle2" color="text.secondary">
                  连续天数
                </Typography>
              </Box>
              <Typography variant="h4" color="info.main" fontWeight={700}>
                {stats?.streak || 0} 天
              </Typography>
              <Typography variant="caption" color="text.secondary">
                每日完成任意模块计入连学
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* 可横向滚动标签页（确保 320px 零溢出） */}
      <Box mb={3} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs
          value={tabValue}
          onChange={(_, newValue) => setTabValue(newValue)}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
        >
          <Tab label="7天趋势" />
          <Tab label="模块分布" />
          <Tab label="详细记录" />
          <Tab label="成就系统" />
        </Tabs>
      </Box>

      {/* Tab 0: 7 天学习趋势 */}
      {tabValue === 0 && (
        <Grid container spacing={2.5}>
          <Grid item xs={12} md={8}>
            <Card>
              <CardContent>
                <Typography variant="h6" component="h2" gutterBottom>
                  最近 7 天学习时长
                </Typography>
                <Box sx={{ height: 280, position: 'relative' }}>
                  <Line
                    data={weeklyChartData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      scales: {
                        y: {
                          beginAtZero: true,
                          ticks: { precision: 0 },
                        },
                      },
                    }}
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={4}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Typography variant="h6" component="h2" gutterBottom>
                  近 7 天汇总
                </Typography>
                <List dense disablePadding>
                  <ListItem disableGutters>
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      <CalendarToday color="primary" fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary="活跃天数"
                      secondary={`${weeklyData.data.filter((d) => d > 0).length} / 7 天`}
                    />
                  </ListItem>
                  <ListItem disableGutters>
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      <Schedule color="primary" fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="近 7 天总计" secondary={formatTime(weeklyTotalMinutes)} />
                  </ListItem>
                  <ListItem disableGutters>
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      <TrendingUp color="primary" fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="日均学习" secondary={formatTime(Math.round(weeklyTotalMinutes / 7))} />
                  </ListItem>
                  <ListItem disableGutters>
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      <Target color="primary" fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary={`周目标完成度（${dailyGoal * 7} 分钟）`}
                      secondary={`${weeklyGoalCompletion}%`}
                    />
                  </ListItem>
                </List>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Tab 1: 模块分布与真实分模块均分 */}
      {tabValue === 1 && (
        moduleData.length === 0 ? (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="h6" gutterBottom>
              暂无模块分布数据
            </Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              完成至少 1 次阅读理解、口语跟读或情景对话后，这里将展示各模块的真实完成占比与平均得分。
            </Typography>
            <Button variant="contained" onClick={() => navigate('/reading')}>
              去完成首次阅读练习
            </Button>
          </Paper>
        ) : (
          <Grid container spacing={2.5}>
            <Grid item xs={12} md={5}>
              <Card>
                <CardContent>
                  <Typography variant="h6" component="h2" gutterBottom>
                    练习模块占比
                  </Typography>
                  <Box sx={{ height: 280, display: 'flex', justifyContent: 'center' }}>
                    <Doughnut
                      data={moduleChartData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { position: 'bottom' } },
                      }}
                    />
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={7} sx={{ minWidth: 0 }}>
              <Card>
                <CardContent sx={{ minWidth: 0 }}>
                  <Typography variant="h6" component="h2" gutterBottom>
                    分模块真实统计
                  </Typography>
                  <TableContainer sx={{ width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                    <Table size="small" sx={{ minWidth: 480, '& th, & td': { whiteSpace: 'nowrap' } }}>
                      <TableHead>
                        <TableRow>
                          <TableCell>模块</TableCell>
                          <TableCell align="right">次数</TableCell>
                          <TableCell align="right">时长</TableCell>
                          <TableCell align="right">占比</TableCell>
                          <TableCell align="right">真实均分</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {moduleData.map((module) => (
                          <TableRow key={module.type}>
                            <TableCell>
                              <Box display="flex" alignItems="center" gap={1}>
                                <Avatar sx={{ width: 24, height: 24, bgcolor: module.color, fontSize: '0.75rem' }}>
                                  {module.label[0]}
                                </Avatar>
                                {module.label}
                              </Box>
                            </TableCell>
                            <TableCell align="right">{module.count}</TableCell>
                            <TableCell align="right">{formatTime(module.totalMinutes)}</TableCell>
                            <TableCell align="right">
                              {stats?.totalSessions > 0
                                ? `${Math.round((module.count / stats.totalSessions) * 100)}%`
                                : '0%'}
                            </TableCell>
                            <TableCell align="right">
                              <Chip
                                label={module.averageScore !== null ? `${module.averageScore}%` : '暂无评分'}
                                size="small"
                                color={
                                  module.averageScore === null
                                    ? 'default'
                                    : module.averageScore >= 80
                                      ? 'success'
                                      : 'primary'
                                }
                                variant="outlined"
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )
      )}

      {/* Tab 2: 可检索分页详细记录（large_data） */}
      {tabValue === 2 && (
        <Card>
          <CardContent>
            <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5} mb={2}>
              <Typography variant="h6" component="h2">
                学习会话明细（共 {filteredSessions.length} 条）
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {[
                  { id: 'all', label: '全部' },
                  { id: 'reading', label: '阅读' },
                  { id: 'speaking', label: '口语' },
                  { id: 'conversation', label: '对话' },
                ].map((opt) => (
                  <Chip
                    key={opt.id}
                    label={opt.label}
                    size="small"
                    clickable
                    color={moduleFilter === opt.id ? 'primary' : 'default'}
                    variant={moduleFilter === opt.id ? 'filled' : 'outlined'}
                    onClick={() => {
                      setModuleFilter(opt.id);
                      setPage(0);
                    }}
                  />
                ))}
              </Stack>
            </Box>

            <TextField
              fullWidth
              size="small"
              label="按模块、日期或分数检索历史记录"
              value={historySearch}
              onChange={(e) => {
                setHistorySearch(e.target.value);
                setPage(0);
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
                  setHistorySearch('');
                }
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search fontSize="small" />
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2 }}
            />

            <TableContainer sx={{ width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
              <Table size="small" sx={{ minWidth: 480, '& th, & td': { whiteSpace: 'nowrap' } }}>
                <TableHead>
                  <TableRow>
                    <TableCell>日期</TableCell>
                    <TableCell>模块</TableCell>
                    <TableCell>时长</TableCell>
                    <TableCell>得分</TableCell>
                    <TableCell>状态</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paginatedSessions.map((session) => (
                    <TableRow key={`${session.id}-${session.startTime}`}>
                      <TableCell>{formatDate(session.startTime)}</TableCell>
                      <TableCell>
                        <Chip
                          label={MODULE_LABELS[session.type] || session.type}
                          size="small"
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>{formatTime(session.duration || 0)}</TableCell>
                      <TableCell>
                        {typeof session.score === 'number' ? `${session.score}%` : '—'}
                      </TableCell>
                      <TableCell>
                        <Chip label="已完成" size="small" color="success" variant="outlined" />
                      </TableCell>
                    </TableRow>
                  ))}
                  {paginatedSessions.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 3 }}>
                        <Typography variant="body2" color="text.secondary">
                          暂无符合条件的学习记录
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              component="div"
              count={filteredSessions.length}
              page={page}
              onPageChange={(_, newPage) => setPage(newPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[5, 10, 25]}
              labelRowsPerPage="每页"
              sx={{
                '& .MuiTablePagination-toolbar': {
                  flexWrap: 'wrap',
                  justifyContent: 'flex-end',
                  gap: 0.5,
                  px: { xs: 0.5, sm: 2 },
                },
                '& .MuiTablePagination-spacer': {
                  display: { xs: 'none', sm: 'block' },
                },
              }}
            />
          </CardContent>
        </Card>
      )}

      {/* Tab 3: 真实成就系统（与 ACHIEVEMENT_DEFINITIONS 100% 对齐） */}
      {tabValue === 3 && (
        <Grid container spacing={2.5}>
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} mb={2}>
                  <Typography variant="h6" component="h2">
                    成就完成进度
                  </Typography>
                  <Typography variant="body2" fontWeight={700} color="primary">
                    {unlockedMap.size} / {ACHIEVEMENT_DEFINITIONS.length} 项已解锁
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={Math.round((unlockedMap.size / ACHIEVEMENT_DEFINITIONS.length) * 100)}
                  sx={{ height: 10, borderRadius: 5 }}
                />
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Typography variant="h6" component="h2" gutterBottom>
                  已解锁成就
                </Typography>
                {unlockedMap.size === 0 ? (
                  <Alert severity="info">
                    尚未解锁任何成就。完成一次完整的阅读测验、口语跟读或情景对话即可解锁「初学者」。
                  </Alert>
                ) : (
                  <Stack spacing={1.5}>
                    {Array.from(unlockedMap.values()).map((achievement) => (
                      <Paper
                        key={achievement.id}
                        variant="outlined"
                        sx={{ p: 1.5, display: 'flex', alignItems: 'center', gap: 1.5 }}
                      >
                        <Avatar sx={{ bgcolor: 'warning.light', width: 42, height: 42 }}>
                          {achievement.icon}
                        </Avatar>
                        <Box flex={1} minWidth={0}>
                          <Typography variant="subtitle1" fontWeight={700}>
                            {achievement.name}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {achievement.description}
                          </Typography>
                          <Typography variant="caption" color="primary">
                            解锁日期：{formatDate(achievement.unlockedAt)}
                          </Typography>
                        </Box>
                      </Paper>
                    ))}
                  </Stack>
                )}
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Typography variant="h6" component="h2" gutterBottom>
                  待解锁成就
                </Typography>
                {lockedAchievements.length === 0 ? (
                  <Alert severity="success">全部成就均已解锁！</Alert>
                ) : (
                  <List dense disablePadding>
                    {lockedAchievements.map((def) => (
                      <ListItem key={def.id} disableGutters>
                        <ListItemIcon sx={{ minWidth: 36 }}>
                          <EmojiEvents color="disabled" />
                        </ListItemIcon>
                        <ListItemText primary={def.name} secondary={def.description} />
                      </ListItem>
                    ))}
                  </List>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}
    </Box>
  );
};

export default Progress;
