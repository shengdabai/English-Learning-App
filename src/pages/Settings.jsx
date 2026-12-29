import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Switch,
  FormControlLabel,
  Slider,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Alert,
  List,
  ListItem,
  ListItemText,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  Stack,
  Link as MuiLink,
} from '@mui/material';
import {
  Save,
  Restore,
  Delete,
  CloudUpload,
  CloudDownload,
  VolumeUp,
  VerifiedUser,
} from '@mui/icons-material';
import {
  DEFAULT_PREFERENCES,
  MAX_IMPORT_BYTES,
  createDefaultProfile,
  normalizePreferences,
  updatePreference,
  updateNestedPreference,
  applyProfilePreferences,
  buildBackupPayload,
  validateImportBackup,
  applyValidatedBackup,
  cancelLearningSession,
} from '../services/userService';
import {
  getAvailableVoices,
  textToSpeech,
  cancelSpeechSynthesis,
} from '../services/speechService';
import {
  getReadingHistory,
  getBookmarkedWords,
} from '../services/readingService';
import ProCompanionBanner from '../components/ProCompanionBanner.jsx';

const LEARNING_LEVELS = [
  { value: 'beginner', label: '初级 A1 (Beginner)' },
  { value: 'intermediate', label: '中级 B1 (Intermediate)' },
  { value: 'advanced', label: '高级 C1 (Advanced)' },
];

const LANGUAGES = [
  { value: 'en-US', label: 'English (US)' },
  { value: 'en-GB', label: 'English (UK)' },
  { value: 'en-AU', label: 'English (Australia)' },
  { value: 'en-CA', label: 'English (Canada)' },
];

