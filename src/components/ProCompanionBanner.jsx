import React from 'react';
import {
  Card,
  CardContent,
  Grid,
  Typography,
  Button,
  Chip,
  Box,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Stack,
} from '@mui/material';
import { CheckCircle, OpenInNew, MailOutline, AutoAwesome } from '@mui/icons-material';

export const WAFFO_COMPANION_URL =
  'https://zturnsgo.com/pricing?pack=english-practice-pro&utm_source=english-learning-app';

const ProCompanionBanner = ({ compact = false }) => {
  return (
    <Card
      id="companion-pack"
      variant="outlined"
      sx={{
        mt: compact ? 2 : 4,
        borderColor: 'primary.light',
        background: 'linear-gradient(135deg, rgba(21,101,192,0.04) 0%, rgba(46,125,50,0.04) 100%)',
      }}
    >
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={1}
          mb={2}
        >
          <Box>
            <Chip
              icon={<AutoAwesome />}
              label="透明产品定位 · 免费开源核心 + 纯数字扩展包"
              color="primary"
              size="small"
              variant="outlined"
              sx={{ mb: 1 }}
            />
            <Typography variant="h6" component="h2" fontWeight={700}>
              免费核心已完整可用，按需选购 Waffo 纯数字进阶练习包
            </Typography>
          </Box>
        </Stack>

        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Box
              sx={{
                p: 2,
                height: '100%',
                borderRadius: 2,
                bgcolor: 'background.paper',
                border: '1px solid',
                borderColor: 'divider',
              }}
            >
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                免费核心版（当前页面）
              </Typography>
              <List dense disablePadding>
                <ListItem disableGutters>
                  <ListItemIcon sx={{ minWidth: 30 }}>
                    <CheckCircle color="success" fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary="内置 A1 / B1 / C1 分级阅读短文与理解测验" />
                </ListItem>
                <ListItem disableGutters>
                  <ListItemIcon sx={{ minWidth: 30 }}>
                    <CheckCircle color="success" fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary="浏览器原生 Web Speech 示范朗读与跟读参考评分" />
                </ListItem>
                <ListItem disableGutters>
                  <ListItemIcon sx={{ minWidth: 30 }}>
                    <CheckCircle color="success" fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary="5 大结构化情景对话剧本 + 100% 本地隐私备份" />
                </ListItem>
              </List>
            </Box>
          </Grid>

          <Grid item xs={12} md={6}>
            <Box
              sx={{
                p: 2,
                height: '100%',
                borderRadius: 2,
                bgcolor: 'background.paper',
                border: '1px solid',
                borderColor: 'primary.main',
              }}
            >
              <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom>
                English Practice Pro 纯数字扩展包
              </Typography>
              <List dense disablePadding>
                <ListItem disableGutters>
                  <ListItemIcon sx={{ minWidth: 30 }}>
                    <CheckCircle color="primary" fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary="120+ 商务、工程与面试主题分级精读材料与题库" />
                </ListItem>
                <ListItem disableGutters>
                  <ListItemIcon sx={{ minWidth: 30 }}>
                    <CheckCircle color="primary" fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary="结构化影子跟读脚手架与可打印周复盘学习卡" />
                </ListItem>
                <ListItem disableGutters>
                  <ListItemIcon sx={{ minWidth: 30 }}>
                    <CheckCircle color="primary" fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary="一次性买断纯数字交付，无订阅陷阱，支持 7 天退款保障" />
                </ListItem>
              </List>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} mt={2}>
                <Button
                  variant="contained"
                  color="primary"
                  href={WAFFO_COMPANION_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  endIcon={<OpenInNew />}
                >
                  查看进阶扩展包
                </Button>
                <Button
                  variant="outlined"
                  href="mailto:tony@zturnsgo.com"
                  startIcon={<MailOutline />}
                  sx={{ textTransform: 'none' }}
                >
                  咨询 tony@zturnsgo.com
                </Button>
              </Stack>
            </Box>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );
};

export default ProCompanionBanner;
