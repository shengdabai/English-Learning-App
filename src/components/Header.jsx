import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Avatar,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Badge,
  LinearProgress,
  Tooltip,
  Divider,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Notifications,
  EmojiEvents,
  LocalFireDepartment,
  Schedule,
  Settings,
  PrivacyTip,
  Gavel,
} from '@mui/icons-material';
import { styled } from '@mui/material/styles';

const StyledAppBar = styled(AppBar)(({ theme }) => ({
  zIndex: theme.zIndex.drawer + 1,
  backgroundColor: theme.palette.background.paper,
  color: theme.palette.text.primary,
  borderBottom: `1px solid ${theme.palette.divider}`,
  boxShadow: 'none',
}));

const LEVEL_MAP = {
  beginner: { label: '初级 A1', color: 'success' },
  intermediate: { label: '中级 B1', color: 'warning' },
  advanced: { label: '高级 C1', color: 'error' },
};

const getTodayMinutes = (userProfile) => {
  if (!Array.isArray(userProfile?.sessions)) return 0;
  const today = new Date().toDateString();
  return userProfile.sessions
    .filter((session) => new Date(session.startTime).toDateString() === today)
    .reduce((total, session) => total + (Number(session.duration) || 0), 0);
};

const Header = ({ userProfile, onMenuToggle }) => {
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const [notificationsAnchor, setNotificationsAnchor] = useState(null);

  const todayMinutes = useMemo(() => getTodayMinutes(userProfile), [userProfile]);
  const dailyGoal = userProfile?.dailyGoal || userProfile?.preferences?.dailyGoal || 30;
  const dailyProgress = Math.min(100, Math.round((todayMinutes / Math.max(1, dailyGoal)) * 100));

  const levelInfo = LEVEL_MAP[userProfile?.level] || { label: '初级 A1', color: 'success' };

  // 仅从真实本地状态生成提醒，杜绝硬编码假通知
  const notifications = useMemo(() => {
    const items = [];
    const prefs = userProfile?.preferences?.notifications;

    if (prefs?.daily !== false && dailyProgress < 100) {
      const remaining = Math.max(1, dailyGoal - todayMinutes);
      items.push({
        id: 'daily-goal',
        title: '今日练习目标进行中',
        body: `今日已完成 ${todayMinutes} / ${dailyGoal} 分钟，还差 ${remaining} 分钟达成目标。`,
        actionPath: '/reading',
      });
    }

    if (prefs?.achievements !== false && Array.isArray(userProfile?.achievements) && userProfile.achievements.length > 0) {
      const latest = userProfile.achievements[userProfile.achievements.length - 1];
      if (latest?.name) {
        items.push({
          id: `ach-${latest.id}`,
          title: `已解锁成就：${latest.name}`,
          body: latest.description || '继续保持练习节奏。',
          actionPath: '/progress',
        });
      }
    }

    return items;
  }, [userProfile, dailyProgress, dailyGoal, todayMinutes]);

  const handleMenuClose = () => {
    setAnchorEl(null);
    setNotificationsAnchor(null);
  };

  const handleNavigate = (path) => {
    handleMenuClose();
    navigate(path);
  };

  return (
    <>
      <StyledAppBar position="fixed">
        <LinearProgress
          variant="determinate"
          value={dailyProgress}
          aria-label="今日学习目标完成度"
          sx={{
            height: 3,
            backgroundColor: 'grey.200',
            '& .MuiLinearProgress-bar': {
              backgroundColor: dailyProgress >= 100 ? 'success.main' : 'primary.main',
            },
          }}
        />

        <Toolbar sx={{ gap: { xs: 0.75, sm: 1.5 }, minHeight: { xs: 56, sm: 64 }, px: { xs: 1, sm: 2 } }}>
          <IconButton
            color="inherit"
            edge="start"
            aria-label="打开导航菜单"
            onClick={onMenuToggle}
            sx={{ display: { xs: 'inline-flex', sm: 'none' } }}
          >
            <MenuIcon />
          </IconButton>

          <Box
            component="button"
            type="button"
            onClick={() => navigate('/')}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              border: 0,
              background: 'transparent',
              color: 'primary.main',
              cursor: 'pointer',
              p: 0.5,
              borderRadius: 1,
              minWidth: 0,
              textAlign: 'left',
            }}
          >
            <Typography
              variant="h6"
              component="span"
              noWrap
              sx={{
                fontWeight: 700,
                fontSize: { xs: '0.95rem', sm: '1.15rem' },
                letterSpacing: '-0.01em',
              }}
            >
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                English Practice Studio
              </Box>
              <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                English Studio
              </Box>
            </Typography>
          </Box>

          <Box sx={{ flexGrow: 1 }} />

          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1 } }}>
            <Tooltip title="连续学习天数">
              <Chip
                icon={<LocalFireDepartment />}
                label={`${userProfile?.streak || 0}天`}
                color={(userProfile?.streak || 0) >= 7 ? 'warning' : 'default'}
                variant="outlined"
                size="small"
                sx={{ display: { xs: 'none', md: 'inline-flex' } }}
              />
            </Tooltip>

            <Chip
              label={levelInfo.label}
              color={levelInfo.color}
              variant="filled"
              size="small"
              sx={{ fontWeight: 600, display: { xs: 'none', sm: 'inline-flex' } }}
            />

            <Tooltip title={`今日目标：${todayMinutes} / ${dailyGoal} 分钟`}>
              <Chip
                icon={<Schedule />}
                label={`${dailyProgress}%`}
                color={dailyProgress >= 100 ? 'success' : 'primary'}
                variant="outlined"
                size="small"
              />
            </Tooltip>

            <Tooltip title="已解锁成就数">
              <Chip
                icon={<EmojiEvents />}
                label={userProfile?.achievements?.length || 0}
                color="warning"
                variant="outlined"
                size="small"
                sx={{ display: { xs: 'none', lg: 'inline-flex' } }}
              />
            </Tooltip>
          </Box>

          <Tooltip title="本地学习提醒">
            <IconButton
              color="inherit"
              aria-label="查看学习提醒"
              onClick={(event) => setNotificationsAnchor(event.currentTarget)}
              size="small"
            >
              <Badge badgeContent={notifications.length} color="primary">
                <Notifications fontSize="small" />
              </Badge>
            </IconButton>
          </Tooltip>

          <Tooltip title="本地档案与设置">
            <IconButton
              color="inherit"
              aria-label="打开本地档案菜单"
              onClick={(event) => setAnchorEl(event.currentTarget)}
              sx={{ p: 0.5 }}
            >
              <Avatar
                sx={{
                  width: 32,
                  height: 32,
                  bgcolor: 'primary.main',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                }}
              >
                EN
              </Avatar>
            </IconButton>
          </Tooltip>
        </Toolbar>
      </StyledAppBar>

      {/* 本地学习者菜单（无虚假登录/账号死链） */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        PaperProps={{ elevation: 3, sx: { mt: 1, minWidth: 220 } }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <Box sx={{ px: 2, py: 1.25 }}>
          <Typography variant="subtitle1" fontWeight={700} noWrap>
            本地学习档案
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {levelInfo.label} · 累计 {userProfile?.totalMinutes || 0} 分钟
          </Typography>
          <Typography variant="caption" color="text.secondary">
            连续学习 {userProfile?.streak || 0} 天 · 今日 {todayMinutes}/{dailyGoal} 分钟
          </Typography>
        </Box>
        <Divider />
        <MenuItem onClick={() => handleNavigate('/progress')}>
          <EmojiEvents fontSize="small" sx={{ mr: 1.5 }} />
          <Typography variant="body2">学习进度与记录</Typography>
        </MenuItem>
        <MenuItem onClick={() => handleNavigate('/settings')}>
          <Settings fontSize="small" sx={{ mr: 1.5 }} />
          <Typography variant="body2">偏好设置与备份</Typography>
        </MenuItem>
        <MenuItem onClick={() => handleNavigate('/privacy')}>
          <PrivacyTip fontSize="small" sx={{ mr: 1.5 }} />
          <Typography variant="body2">本地隐私政策</Typography>
        </MenuItem>
        <MenuItem onClick={() => handleNavigate('/terms')}>
          <Gavel fontSize="small" sx={{ mr: 1.5 }} />
          <Typography variant="body2">使用条款与退款说明</Typography>
        </MenuItem>
      </Menu>

      {/* 真实本地提醒菜单 */}
      <Menu
        anchorEl={notificationsAnchor}
        open={Boolean(notificationsAnchor)}
        onClose={handleMenuClose}
        PaperProps={{ elevation: 3, sx: { mt: 1, width: 300, maxWidth: '92vw' } }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <Box sx={{ px: 2, py: 1.25 }}>
          <Typography variant="subtitle1" fontWeight={700}>
            本地学习提醒
          </Typography>
        </Box>
        <Divider />
        {notifications.length === 0 ? (
          <Box sx={{ px: 2, py: 2.5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              暂无待办提醒，今日学习目标已达成。
            </Typography>
          </Box>
        ) : (
          notifications.map((item) => (
            <MenuItem
              key={item.id}
              onClick={() => handleNavigate(item.actionPath)}
              sx={{ whiteSpace: 'normal', alignItems: 'flex-start', py: 1.25 }}
            >
              <Box>
                <Typography variant="body2" fontWeight={600}>
                  {item.title}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                  {item.body}
                </Typography>
              </Box>
            </MenuItem>
          ))
        )}
      </Menu>
    </>
  );
};

export default Header;
