import React, { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  Toolbar,
  Typography,
  Divider,
  Box,
  LinearProgress,
  Stack,
  Link as MuiLink,
} from '@mui/material';
import {
  Home,
  MenuBook as BookOpen,
  Mic,
  ChatBubbleOutline as MessageCircle,
  TrendingUp,
  Settings,
  EmojiEvents,
  LockOutlined,
} from '@mui/icons-material';
import { ACHIEVEMENT_DEFINITIONS } from '../services/userService';

export const DRAWER_WIDTH = 240;

const MENU_ITEMS = [
  { text: '首页概览', icon: <Home />, path: '/' },
  { text: '阅读理解', icon: <BookOpen />, path: '/reading' },
  { text: '口语跟读', icon: <Mic />, path: '/speaking' },
  { text: '情景对话', icon: <MessageCircle />, path: '/conversation' },
  { text: '学习进度', icon: <TrendingUp />, path: '/progress' },
  { text: '偏好与备份', icon: <Settings />, path: '/settings' },
];

const Navigation = ({ userProfile, mobileOpen, onMobileClose }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const { todayMinutes, dailyGoal, todayPercent, unlockedCount } = useMemo(() => {
    const today = new Date().toDateString();
    const mins = Array.isArray(userProfile?.sessions)
      ? userProfile.sessions
          .filter((s) => new Date(s.startTime).toDateString() === today)
          .reduce((sum, s) => sum + (Number(s.duration) || 0), 0)
      : 0;
    const goal = userProfile?.dailyGoal || userProfile?.preferences?.dailyGoal || 30;
    return {
      todayMinutes: mins,
      dailyGoal: goal,
      todayPercent: Math.min(100, Math.round((mins / Math.max(1, goal)) * 100)),
      unlockedCount: Array.isArray(userProfile?.achievements) ? userProfile.achievements.length : 0,
    };
  }, [userProfile]);

  const handleNavigation = (path) => {
    navigate(path);
    if (onMobileClose) {
      onMobileClose();
    }
  };

  const drawerContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Toolbar />
      <List sx={{ pt: 1.5, px: 1 }} aria-label="主功能导航">
        {MENU_ITEMS.map((item) => {
          const isSelected = location.pathname === item.path;
          return (
            <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                selected={isSelected}
                onClick={() => handleNavigation(item.path)}
                aria-current={isSelected ? 'page' : undefined}
                sx={{
                  minHeight: 44,
                  borderRadius: 1.5,
                  '&.Mui-selected': {
                    backgroundColor: 'primary.main',
                    color: 'primary.contrastText',
                    '&:hover': {
                      backgroundColor: 'primary.dark',
                    },
                    '& .MuiListItemIcon-root': {
                      color: 'primary.contrastText',
                    },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 38 }}>{item.icon}</ListItemIcon>
                <ListItemText
                  primary={item.text}
                  primaryTypographyProps={{
                    fontSize: 14,
                    fontWeight: isSelected ? 700 : 500,
                  }}
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Divider sx={{ my: 1.5 }} />

      {/* 真实本地进度摘要 */}
      <Box sx={{ px: 2, py: 1 }}>
        <Typography variant="caption" color="text.secondary" fontWeight={600} display="block" gutterBottom>
          今日真实进度
        </Typography>
        <Box display="flex" justifyContent="space-between" mb={0.5}>
          <Typography variant="caption" color="text.primary">
            {todayMinutes} / {dailyGoal} 分钟
          </Typography>
          <Typography variant="caption" color="primary" fontWeight={600}>
            {todayPercent}%
          </Typography>
        </Box>
        <LinearProgress
          variant="determinate"
          value={todayPercent}
          sx={{ height: 6, borderRadius: 3, mb: 1.5 }}
        />

        <Box display="flex" alignItems="center" gap={0.75} mb={1}>
          <EmojiEvents sx={{ fontSize: 16, color: 'warning.main' }} />
          <Typography variant="caption" color="text.secondary">
            已解锁成就：{unlockedCount} / {ACHIEVEMENT_DEFINITIONS.length}
          </Typography>
        </Box>

        <Box display="flex" alignItems="center" gap={0.75}>
          <LockOutlined sx={{ fontSize: 15, color: 'success.main' }} />
          <Typography variant="caption" color="text.secondary">
            100% 浏览器本地存储
          </Typography>
        </Box>
      </Box>

      {/* 合规与透明声明底部链接 */}
      <Box sx={{ mt: 'auto', p: 2, borderTop: '1px solid', borderColor: 'divider' }}>
        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
          <MuiLink
            component="button"
            type="button"
            variant="caption"
            underline="hover"
            onClick={() => handleNavigation('/privacy')}
          >
            隐私政策
          </MuiLink>
          <MuiLink
            component="button"
            type="button"
            variant="caption"
            underline="hover"
            onClick={() => handleNavigation('/terms')}
          >
            使用条款
          </MuiLink>
          <MuiLink
            component="button"
            type="button"
            variant="caption"
            underline="hover"
            onClick={() => handleNavigation('/refund')}
          >
            退款说明
          </MuiLink>
        </Stack>
      </Box>
    </Box>
  );

  return (
    <Box component="nav" sx={{ width: { sm: DRAWER_WIDTH }, flexShrink: { sm: 0 } }} aria-label="侧边导航">
      {/* 移动端 (<600px) 临时抽屉，将全部屏幕宽度还给正文 */}
      <Drawer
        variant="temporary"
        open={Boolean(mobileOpen)}
        onClose={onMobileClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', sm: 'none' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: DRAWER_WIDTH,
          },
        }}
      >
        {drawerContent}
      </Drawer>

      {/* 桌面/平板 (>=600px) 固定侧栏 */}
      <Drawer
        variant="permanent"
        open
        sx={{
          display: { xs: 'none', sm: 'block' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: DRAWER_WIDTH,
            borderRight: '1px solid',
            borderColor: 'divider',
          },
        }}
      >
        {drawerContent}
      </Drawer>
    </Box>
  );
};

export default Navigation;
