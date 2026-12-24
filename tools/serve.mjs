// Local-only static preview. Serve the game folder, never repository metadata.
import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat, realpath } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { extname, sep } from 'node:path'

const root = await realpath(fileURLToPath(new URL('../docs/', import.meta.url)))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.bin': 'application/octet-stream',
}
const server = createServer(async (req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end()
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    const path = await realpath(root + (pathname === '/' ? '/index.html' : pathname))
    const type = types[extname(path)]
    if (!type || !path.startsWith(root + sep)) return res.writeHead(404).end()
    const info = await stat(path)
    if (!info.isFile()) return res.writeHead(404).end()
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': info.size,
      'Cache-Control': 'no-cache',
    })
    if (req.method === 'HEAD') return res.end()
    const stream = createReadStream(path)
    stream.on('error', () => res.destroy())
    res.on('close', () => stream.destroy())
    stream.pipe(res)
  } catch {
    if (!res.headersSent) res.writeHead(404)
    res.end()
  }
})
const port = Number(process.env.PORT || 4173)
server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? '端口已被占用，请换一个 PORT。' : e.message)
  process.exitCode = 1
})
server.listen(port, '127.0.0.1', () => {
  console.log('啪叽脆皮捏捏  http://127.0.0.1:' + server.address().port + '/')
})
