import React, { useState, useEffect } from 'react';
import { Alert, AlertTitle, Collapse } from '@mui/material';
import { WifiOff } from '@mui/icons-material';

const OfflineBanner = () => {
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => setIsOffline(false);

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  return (
    <Collapse in={isOffline}>
      <Alert
        severity="warning"
        icon={<WifiOff />}
        role="status"
        sx={{ mb: 2, borderRadius: 2 }}
      >
        <AlertTitle>当前处于离线模式</AlertTitle>
        阅读理解、情景打字对话、词汇收藏与本地统计均可正常离线使用；部分浏览器的 Web Speech 语音识别需要联网恢复后才能继续。
      </Alert>
    </Collapse>
  );
};

export default OfflineBanner;
