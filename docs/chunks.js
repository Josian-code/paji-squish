import { pouchVS } from './pouchSpace.js'
import { clamp } from './catalog.js'
export function bindChunks(THREE) {
  const { BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Mesh, ShaderMaterial } = THREE

  // One batch for loose solids. A piece has a contact shadow, torn wall and
  // creased upper surface. Its UV stays attached when pushed or turned over.
  const vs =
    pouchVS +
    `
uniform vec4 viewport;
attribute vec4 cut;
attribute vec4 pigment;
varying vec4 face;
varying vec4 dye;
void main(){
  face=cut;dye=pigment;
  gl_Position=vec4(viewport.xy+enclosed(position.xy)*viewport.zw,-.78,1.);
}`
  const fs = `
uniform sampler2D crust;
uniform vec3 finish;
varying vec4 face;
varying vec4 dye;
float grit(vec2 k){
  vec3 v=fract(k.xyx*.1031);
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
void main(){
 if(face.w<0.){gl_FragColor=vec4(.22,.09,.035,-face.w);return;}
 vec4 skin=texture2D(crust,face.xy+.5);
 vec3 col=mix(dye.rgb,skin.rgb/max(.001,skin.a),dye.w*skin.a);
 float chip=grit(floor(face.xy*224.));
 float dust=grit(floor(face.xy*455.));
 float grain=(chip-.5)*.18+(dust-.5)*.118;
 float pulp=sin(dot(face.xy,vec2(163.,87.))+4.9*chip+sin(251.*face.y));
 float streak=pow(max(0.,pulp),6.);
 float shine=finish.y*streak*smoothstep(.91,1.16,face.z)*(.13+.47*dust);
 col*=face.z + grain*finish.x + .055*pulp;
 col+=vec3(1.,.96,.85)*(shine+.044*chip+max(0.,face.z-1.06)*.37);
 gl_FragColor=vec4(col,face.w*finish.z);
}`
  const greens = [0.746, 0.897, 0.361]
  const dango = [
    [1, 0.58, 0.67],
    [1, 0.96, 0.85],
    [0.64, 0.84, 0.36],
  ]
  const biscuit = [
    [0.98, 0.75, 0.4],
    [1, 0.84, 0.54],
    [0.55, 0.25, 0.11],
  ]
  const filling = [1, 0.93, 0.76]
  function pieceColor(toy, p, i) {
    if (toy.recipe || !toy.material.naturalColor) return toy.col
    const pale = i % 5 === 0
    switch (toy.item) {
      case 1:
        return pale ? [1, 0.733, 0.232] : [1, 0.821, 0.568]
      case 2:
        return pale ? [0.34, 0.839, 0.891] : [0.926, 0.613, 0.278]
      case 7:
        return p.pigment > 0.7 ? [1, 0.95, 0.85] : [1, 0.778, 0.733]
      case 10:
        return pale ? [0.74, 0.279, 0.082] : [1, 0.786, 0.415]
      case 11:
        return p.pigment > 0.7 ? [0.98, 0.155, 0.294] : greens
      case 13:
        return pale ? [1, 0.798, 0.277] : [0.913, 0.477, 0.088]
      case 14:
        return [1, 0.759, 0.315]
      case 15:
        return pale ? [0.969, 0.625, 0.179] : [1, 0.751, 0.33]
      case 16:
        return [0.994, 0.197, 0.258]
      case 22:
        return i % 8 === 0 ? [0.998, 0.857, 0.698] : [0.401, 0.168, 0.084]
      case 23:
        return pale ? [1, 0.71, 0.799] : [0.96, 0.209, 0.418]
      case 24:
        return i % 4 === 0 ? [0.997, 0.447, 0.049] : [1, 0.956, 0.843]
      case 54:
        return pale ? [0.96, 1, 0.83] : [0.48, 0.94, 0.97]
      case 60:
        return pale ? [1, 0.91, 0.35] : [1, 0.4, 0.62]
      case 50:
        return biscuit[i % 3]
      case 52:
      case 55:
        return dango[i % 3]
      case 25:
        return [1, 0.947, 0.859]
      default:
        return toy.col
    }
  }
  function makeChunks(viewport) {
    const geometry = new BufferGeometry()
    // 82 rice grains x 9 edges x 4 triangles x 3 vertices + seeds.
    const attr = (n) => new BufferAttribute(new Float32Array(11000 * n), n).setUsage(DynamicDrawUsage)
    const pos = attr(3),
      uv = attr(4),
      dye = attr(4)
    geometry.setAttribute('position', pos)
    geometry.setAttribute('cut', uv)
    geometry.setAttribute('pigment', dye)
    const uniforms = { viewport, crust: { value: null }, finish: { value: null } }
    const mat = new ShaderMaterial({
      uniforms,
      vertexShader: vs,
      fragmentShader: fs,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: DoubleSide,
    })
    mat.forceSinglePass = true
    const mesh = new Mesh(geometry, mat)
    mesh.frustumCulled = false
    mesh.matrixAutoUpdate = false
    mesh.renderOrder = 2.25
    function update(toy, skin) {
      const pool = toy.tear.pool
      const { kind, dry } = toy.material
      if (kind === 'drink') return
      const rice = kind === 'rice',
        mochi = kind === 'mochi',
        wafer = kind === 'wafer',
        square = wafer || kind === 'square' || kind === 'curd',
        ice = kind === 'ice',
        foam = kind === 'foam',
        curl = kind === 'curl'
      uniforms.crust.value = skin
      uniforms.finish.value = mochi
        ? [0.09, 0.37, 0.99]
        : dry
          ? [0.96, 0.03, 0.992]
          : ice
            ? [0.56, 0.71, 0.89]
            : foam
              ? [0.15, 0.44, 0.8]
              : kind === 'pulp'
                ? [0.57, 0.5, 0.78]
                : [0.43, 0.15, 0.96]
      let k = 0
      const crushed = ['pulp', 'fleshy', 'ice', 'cream', 'cheese'].includes(kind)
      const grow = 0.28 + 0.72 * clamp(pool.age * 6)
      function draw(p, i, seed = false) {
        if (p.lag > pool.age) return
        const a = p.rot,
          ca = Math.cos(a),
          sa = Math.sin(a)
        const small = rice || seed || foam
        const size = crushed
          ? (0.21 + 0.62 * ((p.seed * 4.47 + i * 0.42) % 1) ** 2) * (ice ? 1.33 : 1)
          : 1
        const radius = grow * (seed ? 0.016 : p.r * size)
        const skew = crushed && !seed ? 0.52 + 0.63 * (0.5 + 0.5 * Math.sin(i * 86.06)) : 1
        const rx = radius * (wafer ? 1.67 : seed ? 1.19 : rice ? 0.94 : curl ? 1.29 : 1)
        const ry =
          radius *
          skew *
          (wafer ? 0.53 : small ? (foam ? 0.84 : 0.48) : curl ? 0.39 : ice ? 0.63 : 0.82)
        const n = mochi ? 14 : small ? 9 : square ? 4 : curl ? 8 : ice ? 3 + (i % 3) : 8 + (i % 5)
        const light = seed ? [0.17, 0.075, 0.047] : pieceColor(toy, p, i)
        const texture =
          mochi || small || toy.recipe
            ? 0
            : wafer
              ? 0.14
              : toy.item === 55
                ? 0.22
                : dry
                  ? i % 5 === 0
                    ? 0.1
                    : 0.68
                  : toy.item === 7 || toy.item === 11
                    ? 0.055
                    : ice
                      ? 0.31
                      : 0.18
        const depth = seed
          ? 0.0018
          : radius *
            (wafer ? 0.54 : square ? 0.33 : ice ? 0.19 : 0.155) *
            (p.depth ? 0.64 + 1.57 * p.depth : 1)
        const lift =
          Math.sin(Math.PI * clamp(pool.age / (0.19 + p.seed * 0.198))) * (0.013 + 0.049 * p.seed)
        const x = p.x,
          y = p.y - lift
        function emit(j, layer, cream = false) {
          const b = j < 0 ? 0 : (j / n) * Math.PI * 2 + (square ? 0.785 : 0)
          const fac =
            j < 0
              ? 0
              : mochi
                ? 0.99 + 0.037 * Math.sin(3 * b + i)
                : small
                  ? 1
                  : square
                    ? 1.12 + 0.12 * Math.sin(7 * j + a)
                    : 0.896 + 0.28 * Math.sin(j * 52 + i * 13) + 0.21 * Math.cos(j * 7 + i * 29)
          const u = j < 0 ? -0.18 * rx : Math.cos(b) * fac * rx
          const v =
            (j < 0 ? -0.16 * ry : Math.sin(b) * fac * ry) +
            (curl ? 0.63 * ry * Math.sin((4 * u) / rx) : 0)
          const shadow = layer === -2
          const dx = ca * u - sa * v,
            dy = sa * u + ca * v
          const z = layer < 0 ? depth * Math.min(1, -layer) : 0
          const shade =
            layer < 0 && !shadow
              ? (cream ? 0.95 : 0.61) + 0.08 * Math.cos(b + a)
              : j < 0
                ? 1.002 + 0.088 * p.seed
                : 0.907 -
                  0.116 * Math.cos(b + a - 0.93) +
                  (small || mochi ? 0 : 0.109 * Math.sin(2 * b + i * 7)) +
                  (ice ? 0.097 * Math.sin(13 * b + a) : 0)
          pos.setXYZ(k, x + dx + (shadow ? 0.004 : 0), y + dy + z + (shadow ? 0.005 + lift : 0), 0)
          uv.setXYZW(k, p.u + u, p.v + v, shade, shadow ? -0.089 + lift * 0.82 : 1)
          const color = cream ? filling : light
          dye.setXYZW(k++, color[0], color[1], color[2], cream ? 0 : texture)
        }
        for (let j = 0; j < n; j++) {
          emit(-1, -2)
          emit(j, -2)
          emit((j + 1) % n, -2)
        }
        for (let j = 0; j < n; j++) {
          const b = (j + 1) % n
          const layers = wafer ? 3 : 1
          for (let q = 0; q < layers; q++) {
            const split = p.seam || 0.36
            const upper = layers === 1 || !q ? 0 : q === 1 ? -split * 0.76 : -split * 1.28,
              lower = layers === 1 || q === 2 ? -1 : q === 0 ? -split * 0.76 : -split * 1.28,
              cream = q === 1
            emit(j, upper, cream)
            emit(b, upper, cream)
            emit(j, lower, cream)
            emit(j, lower, cream)
            emit(b, lower, cream)
            emit(b, upper, cream)
          }
        }
        for (let j = 0; j < n; j++) {
          emit(-1, 1)
          emit(j, 1)
          emit((j + 1) % n, 1)
        }
      }
      pool.mass.forEach((p, i) => draw(p, i))
      if (!toy.recipe && [16, 17].includes(toy.item))
        pool.mass.forEach((p, i) => {
          if (i % 6 === 2) draw(p, i, true)
        })
      for (const a of [pos, uv, dye]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, k * a.itemSize)
        a.needsUpdate = true
      }
      geometry.setDrawRange(0, k)
      mesh.visible = k > 0
    }
    return { mesh, update }
  }

  return makeChunks
}
