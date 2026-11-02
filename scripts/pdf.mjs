// Prints the built resume (dist/) to assets/sohrab-taee-resume.pdf using the
// locally installed Google Chrome. Run via `npm run pdf`.
import { createReadStream, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const root = fileURLToPath(new URL('..', import.meta.url))
const distDir = join(root, 'dist')
const output = join(root, 'assets', 'sohrab-taee-resume.pdf')

const mimeTypes = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
}

// Parcel emits absolute asset URLs, so dist/ has to be served over HTTP
const server = createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  let file = join(distDir, normalize(pathname))
  try {
    if (statSync(file).isDirectory()) file = join(file, 'index.html')
    res.writeHead(200, { 'Content-Type': mimeTypes[extname(file)] ?? '' })
    createReadStream(file).pipe(res)
  } catch {
    res.writeHead(404).end()
  }
})
await new Promise((resolve) => server.listen(0, resolve))

const browser = await puppeteer.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  await page.goto(`http://localhost:${server.address().port}/`, {
    waitUntil: 'networkidle0',
  })
  await page.evaluate(() => document.fonts.ready)
  await page.pdf({
    path: output,
    format: 'A4',
    printBackground: true,
    margin: { top: '1cm', right: '1cm', bottom: '1cm', left: '1cm' },
  })
  console.log(`Saved ${output}`)
} finally {
  await browser.close()
  server.close()
}
