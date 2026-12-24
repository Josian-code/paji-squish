// Only low, exposed particles block light on the tabletop. Empty areas
// between the fingers, and gaps between separate drops, stay clear.
export function makeContact(T, viewport, wrap) {
  const N = 128,
    span = 3.6,
    unit = N / span
  const bytes = new Uint8Array(N * N * 4)
  const shadow = new T.DataTexture(bytes, N, N, T.RGBAFormat, T.UnsignedByteType)
  shadow.minFilter = shadow.magFilter = T.LinearFilter
  const uniforms = {
    viewport,
    ...wrap,
    shadow: { value: shadow },
    zoom: { value: 0 },
    tone: { value: [1, 1, 1] },
  }
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
    uniform vec4 viewport;
    uniform float zoom;
    varying vec2 v;
    void main(){
      v=uv;
      vec2 p=vec2(position.x,.097-position.y)*zoom;
      gl_Position=vec4(viewport.xy+p*viewport.zw,.5,1.);
    }`,
    fragmentShader: `
    uniform sampler2D shadow;
    uniform vec3 tone;
    varying vec2 v;
    void main(){
      float occlusion=texture2D(shadow,v).r;
      vec3 warm=vec3(.24,.073,.012)+tone*vec3(.28,.146,.071);
      gl_FragColor=vec4(warm,.245*smoothstep(.007,.95,occlusion));
    }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(span, span), mat)
  mesh.renderOrder = 1.21
  mesh.frustumCulled = false
  mesh.visible = false
  const { min, max, ceil, floor } = Math
  let owner, revision
  function update(toy) {
    if (toy.bagged || toy.stage !== 2 || toy.crumb) return
    const body = toy.pulp
    mesh.visible = true
    uniforms.tone.value = toy.material.tone
    uniforms.zoom.value = body.size()
    if (owner === body && revision === body.version) return
    owner = body
    revision = body.version
    bytes.fill(0)
    for (const p of body.points) {
      if (p.z > 0.34 || p.ray || !p.loose) continue
      const s = p.drop
      const r = (s ? 0.136 + 0.134 * s : 0.237 + 0.16 * p.z) * unit
      const x = N * 0.5 - 0.5 + unit * (p.x + 0.027 + 0.102 * p.z - (s ? 0.026 * p.trailX : 0))
      const y =
        N * 0.5 - 0.5 + unit * (0.95385 * p.y - 0.025 - 0.063 * p.z - (s ? 0.026 * p.trailY : 0))
      const gain = (s ? 266 : 194) * (1 - p.z * 2.9)
      const hi = min(N - 1, floor(x + r)),
        last = min(N - 1, floor(y + r))
      const inv = 1 / (r * r)
      for (let j = max(0, ceil(y - r)); j <= last; j++) {
        const row = 1 - (j - y) * (j - y) * inv
        for (let i = max(0, ceil(x - r)); i <= hi; i++) {
          const w = row - (i - x) * (i - x) * inv
          if (w > 0) {
            const k = (i + j * N) * 4
            bytes[k] = min(255, bytes[k] + w * w * gain)
          }
        }
      }
    }
    shadow.needsUpdate = true
  }
  return { mesh, update, shadow }
}
