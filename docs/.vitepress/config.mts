import { defineConfig } from 'vitepress'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { escapeMustache, rawHtmlSanitizer } from './sanitize.mts'

const here = path.dirname(fileURLToPath(import.meta.url))
const DOCS = path.resolve(here, '..')

/** Project-page base on GitHub Pages (https://gitUser0215.github.io/tern/). */
const BASE = '/tern/'

/** Page order mirrors the upstream sidebar (docs.stencil.io/tern). */
const PAGES: string[] = JSON.parse(fs.readFileSync(path.join(here, 'pages.json'), 'utf8'))

const GROUPS = [
  { dir: 'concepts', en: 'Concepts', zh: '核心概念' },
  { dir: 'guides', en: 'Guides', zh: '使用指南' },
  { dir: 'elements', en: 'Elements', zh: '界面元素' },
  { dir: 'styles', en: 'Styles', zh: '样式' },
  { dir: 'protocol', en: 'Protocol', zh: '协议' },
  { dir: 'examples', en: 'Examples', zh: '示例' },
  { dir: 'scripts', en: 'Scripts', zh: '脚本 API' },
  { dir: 'reference', en: 'Reference', zh: '参考手册' },
]

function headingOf(locale: string, page: string): string | null {
  const file = path.join(DOCS, locale, page)
  if (!fs.existsSync(file)) return null
  const body = fs.readFileSync(file, 'utf8')
  const m = body.match(/^#\s+(.+?)\s*$/m)
  return m ? m[1].trim() : null
}

function buildSidebar(locale: 'en' | 'zh') {
  const prefix = locale === 'zh' ? '/zh' : ''
  const sidebar: any[] = []
  for (const g of GROUPS) {
    const items = PAGES.filter((p) => p.startsWith(g.dir + '/'))
      .map((p) => ({
        text: headingOf(locale, p) ?? headingOf('en', p) ?? path.basename(p, '.md'),
        link: `${prefix}/${p.replace(/\.md$/, '')}`,
      }))
    if (items.length) sidebar.push({ text: locale === 'zh' ? g.zh : g.en, collapsed: false, items })
  }
  return sidebar
}

const enTheme = {
  logo: '/favicon.svg',
  nav: [
    { text: 'Overview', link: '/' },
    { text: 'Guides', link: '/guides/getting-started' },
    { text: 'Elements', link: '/elements/' },
    { text: 'Protocol', link: '/protocol/' },
    { text: 'Reference', link: '/reference/api' },
  ],
  sidebar: buildSidebar('en'),
  outline: { level: [2, 3] as [number, number], label: 'On this page' },
  docFooter: { prev: 'Previous', next: 'Next' },
  darkModeSwitchLabel: 'Appearance',
  sidebarMenuLabel: 'Menu',
  returnToTopLabel: 'Return to top',
  lastUpdated: { text: 'Last updated' },
  search: { provider: 'local' as const, options: { detailedView: true } } as any,
}

const zhTheme = {
  logo: '/favicon.svg',
  nav: [
    { text: '总览', link: '/zh/' },
    { text: '指南', link: '/zh/guides/getting-started' },
    { text: '元素', link: '/zh/elements/' },
    { text: '协议', link: '/zh/protocol/' },
    { text: '参考', link: '/zh/reference/api' },
  ],
  sidebar: buildSidebar('zh'),
  outline: { level: [2, 3] as [number, number], label: '本页目录' },
  docFooter: { prev: '上一页', next: '下一页' },
  darkModeSwitchLabel: '外观',
  sidebarMenuLabel: '目录',
  returnToTopLabel: '返回顶部',
  lastUpdated: { text: '最后更新' },
  search: { provider: 'local' as const, options: { detailedView: true } } as any,
}

export default defineConfig({
  lang: 'en-US',
  title: 'Tern Plugin SDK',
  description: 'Documentation for the Tern Plugin SDK — Luau plugins, Surface Protocol and SDK reference.',
  base: BASE,
  srcDir: '.',
  srcExclude: ['issue-1/**'],
  cleanUrls: false,
  rewrites: { 'en/:rest*': ':rest*' },
  head: [
    // `head` entries are not base-rewritten by VitePress: prefix BASE by hand so the
    // favicon resolves under the project-page path instead of the domain root.
    ['link', { rel: 'icon', href: `${BASE}favicon.svg`, type: 'image/svg+xml' }],
    ['meta', { name: 'theme-color', content: '#08090d' }],
  ],
  locales: {
    root: { label: 'English', lang: 'en-US', themeConfig: enTheme },
    zh: { label: '简体中文', lang: 'zh-CN', link: '/zh/', themeConfig: zhTheme },
  },
  markdown: {
    // The upstream pages are mdBook output: keep raw HTML figures/tables intact.
    html: true,
    lineNumbers: false,
    config(md) {
      // Raw HTML from the sources is sanitized token by token (see sanitize.mts),
      // and `{{` is escaped because Vue would read it as an interpolation.
      rawHtmlSanitizer(md)
      const render = md.render.bind(md)
      md.render = (src: string, env: any) => escapeMustache(render(src, env))
    },
  },
  themeConfig: {
    socialLinks: [{ icon: 'github', link: 'https://github.com/stencil-hq/tern-sdk' }],
    footer: {
      message: 'Tern Plugin SDK documentation',
      copyright: 'Mirrored from https://docs.stencil.so/tern/',
    },
  },
  vite: {
    build: { chunkSizeWarningLimit: 1500 },
  },
})