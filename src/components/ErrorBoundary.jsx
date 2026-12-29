import React from 'react';
import { Box, Button, Card, CardContent, Typography, Alert, Stack } from '@mui/material';
import { Refresh, RestartAlt } from '@mui/icons-material';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || '页面渲染遇到未预期的错误。',
    };
  }

  componentDidCatch(error) {
    if (typeof console !== 'undefined' && typeof console.error === 'function') {
      console.error('ErrorBoundary caught error:', error);
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <Box
          role="alert"
          sx={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: 2,
            bgcolor: '#f5f7fa',
          }}
        >
          <Card sx={{ maxWidth: 520, width: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h5" component="h1" gutterBottom fontWeight={700}>
                页面出现异常
              </Typography>
              <Alert severity="error" sx={{ mb: 2 }}>
                错误提示：{this.state.errorMessage}
              </Alert>
              <Typography variant="body2" color="text.secondary" paragraph>
                您的本地学习记录保存在浏览器 localStorage 中，不会因本次界面异常自动丢失。请尝试重新渲染或刷新页面。
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <Button variant="contained" startIcon={<RestartAlt />} onClick={this.handleRetry}>
                  重试当前视图
                </Button>
                <Button variant="outlined" startIcon={<Refresh />} onClick={this.handleReload}>
                  刷新页面
                </Button>
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
                如需协助，请联系 tony@zturnsgo.com。
              </Typography>
            </CardContent>
          </Card>
        </Box>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
