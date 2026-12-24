import { drawJets } from './coreMotion.js'
import { pouchVS } from './pouchSpace.js'
import { pocketShapes } from './pocketShapes.js'
export function bindPockets(THREE) {
  const {
    BufferGeometry,
    BufferAttribute,
    DynamicDrawUsage,
    DoubleSide,
    Mesh,
    ShaderMaterial,
    Vector4,
  } = THREE

  const tint = {
    gold: 0xffbf18,
    honey: 0xff9413,
    red: 0xe51a27,
    pink: 0xf67999,
    lime: 0xb4db39,
    blue: 0x50bade,
    milk: 0xfff6dc,
    brown: 0xa64e1e,
    chestnut: 0x5e2511,
    leaf: 0x5da423,
    lemon: 0xffe653,
    ice: 0xb0eeff,
    ruby: 0xc71529,
    butter: 0xffdc68,
    crust: 0xdb7b19,
    olive: 0xabbb33,
    orange: 0xff650b,
    black: 0x38201d,
    mango: 0xffad0b,
    silver: 0xbcd5df,
    cocoa: 0x602818,
    foam: 0x90daff,
    mist: 0xfff7df,
    fur: 0xffeedc,
  }
  const palette = {}
  for (const [k, u] of Object.entries(tint))
    palette[k] = [u >> 16, (u >> 8) & 255, u & 255].map((c) => c / 255)
  const shapeMap = {
    spinner: 'sugarStar',
    runner: 'heart',
    bud: 'flower',
    husk: 'nut',
    sprout: 'shoot',
    love: 'heart',
    crumbs: 'crumb',
    section: 'lobe',
    twin: 'cherry',
    tinyEgg: 'egg',
    block: 'cube',
    kernel: 'pip',
    shard: 'frost',
    square: 'choc',
    crystal: 'frost',
    wedge: 'kiwi',
  }
  const objectVS =
    pouchVS +
    `
uniform vec4 viewport, place, motion, paws;
attribute vec3 axis;
varying vec2 coord;
varying float shade;
void main(){
  vec3 p=position;
  coord=p.xy+.5;
  float pad=dot(paws,vec4(
    1.-smoothstep(.03,.15,length(p.xy-vec2(-.316,-.14))),
    1.-smoothstep(.03,.15,length(p.xy-vec2(-.105,-.223))),
    1.-smoothstep(.03,.15,length(p.xy-vec2(.105,-.223))),
    1.-smoothstep(.03,.15,length(p.xy-vec2(.316,-.14)))));
  float stretch=motion.x;
  float f=stretch*exp(-5.*dot(p.xy,p.xy))+.7*pad;
  p.y+=p.z*.24*f;
  p.z-=.19*f;
  p.xy*=vec2(1.+.18*stretch,1.-.48*stretch);
  float c=cos(place.w),s=sin(place.w);
  vec2 xy=mat2(c,s,-s,c)*p.xy;
  xy.y-=p.z*.12*motion.y;
  shade=1.-.25*pad+.12*motion.y*dot(axis.xy,vec2(.48,.56))+.1*stretch;
  gl_Position=vec4(viewport.xy+enclosed(place.xy+xy*place.z)*viewport.zw,-.77-.15*p.z-motion.z,1.);
}`
  const objectFS = `
uniform sampler2D artwork;
uniform vec4 tile;
varying vec2 coord;
varying float shade;
void main(){
  vec4 c=texture2D(artwork,tile.xy+coord*tile.zw);
  if(c.a<.10)discard;
  gl_FragColor=vec4(c.rgb/c.a*shade,c.a);
}`
  const scatterVS =
    pouchVS +
    `
uniform vec4 viewport;
attribute vec4 tone;
attribute vec3 face;
varying vec4 ink;
varying vec3 n;
void main(){
  ink=tone;n=face;
  gl_Position=vec4(viewport.xy+enclosed(position.xy)*viewport.zw,-.71,1.);
}`
  const scatterFS = `
varying vec4 ink;
varying vec3 n;
void main(){
  if(ink.w<-1.5){
    float rr=dot(n.xy,n.xy);
    float fade=1.-smoothstep(.015,.96,rr);
    gl_FragColor=vec4(ink.rgb,(-ink.w-2.)*fade*fade*exp(-1.7*rr));return;
  }
  if(ink.w<0.){gl_FragColor=vec4(ink.rgb,-ink.w);return;}
  vec3 N=normalize(n);
  float rim=1.-N.z;
  float light=max(0.,dot(N,normalize(vec3(-.39,-.54,1.))));
  float glint=pow(light,56.)+.69*pow(max(0.,dot(N,normalize(vec3(.79,-.28,.69)))),89.);
  vec3 body=ink.rgb*(.74+.34*light-.21*rim)+.23*rim+glint;
  float alpha=ink.w;
  if(alpha>2.5){
    float r=length(n.xy);
    float z=sqrt(max(.001,1.-r*r));
    float edge=smoothstep(.63,.962,r);
    float line=1.-smoothstep(.0,.118,abs(r-.887));
    float streak=pow(max(0.,dot(normalize(n.xy+vec2(.001)),vec2(-.57,-.821))),7.)*exp(-pow(abs(r-.78)*14.,2.));
    float point=exp(-dot(n.xy+vec2(.48,.41),n.xy+vec2(.48,.41))*100.);
    float bounce=pow(max(0.,n.x*.55+n.y*.83),5.);
    float lightSide=smoothstep(-.7,.85,-n.x*.57-n.y*.82);
    body=mix(ink.rgb*.52,vec3(.93,.987,1.),.32+.68*lightSide)+vec3(.49*bounce+1.3*streak+point);
    alpha=clamp(.047+.034*z+.12*edge+.33*line+.54*bounce+streak+point,0.,1.);
    if(ink.w>=4.)alpha=line*max(0.,5.-ink.w);
    alpha*=1.-smoothstep(.92,1.,r);
  }else if(alpha>1.5){
    vec3 film=.73+.22*cos(vec3(1.,3.,5.)+rim*14.+N.x*2.);
    body=mix(ink.rgb,film,.65)+.38*rim+glint;
    alpha=min(1.,.13+.79*rim+glint+.31*pow(light,9.));
  }
  gl_FragColor=vec4(body,alpha);
}`
  function object(geometry, uniforms, vertexShader, fragmentShader, order, depth) {
    const mat = new ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      side: DoubleSide,
      transparent: true,
      depthWrite: depth,
      depthTest: depth,
    })
    mat.forceSinglePass = true
    const mesh = new Mesh(geometry, mat)
    mesh.frustumCulled = mesh.matrixAutoUpdate = mesh.visible = false
    mesh.renderOrder = order
    return mesh
  }
  function makePockets(viewport, scene, wrap) {
    const models = {},
      pool = []
    let disposed = false
    async function load() {
      const res = await fetch('assets/models/pockets.bin')
      if (!res.ok) throw Error('小物件')
      const bytes = await res.arrayBuffer()
      if (disposed || models[pocketShapes[0]]) return
      let offset = 0
      for (const key of pocketShapes) {
        const header = new DataView(bytes, offset, 8),
          n = header.getUint32(0, true),
          k = header.getUint32(4, true)
        const geo = new BufferGeometry()
        const v = Float32Array.from(new Int16Array(bytes, offset + 8, 3 * n), (x) => x / 32767)
        geo.setAttribute('position', new BufferAttribute(v, 3))
        geo.setIndex(new BufferAttribute(new Uint16Array(bytes, offset + 8 + 6 * n, k), 1))
        geo.computeVertexNormals()
        geo.setAttribute('axis', geo.attributes.normal)
        offset += 8 + 6 * n + 2 * k
        models[key] = geo
      }
    }
    const geo = new BufferGeometry(),
      attr = (n) => new BufferAttribute(new Float32Array(18800 * n), n).setUsage(DynamicDrawUsage)
    const pos = attr(3),
      face = attr(3),
      tone = attr(4)
    geo.setAttribute('position', pos)
    geo.setAttribute('face', face)
    geo.setAttribute('tone', tone)
    const scatter = object(geo, { viewport, ...wrap }, scatterVS, scatterFS, 5.25, false)
    scene.add(scatter)
    let count = 0
    function dot(x, y, rx, ry, color, a = 1, angle = 0, sides = 12) {
      if (count + 3 * sides > pos.count) return
      const [r, g, b] = color
      const c = Math.cos(angle),
        s = Math.sin(angle)
      function v(j, rad) {
        const t = (j * 6.283185) / sides,
          u = Math.cos(t) * rad,
          w = Math.sin(t) * rad
        pos.setXYZ(count, x + rx * c * u - ry * s * w, y + rx * s * u + ry * c * w, 0)
        face.setXYZ(count, u, w, 1 - rad)
        tone.setXYZW(count++, r, g, b, a)
      }
      for (let j = 0; j < sides; j++) {
        v(0, 0)
        v(j, 1)
        v(j + 1, 1)
      }
    }
    function strand(p, q, width, stretch, color) {
      const dx = q.x - p.x,
        dy = q.y - p.y
      const a = Math.atan2(dy, dx),
        length = Math.hypot(dx, dy)
      for (let i = 0; i < 18; i++) {
        const u = i / 17,
          r = width * (1 - 0.32 * Math.sin(u * 3.142))
        dot(
          p.x + dx * u,
          p.y + dy * u + Math.sin(u * 3.142) * stretch,
          length * 0.047 + r * 0.54,
          r,
          color,
          0.98,
          a,
          6,
        )
      }
    }
    function clear() {
      scatter.visible = false
      for (const m of pool) m.visible = false
      count = 0
    }
    function update(toy, skins) {
      const e = toy.encounter
      if (!e) return
      let draws = 0
      if (
        !toy.material.custom &&
        !toy.recipe &&
        (toy.item === 20 || toy.item === 57) &&
        toy.wear.swell > 0.012
      ) {
        const w = toy.wear,
          t = w.foamTime,
          age = toy.tear?.pool.age || 0
        const peach = toy.item === 20
        const strength = toy.tear
          ? Math.max(0, 1 - age * 0.84)
          : Math.min(1, w.swell * 1.65 + w.wave * 3)
        const white = [1, 0.985, 0.948]
        const hue = peach ? [1, 0.86, 0.8] : [0.74, 0.94, 1]
        // A press opens a stream at the real rim, followed by froth and spray.
        if (strength > 0.01)
          for (let i = 0; i < 27; i++) {
            const q = (t * (1.3 + (i % 5) * 0.15) + i * 0.618) % 1
            const sign = i % 2 ? 1 : -1
            const spread = (0.042 + 0.205 * strength) * q
            const x = sign * spread * (0.22 + 0.78 * Math.sin(i * 2.3) ** 2) + w.rippleX * 0.19 * q
            const y = -0.317 - 0.11 * Math.sin(q * 3.14) * strength + q * q * (0.045 + 0.258 * strength)
            const radius =
              (0.005 + 0.007 * Math.cos(i * 4.1) ** 2) * (0.38 + 0.62 * strength) * (1 - 0.68 * q)
            dot(
              x,
              y,
              radius,
              radius * (1 + q * 0.42),
              i % 3 ? white : hue,
              (0.78 - q * 0.37) * Math.min(1, 7 * q, 6 - 6 * q),
              sign * 0.57,
              9,
            )
          }
        if (toy.bagged && w.swell > 0.08) {
          for (let i = 0; i < 64; i++) {
            const x = 0.63 * (((i * 0.618034) % 1) - 0.5)
            const y =
              0.377 -
              w.swell * (peach ? 0.656 : 0.563) +
              1.6 *
                (0.012 * Math.sin(x * 18 + t * 3) +
                  0.007 * Math.cos(41 * x - t * 5) +
                  w.wave * 0.18 * Math.sin(x * 20 + t * 8) +
                  w.drift * x) +
              0.021 * Math.sin(t * 4 + i * 3.7)
            const r = 0.004 + 0.008 * Math.sin(i * 1.88) ** 2
            if (Math.abs(y) < 0.352) dot(x, y, r, r, i % 3 ? white : hue, i % 4 ? 0.82 : 3, 0, 9)
          }
        }
      }
      if (!toy.material.custom && !toy.recipe && toy.item === 54 && toy.tear) {
        const pool = toy.tear.pool
        const growth = Math.min(1, pool.age * 5)
        for (const p of pool.mass) {
          if (!p.floe) continue
          const x = p.x,
            y = p.y,
            r = p.r * growth,
            angle = p.rot
          dot(x + 0.006, y + 0.019, r * 1.17, r * 0.92, [0.015, 0.28, 0.38], -0.32, angle, 5)
          dot(x, y + 0.011, r, r * 0.89, [0.06, 0.56, 0.78], -0.92, angle, 5)
          dot(x, y, r, r * 0.89, [0.92, 1, 1], -0.96, angle, 5)
          dot(x, y, r * 0.91, r * 0.82, [0.39, 0.85, 0.98], 0.95, angle, 5)
          dot(x - r * 0.21, y - r * 0.28, r * 0.31, r * 0.068, [1, 1, 1], -0.93, angle, 5)
          dot(x + r * 0.18, y + r * 0.13, r * 0.096, r * 0.09, [0.98, 1, 1], 0.92, 0, 8)
        }
      }
      if (!toy.material.custom && !toy.recipe && toy.item === 68 && toy.tear) {
        for (const p of toy.tear.pool.mass.slice(0, 9)) {
          dot(p.x, p.y, 0.042, 0.04, [0.81, 0.96, 1], 0.92, p.rot, 4)
          dot(p.x - 0.004, p.y - 0.007, 0.036, 0.035, [1, 0.99, 0.94], 0.96, p.rot, 4)
        }
      }
      if (!toy.material.custom && !toy.recipe && toy.item === 57) {
        const x = toy.wear.roll,
          y = toy.wear.rollY
        dot(x + 0.009, y + 0.014, 0.066, 0.057, [0.05, 0.14, 0.26], -0.29, 0, 24)
        dot(x, y, 0.059, 0.059, [0.105, 0.31, 0.8], 1, 0, 28)
        dot(x - 0.016, y - 0.017, 0.011, 0.008, [0.94, 0.99, 1], 0.94, -0.51, 12)
      }
      drawJets(toy, dot)
      const fog = [0.983, 0.988, 0.965]
      for (const m of toy.fizz.mist) {
        if (m.age <= 0) continue
        const q = m.age / m.life,
          r = m.r * (0.42 + 1.54 * q + 0.47 * m.z)
        const height = m.y - 0.35 * m.z
        const room = Math.max(
          0,
          Math.min(1, (0.475 - Math.abs(height)) * 9, (0.485 - Math.abs(m.x)) * 12),
        )
        const alpha = m.strength * Math.min(1, q * 8) * (1 - q) ** 1.56 * room
        if (alpha > 0.002)
          dot(m.x, height, r * 1.24, r * (0.63 + 0.4 * q), fog, -2 - alpha, m.q + 0.74 * q, 12)
        // Fine spray has a shorter arc than the expanding vapour cloud.
        const bead = room * Math.min(1, q * 13) * Math.max(0, 1 - 1.36 * q)
        if (bead > 0) {
          const x = m.x + Math.cos(m.q) * r * 0.47
          const y = m.y - 0.17 * m.z + 0.084 * q * q
          const d = (0.0034 + 0.0042 * Math.abs(Math.sin(m.q))) * Math.sqrt(bead)
          dot(x, y, d, d * 1.18, fog, -bead * 0.82, 0, 8)
          dot(x - 0.28 * r, y - 0.24 * r, d * 0.68, d * 0.67, fog, -bead * 0.67, 0, 7)
        }
      }
      for (const b of toy.fizz.drops) {
        if (b.age < 0 || !b.size) continue
        const f = b.popping / 0.14,
          r = b.size * (1 + f * 0.66)
        const k = Math.sin(b.age * 11 + b.phase) * 0.052
        dot(b.x, b.y, r * (1 + k), r * (1 - k), toy.col, b.popping ? 4 + f : 3, 0, b.large ? 32 : 16)
      }
      for (const f of e.flecks) {
        const q = f.age / f.life,
          r = f.r * (1 - q * q)
        const steam = f.shape === 'steam',
          flash = f.shape === 'flash'
        dot(
          f.x,
          f.y,
          steam ? f.r * (1 + q) : r,
          steam ? f.r * (1 + 2 * q) : r * (flash ? 2.6 : 0.82),
          palette[f.color],
          steam ? -0.22 * (1 - q) : flash ? q - 1 : 1 - q * q,
          f.a + q * 3,
          f.shape === 'chip' ? 4 : 10,
        )
      }
      for (const p of e.parts) {
        if (p.scale < 0.01) continue
        const raw = p.shape,
          k =
            p.color === 'black' && raw === 'paw'
              ? 'blackpaw'
              : raw === 'square' && p.color === 'milk'
                ? 'cheese'
                : shapeMap[raw] || raw
        const idx = pocketShapes.indexOf(k)
        const rise = p.z / 0.065,
          jolt = p.jolt ? Math.sin(p.jolt * 23) * p.jolt : 0
        const push = p.pressed * 0.86 + jolt
        const retreat = p.retreat ? p.retreat / 0.45 : 1
        const throb = 1 + 0.069 * Math.sin(13 * p.age) * Math.max(0, 1 - p.age / 2.1)
        const r = p.r * p.scale * throb * retreat
        const a =
          p.angle +
          (p.spin ? p.spin * 10.83 : 0) +
          (raw === 'fish' ? 0.146 * Math.sin(p.age * 19) * Math.max(0, 1 - p.age / 2) : 0)
        const x = p.x + (p.retreat ? Math.sign(p.x) * 0.19 * (1 - retreat) : 0),
          y = p.y
        if (p.root)
          for (let j = -1; j <= 1; j++)
            strand(p, p.root, 0.0057, 0.033 + 0.029 * j, raw === 'yarn' ? palette.pink : palette.butter)
        if (raw === 'gem' && !p.free && draws && e.parts[draws - 1]?.shape === 'gem')
          strand(p, e.parts[draws - 1], 0.005, 0.007, palette.honey)
        for (let j = 0; j < 4; j++)
          dot(
            x + 0.006,
            y + 0.012 + p.z * 0.51,
            r * (1.25 - j * 0.115),
            r * (1.08 - j * 0.115),
            [0.24, 0.09, 0.012],
            -(0.061 - 0.033 * rise),
            a,
            18,
          )
        if (idx >= 0 && models[k] && skins.pockets && draws < 8) {
          if (!pool[draws]) {
            const vec = () => ({ value: new Vector4() })
            const obj = object(
              geo,
              {
                viewport,
                ...wrap,
                artwork: { value: null },
                place: vec(),
                tile: vec(),
                motion: vec(),
                paws: vec(),
              },
              objectVS,
              objectFS,
              5.5,
              true,
            )
            scene.add(obj)
            pool.push(obj)
          }
          const obj = pool[draws++],
            u = obj.material.uniforms
          obj.geometry = models[k]
          u.artwork.value = skins.pockets
          u.tile.value.set((idx % 8) / 8, Math.floor(idx / 8) / 6, 0.125, 1 / 6)
          u.place.value.set(x, y, r * 2.28, a)
          u.motion.value.set(push, rise, p.z, 0)
          const pad = p.pads || 0
          u.paws.value.set(pad & 1, (pad >> 1) & 1, (pad >> 2) & 1, (pad >> 3) & 1)
          obj.visible = true
        } else {
          const soap = ['fizz', 'bubble', 'rainbow', 'bonus'].includes(raw)
          const [rx, ry] = raw === 'petal' ? [1.31, 0.68] : [1, 1]
          dot(
            x,
            y,
            r * rx * (1 + push * 0.19),
            r * ry * (1 - push * 0.43),
            palette[p.color] || palette.gold,
            soap ? 2 : 1,
            a,
            32,
          )
          if (raw === 'milkfoam')
            for (let i = 0; i < 12; i++)
              dot(
                x + 0.87 * r * Math.cos(2.4 * i),
                y + 0.88 * r * Math.sin(2.4 * i),
                0.022,
                0.019,
                palette.milk,
                0.93,
                0,
                12,
              )
          if (soap)
            for (let i = 0; i < 8; i++) {
              const q = 3.83 + i * 0.062
              dot(
                x + Math.cos(q) * r * 0.847,
                y + Math.sin(q) * r * 0.847,
                r * (0.057 - i * 0.003),
                r * 0.038,
                [1, 1, 1],
                -0.86,
                q + 1.57,
                9,
              )
            }
        }
      }
      if (count) {
        geo.setDrawRange(0, count)
        for (const a of [pos, face, tone]) {
          a.clearUpdateRanges()
          a.addUpdateRange(0, count * a.itemSize)
          a.needsUpdate = true
        }
        scatter.visible = true
      }
    }
    return {
      update,
      clear,
      load,
      dispose() {
        disposed = true
        for (const g of Object.values(models)) g.dispose()
      },
    }
  }

  return makePockets
}
