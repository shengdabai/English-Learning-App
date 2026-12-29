import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { Box, Toolbar, CircularProgress, Typography } from '@mui/material';

import Home from './pages/Home.jsx';
import Reading from './pages/Reading.jsx';
import Speaking from './pages/Speaking.jsx';
import Conversation from './pages/Conversation.jsx';
import Progress from './pages/Progress.jsx';
import Settings from './pages/Settings.jsx';
import Legal from './pages/Legal.jsx';

import Navigation, { DRAWER_WIDTH } from './components/Navigation.jsx';
import Header from './components/Header.jsx';
import OfflineBanner from './components/OfflineBanner.jsx';

import {
  loadUserProfile,
  saveUserProfile,
  createDefaultProfile,
  normalizeUserProfile,
} from './services/userService';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1565c0',
    },
    secondary: {
      main: '#00695c',
    },
    background: {
      default: '#f5f7fa',
      paper: '#ffffff',
    },
  },
  typography: {
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif",
    body1: {
      lineHeight: 1.65,
    },
    body2: {
      lineHeight: 1.6,
    },
    h1: {
      fontSize: '2.25rem',
      fontWeight: 700,
      lineHeight: 1.35,
    },
    h4: {
      fontWeight: 700,
      lineHeight: 1.35,
    },
  },
  shape: {
    borderRadius: 10,
  },
});

const ROUTE_TITLES = {
  '/': '首页概览 | English Practice Studio',
  '/reading': '阅读理解 | English Practice Studio',
  '/speaking': '口语跟读 | English Practice Studio',
  '/conversation': '情景对话 | English Practice Studio',
  '/progress': '学习进度 | English Practice Studio',
  '/settings': '偏好设置与本地备份 | English Practice Studio',
  '/privacy': '隐私政策 | English Practice Studio',
  '/terms': '使用条款 | English Practice Studio',
  '/refund': '退款说明 | English Practice Studio',
};

const RouteTitleManager = () => {
  const location = useLocation();

  useEffect(() => {
    document.title = ROUTE_TITLES[location.pathname] || 'English Practice Studio';
  }, [location.pathname]);

  return null;
};

function App() {
  const [userProfile, setUserProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const existing = loadUserProfile();
    if (!existing) {
      const freshProfile = createDefaultProfile();
      setUserProfile(freshProfile);
      saveUserProfile(freshProfile);
    } else {
      setUserProfile(existing);
    }
    setIsLoading(false);
  }, []);

  const updateUserProfile = useCallback((updates) => {
    setUserProfile((prev) => {
      const merged = normalizeUserProfile({
        ...(prev || createDefaultProfile()),
        ...updates,
      });
      saveUserProfile(merged);
      return merged;
    });
  }, []);

  if (isLoading || !userProfile) {
    return (
      <Box
        display="flex"
        flexDirection="column"
        justifyContent="center"
        alignItems="center"
        gap={2}
        minHeight="100vh"
        aria-busy="true"
      >
        <CircularProgress size={36} />
        <Typography variant="body2" color="text.secondary">
          正在加载本地学习档案...
        </Typography>
      </Box>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <RouteTitleManager />
        <Box sx={{ display: 'flex', minHeight: '100vh', width: '100%', maxWidth: '100%' }}>
          <Header
            userProfile={userProfile}
            onMenuToggle={() => setMobileOpen((prev) => !prev)}
          />
          <Navigation
            userProfile={userProfile}
            mobileOpen={mobileOpen}
            onMobileClose={() => setMobileOpen(false)}
          />
          <Box
            component="main"
            sx={{
              flexGrow: 1,
              minWidth: 0,
              width: { xs: '100%', sm: `calc(100% - ${DRAWER_WIDTH}px)` },
              px: { xs: 1.5, sm: 3 },
              pb: { xs: 3, sm: 4 },
              pt: { xs: 1.5, sm: 2.5 },
              backgroundColor: 'background.default',
            }}
          >
            {/* 固定顶部 AppBar 占位偏移，彻底避免顶部 64px 内容被遮挡 */}
            <Toolbar sx={{ minHeight: { xs: 60, sm: 68 } }} />
            <OfflineBanner />
            <Routes>
              <Route path="/" element={<Home userProfile={userProfile} />} />
              <Route
                path="/reading"
                element={
                  <Reading userProfile={userProfile} updateUserProfile={updateUserProfile} />
                }
              />
              <Route
                path="/speaking"
                element={
                  <Speaking userProfile={userProfile} updateUserProfile={updateUserProfile} />
                }
              />
              <Route
                path="/conversation"
                element={
                  <Conversation userProfile={userProfile} updateUserProfile={updateUserProfile} />
                }
              />
              <Route path="/progress" element={<Progress userProfile={userProfile} />} />
              <Route
                path="/settings"
                element={
                  <Settings userProfile={userProfile} updateUserProfile={updateUserProfile} />
                }
              />
              <Route path="/privacy" element={<Legal activeSection="privacy" />} />
              <Route path="/terms" element={<Legal activeSection="terms" />} />
              <Route path="/refund" element={<Legal activeSection="refund" />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Box>
        </Box>
      </Router>
    </ThemeProvider>
  );
}

export default App;
