import { beadColor } from './season.js'
import { candyHeight } from './filling.js'
import { pouchVS, rebound } from './pouchSpace.js'
import { bitColors as colors } from './garnish.js'
import { clamp } from './catalog.js'
export function bindToppings(THREE) {
  const { BufferGeometry, BufferAttribute, DynamicDrawUsage, Mesh, ShaderMaterial, DoubleSide } = THREE

  // Glossy domes, their contact shadows and individual splashes share one draw call.
  // Coordinates are in exactly the same camera space as the soft lattice.
  const vs =
    pouchVS +
    `
attribute vec3 surface;
attribute vec4 pigment;
attribute vec3 atlas;
varying vec3 uvBit;
varying vec3 n;
varying vec4 ink;
uniform vec4 viewport;
void main(){
 uvBit=atlas;n=surface;ink=pigment;
 gl_Position=vec4(viewport.xy+enclosed(position.xy)*viewport.zw,-.78-.1*position.z,1.);
}`
  const fs = `
uniform sampler2D toppingMap;
varying vec3 uvBit;
varying vec3 n;
varying vec4 ink;
void main(){
 if(ink.w<0.){gl_FragColor=vec4(ink.rgb,-ink.w);return;}
 vec3 v=normalize(n);
 float h=max(0.,dot(v,normalize(vec3(-.41,-.58,1.))));
 float rim=pow(1.-v.z,2.);
 float reflection=.78*pow(h,61.)+.42*pow(h,130.);
 float bounce=pow(max(0.,dot(v,normalize(vec3(.51,.95,.4)))),5.);
 float spark=pow(max(0.,dot(v,normalize(vec3(-.75,-.22,.65)))),120.);
 vec3 hue=ink.rgb*(.76+.31*h-.14*rim)+vec3(.05,.22,.031)*pow(h,3.);
 hue+=vec3(.52,.36,.11)*bounce+vec3(reflection+spark*.84+rim*.21);
 if(uvBit.z>0.){
   vec4 pix=texture2D(toppingMap,uvBit.xy);
   if(pix.a<.03)discard;
   hue=pix.rgb/pix.a*(.93+.095*h)+vec3(.067*reflection);
   gl_FragColor=vec4(hue,pix.a*ink.w);
 }else gl_FragColor=vec4(hue,ink.w);
}`
  const roe = [
    [0.95, 0.231, 0.021],
    [0.96, 0.328, 0.039],
    [0.83, 0.169, 0.02],
    [0.99, 0.375, 0.06],
    [0.88, 0.192, 0.025],
  ]
  function makeToppings(viewport) {
    const geo = new BufferGeometry()
    const attr = (n) => new BufferAttribute(new Float32Array(24000 * n), n).setUsage(DynamicDrawUsage)
    const pos = attr(3),
      normal = attr(3),
      color = attr(4),
      uvBit = attr(3)
    geo.setAttribute('position', pos)
    geo.setAttribute('surface', normal)
    geo.setAttribute('pigment', color)
    geo.setAttribute('atlas', uvBit)
    const mat = new ShaderMaterial({
      vertexShader: vs,
      fragmentShader: fs,
      uniforms: { viewport, toppingMap: { value: null } },
      transparent: true,
      side: DoubleSide,
      depthTest: false,
      depthWrite: false,
    })
    mat.forceSinglePass = true
    const mesh = new Mesh(geo, mat)
    mesh.frustumCulled = false
    mesh.matrixAutoUpdate = false
    mesh.renderOrder = 5
    let inBag = false,
      cursor = 0,
      tile = -1,
      cols = 3,
      twist = 0
    function put(x, y, z, nx, ny, nz, c, a) {
      if (tile >= 0) {
        const u = nx * Math.cos(twist) + ny * Math.sin(twist),
          v = ny * Math.cos(twist) - nx * Math.sin(twist)
        uvBit.setXYZ(
          cursor,
          ((tile % cols) + 0.5 + u * 0.484) / cols,
          (Math.floor(tile / cols) + 0.5 + v * 0.484) / cols,
          1,
        )
      } else uvBit.setXYZ(cursor, 0, 0, 0)
      pos.setXYZ(cursor, x, y, z)
      normal.setXYZ(cursor, nx, ny, nz)
      color.setXYZW(cursor++, c[0], c[1], c[2], a)
    }
    function disk(x, y, rx, ry, type, c, alpha, angle = 0, layers = 1) {
      if (inBag && rx < 0.024) {
        x = rebound(x, rx)
        y = rebound(y, ry)
      }
      const N = type === 1 ? 10 : type === 2 ? 4 : layers > 1 ? 24 : 14
      function point(j, s) {
        const a = (j * 6.283185) / N + angle + (type === 1 ? -1.57 : 0)
        const r = type === 1 && j % 2 ? 0.54 : 1
        const u = Math.cos(a) * r * s,
          v = Math.sin(a) * r * s
        const z = Math.sqrt(Math.max(0.001, 1 - s * s))
        put(x + rx * u, y + ry * v, z, u, v, z, c, alpha)
      }
      for (let i = 0; i < layers; i++) {
        const r = i / layers,
          t = (i + 1) / layers
        for (let j = 0; j < N; j++) {
          point(j, r)
          point(j, t)
          point(j + 1, t)
          if (i) {
            point(j, r)
            point(j + 1, t)
            point(j + 1, r)
          }
        }
      }
    }
    function update(toy, t, atlas) {
      mat.uniforms.toppingMap.value = atlas
      inBag = toy.bagged
      cursor = 0
      const { bits, wear, hand } = toy
      cols = toy.material.candies ? 4 : 3
      if (toy.material.candies && toy.tear) {
        const pool = toy.tear.pool
        const grow = clamp(pool.age * 6)
        const light = toy.col.map((c) => 0.44 + 0.56 * c)
        const candyShadow = [0.41, 0.14, 0.052]
        // The charms draw last so the five remaining targets are always visible.
        for (const top of [false, true])
          for (const p of pool.mass) {
            if (top !== !!p.candy || p.lag > pool.age) continue
            const lift = candyHeight(pool, p)
            const x = p.x,
              y = p.y - lift
            const r = p.r * (0.32 + 0.68 * grow) * (top ? 1 : 0.68)
            disk(x + 0.004, p.y + 0.009, r * 1.09, r * 0.91, 0, candyShadow, -0.19 * (1 - 0.73 * lift))
            if (top) {
              tile = toy.item - 27
              twist = p.rot
              disk(x, y, r * 1.26, r * 1.26, 0, toy.col, 1, 0, 2)
              tile = -1
            } else disk(x, y, r, r * 0.95, 0, p.seed > 0.4 ? toy.col : light, 0.93, 0, 2)
          }
      }
      for (let i = 0; i < bits.length; i++) {
        const age = wear.spent.find((o) => o.i === i)
        const dt = age ? Math.max(0, (t - age.t) / 1000) : 0
        if (dt > 0.47) continue
        const [x, y] = toy.locate(i, t, false),
          k = bits[i][2],
          c =
            toy.item === 24 && !toy.recipe
              ? roe[i % roe.length]
              : (!toy.recipe && beadColor(toy.item, i)) || colors[k]
        const r = toy.recipe
          ? 0.042
          : toy.item === 46
            ? 0.041
            : toy.item === 49
              ? 0.043
              : toy.item === 56
                ? 0.047
                : toy.item === 24
                  ? 0.0368 + 0.0017 * Math.sin(i * 7.2)
                  : 0.051
        if (!age || dt < 0.086) {
          const pressed = hand && !hand.b && !hand.travel && hand.bit === i
          const squash = age ? clamp(dt / 0.086) : pressed ? 0.37 : 0
          const rot = ((i * 5.6) % 1.4) - 0.63
          const ry = r * (1 - 0.74 * squash),
            rx = r * (1 + 0.16 * squash)
          disk(x + 0.004, y + 0.011, rx * 1.14, ry * 1.04, 0, [0.34, 0.046, 0.095], -0.25)
          if (toy.recipe) {
            tile = k
            twist = rot * 0.62 + 0.19 * squash
            const scale = k === 7 ? 1.49 : 1.37
            disk(x, y, rx * scale, ry * scale, 0, c, 1, 0, 3)
            tile = -1
          } else disk(x, y, rx, ry, k, c, 1, k ? rot : 0, k ? 1 : toy.item === 24 ? 3 : 4)
        }
        if (age) {
          const q = clamp(dt / 0.47)
          for (let j = 0; j < 6; j++) {
            const angle = j * 2.4 + i * 1.3,
              f = 0.044 + 0.11 * q * (1 + (j % 3) * 0.32)
            const a = 0.013 * (1 - q * q) * (j % 2 ? 0.71 : 1)
            disk(
              x + Math.cos(angle) * f,
              y + Math.sin(angle) * f - 0.087 * q + 0.143 * q * q,
              a,
              a * 1.14,
              k,
              c,
              1 - q * q,
              angle + q,
            )
          }
        }
      }
      const reward = wear.secret
      if (reward && t - reward.t < 1250) {
        const jet = ['soda', 'lemon', 'foam', 'milk'].includes(reward.style)
        const confetti = ['rain', 'crystal', 'paw', 'gold', 'flake'].includes(reward.style)
        const hue =
          reward.style === 'soda'
            ? [1, 0.56, 0.53]
            : reward.style === 'foam' || reward.style === 'milk'
              ? [0.89, 0.94, 0.99]
              : toy.col
        const [x, y] = toy.grid.anchor(reward.x, reward.y)
        for (let i = 0; i < (jet ? 30 : 17); i++) {
          const a = i * 2.4 + toy.item * 0.72
          const q = ((t - reward.t) / 1000 - (i % 8) * 0.053) / 0.805
          if (q < 0 || q > 1) continue
          const r = (0.008 + 0.012 * (1 + Math.sin(i * 7)) * 0.5) * Math.sin(q * Math.PI) ** 0.49
          const u = x + Math.cos(a) * q * (jet ? 0.125 : 0.283)
          const v =
            y +
            (jet ? -0.217 * q - 0.116 * Math.sin(q * Math.PI) : Math.sin(a) * 0.21 * q) -
            0.125 * q +
            0.283 * q * q
          const shade = confetti ? colors[1 + (i % 5)] : hue
          disk(
            u,
            v,
            r,
            r * (jet ? 1.24 : 1),
            confetti ? 1 : 0,
            shade,
            (1 - q * q) * (jet ? 0.74 : 0.95),
            a + q * 5,
            confetti ? 1 : 2,
          )
        }
      }
      mesh.visible = cursor > 0
      geo.setDrawRange(0, cursor)
      if (cursor)
        for (const a of [pos, color, normal, uvBit]) {
          a.clearUpdateRanges()
          a.addUpdateRange(0, cursor * a.itemSize)
          a.needsUpdate = true
        }
    }
    return { mesh, update }
  }

  return makeToppings
}
