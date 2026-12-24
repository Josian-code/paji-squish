import { pouchVS, rebound } from './pouchSpace.js'
import { clamp } from './catalog.js'
export function bindFragments(THREE) {
  const { BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Mesh, ShaderMaterial } = THREE

  // Torn skin and crumbs retain the intact toy's colour and UV coordinates.
  // The upper face, exposed side and soft contact shadow share a single batch.
  const vs =
    pouchVS +
    `
attribute vec4 surface;
attribute float soak;
varying vec4 face;
varying float wet;
uniform vec4 viewport;
void main(){
 face=surface;wet=soak;
 gl_Position=vec4(viewport.xy+enclosed(position.xy)*viewport.zw,position.z,1.);
}`
  const fs = `
varying vec4 face;
varying float wet;
uniform sampler2D skin;
uniform vec3 tint,filling;
void main(){
 vec4 c=texture2D(skin,face.xy+.5);
 // Transparent parts of a lobe never turn into full opaque fragments.
 if(c.a<.032)discard;
 if(face.w<0.){gl_FragColor=vec4(.19,.049,.008,-face.w*c.a);return;}
 vec3 col=c.rgb/max(.001,c.a);
 if(face.z<.65)col=mix(col,tint,.46)+vec3(.13,.085,.04);
 vec3 chip=col*face.z+vec3(max(0.,face.z-1.)*.27);
 gl_FragColor=vec4(mix(chip,filling,.61*wet),face.w*c.a*(1.-.49*wet));
}`
  function makeFragments(viewport) {
    const geometry = new BufferGeometry()
    let p, tex, soak
    // Usually one 4k allocation. Grow only for unusually long sequences
    // of dragging/holding, never flush the earliest pieces to make room.
    function allocate(count) {
      if (p) geometry.dispose()
      p = new BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage)
      tex = new BufferAttribute(new Float32Array(count * 4), 4).setUsage(DynamicDrawUsage)
      soak = new BufferAttribute(new Float32Array(count), 1).setUsage(DynamicDrawUsage)
      geometry.setAttribute('position', p)
      geometry.setAttribute('surface', tex)
      geometry.setAttribute('soak', soak)
    }
    allocate(4096)
    const uniforms = {
      viewport,
      skin: { value: null },
      tint: { value: null },
      filling: { value: null },
    }
    const material = new ShaderMaterial({
      vertexShader: vs,
      fragmentShader: fs,
      uniforms,
      side: DoubleSide,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    })
    material.forceSinglePass = true
    const mesh = new Mesh(geometry, material)
    mesh.renderOrder = 2.6
    mesh.matrixAutoUpdate = false
    mesh.frustumCulled = false
    // Preserve the landed prefix of the batch. Later flying pieces use only
    // the remaining buffer. A moved piece invalidates its own range.
    const settled = []
    let owner = null,
      wrapped
    function update(toy, skin, t) {
      const parts = toy.wear.shards
      if (!parts.length) {
        mesh.visible = false
        return
      }
      const needed = toy.wear.faceCount * 9
      if (needed > p.count) {
        allocate(Math.max(2 * p.count, needed + 1024))
        owner = null
      }
      uniforms.skin.value = skin
      uniforms.tint.value = toy.coating || toy.col
      uniforms.filling.value = toy.material.tone
      let cursor = 0
      const wrap = toy.bagged
      if (owner !== parts || wrapped !== wrap) {
        settled.length = 0
        owner = parts
        wrapped = wrap
      }
      let first = needed,
        end = 0
      for (let i = 0; i < parts.length; i++) {
        const f = parts[i]
        const elapsed = t - f.t
        if (elapsed < 0 || (f.blast && elapsed < f.delay)) continue
        const size = (f.end - f.start) * 9
        const wet = f.wet
        const cached = !wet && settled[i]
        if (
          cached &&
          cached.at === cursor &&
          cached.dx === f.dx &&
          cached.dy === f.dy &&
          cached.rot === f.rot &&
          cached.size === size
        ) {
          cursor += size
          continue
        }
        first = Math.min(first, cursor)
        end = cursor + size
        if (!wet && elapsed >= f.delay + 1000 * f.life) {
          const rec = settled[i] || (settled[i] = {})
          rec.at = cursor
          rec.dx = f.dx
          rec.dy = f.dy
          rec.size = size
          rec.rot = f.rot
        }
        const cell = f.cell,
          poly = cell.poly,
          n = poly.length
        if (!f.origin) f.origin = toy.grid.anchor(f.u, f.v)
        // Let the hairlines run across the shell before lifting it.
        const a = clamp((elapsed - f.delay) / (f.life * 1000))
        const flight = clamp(a / 0.79)
        const bounce = (a - 0.79) / 0.21
        // The camera looks down on the table. The centre of mass has a
        // ballistic arc and a short second hop, followed by a friction slide.
        const h = a < 0.79 ? 4 * flight * (1 - flight) : 0.119 * 4 * bounce * (1 - bounce)
        const z = h * (f.blast ? 0.118 + 0.094 * f.seed : 0.061 + 0.072 * f.seed)
        const travel =
          a < 0.79 ? (f.blast ? 1 - (1 - flight) ** 2 : flight) * 0.94 : 1 - 0.06 * (1 - bounce) ** 2
        let x = f.origin[0] + (f.u + f.dx - f.origin[0]) * travel
        let y = f.origin[1] + (f.v + f.dy - f.origin[1]) * travel - z
        const r = f.radius
        if (f.blast && flight < 1) {
          // Peak radial impulse precedes the apex. Let gravity and friction
          // take over before the flake hits the table or the bag wall.
          const len = Math.hypot(f.dx, f.dy) || 1
          const push = (0.046 + 0.073 * f.seed) * h
          x += (push * f.dx) / len
          y += (push * f.dy) / len
        }
        if (f.cluster && flight < 0.55) {
          const w = 1 - clamp((flight - 0.18) / 0.37)
          x += (f.cluster[0] - f.dx) * travel * w
          y += (f.cluster[1] - f.dy) * travel * w
        }
        if (wrap) {
          x = rebound(x, r)
          y = rebound(y, r)
        } else {
          x = clamp(x, -0.463 + r, 0.463 - r)
          y = clamp(y, -0.454 + r, 0.464 - r)
        }
        // Rotation around the piece's own centre. The triangle areas return
        // to their original values on landing, regardless of how fast it spun.
        const angle = f.rot + f.spin * travel,
          ca = Math.cos(angle),
          sa = Math.sin(angle)
        const tilt = flight * Math.PI * ((f.seed > 0.44 ? 2 : 1) + (f.blast ? 2 : 0)) + 0.26 * h
        const roll = Math.cos(tilt)
        const glint = Math.sin(tilt)
        const thickness = 0.002 + 0.073 * r
        const coat = wet?.coverage || 0
        const shrink = (f.fine ? 0.72 : 1) * (1 - 0.31 * coat)
        const sink = wet ? clamp((a - 0.76) * 4.5) : 0
        for (const layer of [-2, -1, 1]) {
          const shadow = layer === -2
          const dz = shadow ? 0.005 + 0.52 * z : layer === -1 ? thickness : 0
          const alpha = shadow ? (-0.125 + 0.095 * h) * (1 - 0.89 * sink) : 0.997
          const baseY = wrap ? rebound(y + dz, r) : y + dz
          for (let j = f.start; j < f.end; j++) {
            for (let k = -1; k < 2; k++) {
              const pt = k < 0 ? null : poly[(j + k) % n]
              const u = pt ? pt[0] : cell.x,
                v = pt ? pt[1] : cell.y
              const du = (u - f.u) * shrink,
                dv = (v - f.v) * roll * shrink
              const sx = ca * du - sa * dv,
                sy = sa * du + ca * dv
              const l =
                layer === 1
                  ? 0.953 + 0.09 * f.seed + 0.18 * glint + 0.122 * clamp((-sx - sy) / (r * 1.5), -1, 1)
                  : 0.61
              const depth = wet ? wet.depth + (sx * wet.tilt + sy * 0.68 - dz) / toy.pulp.size() : 0
              p.setXYZ(cursor, x + sx, baseY + sy, -0.795 + sink * (0.304 - 0.18 * depth))
              soak.setX(cursor, coat)
              tex.setXYZW(cursor++, u, v, l, alpha)
            }
          }
        }
      }
      if (end > first)
        for (const a of [p, tex, soak]) {
          a.clearUpdateRanges()
          a.addUpdateRange(first * a.itemSize, (end - first) * a.itemSize)
          a.needsUpdate = true
        }
      geometry.setDrawRange(0, cursor)
      mesh.visible = true
    }
    return { mesh, update }
  }

  return makeFragments
}