const Settings = ({ userProfile, updateUserProfile }) => {
  const navigate = useNavigate();
  const [preferences, setPreferences] = useState(() =>
    normalizePreferences(userProfile?.preferences, userProfile?.dailyGoal)
  );
  const [availableVoices, setAvailableVoices] = useState([]);
  const [statusFeedback, setStatusFeedback] = useState({ type: '', message: '' });
  const [isTestingVoice, setIsTestingVoice] = useState(false);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [showClearDialog, setShowClearDialog] = useState(false);

  const fileInputRef = useRef(null);

  useEffect(() => {
    setPreferences(normalizePreferences(userProfile?.preferences, userProfile?.dailyGoal));
  }, [userProfile]);

  useEffect(() => {
    const loadVoices = () => {
      setAvailableVoices(getAvailableVoices());
    };
    loadVoices();

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
      return () => {
        window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
        cancelSpeechSynthesis();
      };
    }
    return () => {
      cancelSpeechSynthesis();
    };
  }, []);

  const flashStatus = (type, message) => {
    setStatusFeedback({ type, message });
  };

  const handleTopPrefChange = (key, value) => {
    setPreferences((prev) => updatePreference(prev, key, value));
  };

  const handleNestedPrefChange = (group, key, value) => {
    setPreferences((prev) => updateNestedPreference(prev, group, key, value));
  };

  const handleLevelChange = (nextLevel) => {
    const updated = applyProfilePreferences({ ...userProfile, level: nextLevel }, preferences);
    updateUserProfile(updated);
    flashStatus('success', '学习级别已切换并同步到本地档案。');
  };

  const handleSave = () => {
    const updatedProfile = applyProfilePreferences(userProfile, preferences);
    updateUserProfile(updatedProfile);
    flashStatus('success', '偏好设置已保存，每日学习目标与语音配置已同步生效。');
  };

  const handleTestVoice = async () => {
    try {
      setIsTestingVoice(true);
      await textToSpeech('Welcome to English Practice Studio. Your browser voice settings are working properly.', {
        rate: preferences.voiceSpeed,
        lang: preferences.language,
        voiceURI: preferences.voiceURI,
      });
      setIsTestingVoice(false);
    } catch (error) {
      setIsTestingVoice(false);
      flashStatus('error', error?.message || '当前浏览器无法试听语音。');
    }
  };

  const handleResetPreferences = () => {
    const resetPrefs = normalizePreferences(DEFAULT_PREFERENCES, DEFAULT_PREFERENCES.dailyGoal);
    setPreferences(resetPrefs);
    const updatedProfile = applyProfilePreferences(userProfile, resetPrefs);
    updateUserProfile(updatedProfile);
    setShowResetDialog(false);
    flashStatus('success', '偏好设置已恢复默认值，您的学习记录与生词本保持不变。');
  };

  const handleExportData = () => {
    try {
      const payload = buildBackupPayload(
        applyProfilePreferences(userProfile, preferences),
        getReadingHistory(),
        getBookmarkedWords()
      );
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const fileName = `english-practice-backup-${new Date().toISOString().slice(0, 10)}.json`;

      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setShowExportDialog(false);
      flashStatus('success', '完整 JSON 备份已导出（含学习记录、偏好设置、阅读历史与收藏生词）。');
    } catch {
      flashStatus('error', '导出备份失败，请检查浏览器下载权限后重试。');
    }
  };

  const handleImportData = (event) => {
    const file = event.target.files?.[0];
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (!file) return;

    if (file.size > MAX_IMPORT_BYTES) {
      flashStatus('error', '导入失败：备份文件超过 2MB 上限。');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = typeof e.target?.result === 'string' ? e.target.result : '';
      const validation = validateImportBackup(text, file.size);
      if (!validation.ok) {
        flashStatus('error', validation.error || '备份文件校验未通过。');
        return;
      }

      const restoredProfile = applyValidatedBackup(validation.data);
      setPreferences(restoredProfile.preferences);
      updateUserProfile(restoredProfile);
      flashStatus('success', '备份校验通过并已恢复（含学习档案、阅读历史与生词本）。');
    };
    reader.onerror = () => {
      flashStatus('error', '读取备份文件时发生错误，请重试。');
    };

    reader.readAsText(file);
  };

  const handleConfirmClearAll = () => {
    cancelSpeechSynthesis();
    cancelLearningSession();
    try {
      localStorage.clear();
    } catch {
      // Ignore storage errors if restricted.
    }
    const fresh = createDefaultProfile();
    setPreferences(fresh.preferences);
    updateUserProfile(fresh);
    setShowClearDialog(false);
    flashStatus('success', '已清空当前站点全部本地数据并初始化全新档案。');
  };

  const selectedVoiceValue = availableVoices.some((v) => v.voiceURI === preferences.voiceURI)
    ? preferences.voiceURI
    : '';

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>
        偏好设置与本地备份
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        所有偏好与学习记录仅保存在当前浏览器本地，无账号绑定、零云端遥测。
      </Typography>

      {statusFeedback.message && (
        <Alert
          severity={statusFeedback.type === 'error' ? 'error' : 'success'}
          role={statusFeedback.type === 'error' ? 'alert' : 'status'}
          sx={{ mb: 3 }}
          onClose={() => setStatusFeedback({ type: '', message: '' })}
        >
          {statusFeedback.message}
        </Alert>
      )}

      <Grid container spacing={2.5}>
        {/* 学习设置 */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" component="h2" gutterBottom>
                学习目标与级别
              </Typography>

              <Box mb={3} mt={1.5}>
                <FormControl fullWidth size="small">
                  <InputLabel id="learning-level-label">默认学习级别</InputLabel>
                  <Select
                    labelId="learning-level-label"
                    value={userProfile?.level || 'beginner'}
                    label="默认学习级别"
                    onChange={(e) => handleLevelChange(e.target.value)}
                  >
                    {LEARNING_LEVELS.map((level) => (
                      <MenuItem key={level.value} value={level.value}>
                        {level.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>

              <Box mb={3}>
                <Typography id="daily-goal-slider" variant="body2" gutterBottom>
                  每日学习目标：<strong>{preferences.dailyGoal}</strong> 分钟
                </Typography>
                <Slider
                  value={preferences.dailyGoal}
                  onChange={(_, value) => handleTopPrefChange('dailyGoal', value)}
                  min={10}
                  max={120}
                  step={5}
                  valueLabelDisplay="auto"
                  aria-labelledby="daily-goal-slider"
                />
              </Box>

              <FormControl fullWidth size="small">
                <InputLabel id="learning-lang-label">目标英语口音</InputLabel>
                <Select
                  labelId="learning-lang-label"
                  value={preferences.language}
                  label="目标英语口音"
                  onChange={(e) => handleTopPrefChange('language', e.target.value)}
                >
                  {LANGUAGES.map((lang) => (
                    <MenuItem key={lang.value} value={lang.value}>
                      {lang.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </CardContent>
          </Card>
        </Grid>

        {/* 浏览器原生语音设置 */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" component="h2" gutterBottom>
                Web Speech 语音设置
              </Typography>

              <Box mb={3} mt={1.5}>
                <Typography id="voice-speed-slider" variant="body2" gutterBottom>
                  示范朗读语速：<strong>{preferences.voiceSpeed.toFixed(1)}x</strong>
                </Typography>
                <Slider
                  value={preferences.voiceSpeed}
                  onChange={(_, value) => handleTopPrefChange('voiceSpeed', value)}
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  valueLabelDisplay="auto"
                  aria-labelledby="voice-speed-slider"
                />
              </Box>

              <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                <InputLabel id="voice-uri-label">系统英语音色（voiceURI）</InputLabel>
                <Select
                  labelId="voice-uri-label"
                  value={selectedVoiceValue}
                  label="系统英语音色（voiceURI）"
                  onChange={(e) => handleTopPrefChange('voiceURI', e.target.value)}
                >
                  <MenuItem value="">系统默认英语音色</MenuItem>
                  {availableVoices.map((voice) => (
                    <MenuItem key={voice.voiceURI} value={voice.voiceURI}>
                      {voice.displayName}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={preferences.autoPlay}
                      onChange={(e) => handleTopPrefChange('autoPlay', e.target.checked)}
                    />
                  }
                  label="情景对话自动朗读回复"
                />
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<VolumeUp />}
                  disabled={isTestingVoice}
                  onClick={handleTestVoice}
                >
                  {isTestingVoice ? '朗读中...' : '试听音色'}
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* 本地提醒偏好 */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" component="h2" gutterBottom>
                站内提醒与体验偏好
              </Typography>
              <List dense disablePadding>
                <ListItem
                  disableGutters
                  secondaryAction={
                    <Switch
                      edge="end"
                      inputProps={{ 'aria-label': '每日目标站内提醒' }}
                      checked={preferences.notifications.daily}
                      onChange={(e) => handleNestedPrefChange('notifications', 'daily', e.target.checked)}
                    />
                  }
                >
                  <ListItemText
                    primary="每日目标进度提醒"
                    secondary="在顶部提醒菜单显示今日剩余目标分钟数"
                  />
                </ListItem>

                <ListItem
                  disableGutters
                  secondaryAction={
                    <Switch
                      edge="end"
                      inputProps={{ 'aria-label': '新成就站内提醒' }}
                      checked={preferences.notifications.achievements}
                      onChange={(e) =>
                        handleNestedPrefChange('notifications', 'achievements', e.target.checked)
                      }
                    />
                  }
                >
                  <ListItemText
                    primary="成就解锁展示"
                    secondary="在顶部提醒中展示最近真实解锁的成就"
                  />
                </ListItem>

                <ListItem
                  disableGutters
                  secondaryAction={
                    <Switch
                      edge="end"
                      inputProps={{ 'aria-label': '自动保存未完成测验草稿' }}
                      checked={preferences.localControls.autoSaveDrafts}
                      onChange={(e) =>
                        handleNestedPrefChange('localControls', 'autoSaveDrafts', e.target.checked)
                      }
                    />
                  }
                >
                  <ListItemText
                    primary="自动保存测验草稿"
                    secondary="阅读测验中途离开时保留已选答案，下次可继续作答"
                  />
                </ListItem>

                <ListItem
                  disableGutters
                  secondaryAction={
                    <Switch
                      edge="end"
                      inputProps={{ 'aria-label': '离开进行中练习前确认' }}
                      checked={preferences.localControls.confirmBeforeLeave}
                      onChange={(e) =>
                        handleNestedPrefChange('localControls', 'confirmBeforeLeave', e.target.checked)
                      }
                    />
                  }
                >
                  <ListItemText
                    primary="离开练习前二次确认"
                    secondary="防止在答题、跟读或对话中途误点返回丢失当前会话"
                  />
                </ListItem>
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* 透明隐私说明（无虚假默认开启的遥测/崩溃上报开关） */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" component="h2" gutterBottom>
                本地隐私架构声明
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap mb={2}>
                <Chip icon={<VerifiedUser />} label="零埋点分析" size="small" color="success" variant="outlined" />
                <Chip label="零崩溃上报服务器" size="small" color="success" variant="outlined" />
                <Chip label="零云端同步账号" size="small" color="primary" variant="outlined" />
              </Stack>
              <Typography variant="body2" color="text.secondary" paragraph>
                本工作台不包含任何第三方统计脚本、广告追踪像素或后端数据库。您的学习会话、阅读历史与收藏词汇仅存储在当前浏览器域名的{' '}
                <code>localStorage</code> 中。
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                语音识别与朗读直接调用浏览器的原生 Web Speech API，具体语音引擎行为取决于您所用的浏览器厂商。
              </Typography>
              <Stack direction="row" spacing={2}>
                <MuiLink component="button" type="button" variant="body2" onClick={() => navigate('/privacy')}>
                  阅读隐私政策
                </MuiLink>
                <MuiLink component="button" type="button" variant="body2" onClick={() => navigate('/terms')}>
                  使用条款
                </MuiLink>
                <MuiLink component="button" type="button" variant="body2" onClick={() => navigate('/refund')}>
                  退款说明
                </MuiLink>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* 数据备份与恢复 */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" gutterBottom>
                本地数据管理与校验备份
              </Typography>
              <Grid container spacing={2} mt={0.5}>
                <Grid item xs={12} sm={6} md={3}>
                  <Button
                    variant="outlined"
                    fullWidth
                    startIcon={<CloudDownload />}
                    onClick={() => setShowExportDialog(true)}
                  >
                    导出完整备份
                  </Button>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Button variant="outlined" fullWidth component="label" startIcon={<CloudUpload />}>
                    校验导入备份
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleImportData}
                      hidden
                    />
                  </Button>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Button
                    variant="outlined"
                    fullWidth
                    color="warning"
                    startIcon={<Restore />}
                    onClick={() => setShowResetDialog(true)}
                  >
                    重置默认偏好
                  </Button>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Button
                    variant="outlined"
                    fullWidth
                    color="error"
                    startIcon={<Delete />}
                    onClick={() => setShowClearDialog(true)}
                  >
                    清除全部数据
                  </Button>
                </Grid>
              </Grid>

              <Alert severity="info" sx={{ mt: 2 }}>
                导出文件包含学习档案、偏好配置、阅读历史（<code>reading_history</code>）与收藏生词（
                <code>bookmarked_words</code>）。导入时严格执行 2MB 体积上限、JSON 结构校验与原型键剥离保护。
              </Alert>
            </CardContent>
          </Card>
        </Grid>

        {/* 保存按钮 */}
        <Grid item xs={12}>
          <Box display="flex" justifyContent="flex-end">
            <Button variant="contained" size="large" startIcon={<Save />} onClick={handleSave}>
              保存全部偏好设置
            </Button>
          </Box>
        </Grid>
      </Grid>

      <ProCompanionBanner compact />

      {/* 重置确认 */}
      <Dialog open={showResetDialog} onClose={() => setShowResetDialog(false)}>
        <DialogTitle>确认恢复默认偏好？</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            将把每日目标、语速、音色和体验开关恢复为初始默认值，不会删除您的学习记录或生词本。
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowResetDialog(false)}>取消</Button>
          <Button onClick={handleResetPreferences} color="warning" variant="contained">
            确认重置
          </Button>
        </DialogActions>
      </Dialog>

      {/* 导出确认 */}
      <Dialog open={showExportDialog} onClose={() => setShowExportDialog(false)}>
        <DialogTitle>导出完整本地备份</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            即将下载包含当前学习档案、偏好设置、阅读历史与收藏生词的 JSON 备份文件，便于更换浏览器或设备后导入恢复。
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowExportDialog(false)}>取消</Button>
          <Button onClick={handleExportData} color="primary" variant="contained">
            立即导出
          </Button>
        </DialogActions>
      </Dialog>

      {/* 清空数据 MUI 对话框（替代原生 window.confirm） */}
      <Dialog
        open={showClearDialog}
        onClose={() => setShowClearDialog(false)}
        aria-labelledby="clear-data-dialog-title"
        aria-describedby="clear-data-dialog-desc"
      >
        <DialogTitle id="clear-data-dialog-title">确认清除全部本地学习数据？</DialogTitle>
        <DialogContent>
          <Typography id="clear-data-dialog-desc" variant="body2" color="text.secondary">
            此操作将永久删除当前域名下的学习档案、会话统计、阅读历史、测验草稿与生词本，且无法撤销。建议先点击「导出完整备份」留存副本。
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowClearDialog(false)}>取消</Button>
          <Button onClick={handleConfirmClearAll} color="error" variant="contained">
            永久清除
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Settings;
