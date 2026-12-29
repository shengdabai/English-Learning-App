# English Practice Studio

一个 100% 浏览器原生运行的英语阅读理解、Web Speech 口语跟读与结构化情景对话练习工作台。免注册、零外部 API 费用、100% 本地隐私存储。

## 本机运行

需要 Node.js 20.19+（或 22+）、npm 与现代浏览器。

```bash
git clone https://github.com/shengdabai/English-Learning-App.git
cd English-Learning-App
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

打开 <http://127.0.0.1:5173/> 即可直接开始练习，无需配置任何 API Key 或外部后端。

## 功能与真实边界

| 模块入口 | 核心能力 | 明确边界 |
| --- | --- | --- |
| [阅读理解](src/pages/Reading.jsx) | A1 / B1 / C1 分级英文短文、点击查词与原句语境、生词本分页检索、测验草稿自动保存、朗读示范 | 材料与题目均为内置结构化数据，不依赖云端生成 |
| [口语跟读](src/pages/Speaking.jsx) | 浏览器原生 Web Speech 示范朗读、语音转写匹配参考分与语速分析、免麦克风键盘校对模式 | 按转写词面重合度、词序与完整度给参考分，非声学音素级诊断 |
| [情景对话](src/pages/Conversation.jsx) | 餐厅、机场、面试、问诊、酒店 5 大多轮结构化英文剧本，支持键盘（CJK IME 安全）与语音输入 | 本地结构化剧本推进与关键词提示，不调用云端大模型 |
| [学习进度](src/pages/Progress.jsx) | 真实分模块均分、7 天学习趋势图、可检索分页历史记录与 6 项可核验本地成就 | 统计数据保存在当前浏览器域名 `localStorage`，无自动云同步 |
| [偏好与备份](src/pages/Settings.jsx) | 同步每日目标、标准 `voiceURI` 音色试听、含阅读历史与生词本的完整 JSON 导出与 2MB 校验导入 | 导入严格校验 Schema 并剥离危险原型键 |
| [合规与条款](src/pages/Legal.jsx) | `/privacy`、`/terms`、`/refund` 本地隐私、使用条款与纯数字进阶包退款说明 | 核心功能免费开源，纯数字进阶练习包可按需选购 |

## 免费核心 vs 纯数字进阶练习包

- **免费核心版（MIT）**：当前仓库内所有分级阅读材料（A1/B1/C1）、口语跟读练习、5 大结构化情景剧本、本地统计与 JSON 备份导出均可免费使用。
- **English Practice Pro 纯数字进阶练习包**：如需更多商务/工程/面试主题题库与可打印复盘模板，可查看 [zturnsgo.com 扩展包说明](https://zturnsgo.com/pricing?pack=english-practice-pro&utm_source=english-learning-app) 或邮件联系 `tony@zturnsgo.com`。

## 测试与构建

```bash
npm test
npm run build
```

构建产物输出至 `build/`；静态托管建议为 SPA 路由（如 `/reading`、`/speaking`、`/privacy`）配置回退至 `index.html`。

## 目录结构

```text
.
├── .github/workflows/ci.yml  # CI 自动测试与构建流水线
├── index.html                # Vite 页面入口（含 SEO 与 WebApplication/FAQ JSON-LD）
├── public/                   # favicon.svg、og-card.svg、manifest.json、llms.txt、robots.txt、sitemap.xml
├── src/
│   ├── App.jsx               # 路由、动态标题与响应式布局壳
│   ├── index.jsx             # React 入口与 ErrorBoundary 挂载
│   ├── components/           # Header、Navigation、ErrorBoundary、OfflineBanner、ProCompanionBanner
│   ├── pages/                # Home、Reading、Speaking、Conversation、Progress、Settings、Legal
│   └── services/             # readingService.js、speechService.js、userService.js
├── tests/                    # 单元与回归测试套件
├── 使用说明.md               # 中文使用指南
└── LICENSE                   # MIT 开源许可证
```

## 许可证

本项目核心代码采用 [MIT License](LICENSE) 开源。
