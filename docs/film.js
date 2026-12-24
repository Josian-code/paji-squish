import { pouchVS } from './pouchSpace.js'
import { makeDrape, divisions } from './drape.js'
export function bindFilm(THREE) {
  const {
    PlaneGeometry,
    ShaderMaterial,
    DoubleSide,
    Mesh,
    Vector4,
    BufferAttribute,
    DynamicDrawUsage,
  } = THREE

  function pouch(viewport) {
    const vs =
      pouchVS +
      `
 uniform vec4 viewport;
 uniform vec4 a, b, drag;
 attribute vec3 drape;
 varying vec2 tex;
 varying vec3 slope;
 varying vec2 shift;
 vec4 press(vec2 v, float force, vec2 motion){
   float d=dot(v,v);
   float spread=exp(-d*17.)*force;
   float contact=exp(-d*102.)*force;
   return vec4((motion*.24+v*.084)*spread+v*.24*contact,-v*contact*7.4);
 }
 void main(){
   tex=position.xy+.5;
   vec4 load=press(position.xy-a.xy,a.w,drag.xy)+press(position.xy-b.xy,b.w,drag.zw);
   float pin=1.-smoothstep(.285,.387,max(abs(position.x),abs(position.y)));
   vec2 bent=bend(position.xy);
   shift=pin*load.xy+bent-position.xy;
   vec2 creases=vec2(0.);
   for(int i=0;i<2;i++){
     vec4 g=i==0?gripA:gripB;
     vec2 d=position.xy-g.xy;
     vec2 axis=g.zw/max(.0001,length(g.zw));
     vec2 across=vec2(-axis.y,axis.x);
     float stripe=sin(114.*(dot(d,across)+.13*sin(13.*dot(d,axis))*length(d)));
     creases+=across*stripe*min(.28,length(g.zw)*8.)*exp(-29.*dot(d,d));
   }
   slope=vec3(drape.xy*.45+load.zw+creases,drape.z);
   gl_Position=vec4(viewport.xy+(position.xy+shift)*viewport.zw,-.97,1.);
 }`
    const fs = `
 precision highp float;
 uniform sampler2D cover;
 varying vec2 tex;
 varying vec3 slope;
 varying vec2 shift;
 float box(vec2 v, vec2 radius) {
   vec2 d=abs(v)/radius;
   return 1.-smoothstep(.60,1.31,max(d.x,d.y));
 }
 void main(){
   vec4 film=texture2D(cover,tex);
   if(film.a<.03) discard;
   vec2 fold=(film.rg-.5)*1.79;
   vec2 slope2=slope.xy+fold*(1.-.29*smoothstep(.02,.15,slope.z));
   vec3 n=normalize(vec3(slope2,1.));
   vec2 m=vec2(.862*n.x+.507*n.y,.862*n.y-.507*n.x);
   m+=.083*(tex-.5)+shift*.75;
   // Broad window, narrow softbox and its dark return, broken by wrinkles.
   float window=box(m-vec2(-.318,-.038),vec2(.056,.237));
   float edge=box(m-vec2(-.243,-.038),vec2(.012,.237));
   float strip=box(m-vec2(.17,-.271),vec2(.286,.028));
   float fill=box(m-vec2(.321,.105),vec2(.034,.273));
   float dark=box(m-vec2(.243,.112),vec2(.057,.266));
   float ridge=smoothstep(.11,.58,length(fold));
   float ambient=.023+.071*smoothstep(.16,.38,length(m));
   float glint=box(m-vec2(-.134,-.046),vec2(.009,.109));
   float light=ambient+window*.44+edge*.33+strip*.39+fill*.35+glint*.117+ridge*.135+film.b*.74;
   float shade=.135*dark+ridge*.064+.065*smoothstep(.13,.35,m.y);
   vec3 tone=(vec3(.988,.998,1.)*light+vec3(.19,.125,.096)*shade)/(light+shade);
   gl_FragColor=vec4(tone,film.a*min(.89,light+shade));
 }`
    const a = new Vector4(),
      b = new Vector4(),
      drag = new Vector4()
    const material = new ShaderMaterial({
      uniforms: {
        viewport,
        a: { value: a },
        b: { value: b },
        drag: { value: drag },
        cover: { value: null },
      },
      vertexShader: vs,
      fragmentShader: fs,
      transparent: true,
      side: DoubleSide,
      depthTest: false,
      depthWrite: false,
    })
    material.forceSinglePass = true
    const drape = makeDrape()
    const field = new BufferAttribute(drape.field, 3).setUsage(DynamicDrawUsage)
    const plane = new PlaneGeometry(1, 1, divisions, divisions)
    // Three's first row has positive Y. The toy coordinates increase downwards.
    const pos = plane.getAttribute('position')
    for (let i = 0; i < pos.count; i++) pos.setY(i, -pos.getY(i))
    plane.setAttribute('drape', field)
    const mesh = new Mesh(plane, material)
    mesh.renderOrder = 9
    mesh.frustumCulled = false
    mesh.visible = false
    const lining = new ShaderMaterial({
      vertexShader:
        pouchVS +
        `uniform vec4 viewport;
      varying vec2 tex;
      void main(){tex=position.xy+.5;gl_Position=vec4(viewport.xy+bend(position.xy)*viewport.zw,.9,1.);}`,
      fragmentShader: `uniform sampler2D backing; varying vec2 tex;
      void main(){
        vec4 c=texture2D(backing,tex);
        gl_FragColor=vec4(c.rgb/max(c.a,.001),c.a);
      }`,
      uniforms: {
        viewport,
        backing: { value: null },
      },
      transparent: true,
      side: DoubleSide,
      depthTest: false,
      depthWrite: false,
    })
    lining.forceSinglePass = true
    const liner = new Mesh(plane, lining)
    liner.frustumCulled = false
    liner.visible = false
    liner.renderOrder = 0.2
    function update(t, map, body, gap, impulse, backing) {
      liner.visible = mesh.visible = !!t.bagged
      if (!mesh.visible) return
      lining.uniforms.backing.value = backing
      drape.follow(body, t.tear, gap, impulse)
      field.needsUpdate = true
      material.uniforms.cover.value = map
      const h = t.hand
      function set(v, touch, offset) {
        const dx = touch ? touch.x - touch.ox : 0
        const dy = touch ? touch.y - touch.oy : 0
        const scale = Math.min(1, 0.17 / (Math.hypot(dx, dy) || 1))
        drag.setComponent(offset, dx * scale)
        drag.setComponent(offset + 1, dy * scale)
        v.set(
          touch?.x || 0,
          touch?.y || 0,
          0,
          touch ? 0.55 + 0.45 * Math.min(1, h.load || h.ratio || 0) : 0,
        )
      }
      set(a, h?.a, 0)
      set(b, h?.b, 2)
    }
    return { mesh, liner, update }
  }

  return pouch
}
