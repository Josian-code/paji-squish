import { decodeRecipe } from './recipes.js'

// Set the reviewed HTTPS service origin at build time. Empty keeps the game offline.
export const galleryOrigin = ''
export function createGallery(origin = galleryOrigin, sdk = dy) {
  if (!origin || typeof sdk.request !== 'function' || !origin.startsWith('https://')) return null
  function send(method, code) {
    return new Promise((resolve, reject) => {
      const request = {
        url: origin + '/recipes',
        method,
        timeout: 7500,
        header: { 'Content-Type': 'application/json' },
        success: (res) => {
          const data = res.data
          if (res.statusCode !== 200 || !data || data.ok !== true) return reject(Error('暂时不可用'))
          if (method === 'GET') {
            if (!Array.isArray(data.codes)) return reject(Error('数据格式错误'))
            resolve(data.codes.slice(0, 30).map(decodeRecipe).filter(Boolean))
          } else resolve(data.status === 'public' ? '已发布到作品库' : '已提交，等待审核')
        },
        fail: () => reject(Error('连接失败')),
      }
      if (code) request.data = { code }
      sdk.request(request)
    })
  }
  return { list: () => send('GET'), publish: (code) => send('POST', code) }
}
