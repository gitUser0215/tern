const HTML_TAGS = new Set(
  `a abbr article aside b blockquote br button caption code col colgroup dd del details div dl dt em
   figcaption figure footer h1 h2 h3 h4 h5 h6 header hr i img input ins kbd label li main mark nav ol p
   pre q s samp section small source span strong sub summary sup svg table tbody td th thead time tr u ul
   var video path circle rect line polyline polygon g text tspan use defs marker clippath`.split(/\s+/),
)

const VOID_TAGS = new Set(`br hr img input source path circle rect line polyline polygon use marker`.split(/\s+/))

const TAG_RE = /<\s*(\/?)\s*([A-Za-z][A-Za-z0-9:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)\s*>/g

/**
 * The upstream pages are mdBook output. Prose occasionally carries bare angle
 * brackets (`tern.ui.<builder>:`, `lines[<i>]`); markdown-it with `html: true`
 * keeps them as raw HTML, and once the page is compiled as a Vue SFC they
 * either become unbalanced elements (build error) or vanish.
 *
 * A raw-HTML fragment is rewritten so that every tag either closes inside the
 * same fragment or is escaped: unknown tag names, stray closing tags and
 * unclosed opening tags all become literal text.
 */
export function escapeRawHtml(fragment: string): string {
  const tags: Array<{ name: string; start: number; end: number; closing: boolean; selfClosing: boolean }> = []
  for (const m of fragment.matchAll(TAG_RE)) {
    tags.push({
      name: m[2].toLowerCase(),
      start: m.index!,
      end: m.index! + m[0].length,
      closing: m[1] === '/',
      selfClosing: m[4] === '/' || VOID_TAGS.has(m[2].toLowerCase()),
    })
  }
  if (!tags.length) return fragment

  const escapeAt = new Set<number>()
  const stack: typeof tags = []
  for (const tag of tags) {
    if (tag.closing) {
      const top = stack[stack.length - 1]
      if (top && top.name === tag.name) stack.pop()
      else escapeAt.add(tag.start)
      continue
    }
    if (tag.selfClosing) {
      if (!HTML_TAGS.has(tag.name)) escapeAt.add(tag.start)
      continue
    }
    if (!HTML_TAGS.has(tag.name)) escapeAt.add(tag.start)
    else stack.push(tag)
  }
  for (const tag of stack) escapeAt.add(tag.start)

  if (!escapeAt.size) return fragment
  let out = ''
  let last = 0
  for (const start of [...escapeAt].sort((a, b) => a - b)) {
    out += fragment.slice(last, start) + '&lt;'
    last = start + 1
  }
  return out + fragment.slice(last)
}

/** Vue reads `{{` as an interpolation; code samples legitimately contain it. */
export function escapeMustache(html: string): string {
  return html.replace(/\{\{/g, '&#123;{')
}

/** markdown-it plugin: sanitize only the raw-HTML tokens the sources provide. */
export function rawHtmlSanitizer(md: any): void {
  md.core.ruler.push('raw_html_sanitizer', (state: any) => {
    for (const token of state.tokens) {
      if (token.type === 'html_block' && typeof token.content === 'string') {
        token.content = escapeRawHtml(token.content)
      }
      if (token.type === 'inline' && Array.isArray(token.children)) {
        for (const child of token.children) {
          if (child.type === 'html_inline' && typeof child.content === 'string') {
            child.content = escapeRawHtml(child.content)
          }
        }
      }
    }
    return true
  })
}