// Serve dist/ the way GitHub Pages serves the site: /a/ → a/index.html,
// /a → a.html when there is no file a, and the site's 404.html with a 404
// status. No dependencies.  node scripts/serve.mjs [port]
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'

const root = new URL('../dist/', import.meta.url).pathname
const port = Number(process.argv[2] ?? 8000)
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
}
const isFile = async (p) => (await stat(p).catch(() => null))?.isFile() ?? false

createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname))
  const local = join(root, path)
  let file = null
  for (const candidate of path.endsWith('/') ? [join(local, 'index.html')] : [local, `${local}.html`]) {
    if (await isFile(candidate)) { file = candidate; break }
  }
  if (!file && !path.endsWith('/') && (await isFile(join(local, 'index.html')))) {
    res.writeHead(301, { Location: `${path}/` }).end()
    return
  }
  const status = file ? 200 : 404
  file ??= join(root, 'grepdash-site', '404.html')
  res.writeHead(status, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' })
  res.end(await readFile(file))
}).listen(port, () => console.log(`http://localhost:${port}/grepdash-site/`))
