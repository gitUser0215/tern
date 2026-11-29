#!/usr/bin/env node
/**
 * Docs integrity check: every upstream page must exist in both locales with the
 * same structural contract (headings, code fences, link targets).
 *
 * Run with: npm run docs:check
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const DOCS = path.resolve(here, '..', 'docs')
const PAGES = JSON.parse(fs.readFileSync(path.join(DOCS, '.vitepress', 'pages.json'), 'utf8'))

const countHeadings = (s) => (s.match(/^#{1,6}\s+/gm) || []).length
const countFences = (s) => (s.match(/^```/gm) || []).length
const links = (s) =>
  [...s.matchAll(/\]\(([^)\s]+)\)/g)]
    .map((m) => m[1])
    .filter((l) => !/^[a-z]+:/i.test(l))
    .map((l) => l.replace(/#.*$/, ''))
    .sort()

const problems = []
for (const page of PAGES) {
  const enFile = path.join(DOCS, 'en', page)
  const zhFile = path.join(DOCS, 'zh', page)
  if (!fs.existsSync(enFile)) {
    problems.push(`missing source page: docs/en/${page}`)
    continue
  }
  if (!fs.existsSync(zhFile)) {
    problems.push(`missing translation: docs/zh/${page}`)
    continue
  }
  const en = fs.readFileSync(enFile, 'utf8')
  const zh = fs.readFileSync(zhFile, 'utf8')

  const checks = [
    ['headings', countHeadings(en), countHeadings(zh)],
    ['code fences', countFences(en), countFences(zh)],
    ['links', JSON.stringify(links(en)), JSON.stringify(links(zh))],
  ]
  for (const [what, a, b] of checks) {
    if (a !== b) problems.push(`docs/zh/${page}: ${what} differ from English (${a} vs ${b})`)
  }
  // Chinese is denser than English: a translation below 40% of the source
  // length is a truncated file rather than a compact one.
  if (zh.length < en.length * 0.4) {
    problems.push(`docs/zh/${page}: suspiciously short (${zh.length} vs ${en.length} bytes)`)
  }
  if (zh === en) problems.push(`docs/zh/${page}: identical to English source`)
}

const enCount = fs.readdirSync(path.join(DOCS, 'en'), { recursive: true }).filter((f) => String(f).endsWith('.md')).length
const zhCount = fs.existsSync(path.join(DOCS, 'zh'))
  ? fs.readdirSync(path.join(DOCS, 'zh'), { recursive: true }).filter((f) => String(f).endsWith('.md')).length
  : 0

console.log(`pages: en=${enCount} zh=${zhCount} (expected ${PAGES.length} each)`)

// VitePress rewrites the theme logo with `base` but leaves `head` entries untouched:
// a root-absolute href there points at the domain root, which 404s on a project page.
const configFile = path.join(DOCS, '.vitepress', 'config.mts')
if (fs.existsSync(configFile)) {
  const cfg = fs.readFileSync(configFile, 'utf8')
  const base = (cfg.match(/const BASE = '([^']+)'/) || cfg.match(/base:\s*'([^']+)'/) || [])[1]
  const headBlock = cfg.match(/head:\s*\[([\s\S]*?)\n\s*\],/)
  if (base && headBlock) {
    for (const m of headBlock[1].matchAll(/href:\s*'([^']+)'/g)) {
      const href = m[1]
      if (href.startsWith('/') && !href.startsWith(base)) {
        problems.push(`docs/.vitepress/config.mts: head href "${href}" lacks the base "${base}" prefix (404 on the published site)`)
      }
    }
  }
}
if (enCount !== PAGES.length) problems.push(`docs/en has ${enCount} pages, expected ${PAGES.length}`)
if (zhCount !== PAGES.length) problems.push(`docs/zh has ${zhCount} pages, expected ${PAGES.length}`)

if (problems.length) {
  console.error(`\n${problems.length} problem(s):`)
  for (const p of problems) console.error(` - ${p}`)
  process.exit(1)
}
console.log('docs integrity check passed')