import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Tabs,
  Tab,
  Divider,
  List,
  ListItem,
  ListItemText,
  Button,
  Stack,
  Alert,
} from '@mui/material';
import { ArrowBack, OpenInNew, MailOutline } from '@mui/icons-material';
import { WAFFO_COMPANION_URL } from '../components/ProCompanionBanner.jsx';

const TAB_ROUTES = ['privacy', 'terms', 'refund'];

const Legal = ({ activeSection = 'privacy' }) => {
  const navigate = useNavigate();
  const currentTab = Math.max(0, TAB_ROUTES.indexOf(activeSection));

  const handleTabChange = (_, nextIndex) => {
    navigate(`/${TAB_ROUTES[nextIndex]}`);
  };

  return (
    <Box maxWidth={920}>
      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5} mb={2}>
        <Typography variant="h4" component="h1">
          隐私政策、使用条款与退款说明
        </Typography>
        <Button variant="outlined" size="small" startIcon={<ArrowBack />} onClick={() => navigate('/')}>
          返回首页
        </Button>
      </Box>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs
          value={currentTab}
          onChange={handleTabChange}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
        >
          <Tab label="隐私政策 (Privacy)" />
          <Tab label="使用条款 (Terms)" />
          <Tab label="退款说明 (Refund)" />
        </Tabs>
      </Box>

      {activeSection === 'privacy' && (
        <Card>
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <Typography variant="h5" component="h2" fontWeight={700} gutterBottom>
              本地优先隐私政策
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" mb={2}>
              适用产品：English Practice Studio · 联系邮箱：tony@zturnsgo.com
            </Typography>
            <Divider sx={{ mb: 2 }} />
            <List disablePadding>
              <ListItem disableGutters>
                <ListItemText
                  primary="1. 100% 本地存储，零后端收集"
                  secondary="您的学习档案（english_learning_user_profile）、阅读历史（reading_history）、收藏生词（bookmarked_words）与未完成测验草稿均只保存在您当前浏览器的 localStorage 中。本应用不设登录系统，也不向开发者服务器上传任何学习数据。"
                />
              </ListItem>
              <ListItem disableGutters>
                <ListItemText
                  primary="2. 浏览器原生 Web Speech API 边界"
                  secondary="口语跟读的朗读与语音转写由浏览器内置的 Web Speech API 提供。不同浏览器（如 Chrome、Edge、Safari）处理麦克风音频与语音转写的方式遵循各自浏览器厂商的隐私政策；如希望完全离线，您可使用键盘听写校对和文字情景对话。"
                />
              </ListItem>
              <ListItem disableGutters>
                <ListItemText
                  primary="3. 零追踪与数据自主权"
                  secondary="本应用不植入广告追踪像素、第三方统计 SDK 或自动崩溃上报。您可随时在「偏好与备份」页面导出完整 JSON 备份，或一键永久清除本站本地数据。"
                />
              </ListItem>
            </List>
          </CardContent>
        </Card>
      )}

      {activeSection === 'terms' && (
        <Card>
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <Typography variant="h5" component="h2" fontWeight={700} gutterBottom>
              使用条款
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" mb={2}>
              适用产品：English Practice Studio · 官网：https://zturnsgo.com
            </Typography>
            <Divider sx={{ mb: 2 }} />
            <List disablePadding>
              <ListItem disableGutters>
                <ListItemText
                  primary="1. 免费核心功能与能力边界"
                  secondary="本工作台内置的 A1/B1/C1 阅读短文、理解测验、Web Speech 示范朗读/转写参考分和结构化情景剧本均免费开放使用。转写评分仅作自我练习参考，不构成官方语言能力认证或声学音素级评测。"
                />
              </ListItem>
              <ListItem disableGutters>
                <ListItemText
                  primary="2. 本地数据备份责任"
                  secondary="由于所有记录均保存在浏览器本地，清除浏览器站点数据、使用无痕窗口或更换域名/端口将导致旧记录无法自动读取。建议定期在设置页导出 JSON 备份妥善保存。"
                />
              </ListItem>
              <ListItem disableGutters>
                <ListItemText
                  primary="3. 开源许可与纯数字扩展包"
                  secondary="核心 Web 应用源码遵循 MIT 开源协议；可选购的 English Practice Pro 纯数字进阶练习包为独立商业数字内容商品，购买后仅限个人学习使用，禁止二次转售或公开再分发。"
                />
              </ListItem>
            </List>
          </CardContent>
        </Card>
      )}

      {activeSection === 'refund' && (
        <Card>
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <Typography variant="h5" component="h2" fontWeight={700} gutterBottom>
              纯数字扩展包退款说明
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" mb={2}>
              适用商品：English Practice Pro Pure-Digital Companion Pack（zturnsgo.com）
            </Typography>
            <Divider sx={{ mb: 2 }} />
            <Alert severity="info" sx={{ mb: 2 }}>
              本工作台核心功能完全免费且无需绑卡；退款政策仅适用于在 zturnsgo.com 选购的纯数字进阶练习包订单。
            </Alert>
            <List disablePadding>
              <ListItem disableGutters>
                <ListItemText
                  primary="1. 7 天透明退款保障"
                  secondary="自购买纯数字进阶练习包起 7 个自然日内，如内容难度、格式或适配体验未达预期，可直接发送订单号与购买邮箱至 tony@zturnsgo.com 申请全额原路退款。"
                />
              </ListItem>
              <ListItem disableGutters>
                <ListItemText
                  primary="2. 处理时效"
                  secondary="收到有效退款邮件后将在 2 个工作日内核验并提交原支付渠道退款，实际到账时间以发卡行或支付机构结算周期为准。"
                />
              </ListItem>
              <ListItem disableGutters>
                <ListItemText
                  primary="3. 一次性买断，无隐藏续费"
                  secondary="纯数字进阶练习包采用一次性买断交付，不存在自动扣款订阅。如需帮助或确认版本兼容性，请先联系支持邮箱。"
                />
              </ListItem>
            </List>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} mt={2.5}>
              <Button
                variant="contained"
                href={WAFFO_COMPANION_URL}
                target="_blank"
                rel="noopener noreferrer"
                endIcon={<OpenInNew />}
              >
                查看进阶扩展包详情
              </Button>
              <Button
                variant="outlined"
                href="mailto:tony@zturnsgo.com"
                startIcon={<MailOutline />}
                sx={{ textTransform: 'none' }}
              >
                联系 tony@zturnsgo.com
              </Button>
            </Stack>
          </CardContent>
        </Card>
      )}
    </Box>
  );
};

export default Legal;
