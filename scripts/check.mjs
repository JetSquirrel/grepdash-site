// Checks the built site (dist/grepdash-site) before it is published. The docs
// build already fails on a dead link; this covers the hand-written pages:
//   - every page under home/ has its Markdown twin;
//   - no {{VERSION}} placeholder survived the build;
//   - every link into the site resolves to a built file;
//   - every JSON-LD block parses, and the FAQ's answers are the visible ones.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const out = process.argv[2] ?? 'dist/grepdash-site'
const prefix = '/grepdash-site/'
const problems = []

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [path]
  })

// A site path as GitHub Pages resolves it: /a/ → a/index.html, /a → a.html.
const resolves = (path) => {
  const local = join(out, decodeURI(path.slice(prefix.length)))
  if (path.endsWith('/')) return existsSync(join(local, 'index.html'))
  return existsSync(local) && statSync(local).isFile() ? true : existsSync(`${local}.html`)
}

const pages = walk(out).filter((f) => f.endsWith('.html') && !relative(out, f).startsWith('docs/'))
for (const page of pages) {
  const name = relative(out, page)
  const html = readFileSync(page, 'utf8')
  if (name.endsWith('index.html') && !existsSync(page.replace(/\.html$/, '.md'))) problems.push(`${name}: no Markdown twin`)
  if (html.includes('{{VERSION}}')) problems.push(`${name}: {{VERSION}} was not replaced`)

  for (const [, url] of html.matchAll(/(?:href|src)="([^"#?]+)[^"]*"/g)) {
    const path = url.startsWith('https://jetsquirrel.github.io/') ? url.slice('https://jetsquirrel.github.io'.length) : url
    if (!path.startsWith('/')) continue
    if (!path.startsWith(prefix)) problems.push(`${name}: ${url} is outside ${prefix}`)
    else if (!resolves(path)) problems.push(`${name}: ${url} does not resolve`)
  }

  const visible = new Map(
    [...html.matchAll(/<details><summary>(.*?)<\/summary><p>(.*?)<\/p><\/details>/g)].map(([, q, a]) => [strip(q), strip(a)]),
  )
  for (const [, block] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let data
    try {
      data = JSON.parse(block)
    } catch (error) {
      problems.push(`${name}: JSON-LD does not parse: ${error.message}`)
      continue
    }
    const faq = (data['@graph'] ?? [data]).find((node) => node['@type'] === 'FAQPage')
    for (const q of faq?.mainEntity ?? []) {
      const shown = visible.get(q.name)
      if (shown === undefined) problems.push(`${name}: FAQ question not on the page: ${q.name}`)
      else if (shown !== q.acceptedAnswer.text) problems.push(`${name}: FAQ answer differs from the page: ${q.name}`)
    }
    if (faq && faq.mainEntity.length !== visible.size) problems.push(`${name}: ${visible.size} visible questions, ${faq.mainEntity.length} in JSON-LD`)
  }
}

function strip(html) {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .trim()
}

for (const file of ['llms.txt', 'robots.txt', 'sitemap.xml', '404.html', 'og-image.png', '.nojekyll', 'docs/llms.txt']) {
  if (!existsSync(join(out, file))) problems.push(`missing ${file}`)
}

if (problems.length) {
  console.error(problems.map((p) => `check: ${p}`).join('\n'))
  process.exit(1)
}
console.log(`check: ${pages.length} pages, links and structured data in order`)
