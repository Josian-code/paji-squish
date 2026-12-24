import { pouchVS } from './pouchSpace.js'
import { scale, ct, st } from './pulp.js'

// The detailed skin and filling share a single set of moving columns. Bind
// the Blender vertices in their original UV space, once per loaded mesh.
// Only displacements are interpolated. At rest the original silhouette,
// cutouts, relief and normals survive exactly, including narrow handles.
export function bindMold(rest, points) {
  const bins = Array.from({ length: 32 * 32 }, () => [])
  const bin = (q) => Math.floor(16 + q / 0.041)
  for (let i = 0; i < points.length; i++) {
    const p = points[i]
    if (p.cap) bins[bin(scale * p.u) + 32 * bin(-scale * p.v)].push(i)
  }
  const n = rest.length / 3,
    ids = new Uint16Array(n * 4),
    weights = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) {
    const x = rest[i * 3],
      y = rest[i * 3 + 1],
      bx = bin(x),
      by = bin(y),
      base = i * 4
    let total = 0
    const add = (j) => {
      const p = points[j],
        r = (x - p.u * scale) ** 2 + (y + p.v * scale) ** 2
      const w = 1 / (0.00066 + r) ** 2
      if (w <= weights[base + 3]) return
      let k = base + 3
      while (k > base && weights[k - 1] < w) {
        weights[k] = weights[k - 1]
        ids[k] = ids[k - 1]
        k--
      }
      ids[k] = j
      weights[k] = w
    }
    for (let yy = by - 2; yy <= by + 2; yy++)
      for (let xx = bx - 2; xx <= bx + 2; xx++) for (const j of bins[xx + 32 * yy]) add(j)
    if (!weights[base]) for (let j = 0; j < points.length; j++) if (points[j].cap) add(j)
    for (let k = base; k < base + 4; k++) total += weights[k]
    for (let k = base; k < base + 4; k++) weights[k] /= total
  }
  return { ids, weights }
}
export function moveMold(binding, points, delta) {
  const { ids, weights } = binding
  for (let i = 0, j = 0; i < ids.length; i += 4, j += 4) {
    let x = 0,
      y = 0,
      z = 0,
      hurt = 0
    for (let k = i; k < i + 4; k++) {
      const p = points[ids[k]],
        w = weights[k],
        m = w * (1 - p.damage * 0.87)
      x += (p.x - p.u) * m
      y += (p.y - p.v) * m
      z += (p.z - p.w) * m
      hurt += p.damage * w
    }
    delta[j] = x * scale
    delta[j + 1] = -(y * ct + z * st) * scale
    delta[j + 2] = z * scale
    delta[j + 3] = hurt
  }
}
export function makeMold(T, viewport, wrap) {
  const uniforms = {
    viewport,
    ...wrap,
    coat: { value: null },
    fracture: { value: null },
    finish: { value: 0 },
    dry: { value: 0 },
    depth: { value: 1 },
    shine: { value: 0 },
    pressAt: { value: [0, 0, 0, 0] },
  }
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: true,
    uniforms,
    vertexShader:
      pouchVS +
      `
    uniform vec4 viewport,pressAt;
    attribute vec4 drift;
    attribute vec3 coatShift;
    varying vec2 uv0;
    varying vec3 N,point;
    varying float hurt;
    void main(){
     uv0=position.xy+.5;
     N=normal;
     hurt=drift.w;
     float front=smoothstep(-.14,.075,position.z);
     vec3 p=position+drift.xyz*mix(.36,1.,front)+coatShift;
     // A deepening dimple with a raised pressure lip, in model space.
     // No global scaling or texture zoom. The lower surface stays planted.
     vec2 v=position.xy-pressAt.xy;
     float r=length(v);
     float load=pressAt.z;
     // The press starts at the contact, then travels into the shoulders.
     // Leave the bottom edge still. The pressure wave is biased toward the
     // taller side of the original mold instead of drawing a radial ring.
     float soft=pressAt.w;
     float squeeze=load*(.6+.4*load);
     float bulge=smoothstep(.17,1.,load);
     float late=smoothstep(.68,1.,load);
     float wave=bulge*(1.+late*.075*sin(43.*load));
     float d=r+.08*v.x-.05*v.y;
     float dent=1.-smoothstep(.004,.115+.058*load,d);
     float crown=(1.-smoothstep(.0,.15,abs(d-.124-.054*load)))*(.75+.25*front);
     float rise=crown*wave*(.84+.26*soft);
     float push=dent*squeeze*(.84+.22*soft);
     p.xy+=v*(.26*push+(.16+.066*late)*rise)*front;
     p.z+=(-.132*push+.078*rise)*front;
     p.y+=(.034*push-.026*rise)*front;
     N.xy+=v*(rise*2.55-push*6.14)*front;
     point=p;
     gl_Position=vec4(viewport.xy+enclosed(p.xy)*viewport.zw,-.56-.47*p.z,1.);
    }`,
    fragmentShader: `
    uniform sampler2D coat,fracture;
    uniform float finish,dry,depth,shine;
    varying vec2 uv0;
    varying vec3 N,point;
    varying float hurt;
    void main(){
      vec4 tex=texture2D(coat,uv0);
      if(tex.a<.06)discard;
      vec4 cut=texture2D(fracture,uv0);
      float tearEdge=.50+.069*sin(uv0.x*103.+uv0.y*88.)+.043*sin(uv0.x*166.-uv0.y*135.);
      // Filter the fracture coverage over a texel at stretched edges.
      float opened=cut.r;
      if(dry<.5 && hurt>.02){
        vec2 e=vec2(.82/384.,0.);
        float nearby=texture2D(fracture,uv0+e).r+texture2D(fracture,uv0-e).r+
                     texture2D(fracture,uv0+e.yx).r+texture2D(fracture,uv0-e.yx).r;
        opened=.40*opened+.15*nearby;
      }
      float chip=1.-smoothstep(.06,.94,opened);
      float aa=clamp(1.16*fwidth(hurt-tearEdge),.017,.16);
      if(dry<.5)chip*=1.-smoothstep(tearEdge-aa,tearEdge+aa,hurt);
      if(chip<.025)discard;
      vec3 n=normalize(N+vec3(0.,0.,.00001));
      n=normalize(vec3(n.xy,sqrt(n.z*n.z+.0025)));
      vec3 bent=cross(dFdx(point),dFdy(point));
      bent=normalize(bent*sign(bent.z)+vec3(0.,0.,.00000001));
      n=normalize(mix(n,bent,.34+min(.44,hurt)));
      n.y=-n.y;
      vec3 light=normalize(vec3(-.51,.63,1.));
      float diff=clamp(dot(n,light),-.5,1.);
      float rim=pow(1.-clamp(n.z,0.,1.),2.);
      vec3 c=tex.rgb/max(.06,tex.a);
      c*=.855+.178*diff+.043*smoothstep(-.02,.18,point.z);
      float key=pow(max(0.,dot(n,normalize(vec3(-.33,.39,1.)))),37.);
      float edge=pow(max(0.,dot(n,normalize(vec3(.68,.21,1.)))),52.);
      c+=vec3(1.,.97,.94)*(key*.40+edge*.36+rim*.18)*finish;
      c+=vec3(.035,.024,.011)*rim;
      float crack=clamp(cut.g*(1.4+.42*depth),0.,.9);
      c*=1.-crack*mix(.51,.64,dry);
      c+=vec3(1.,.91,.72)*cut.b*(.32+.2*depth);
      c*=1.-.22*hurt;
      c+=shine*vec3(.10,.073,.042)*hurt;
      gl_FragColor=vec4(c,chip*smoothstep(.06,.64,tex.a));
    }`,
  })
  material.extensions = { derivatives: true }
  material.forceSinglePass = true
  const mesh = new T.Mesh(new T.BufferGeometry(), material)
  mesh.renderOrder = 1.5
  mesh.frustumCulled = false
  mesh.visible = false
  let owner = null,
    rev = -1,
    model = null
  function update(t, m, art, cuts, finish) {
    mesh.visible = t.stage !== 2
    if (!mesh.visible) return
    mesh.geometry = m.geo
    const p = t.pulp
    if (!m.binding) {
      m.binding = bindMold(m.mesh.rest, p.points)
      m.geo.setAttribute(
        'drift',
        new T.BufferAttribute(new Float32Array(m.mesh.n * 4), 4).setUsage(T.DynamicDrawUsage),
      )
    }
    if (owner !== p || model !== m || rev !== p.version) {
      const attr = m.geo.attributes.drift
      moveMold(m.binding, p.points, attr.array)
      attr.needsUpdate = true
      owner = p
      rev = p.version
      model = m
    }
    uniforms.coat.value = art
    uniforms.fracture.value = cuts
    uniforms.dry.value = +t.crumb
    uniforms.depth.value = t.material.shellDepth
    const h = t.hand,
      at = uniforms.pressAt.value
    at[0] = h?.a.x || 0
    at[1] = h?.a.y || 0
    at[2] = h?.load || 0
    at[3] = t.material.soft
    uniforms.shine.value = at[2]
    uniforms.finish.value = finish * (t.crumb ? 0.55 : 1)
  }
  return { mesh, update }
}
