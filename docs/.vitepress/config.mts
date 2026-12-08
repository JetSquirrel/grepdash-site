import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { defineConfig, type DefaultTheme, type HeadConfig } from 'vitepress'

// The app's repository: downloads, the GitHub link, and the code the pages
// describe. The pages themselves live in the site repository.
const repository = 'https://github.com/JetSquirrel/GrepDash'
const siteRepository = 'https://github.com/JetSquirrel/grepdash-site'
// GitHub Pages serves this repository under /grepdash-site/; the docs sit
// under /docs/ beside the product page. Every absolute URL the pages hand to
// crawlers and link previews starts here. With a custom domain, change
// `pathPrefix` here and in home/ (scripts/check.mjs finds every use).
const origin = 'https://jetsquirrel.github.io'
const pathPrefix = '/grepdash-site/'
const home = `${origin}${pathPrefix}`
const site = `${home}docs/`
const ogImage = `${home}og-image.png`
const websiteId = `${home}#website`
const softwareId = `${home}#software`
const organization = {
  '@type': 'Organization',
  '@id': `${home}#organization`,
  name: 'GrepDash',
  url: home,
  logo: { '@type': 'ImageObject', url: `${home}assets/logo-160.png` },
  sameAs: [repository],
}
const author = {
  '@type': 'Person',
  name: 'JetSquirrel',
  url: 'https://github.com/JetSquirrel',
}

// A page's path under the docs root, as `cleanUrls` publishes it:
// `index.md` → ``, `zh/index.md` → `zh/`, `mcp.md` → `mcp`.
function pageUrl(relativePath: string): string {
  return relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
}

function frontmatter(source: string): (name: string) => string | undefined {
  const front = source.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? ''
  return (name) => front.match(new RegExp(`^${name}:\\s*"?(.*?)"?\\s*$`, 'm'))?.[1]
}

