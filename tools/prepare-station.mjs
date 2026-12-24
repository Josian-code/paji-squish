// Keep the distribution SDK and all CLI state outside the public game folder.
import { copyFile, cp, mkdir, mkdtemp, stat, writeFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const sdk = process.argv[2]
if (!sdk || !(await stat(sdk).catch(() => null))?.isFile()) {
  console.error('请提供有权使用的官方 douyin-interact-bridge-sdk.js 文件路径。')
  process.exit(1)
}
const local = join(root, '.local')
await mkdir(local, { recursive: true })
const target = await mkdtemp(join(local, 'station-'))
const webOnly = new Set([
  'index.html',
  'browser.js',
  'web',
  'icon.png',
  '.nojekyll',
  'douyin-interact-bridge-sdk.js',
])
await cp(join(root, 'docs'), target, {
  recursive: true,
  filter: (path) => !basename(path).startsWith('.') && !webOnly.has(basename(path)),
})
await copyFile(join(root, 'tools', 'station.html'), join(target, 'index.html'))
await copyFile(resolve(sdk), join(target, 'douyin-interact-bridge-sdk.js'))
await writeFile(
  join(target, 'platform.js'),
  'export const archiveInterval = 3050\nexport const webImages = null\n',
)
console.log(target)
