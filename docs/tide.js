import { pouchVS } from './pouchSpace.js'

// The free surface and foam share the same wave. Bag folds use the grip
// transform of the liner. An unwrapped drink spreads as a shallow pool.
export function makeTide(T, scene, viewport, wrap) {
  const state = new T.Vector4(),
    touch = new T.Vector4()
  const mat = new T.ShaderMaterial({
    uniforms: {
      viewport,
      ...wrap,
      state: { value: state },
      touch: { value: touch },
      syrup: { value: [1, 1, 1] },
    },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: T.DoubleSide,
    vertexShader:
      pouchVS +
      `
    uniform vec4 viewport;
    varying vec2 p;
    void main(){
      p=position.xy;
      gl_Position=vec4(viewport.xy+enclosed(p)*viewport.zw,-.5,1.);
    }`,
    fragmentShader: `
    uniform vec4 state,touch;
    uniform float wrapped;
    uniform vec3 syrup;
    varying vec2 p;
    void main(){
      float t=state.x, level=state.y;
      float w=state.z,tilt=state.w;
      vec2 delta=p-touch.xy;
      float r=length(delta);
      float push=w*exp(-r*r*30.);
      float ripple=.012*sin(p.x*18.+t*3.)+.007*cos(41.*p.x-t*5.)+
        w*.18*sin(p.x*20.+t*8.)+tilt*p.x;
      float salt=touch.w;
      float fold=.012*sin(17.*p.y+t)+.009*cos(27.*p.x-t*2.)+.007*sin(42.*p.y-12.*p.x);
      vec2 q=abs(p+vec2(fold,fold*.65))-vec2(.252,.246);
      float wall=length(max(q,vec2(0.)))+min(max(q.x,q.y),0.)-.111;
      float top=.377-level*(.656-.093*salt)+ripple*1.6+push*.34;
      float d=max(wall,top-p.y);
      if(wrapped<.5){
        vec2 a=(p-vec2(tilt*.23,.215-.128*level))*vec2(.9,1.31);
        d=length(a)-.355*level+.014*sin(atan(a.y,a.x+.0001)*7.+t*2.)+.6*ripple+push*.22;
      }
      if(d>.002)discard;
      float foam=1.-smoothstep(.001,.017+touch.z*.023,-d);
      float lift=exp(-28.*r*r)*w;
      vec3 c=mix(syrup,vec3(1.),.12+.22*foam+.10*lift);
      c+=vec3(.19*exp(-abs(d+.006)*210.)+.23*foam);
      float alpha=(.28+.29*level+.24*foam-.93*push)*smoothstep(.0,.065,level);
      gl_FragColor=vec4(c,alpha*(1.-smoothstep(-.004,.002,d)));
    }`,
  })
  mat.forceSinglePass = true
  const mesh = new T.Mesh(new T.PlaneGeometry(0.81, 0.81, 20, 20), mat)
  mesh.renderOrder = 2.4
  mesh.frustumCulled = mesh.visible = false
  scene.add(mesh)
  return {
    mesh,
    update(toy) {
      const w = toy.wear
      if ((toy.material.custom && toy.material.mode !== 7) || toy.recipe || !w.swell || w.swell < 0.005)
        return
      const age = toy.tear?.pool.age || 0
      mesh.visible = true
      state.set(w.foamTime, w.swell, w.wave, w.drift)
      const marble = toy.item === 57
      touch.set(
        marble ? w.roll : w.rippleX,
        marble ? w.rollY : w.rippleY,
        age ? Math.exp(-age * 2) : 0,
        marble ? 1 : 0,
      )
      mat.uniforms.syrup.value = toy.item === 20 ? [1, 0.43, 0.49] : toy.col
    },
  }
}
