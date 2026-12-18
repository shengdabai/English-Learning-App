# English Learning App

一个在浏览器里练习英语的单页应用。阅读材料和测验题随项目提供，对话场景用预设回复模拟。第一次试用不需要注册、API Key 或麦克风。

## 本机试用

使用 Node.js 20.19+（20.x）或 22.12+、npm 和现代浏览器。安装依赖通常需要联网。

```bash
git clone https://github.com/shengdabai/English-Learning-App.git
cd English-Learning-App
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

打开 <http://127.0.0.1:5173/>，从「阅读理解」选一篇内置材料。读完后点「开始测验」，提交答案查看得分。「对话练习」也可全程用键盘，选场景后输入英文，页面会从该场景的预设回复中选一句。它不调用大模型，也不会理解自由输入或实时纠正语法。结束后按 Ctrl+C 停止开发服务。

## 功能边界

| 入口 | 能做什么 | 限制 |
| --- | --- | --- |
| [阅读理解](src/pages/Reading.js) | 读内置材料、查词、做理解测验 | 题目和答案来自项目数据，不由模型生成 |
| [口语练习](src/pages/Speaking.js) | 浏览器朗读、识别跟读内容并给出参考分 | 按转写文本、识别置信度和完整度评分，不分析实际音素或口音 |
| [对话练习](src/pages/Conversation.js) | 用文字或语音练习餐厅、机场等场景 | 预设回复。会话评分看消息数量和时长，不代表英语水平 |
| [进度](src/pages/Progress.js)和[设置](src/pages/Settings.js) | 查看学习记录，导出或导入用户资料与偏好 | 没有自动云同步。导出不包含独立存储的阅读历史和收藏 |

只看材料、做题或打字对话不需要语音服务。页面会尝试加载 Google Fonts。语音识别和朗读由浏览器的 Web Speech API 提供，是否支持、是否需要联网或使用浏览器厂商的语音服务取决于浏览器和系统。语音识别需要麦克风权限，不应当作纯离线功能。

资料、学习会话、阅读历史和收藏保存在当前地址的浏览器 `localStorage` 中。域名或端口改变后，页面不会自动读到旧地址的数据。设置页的「清除所有数据」会清空该地址下的全部本地存储，且不能撤销。导入资料会覆盖当前用户资料，操作前请先导出需要保留的数据。

## 开发与验证

```bash
npm test
npm run build
```

测试覆盖阅读答案判定、成绩只记一次、路由导航和 UUID 缓冲区边界。它不代替浏览器布局、麦克风和语音服务验收。构建产物在 `build/`；如用静态站点托管，应把应用路由（如 `/reading`）回退到 `index.html`，以支持直接访问和刷新。

- [应用入口](src/index.js)和[路由](src/App.js)采用 React 和 React Router。
- [内置阅读材料与判分](src/services/readingService.js)、[语音接口与参考评分](src/services/speechService.js)、[本地学习记录](src/services/userService.js)分别维护在对应服务中。
- 仓库保留[旧版使用说明](使用说明.md)。旧文档的启动端口、AI 和离线能力以本页为准。

问题可以在 [GitHub Issues](https://github.com/shengdabai/English-Learning-App/issues) 中反馈。

## 目录结构

```text
.
├── index.html         # Vite 页面入口
├── vite.config.js     # Vite 构建配置
├── package.json       # 脚本与依赖配置
├── src/               # React 源码（App.js、pages/、services/、components/）
├── tests/             # 阅读判分与依赖安全测试
├── 使用说明.md        # 历史使用说明（以本 README 为准）
└── LICENSE            # MIT 开源许可证
```

## 许可证

本项目采用 [MIT License](LICENSE) 开源。
