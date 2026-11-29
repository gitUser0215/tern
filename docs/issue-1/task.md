# Task breakdown: Issue #1 双语文档站

| # | 任务 | 产出 | 状态 |
|---|------|------|------|
| 1 | 抓取源站 85 页 Markdown 与 372 张图示，按目录结构入库 | `docs/en/**/*.md`、`docs/figures/*.png` | 完成 |
| 2 | 站点骨架：VitePress 配置、双语 locales、`rewrites`、侧边栏生成 | `package.json`、`docs/.vitepress/config.mts`、`pages.json` | 完成 |
| 3 | 主题：深色近黑画布、teal→periwinkle 强调色、图示明暗切换 | `docs/.vitepress/theme/{index.ts,custom.css}` | 完成 |
| 4 | 内容适配：图示路径、Vue 模板冲突（`{{`、裸 `<tag>`）转义 | `docs/.vitepress/sanitize.mts` | 完成 |
| 5 | 逐页简体中文翻译（85 页，代码块/标识符保留原文） | `docs/zh/**/*.md` | 进行中 |
| 6 | 双语一致性校验脚本 | `scripts/check-docs.mjs` | 完成 |
| 7 | GitHub Pages 部署工作流 | `.github/workflows/docs.yml` | 完成 |
| 8 | 构建验证：`docs:check` + `docs:build` 全量通过 | `docs/.vitepress/dist` | 待翻译完成后执行 |
| 9 | 提 PR、Issue 评论告知、A2A 通知 QA | PR / 评论 / A2A | 待执行 |

## 验收对照
- 覆盖 85 页：`scripts/check-docs.mjs` 校验 en/zh 数量与结构。
- 双语可切换：VitePress `locales` + 顶栏语言菜单。
- 可构建：本地 `npm run docs:build` 验证；CI 中同样执行。
- Pages 可访问：`main` 分支 push 触发 `Docs` 工作流发布。