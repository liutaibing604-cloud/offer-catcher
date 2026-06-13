# Offer 捕手

## 在线演示

https://offer-catcher-rho.vercel.app

Offer 捕手是一款面向大学生的 AI 求职匹配智能体。它根据学生画像、简历与目标岗位 JD，完成岗位匹配评分、简历优化、岗位推荐和投递追踪，帮助学生从盲目海投转向精准投递。

本项目是纯前端应用，不依赖后端服务、不需要登录、不需要 API Key。学生画像、岗位信息、匹配报告、当前页面和投递记录均保存在浏览器 `localStorage` 中。

## 功能介绍

- 学生画像录入、编辑和持久化
- 四个示例岗位与自定义 JD 录入
- 六维加权岗位匹配评分
- 优势、短板、关键词差距与简历改写建议
- 多岗位匹配分数排序
- 投递状态、日期、行动和复盘追踪
- 桌面端与移动端响应式界面

## 技术栈

- React 18
- TypeScript
- Vite
- Tailwind CSS
- Recharts
- localStorage

## 本地运行

环境要求：Node.js 18 或更高版本。

```bash
npm install
npm run dev
```

终端会显示本地访问地址，Vite 默认通常使用 `http://localhost:5173`。

## 生产环境构建

```bash
npm run build
```

构建产物输出到 `dist` 目录。

预览生产构建：

```bash
npm run preview
```

## Vercel 部署

1. 将项目代码推送到 GitHub、GitLab 或 Bitbucket。
2. 登录 Vercel，点击 Add New Project。
3. 导入代码仓库。
4. Framework Preset 选择 Vite。
5. Build Command 填写 `npm run build`。
6. Output Directory 填写 `dist`。
7. 点击 Deploy。
8. 部署完成后，Vercel 会生成形如 `https://项目名.vercel.app` 的公网链接。

项目包含 `vercel.json`，用于将前端路径回退到 `index.html`，避免刷新页面出现 404。

## Netlify 部署

1. 将项目代码推送到 GitHub、GitLab 或 Bitbucket。
2. 登录 Netlify，选择 Add new site 和 Import an existing project。
3. 选择代码仓库。
4. Build command 填写 `npm run build`。
5. Publish directory 填写 `dist`。
6. 点击 Deploy。
7. 部署完成后，Netlify 会生成形如 `https://项目名.netlify.app` 的公网链接。

项目同时包含 `netlify.toml` 和 `public/_redirects`。Vite 构建时会将 `_redirects` 复制到 `dist`，保证前端页面刷新不出现 404。

## 获取和提交公网链接

部署成功后，进入 Vercel 项目的 Domains 区域或 Netlify 站点的 Domain management 页面，复制平台生成的 HTTPS 主域名。先在无痕窗口打开该链接，完成一次首页、匹配报告和投递追踪测试。

作业表单中的“可运行的完整 Demo 链接”应填写平台生成的公网首页链接，例如：

```text
https://offer-catcher.vercel.app
```

不要填写本地地址、GitHub 仓库地址、Vercel 后台地址或构建日志地址。

## 404 排查

- Vercel：确认根目录存在 `vercel.json`，Build Command 为 `npm run build`，Output Directory 为 `dist`。
- Netlify：确认 `public/_redirects` 内容为 `/* /index.html 200`，并确认部署后的 `dist/_redirects` 存在。
- 修改配置后需要重新部署，旧部署不会自动采用未提交的配置。

## 作业交付文件

- Web Demo 源码：`src/`
- 方案说明：`docs/solution.md`
- 演示视频脚本：`docs/demo_script.md`
- 项目说明：`README.md`
- Vercel 配置：`vercel.json`
- Netlify 配置：`netlify.toml`、`public/_redirects`
- 评分引擎：`src/matchingEngine.ts`
- 示例数据：`src/data.ts`

未来接入真实大模型时，可新增 Serverless Function 和 API 服务层，将 `MatchReport` 作为结构化输出协议。当前作业版本的全部核心功能均在浏览器端完成。
