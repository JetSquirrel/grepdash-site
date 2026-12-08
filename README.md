# GrepDash site

The website for [GrepDash](https://github.com/JetSquirrel/GrepDash): the
product page and the documentation, published together on GitHub Pages.

| Address | Source |
| --- | --- |
| [jetsquirrel.github.io/grepdash-site](https://jetsquirrel.github.io/grepdash-site/) | `home/`: static HTML and CSS, English, and Chinese in `zh/` |
| [jetsquirrel.github.io/grepdash-site/docs](https://jetsquirrel.github.io/grepdash-site/docs/) | `docs/`: a VitePress site, English, and Chinese in `zh/` |

The app, and the code these pages describe, live in
[JetSquirrel/GrepDash](https://github.com/JetSquirrel/GrepDash). A change to
the app that changes what the docs say needs a pull request here too.

## Work on it locally

The docs need Node.js 22 or newer.

```bash
npm --prefix docs ci             # install the locked dependencies
npm --prefix docs run dev        # docs only, http://localhost:5173/grepdash-site/docs/
sh scripts/build.sh              # the whole site in dist/grepdash-site; fails on a dead link
node scripts/serve.mjs          # http://localhost:8000/grepdash-site/, resolved as GitHub Pages does
```

Serve `dist/`, not `home/`: the pages link to `/grepdash-site/…`, the path
GitHub Pages serves them under, and the build fills in the version.

English docs live in `docs/`; the Chinese pages sit in `docs/zh/` with the
same file names. Every page has a `title` and a `description` in its
frontmatter: the description is what search results, link previews and
`llms.txt` show. The sidebar, both languages' labels and the `hreflang` links
come from `docs/.vitepress/config.mts`.

The product page loads nothing from anyone else: no web fonts, no third-party
scripts, no analytics. Its scripts are `site.js` (the language menu, and the
download button for the reader's system) and `demos.js` (the drawn GrepDash
window). The demos run on sample data bundled in `demos.js` and make no
network requests. Their labels and messages are the app's own, copied from
GrepDash's `src/pages` and `src/lib/workflow.ts`: when the app changes a
button or a message, change it here too. Without JavaScript the page shows
each demo's first state; with reduced motion nothing animates.

The Chinese product page, `home/zh/index.html`, is the English page with its
prose translated; the drawn app stays in English because the app is. After
changing the English page, change the Chinese one to match.

## Version on the download buttons

`scripts/build.sh` asks GitHub for the latest GrepDash release and writes its
version wherever the pages say `{{VERSION}}`. If GitHub can't be reached, or
there is no release yet, it uses `RELEASE`. The site rebuilds daily, so a new
release reaches the buttons within a day without a commit here; run the
**Site** workflow by hand to publish it sooner.

## Checks

`scripts/check.mjs` runs at the end of every build. It fails when:

- a product page has no Markdown twin (`index.md` beside `index.html`);
- a `{{VERSION}}` placeholder survived;
- a link into the site doesn't resolve to a built file;
- a JSON-LD block doesn't parse, or the FAQ's JSON-LD answers differ from the
  answers on the page. Change both together.

The docs build fails on its own on a dead link.

## Publish

[`.github/workflows/pages.yml`](.github/workflows/pages.yml) builds every pull
request and push. A push to `main`, a daily run, or a manual run publishes
`dist/grepdash-site` to GitHub Pages. In the repository's settings, under
**Pages**, set **Source** to **GitHub Actions** once.

## For search engines and assistants

- `robots.txt` lists the two sitemaps: `/sitemap.xml` for the product pages and
  `/docs/sitemap.xml`, which the docs build writes.
- `llms.txt` summarises GrepDash and links the docs index, `/docs/llms.txt`,
  which the docs build writes. Each docs page is also served as Markdown at its
  address plus `.md`, and each language's pages go into one `llms-full.txt`.
- The product pages declare their Markdown twin with
  `<link rel="alternate" type="text/markdown">`, as the docs pages do. Keep
  `index.md` in step with `index.html`.
- Docs pages carry BreadcrumbList and TechArticle JSON-LD; the product page
  carries WebSite, SoftwareApplication and FAQPage.

GitHub Pages serves static files only: there is no content negotiation on the
`Accept` header and no custom response headers. Pages that want Markdown
link to it.

## Social image

`home/og-image.png` (1200 × 630) is a screenshot of the product page's band
and drawn window, taken in headless Chrome at 1200 × 630 with the top bar,
lede, download and demo tabs hidden. Retake it when the hero changes.

## Moving to a custom domain

Every absolute address starts with `https://jetsquirrel.github.io/grepdash-site/`,
and every site path with `/grepdash-site/`. For a custom domain, replace both
across `home/`, change `origin` and `pathPrefix` in `docs/.vitepress/config.mts`,
`prefix` in `scripts/check.mjs`, and `out` in `scripts/build.sh`, then add a
`CNAME` file to `home/`.
