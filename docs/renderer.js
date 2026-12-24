import { webImages } from './platform.js'
import { makeContact } from './contact.js'
import { makeMold } from './moldSurface.js'
import { makeSurface } from './volumeSurface.js'
import { makeTide } from './tide.js'
import { makeShellMap } from './shellDepth.js'
import {
  WebGLRenderer,
  WebGLRenderTarget,
  Scene,
  OrthographicCamera,
  CanvasTexture,
  Texture,
  LinearFilter,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  DoubleSide,
  Vector4,
  BufferGeometry,
  BufferAttribute,
  DynamicDrawUsage,
  DataTexture,
  RGBAFormat,
  UnsignedByteType,
} from 'three'
const THREE = {
  WebGLRenderer,
  WebGLRenderTarget,
  Scene,
  OrthographicCamera,
  CanvasTexture,
  Texture,
  LinearFilter,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  DoubleSide,
  Vector4,
  BufferGeometry,
  BufferAttribute,
  DynamicDrawUsage,
  DataTexture,
  RGBAFormat,
  UnsignedByteType,
}
import { toys, firstItem } from './catalog.js'
import { season } from './season.js'
import { characters } from './characters.js'
import { bindPockets } from './pockets.js'
import { bindChunks } from './chunks.js'
import { bindFragments } from './fragments.js'
import { splitGap } from './filling.js'
import { bindFilm } from './film.js'
import { gelVS, gelFS } from './materials.js'
import { drawDust } from './syrup.js'
import { bindToppings } from './toppings.js'
import { decodeMesh } from './lattice.js'
export function createRenderer(canvas) {
  const makePockets = bindPockets(THREE)
  const makeChunks = bindChunks(THREE)
  const makeFragments = bindFragments(THREE)
  const pouch = bindFilm(THREE)
  const makeToppings = bindToppings(THREE)

  // Finish of the molded shell in catalog order. Rough skins scatter the softbox.
  const surfaceGloss = [
    0.28,
    0.095,
    0.33,
    0.215,
    0.135,
    0.16,
    0.185,
    0.14,
    0.32,
    0.074,
    0.38,
    0.36,
    0.37,
    0.11,
    0.125,
    0.22,
    0.22,
    0.215,
    0.39,
    0.275,
    0.43,
    0.135,
    0.194,
    0.193,
    0.13,
    0.377,
    0.155,
    ...characters.map((c) => c.gloss),
    ...season.map((c) => c.gloss),
  ]
  function offscreen(w, h) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c
  }
  function filtered(texture, flip = false, weightByAlpha = !flip) {
    // Filter coverage-weighted colors. Undo this in the surface shader only after sampling.
    texture.premultiplyAlpha = weightByAlpha
    texture.generateMipmaps = false
    texture.minFilter = LinearFilter
    texture.magFilter = LinearFilter
    texture.flipY = flip
    texture.needsUpdate = true
    return texture
  }
  // Canvas art and the custom model shaders already output display RGB.
  // Pass those values through unchanged both on screen and in the slide buffers.
  function paperMaterial(source) {
    return new ShaderMaterial({
      uniforms: { source: { value: source } },
      depthTest: false,
      depthWrite: false,
      vertexShader:
        'varying vec2 coords; void main(){coords=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:
        'varying vec2 coords; uniform sampler2D source; void main(){gl_FragColor=texture2D(source,coords);}',
    })
  }

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false })
  const scene = new Scene(),
    camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
  camera.position.z = 2
  const underlay = offscreen(780, 1680)
  const context2d = underlay.getContext('2d')
  const uiTexture = filtered(new CanvasTexture(underlay), true)

  const shell = makeShellMap(THREE)
  const back = new Mesh(new PlaneGeometry(2, 2), paperMaterial(uiTexture))
  back.renderOrder = -1
  back.updateMatrix()
  back.matrixAutoUpdate = false
  scene.add(back)
  const viewport = { value: new Vector4(0, 0, 1, -1) }
  const models = {},
    skins = {},
    images = {}
  const newGeom = () => new BufferGeometry()
  function createObj(geometry, vertexShader, fragmentShader, values, order) {
    const uniforms = { viewport }
    for (const key in values) uniforms[key] = { value: values[key] }
    const mat = new ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: DoubleSide })
    const mesh = new Mesh(geometry, mat)
    mesh.renderOrder = order
    mesh.matrixAutoUpdate = false
    mesh.frustumCulled = false
    scene.add(mesh)
    return mesh
  }
  const fragments = makeFragments(viewport)
  scene.add(fragments.mesh)
  const chunks = makeChunks(viewport)
  scene.add(chunks.mesh)
  const bag = pouch(viewport)
  scene.add(bag.liner, bag.mesh)
  const bits = makeToppings(viewport)
  scene.add(bits.mesh)
  function stream(max, order) {
    const geo = newGeom()
    const a = new BufferAttribute(new Float32Array(max * 3), 3).setUsage(DynamicDrawUsage)
    const b = new BufferAttribute(new Float32Array(max * 3), 3).setUsage(DynamicDrawUsage)
    geo.setAttribute('position', a)
    geo.setAttribute('surface', b)
    const mesh = createObj(geo, gelVS, gelFS, { jamColor: null }, order)
    mesh.material.transparent = true
    mesh.material.forceSinglePass = true
    return {
      mesh,
      submit(vertices, normals, tint) {
        a.array.set(vertices)
        b.array.set(normals)
        for (const attr of [a, b]) {
          attr.clearUpdateRanges()
          attr.addUpdateRange(0, vertices.length)
          attr.needsUpdate = true
        }
        geo.setDrawRange(0, vertices.length / 3)
        mesh.visible = true
        mesh.material.uniforms.jamColor.value = tint
      },
    }
  }
  const dust = stream(1450, 3)
  const wrapUniforms = { wrapped: { value: 0 }, gripA: { value: null }, gripB: { value: null } }
  for (const obj of [chunks.mesh, dust.mesh, fragments.mesh, bits.mesh, bag.mesh, bag.liner])
    Object.assign(obj.material.uniforms, wrapUniforms)
  const mold = makeMold(THREE, viewport, wrapUniforms)
  scene.add(mold.mesh)
  const tableContact = makeContact(THREE, viewport, wrapUniforms)
  scene.add(tableContact.mesh)
  const volume = makeSurface(THREE, viewport, wrapUniforms)
  scene.add(volume.mesh)
  const tide = makeTide(THREE, scene, viewport, wrapUniforms)
  const pockets = makePockets(viewport, scene, wrapUniforms)
  const addAttr = (array, dynamic = false) => {
    const attr = new BufferAttribute(array, 3)
    if (dynamic) attr.setUsage(DynamicDrawUsage)
    return attr
  }
  let disposed = false
  async function model(key, root = '') {
    if (models[key]) return
    const response = await fetch(root + 'assets/models/' + key + '.bin')
    if (!response.ok) throw Error('模型 ' + key)
    const mesh = decodeMesh(await response.arrayBuffer())
    const geo = newGeom()
    geo.setAttribute('position', addAttr(mesh.rest))
    geo.setAttribute('shift', addAttr(mesh.dyn, true))
    geo.setAttribute('lean', addAttr(mesh.tilt, true))
    geo.setIndex(new BufferAttribute(mesh.idx, 1))
    geo.computeVertexNormals()
    models[key] = { geo, mesh }
  }
  function image(key, texture = true, root = '') {
    if (images[key]) return Promise.resolve()
    return new Promise((resolve, reject) => {
      const im = new Image()
      im.onload = () => {
        if (disposed) {
          resolve()
          return
        }
        images[key] = im
        if (texture) skins[key] = filtered(new Texture(im), false, key !== 'film')
        resolve()
      }
      const png =
        key === 'catalog' ? 'detail/assets/catalog.png' : root + 'assets/skins/' + key + '.png'
      let compact = webImages?.has(key)
      im.onerror = () => {
        if (!compact || disposed) return reject(Error('贴图 ' + key))
        compact = false
        im.src = png
      }
      im.src = compact ? 'web/' + key + '.webp' : png
    })
  }
  function loadKeepsakes() {
    return Promise.all([image('pockets'), pockets.load()])
  }
  async function load() {
    // The browser can start playing while the optional prize models are in flight.
    const jobs = [
      loadToy(toys[firstItem].id, ''),
      image('table', false),
      image('garnishes'),
      image('trinkets'),
      image('film'),
      image('liner'),
    ]
    if (!webImages) jobs.push(loadKeepsakes())
    await Promise.all(jobs)
  }
  function loadToy(n, root) {
    const jobs = []
    for (const i of [0, 2]) jobs.push(model(n + i, root), image(n + i, true, root))
    return Promise.all(jobs)
  }

  function release(n) {
    for (const key of [n + '0', n + '2']) {
      models[key]?.geo.dispose()
      skins[key]?.dispose()
      delete images[key]
      delete models[key]
      delete skins[key]
    }
  }
  // Capture both live 3D scenes only once per drag. The two quads then move
  // together without rebuilding the meshes or uploading a UI canvas per frame.
  let cards, captured
  function clearSlide() {
    captured = null
  }
  function slide(outgoing, incoming, offset, draw, ui, t, w, h) {
    if (!cards) {
      const layer = new Scene()
      const pages = [0, 1].map(() => {
        const target = new WebGLRenderTarget(1, 1)
        const mesh = new Mesh(new PlaneGeometry(2, 2), paperMaterial(target.texture))
        layer.add(mesh)
        return { target, mesh }
      })
      cards = { layer, pages }
    }
    const { layer, pages } = cards
    if (!captured || captured[0] !== outgoing || captured[1] !== incoming) {
      captured = [outgoing, incoming]
      try {
        for (const i of [1, 0]) {
          const target = pages[i].target
          target.setSize(canvas.width, canvas.height)
          renderer.setRenderTarget(target)
          const toy = captured[i]
          draw(toy)
          uiTexture.needsUpdate = true
          paint(toy, ui.loc, t, w, h)
        }
      } finally {
        renderer.setRenderTarget(null)
      }
    }
    pages[0].mesh.position.y = -2 * offset
    pages[1].mesh.position.y = 2 * (Math.sign(offset) - offset)
    renderer.render(layer, camera)
  }
  function resize(w, h) {
    // Resolve small screens at native 2x. Bound fill rate and both slide
    // textures on taller devices without changing logical touch coordinates.
    const budget = Math.sqrt(1330000 / Math.max(1, w * h))
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2, Math.max(1, budget)))
    renderer.setSize(w, h, false)
    renderer.setClearColor(0xfcedd6)
    renderer.clear()
  }
  function paint(toy, loc, t, w, h) {
    for (const o of [dust.mesh, bits.mesh]) o.visible = false
    pockets.clear()
    tide.mesh.visible = false
    tableContact.mesh.visible = volume.mesh.visible = mold.mesh.visible = false
    fragments.mesh.visible = false
    chunks.mesh.visible = false
    bag.liner.visible = bag.mesh.visible = false
    if (toy && loc) {
      const { stage, tear, wear, recipe, item, col } = toy,
        final = stage === 2
      // For off-centre bites the original shape carries the actual local fracture.
      const suffix = toy.character
          ? toy.reacting || final
            ? 2
            : 0
          : final && (toy.fruit || Math.hypot(...tear.mid) < 0.135)
            ? 2
            : 0,
        model = models[toy.base + suffix]
      const baseMap = skins[toy.skin + suffix]
      viewport.value.set(
        (2 * loc.x) / w - 1,
        1 - (2 * loc.y) / h,
        (loc.size * 2) / w,
        (-loc.size * 2) / h,
      )
      if (!final) shell.update(toy, model, t)
      if (toy.bagged) toy.deform(model.mesh)
      const elapsed = tear ? Math.max(0, t - tear.t) / 1000 : 10
      const split = !!tear?.split && (!toy.character || item === 27),
        dir = tear?.dir || [1, 0],
        mid = tear?.mid || [0, 0]
      const impulse = final ? 1.56 * Math.exp(-elapsed * 6.7) * Math.sin(elapsed * 23) : 0
      const gap = split ? splitGap(tear, elapsed, impulse) : 0
      wrapUniforms.wrapped.value = toy.bagged ? 1 : 0
      wrapUniforms.gripA.value = toy.film.grips[0]
      wrapUniforms.gripB.value = toy.film.grips[1]
      if (skins.film && skins.liner) bag.update(toy, skins.film, model.mesh, gap, impulse, skins.liner)
      // Keep the original Blender mesh until its last section is removed.
      // Only the material surfacing through the broken skin needs meshing.
      if (!final) mold.update(toy, model, baseMap, shell.texture, surfaceGloss[item])
      if (final && toy.crumb) chunks.update(toy, skins[toy.skin + '0'])
      if (!toy.crumb && (final || wear.chips.length || wear.breach || wear.miles || toy.hand?.cutPulp))
        volume.update(toy, uiTexture, baseMap, shell.texture)
      if (final) tableContact.update(toy)
      fragments.update(toy, skins[toy.skin + '0'], t)
      if (wear.dust.length) drawDust(t, toy, dust.submit)
      if (!toy.material.candies || skins.trinkets)
        bits.update(toy, t, toy.material.candies ? skins.trinkets : skins.garnishes)
      if (toy.bagged && toy.material.mode === 7) tide.update(toy)
      pockets.update(toy, skins, models)
    }
    renderer.render(scene, camera)
  }

  // A row texture is touched only when that row enters the viewport.
  // Clipping the visible fraction in UV space also clips partial cards.
  const rowPool = []
  function hideRows() {
    for (const row of rowPool) if (row) row.mesh.visible = false
  }
  function getRow(index) {
    if (rowPool[index]) return rowPool[index]
    const rowSurface = offscreen(640, 416)
    const ctx = rowSurface.getContext('2d')
    const source = filtered(new CanvasTexture(rowSurface), true)
    const uvRange = new Vector4(0, 1, 0, 1)
    const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: { source: { value: source }, uvRange: { value: uvRange } },
      vertexShader: `uniform vec4 uvRange;
        varying vec2 coords;
        void main(){
          coords=vec2(uv.x,1.-mix(uvRange.y,uvRange.x,uv.y));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `uniform sampler2D source;
        varying vec2 coords;
        void main(){gl_FragColor=texture2D(source,coords);}`,
    })
    const mesh = new Mesh(new PlaneGeometry(2, 2), mat)
    mesh.renderOrder = 5
    scene.add(mesh)
    return (rowPool[index] = {
      ctx,
      mesh,
      source,
      place(x, y, w, h, from, to, updated) {
        if (updated) source.needsUpdate = true
        mesh.position.set(2 * x + w - 1, 1 - 2 * y - h, 0)
        mesh.scale.set(w, h, 1)
        uvRange.set(from / rowSurface.height, to / rowSurface.height, 0, 1)
        mesh.visible = true
      },
    })
  }
  function dispose() {
    disposed = true
    for (const row of rowPool) row?.source.dispose()

    for (const page of cards?.pages || []) {
      page.target.dispose()
      page.mesh.geometry.dispose()
      page.mesh.material.dispose()
    }
    for (const m of Object.values(models)) m.geo.dispose()
    for (const s of Object.values(skins)) s.dispose()
    scene.traverse((o) => {
      o.material?.dispose()
      o.geometry?.dispose()
    })
    tableContact.shadow.dispose()
    volume.mesh.material.uniforms.frostMap.value.dispose()
    volume.mesh.material.uniforms.dyeMap.value?.dispose()
    pockets.dispose()
    shell.dispose()
    uiTexture.dispose()
    renderer.dispose()
  }
  return {
    getRow,
    hideRows,
    paper: underlay,
    makeListSurface() {
      const surface = offscreen(640, 1344)
      return { surface, context: surface.getContext('2d') }
    },
    context2d,
    images,
    load,
    loadKeepsakes: webImages ? loadKeepsakes : null,
    first: () => image('first', false),
    loadToy,
    release,
    slide,
    clearSlide,
    atlas: () => image('catalog', false),
    resize,
    paint,
    dispose,
    upload() {
      uiTexture.needsUpdate = true
    },
  }
}
