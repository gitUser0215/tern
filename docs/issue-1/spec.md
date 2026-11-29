# Spec: Issue #1 — Tern Plugin SDK 双语文档站（GitHub Pages）

## 目标
在 `gitUser0215/tern` 仓库内建立 Tern Plugin SDK 的双语文档站：完整镜像 `https://docs.stencil.so/tern/` 全部文档（保留原目录结构），提供英文原版与简体中文译文，并通过 GitHub Pages 自动构建发布。

## 范围
### 纳入
- 抓取源站 85 页 Markdown 原文（侧边栏 8 个分组：concepts / guides / elements / styles / protocol / examples / scripts / reference）与 372 张图示，按原目录结构入库 `docs/en/`（图示统一放 `docs/public/figures/`）。
- 逐页简体中文翻译 `docs/zh/`，代码块、命令、API 标识符保持原文。
- 静态站点生成（VitePress，原生多语言 locales），顶栏语言切换、双语侧边栏、本地全文搜索、深色主题。
- GitHub Actions 工作流：`npm ci` → 双语一致性校验 → 构建 → `actions/deploy-pages` 发布。

### 不纳入
- 源站内容的改写/增删（仅同步与翻译）。
- 自定义域名、评论系统。

## 验收标准
- [x] `docs/en/` 覆盖源站全部 85 页，目录结构与源站一致。
- [x] `docs/zh/` 85 页一一对应，标题数/代码块数/链接目标与英文版一致（`npm run docs:check`）。
- [x] `npm run docs:build` 构建通过。
- [x] 中英文通过顶栏语言菜单互跳（`/` ↔ `/zh/`）。
- [x] `.github/workflows/docs.yml` 工作流存在并在 push 到 `main` 时构建发布 Pages。

## 技术约束
- 源站为 mdBook 产物，正文含大量原始 HTML（`<figure>`/`<img>`/表格），需保持渲染一致。
- 双语文档必须同构，避免翻译后出现缺页/结构漂移。