# Plan: Issue #1 — 双语文档站方案设计

## 关键决策
| 决策 | 选项 | 选择 | 理由 |
|------|------|------|------|
| 静态站点生成器 | mdBook / VitePress / Docusaurus | **VitePress 1.6** | 原生 `locales` 支持（mdBook 无 i18n），Markdown 相对链接、原始 HTML、代码高亮开箱即用；构建在 Node 生态，CI 无需 Rust 工具链 |
| 目录组织 | 分语言多 book / 单站双 locale | 单站双 locale：`docs/en`、`docs/zh` | 物理目录与 Spec 一致，同时用 `rewrites` 把 `en/` 映射到站点根路径，`zh/` 映射到 `/zh/` |
| 图示资源 | 每语言各存一份 / 公共目录 | `docs/public/figures/` 单份 | 372 张图 18MB，双语共用同一路径 `/tern/figures/*`，避免双份仓库膨胀 |
| 语言切换 | 自写跳转脚本 | VitePress locale `link` + `locales` | 主题内置语言下拉，无需自定义逻辑 |
| 部署 | gh-pages 分支 / Pages Actions | 官方 Pages Actions（`configure-pages` + `upload-pages-artifact` + `deploy-pages`） | 官方推荐，免分支管理，权限最小化（`pages: write`、`id-token: write`） |

## 站点结构
```
docs/
  en/            85 页英文 Markdown（源站原文，链接与图示路径已适配）
  zh/            85 页中文译文（同构）
  public/        figures/ 图示、favicon.svg
  .vitepress/
    config.mts   locales / rewrites / 侧边栏（由 pages.json 顺序 + 页面 H1 生成）/ 搜索 / 主题
    pages.json   源站侧边栏顺序（85 页）
    theme/       custom.css（深色近黑画布 + teal→periwinkle 强调色、figure 明暗切换）
```

## 实现要点
1. **抓取**：按源站 `toc.html` 侧边栏顺序取 `.md` 原文（85 个端点全部 200），保留目录层级；图示按 `<img src>` 去重抓取 372 张。
2. **链接适配**：源站正文用相对 `.md` 链接，VitePress 构建时自动改写为 `.html`；图示 `../figures/x.png` 统一改为 `/tern/figures/x.png`（Pages 项目站点固定 base 为 `/tern/`，原始 HTML 中的 `src` 不会被 VitePress 重写，必须显式指向 public 路径）。
3. **Vue 模板冲突**：docs 页面按 Vue SFC 编译，代码示例中的 `{{`（如 `onAction={{`）会被当作插值解析导致构建失败；在 `markdown.config` 中对渲染后 HTML 转义 `{{` → `&#123;{`，浏览器显示与复制内容均保持原样，源文件不受污染。
4. **双语同构守护**：`scripts/check-docs.mjs` 校验 85 对页面：存在性、标题数、代码块数、站内链接目标集合、译文长度下限（≥50% 英文），CI 中作为构建前置。
5. **侧边栏**：`config.mts` 在构建期读取 `pages.json` 与各页首个 H1 生成 8 组侧边栏，英文/中文标题分别取自 `docs/en`、`docs/zh`，新增页面只需追加 `pages.json`。

## 测试策略
- 单元/结构测试：`npm run docs:check`（双语齐全 + 同构）。
- 集成测试：`npm run docs:build` 构建 85+85 页产出 `docs/.vitepress/dist`，检查关键页面 HTML 存在（index、zh/index、元素页、参考页）。
- 部署测试：CI 工作流在 PR 上仅构建校验，在 `main` 上构建并发布。