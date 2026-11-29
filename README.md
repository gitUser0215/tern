# Tern Plugin SDK — 双语文档站 / Bilingual documentation site

Tern Plugin SDK 官方文档（[docs.stencil.so/tern](https://docs.stencil.so/tern/)）的完整镜像，提供英文原版与简体中文译文，并可通过 GitHub Pages 自动构建发布。

A complete mirror of the Tern Plugin SDK documentation, in English and Simplified Chinese, built with [VitePress](https://vitepress.dev/) and published to GitHub Pages.

## 目录结构 / Layout

```
docs/en/            英文文档（源站 85 页 Markdown，保留原目录结构）
docs/zh/            简体中文译文（与 docs/en 页面一一对应）
docs/figures/       文档截图（源站 372 张，双语共用，构建期打包为带哈希资源）
docs/public/        直接拷贝到站点根路径的静态文件（favicon）
docs/.vitepress/    VitePress 站点配置、主题与页面顺序（pages.json）
scripts/check-docs.mjs  双语一致性检查（页面数/标题/代码块/链接）
.github/workflows/docs.yml  Pages 构建与发布工作流
```

- 英文站点：`/`（根路径）
- 中文站点：`/zh/`
- 顶栏语言切换可互跳，两侧的侧边栏、搜索、目录与源站分组保持一致。

## 本地开发 / Local development

```bash
npm install
npm run docs:dev      # http://localhost:5173/tern/
```

## 构建与校验 / Build and verify

```bash
npm run docs:check    # 85 页双语齐全、标题/代码块/链接结构一致
npm run docs:build    # 输出到 docs/.vitepress/dist
npm run docs:preview
```

## 发布 / Deployment

推送到 `main` 分支（或手动触发 `Docs` 工作流）后，GitHub Actions 会：

1. `npm ci` 安装依赖；
2. `npm run docs:check` 校验双语完整性；
3. `npm run docs:build` 构建静态站点；
4. 通过官方 `actions/deploy-pages` 发布到 GitHub Pages。

站点地址：<https://gitUser0215.github.io/tern/>

> 首次发布需要在仓库 **Settings → Pages** 中把 Source 设为 **GitHub Actions**。

## 翻译约定 / Translation conventions

- 正文、标题、说明、图表标题译为中文；代码块、命令、API 标识符、类型名、配置键保留原文。
- 术语：plugin=插件、pane=窗格、block=区块、lens=透镜、session=会话、window=窗口、surface=界面、manifest=清单。
- 双语文档的结构约束（标题数、代码块数、链接目标）由 `npm run docs:check` 守护。