// A page's Markdown as a reader outside the site sees it: the frontmatter
// becomes a title and a summary line, and root-relative links get the full
// address, so the file still works when an assistant fetches it on its own.
function standaloneMarkdown(source: string, url: string): string {
  const field = frontmatter(source)
  let body = source.replace(/^---\n[\s\S]*?\n---\n/, '').trim()
  body = body.replace(/\]\(\/(?!\/)/g, `](${site}`)
  const heading = body.match(/^# .*\n/)?.[0]
  if (heading) body = body.slice(heading.length).trim()
  const description = field('description')
  const lead = [
    heading?.trim() ?? `# ${field('title') ?? 'GrepDash'}`,
    description ? `> ${description}` : '',
    `Source: ${url}`,
  ].filter(Boolean).join('\n\n')
  return `${lead}\n\n${body}\n`
}

// Every language the docs are written in. English pages sit at the root.
// A new language adds an entry here, a folder of pages, a `locales` entry,
// and a home/<code>/ page.
const languages = [
  { code: 'en', hreflang: 'en', prefix: '', ogLocale: 'en_US', name: 'English' },
  { code: 'zh', hreflang: 'zh-CN', prefix: 'zh/', ogLocale: 'zh_CN', name: '简体中文' },
] as const
type LanguageCode = (typeof languages)[number]['code']
type Labels = Record<LanguageCode, string>

const imageAlts: Labels = {
  en: 'The GrepDash window: a dashboard of GreptimeDB metrics with its HCL source beside it',
  zh: 'GrepDash 窗口：一份 GreptimeDB 指标看板，旁边是它的 HCL 源码',
}
const docsLabels: Labels = { en: 'Docs', zh: '文档' }

// The sidebar in both languages, from one table.
const sidebarGroups: Array<{ text: Labels; pages: Array<[string, Labels]> }> = [
  {
    text: { en: 'Getting started', zh: '入门' },
    pages: [
      ['getting-started', { en: 'Install and connect', zh: '安装与连接' }],
      ['local-greptimedb', { en: 'GreptimeDB on this computer', zh: '在本机运行 GreptimeDB' }],
    ],
  },
  {
    text: { en: 'Observe', zh: '观测' },
    pages: [
      ['dashboards', { en: 'Dashboards in HCL', zh: 'HCL 看板' }],
      ['query-builder', { en: 'Query builder', zh: '查询构建器' }],
      ['grafana-import', { en: 'Import from Grafana', zh: '从 Grafana 导入' }],
      ['metrics-logs-traces', { en: 'Metrics, logs and traces', zh: '指标、日志与链路' }],
    ],
  },
  {
    text: { en: 'Data tools', zh: '数据工具' },
    pages: [
      ['tasks', { en: 'Start a task', zh: '开始任务' }],
      ['data', { en: 'Tables, SQL, write, pipelines and flows', zh: '表、SQL、写入、Pipeline 与 Flow' }],
    ],
  },
  {
    text: { en: 'Reference', zh: '参考' },
    pages: [
      ['mcp', { en: 'MCP server', zh: 'MCP 服务' }],
      ['settings', { en: 'Settings and shortcuts', zh: '设置与快捷键' }],
      ['troubleshooting', { en: 'Troubleshooting', zh: '常见问题' }],
    ],
  },
]

function sidebar(lang: LanguageCode): DefaultTheme.SidebarItem[] {
  const prefix = lang === 'en' ? '/' : `/${lang}/`
  return sidebarGroups.map((group) => ({
    text: group.text[lang],
    items: group.pages.map(([page, label]) => ({ text: label[lang], link: `${prefix}${page}` })),
  }))
}

export default defineConfig({
  title: 'GrepDash Docs',
  description: 'Guides and reference for GrepDash, an unofficial desktop workspace for GreptimeDB metrics, logs, traces and dashboards.',
  base: `${pathPrefix}docs/`,
  // Beside the product page: scripts/build.sh copies home/ around this.
  outDir: '../dist/grepdash-site/docs',
  // GitHub Pages serves `page.html` at `/page`.
  cleanUrls: true,
  ignoreDeadLinks: false,
  markdown: {
    theme: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' },
  },
  // Per-page "last updated" dates, which also become the sitemap's lastmod.
  // Needs the full git history; the deploy workflow checks out with depth 0.
  lastUpdated: true,
  sitemap: {
    hostname: site,
    transformItems(items) {
      return items.map((item) => {
        const english = item.links?.find((link) => link.lang === 'en')
        return { ...item, links: [...(item.links ?? []), { lang: 'x-default', url: english?.url ?? item.url }] }
      })
    },
  },
  head: [
    // Head links are not given the base.
    ['link', { rel: 'icon', type: 'image/png', sizes: '96x96', href: `${pathPrefix}favicon.png` }],
    ['link', { rel: 'alternate', type: 'text/plain', href: `${site}llms.txt` }],
    ['meta', { name: 'theme-color', content: '#6fd6b9' }],
    ['meta', { property: 'og:site_name', content: 'GrepDash' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:image', content: ogImage }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:image', content: ogImage }],
  ],
  // Per page: canonical address, link-preview text, other-language twins,
  // structured data and the Markdown twin.
  transformHead({ pageData, siteConfig, title, description }) {
    const url = `${site}${pageUrl(pageData.relativePath)}`
    const current =
      languages.find((language) => language.prefix && pageData.relativePath.startsWith(language.prefix)) ??
      languages[0]
    const base = pageData.relativePath.slice(current.prefix.length)
    // Only advertise a language when its page exists.
    const versions = languages
      .filter((language) => siteConfig.pages.includes(`${language.prefix}${base}`))
      .map((language) => ({ ...language, url: `${site}${language.prefix}${pageUrl(base)}` }))
    const head: HeadConfig[] = [
      ['link', { rel: 'canonical', href: url }],
      ...versions.map((v): HeadConfig => ['link', { rel: 'alternate', hreflang: v.hreflang, href: v.url }]),
      ['link', { rel: 'alternate', hreflang: 'x-default', href: versions.find((v) => v.code === 'en')?.url ?? url }],
      ['meta', { property: 'og:url', content: url }],
      ['meta', { property: 'og:title', content: title }],
      ['meta', { property: 'og:description', content: description }],
      ['meta', { property: 'og:locale', content: current.ogLocale }],
      ...versions
        .filter((v) => v.code !== current.code)
        .map((v): HeadConfig => ['meta', { property: 'og:locale:alternate', content: v.ogLocale }]),
      ['meta', { property: 'og:image:alt', content: imageAlts[current.code] }],
      ['meta', { name: 'twitter:title', content: title }],
      ['meta', { name: 'twitter:description', content: description }],
    ]
    const docsHome = `${site}${current.prefix}`
    const productHome = `${home}${current.prefix}`
    const crumbs = [
      { name: 'GrepDash', item: productHome },
      { name: docsLabels[current.code], item: docsHome },
    ]
    if (url !== docsHome) crumbs.push({ name: pageData.title || title, item: url })
    const markdownUrl = `${url === docsHome ? `${url}index` : url}.md`
    const graph: object[] = [
      organization,
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: crumbs.map((crumb, i) => ({ '@type': 'ListItem', position: i + 1, ...crumb })),
      },
      url === docsHome
        ? {
            '@type': 'CollectionPage',
            '@id': `${url}#webpage`,
            name: pageData.title || title,
            description,
            url,
            inLanguage: current.hreflang,
            isPartOf: { '@id': websiteId },
            about: { '@id': softwareId },
            breadcrumb: { '@id': `${url}#breadcrumb` },
          }
        : {
            '@type': 'TechArticle',
            '@id': `${url}#article`,
            headline: pageData.title || title,
            description,
            url,
            inLanguage: current.hreflang,
            ...(pageData.lastUpdated ? { dateModified: new Date(pageData.lastUpdated).toISOString() } : {}),
            image: ogImage,
            author,
            publisher: { '@id': organization['@id'] },
            isPartOf: { '@id': websiteId },
            about: { '@id': softwareId },
            breadcrumb: { '@id': `${url}#breadcrumb` },
            encoding: { '@type': 'MediaObject', encodingFormat: 'text/markdown', contentUrl: markdownUrl },
          },
    ]
    head.push(['script', { type: 'application/ld+json' }, JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })])
    head.push(['link', { rel: 'alternate', type: 'text/markdown', href: markdownUrl }])
    return head
  },
  locales: {
    root: {
      label: 'English',
      lang: 'en',
      themeConfig: {
        nav: [
          { text: 'Home', link: home },
          { text: 'Download', link: `${repository}/releases/latest` },
        ],
        sidebar: sidebar('en'),
      },
    },
    zh: {
      label: '简体中文',
      lang: 'zh-CN',
      title: 'GrepDash 文档',
      description: 'GrepDash 的使用指南与参考：一个非官方的 GreptimeDB 桌面工作台，用来看指标、日志、链路和看板。',
      themeConfig: {
        nav: [
          { text: '官网', link: `${home}zh/` },
          { text: '下载', link: `${repository}/releases/latest` },
        ],
        sidebar: sidebar('zh'),
        outline: { label: '本页目录', level: [2, 3] },
        editLink: { pattern: `${siteRepository}/edit/main/docs/:path`, text: '在 GitHub 上编辑此页' },
        lastUpdated: { text: '最后更新' },
        docFooter: { prev: '上一页', next: '下一页' },
        langMenuLabel: '切换语言',
        sidebarMenuLabel: '目录',
        returnToTopLabel: '返回顶部',
        skipToContentLabel: '跳转到内容',
        darkModeSwitchLabel: '外观',
        lightModeSwitchTitle: '切换到浅色主题',
        darkModeSwitchTitle: '切换到深色主题',
        notFound: {
          title: '页面未找到',
          quote: '这个页面不存在。回到文档首页，或者用搜索找找。',
          linkLabel: '返回文档首页',
          linkText: '返回文档首页',
        },
        footer: { message: 'GrepDash 是社区项目，与 Greptime 无关联。' },
      },
    },
  },
  themeConfig: {
    logo: { src: '/assets/logo.png', alt: 'GrepDash' },
    outline: { level: [2, 3] },
    editLink: { pattern: `${siteRepository}/edit/main/docs/:path`, text: 'Edit this page on GitHub' },
    socialLinks: [{ icon: 'github', link: repository }],
    footer: { message: 'GrepDash is a community project, not affiliated with Greptime.' },
    search: {
      provider: 'local',
      options: {
        locales: {
          zh: {
            translations: {
              button: { buttonText: '搜索', buttonAriaLabel: '搜索文档' },
              modal: {
                displayDetails: '显示详细列表',
                resetButtonTitle: '清除搜索',
                backButtonTitle: '关闭搜索',
                noResultsText: '没有找到相关结果',
                footer: {
                  selectText: '选择',
                  selectKeyAriaLabel: '回车键',
                  navigateText: '切换',
                  navigateUpKeyAriaLabel: '向上箭头',
                  navigateDownKeyAriaLabel: '向下箭头',
                  closeText: '关闭',
                  closeKeyAriaLabel: 'Esc 键',
                },
              },
            },
          },
        },
      },
    },
  },
  // Every page again as Markdown beside its HTML (/docs/mcp.md next to
  // /docs/mcp), each language's pages in one llms-full.txt, and llms.txt as
  // the index (https://llmstxt.org). The product page's /llms.txt points here.
  async buildEnd(config) {
    const full: Record<string, string[]> = Object.fromEntries(languages.map((l) => [l.code, []]))
    const index: Record<string, { title: string; description: string; path: string }[]> = Object.fromEntries(
      languages.map((l) => [l.code, []]),
    )
    for (const page of [...config.pages].sort()) {
      const source = await readFile(resolve(config.srcDir, page), 'utf8')
      const path = pageUrl(page)
      const markdown = standaloneMarkdown(source, `${site}${path}`)
      const target = resolve(config.outDir, page)
      await mkdir(dirname(target), { recursive: true })
      await writeFile(target, markdown)
      const code = languages.find((l) => l.prefix && page.startsWith(l.prefix))?.code ?? 'en'
      full[code].push(markdown)
      const field = frontmatter(source)
      index[code].push({ title: field('title') ?? path, description: field('description') ?? '', path })
    }
    for (const language of languages) {
      await writeFile(resolve(config.outDir, `${language.prefix}llms-full.txt`), full[language.code].join('\n---\n\n'))
    }
    const mdUrl = (path: string) => `${site}${path === '' || path.endsWith('/') ? `${path}index` : path}.md`
    const llms = [
      '# GrepDash documentation',
      '',
      '> Guides and reference for GrepDash, an unofficial desktop workspace for GreptimeDB: dashboards as HCL, metrics, logs, traces, data tasks and an MCP server.',
      '',
      'Every page is also served as Markdown: add `.md` to its address. All of a language\'s pages are in one file, `llms-full.txt`.',
      '',
      ...languages.flatMap((language) => [
        `## ${language.name}`,
        '',
        `- [All pages in one file](${site}${language.prefix}llms-full.txt)`,
        ...index[language.code].map((entry) => `- [${entry.title}](${mdUrl(entry.path)})${entry.description ? `: ${entry.description}` : ''}`),
        '',
      ]),
    ].join('\n')
    await writeFile(resolve(config.outDir, 'llms.txt'), llms)
  },
})
