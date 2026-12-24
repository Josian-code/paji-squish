import { makeBeads } from './beads.js'
import { iceRelief } from './iceRelief.js'
import { finishMesh } from './polish.js'
import { pouchVS } from './pouchSpace.js'
import { jellyColors } from './feel.js'
import { scale, ct, st, offset } from './pulp.js'
import { clamp } from './catalog.js'

// Port of the citrus playtest's volume reconstruction and lighting.
// Keep one reusable field for the active toy. Coordinates are in fruit radii.
export function makeSurface(T, viewport, wrap) {
  const {
    BufferGeometry,
    BufferAttribute,
    DynamicDrawUsage,
    ShaderMaterial,
    DoubleSide,
    Vector4,
    Mesh,
  } = T
  const { min, max, floor, ceil, sqrt } = Math
  let solids = 0,
    milk = false,
    cohesion = 0,
    P = [],
    plume = [],
    vertexCount = 0,
    triCount = 0,
    flavor = 0,
    water = 0,
    slush = 0
  // Surface nets over a compact density kernel. Position, rest-space texture
  // coordinates and damage are reconstructed together on the moving boundary.
  // Each occupied cube contributes one vertex. No fixed circular base is drawn.
  const stride = 72,
    plane = stride * stride,
    totalGrid = plane * 34,
    unit = 0.075,
    off = 36
  const field = () => new Float32Array(totalGrid)
  const vol = field(),
    U = field(),
    V = field(),
    D = field(),
    dye = field(),
    indices = new Int32Array(totalGrid)
  const MAXV = 42000
  const pathLength = new Float32Array(plane),
    optics = new Float32Array(MAXV * 2)
  const grainField = field(),
    frost = iceRelief(T)

  const geometry = new BufferGeometry(),
    vertexData = new Float32Array(MAXV * 3),
    normData = new Float32Array(MAXV * 3),
    uvw = new Float32Array(MAXV * 2),
    bruise = new Float32Array(MAXV * 2),
    faces = new Uint16Array(MAXV * 7)
  function attr(g, name, arr, n) {
    let a = new BufferAttribute(arr, n)
    a.setUsage(DynamicDrawUsage)
    g.setAttribute(name, a)
  }
  attr(geometry, 'optics', optics, 2)
  attr(geometry, 'position', vertexData, 3)
  attr(geometry, 'normal', normData, 3)
  attr(geometry, 'base', uvw, 2)
  attr(geometry, 'injury', bruise, 2)
  geometry.setIndex(new BufferAttribute(faces, 1).setUsage(DynamicDrawUsage))
  const juice = new ShaderMaterial({
    transparent: true,
    side: DoubleSide,
    uniforms: {
      viewport,
      ...wrap,
      frostMap: { value: frost.texture },
      dyeMap: { value: null },
      dyeScale: { value: 0 },
      underlay: { value: null },
      water: { value: 0 },
      coat: { value: null },
      cut: { value: null },
      pigmentA: { value: [1, 1, 1] },
      pigmentB: { value: [1, 1, 1] },
      recipe: { value: new Vector4() },
      keys: { value: jellyColors.flat() },
      substance: { value: new Vector4() },
      frame: { value: new Vector4(scale, ct, st, offset) },
      flavor: { value: 0 },
    },
    vertexShader:
      pouchVS +
      `
uniform vec4 viewport,frame;
attribute vec2 base,optics;
attribute vec2 injury;
varying vec3 normalV,local;
varying vec2 rest;
varying vec2 hurt;
varying vec4 medium;
void main(){
 normalV=vec3(normal.x,normal.y*frame.y+normal.z*frame.z,normal.z*frame.y-normal.y*frame.z);rest=base;local=position;hurt=injury;
 vec2 q=vec2(position.x,frame.w-position.y*frame.y-position.z*frame.z)*frame.x;
 gl_Position=vec4(viewport.xy+enclosed(q)*viewport.zw,-.491-.18*(position.z*frame.y-position.y*frame.z),1.);
 medium=vec4(gl_Position.xy*.5+.5,optics);
}`,
    fragmentShader: `
uniform sampler2D coat,cut,underlay,dyeMap,frostMap;
uniform float dyeScale;
uniform float water;
uniform vec3 pigmentA,pigmentB;
uniform vec3 keys[9];
uniform vec4 recipe,substance;
uniform float flavor;
varying vec3 normalV,local;
varying vec2 rest;
varying vec2 hurt;
varying vec4 medium;
float sat(float x){return clamp(x,0.,1.);}
float deposit(float id){
   float k=floor(id);
   vec2 grain=fract((vec2(k,k+1.)+5.38)*.1031);
   grain*=grain+33.33;
   grain=fract(grain*(grain+grain));
   return mix(grain.x,grain.y,smoothstep(0.,1.,fract(id)))-.5;
}
void main(){
 // This pass has no skin. The solid mesh occludes the embedded filling.
 vec2 q=rest.xy;
 float coverage=1.;
 if(hurt.x<.355){
   vec2 uv=vec2(q.x,-q.y)*.342+.5;
   float lip=smoothstep(.125,.195,hurt.x);
   float skin=smoothstep(.085,.36,texture2D(coat,uv).a);
   coverage=mix(skin*max(lip,smoothstep(.14,.86,texture2D(cut,uv).r)),1.,smoothstep(.285,.355,hurt.x));
   if(coverage<.025)discard;
 }
 vec3 n=normalize(normalV+vec3(0.,0.,.00001));
 // Approximate pixel coverage at a grazing edge in the actual framebuffer.
 // Some mobile hosts ignore the multisample request on the canvas.
 float horizon=clamp(1.15*fwidth(n.z),.075,.34);
 coverage*=.38+.62*smoothstep(0.,horizon,abs(n.z));
 // Interpolated normals can cross the horizon inside a visible triangle.
 // Keep the tangent continuous when the z component crosses zero.
 n=normalize(vec3(n.xy,sqrt(n.z*n.z+.0025)));
 // Advected colours retain a boundary until the player works that region.
 vec3 tint=pigmentA;
 float furrow=0.;
 if(recipe.z>.0){
   vec2 pos=vec2(local.x,.95385*local.y+.3003*local.z);
   vec4 flow=texture2D(dyeMap,pos*dyeScale+.5);
   float below=smoothstep(.02,.98,hurt.y);
   float seam=flow.r-flow.g;
   float turnover=clamp(.35+.24*(1.-n.z)+.24*(1.-smoothstep(.04,.53,local.z)),.25,.76);
   float surface=mix(flow.r,flow.g,turnover);
   float exposed=smoothstep(.01,.23,medium.z);
   float phase=mix(below,surface,exposed*(.67+.19*substance.w));
   // Pigment entrained at different depths comes to the surface where
   // the two concentrations shear past each other. The original seam
   // stretches with the flow. Suppress unresolved layers at steep folds.
   float shear=smoothstep(.05,.68,flow.a)*substance.w;
   float layer=flow.b+.18*seam;
   float width=max(.023,.59*fwidth(layer));
   float cream=1.-smoothstep(.006,.073+width,abs(layer-.422));
   float fruit=1.-smoothstep(.013,.053+width,abs(layer-.265));
   cream+=.84*(1.-smoothstep(.0,.034+width,abs(layer-.617)));
   fruit+=.72*(1.-smoothstep(.0,.014+width,abs(layer-.451)));
   float fold=(fruit-cream)*shear*(1.-smoothstep(.023,.11,width));
   // Fine variations in the concentration follow the two advected
   // layers. Filter away any grain finer than the pixel footprint.
   float stratum=flow.b+.29*flow.g-.28*flow.r;
   float fine=deposit(stratum*33.)*(1.-smoothstep(.12,.79,fwidth(stratum)*33.));
   float coarser=deposit((flow.b+.19*seam)*17.)*(1.-smoothstep(.10,.84,fwidth(layer)*17.));
   float streak=shear*(.22*fine+.36*coarser);
   float amount=smoothstep(.0,.32,min(recipe.z,1.-recipe.z));
   float mixRatio=sat(.004+.989*phase+amount*(.31*fold+.96*streak));
   mixRatio=mix(mixRatio,smoothstep(.06,.94,mixRatio),.64*substance.w);
   tint=mix(pigmentA,pigmentB,mixRatio);
   furrow=amount*(.19*fold+.18*shear*seam+.53*streak);
   vec2 grad=vec2(dFdx(furrow),dFdy(furrow));
   vec2 units=max(vec2(.002),vec2(length(dFdx(pos)),length(dFdy(pos))));
   n=normalize(n-vec3(clamp(.009*grad/units,vec2(-.13),vec2(.13))*smoothstep(.21,.67,n.z),0.));
 }
 if(recipe.w>.5){
   vec2 pos=vec2(local.x,.95385*local.y+.3003*local.z);
   vec2 flow=(texture2D(dyeMap,pos*dyeScale+.5).rg*255.-128.)*.01;
   vec2 uv=mix(q,flow,.79*smoothstep(.01,.29,medium.z)*smoothstep(.18,.91,hurt.x));
   vec2 p=clamp(vec2(uv.x*1.621,-uv.y*1.781)+1.,0.,2.);
   vec2 k=smoothstep(vec2(.065),vec2(.935),fract(p));
   vec2 b=floor(p);
   vec3 paint=vec3(0.);
   for(int j=0;j<9;j++){
     vec2 d=abs(vec2(mod(float(j),3.),floor(float(j)/3.))-b-k);
     vec2 w=max(vec2(0.),1.-d);
     paint+=keys[j]*w.x*w.y;
   }
   tint=paint;
 }else if(recipe.x>.5&&recipe.y<.5&&recipe.z<.001){
   tint=mix(vec3(.96,.29,.018),vec3(1.,.615,.091),smoothstep(.02,.88,local.z));
 }
 // Projected density measures material between the camera and the table.
 // Height alone would turn a flying droplet into a thick opaque lump.
 float depth=max(.0,medium.z)*(1.-.38*water);
 float body=1.-exp(-depth*1.46);
 float crystal=sat(medium.w);
 float transmission=0.;
 float fat=substance.x;
 float density=substance.y;
 float grains=substance.z;
 float gloss=.08,scatter=.036,rough=.42;
 float thinDrop=(1.-smoothstep(.054,.24,depth))*smoothstep(.021,.11,local.z);
 // The relief map is sampled at the projected location on the deformed
 // filling, before applying bag distortion. Suppress grains in lower folds.
 float frost=0.,flake=0.;
 vec2 gritSlope=vec2(0.);
 if(grains>.26){
    vec2 pos=vec2(local.x,.95385*local.y+.3003*local.z);
    vec4 sampleIce=texture2D(frostMap,.25*pos+.5);
    float z=sampleIce.b*1.86131/max(.012,sampleIce.a);
    float visible=(1.-smoothstep(.067,.221,abs(local.z-z)))*smoothstep(.21,.78,n.z)*smoothstep(.29,.93,grains);
    frost=sampleIce.a*visible;
    gritSlope=(2.*sampleIce.rg-sampleIce.a)*visible;
    flake=dot(gritSlope,vec2(-.74,.94));
 }
 if(fat>.5){
    // Diffuse light is trapped in foam. Warm, broad highlights follow the
    // folded normal, and a broken specular edge follows the ice.
    gloss=.079+.14*(1.-density)+.036*crystal;
    rough=.146+.168*density;
    scatter=.072+.077*(1.-density);
    tint=mix(tint,vec3(1.,.96,.86),.026+.052*crystal);
    vec2 slope=vec2(dFdx(crystal),dFdy(crystal))/max(vec2(.002),vec2(length(dFdx(local)),length(dFdy(local))));
    n=normalize(n-vec3(clamp(slope*.026,vec2(-.125),vec2(.125)),0.));
    if(substance.w>.5&&water>.095){
      gloss+=.12;
      rough*=.76;
      scatter+=.009;
    }
 }else if(recipe.x>.5){gloss=.50;scatter=.21;rough=.134;transmission=.58;}
 else if(flavor>6.5){gloss=.39;scatter=.175;rough=.151;transmission=.47;}
 else if(flavor>5.5){gloss=.32;scatter=.15;rough=.167;transmission=.16;}
 else if(flavor>4.5){gloss=.20;scatter=.094;rough=.255;tint=mix(tint,vec3(1.,.96,.87),.14);}
 else if(flavor>3.5){gloss=.53;scatter=.18;rough=.118;transmission=.74;}
 else if(flavor>2.5){
    gloss=.184+.39*water+.045*crystal;scatter=.089+.086*water;
    rough=.197-.086*water+.028*crystal;
    // The normal at the boundary of a crushed, moving grain changes
    // faster than the shared syrup normal. Recover its local slope.
    vec3 gradX=dFdx(local),gradY=dFdy(local);
    vec2 grainSlope=vec2(dFdx(crystal),dFdy(crystal))
         /max(vec2(.001),vec2(length(gradX),length(gradY)));
    n=normalize(n-vec3(clamp(grainSlope*.036,vec2(-.21),vec2(.21)),0.));
    transmission=.075+.84*water+.14*crystal;
    tint=mix(tint,vec3(.94,.99,1.),smoothstep(.13,.86,crystal)*.33);
 }
 gloss+=thinDrop*(.091+.062*water);
 rough=mix(rough,.127,.37*thinDrop);
 float concavity=clamp((-dFdx(n.x)-dFdy(n.y))*1.7,-.135,.17);
 n=normalize(n+vec3(gritSlope*.34,0.));
 float height=smoothstep(.018,mix(.54,.31,water),local.z);
 float key=sat(.44+.56*dot(n,vec3(-.51,.63,.585)));
 float clearJuice=water*smoothstep(.5,.83,water);
 float contact=smoothstep(.005,.19,local.z);
 float fresnel=1.-sat(n.z);
 float rim=fresnel*fresnel;
 vec3 lit=tint*(.244+.679*key+.132*height);
 lit*=mix(vec3(.91,.85,.80),vec3(1.),contact);
 lit+=vec3(1.,.958,.89)*(.034*key*key+.019*height);
 // Occlusion comes from the thickness and concavity of the actual fold.
 // Ice flecks and milk proteins are sampled in material coordinates,
 // so rest has no sliding screen noise or stamped grid.
 if(fat>.5||grains>.15){
    float bend=concavity;
    float valley=clamp(.62-.71*height+.25*body+.71*bend,0.,1.);
    lit*=1.-(.319*fat+.119*grains)*valley;
    lit*=1.+.41*furrow;
    lit+=vec3(1.,.95,.90)*substance.w*.08*smoothstep(.035,.19,abs(furrow))*key;
    lit+=vec3(1.,.918,.83)*fat*(.025+.059*key)*(.48+.52*height);
    // Occlusion between crystals, diffuse milk and a wet cut face.
    // Use the signed normal of a fragment. No UV checker or white noise.
    lit*=1.+.28*flake-.117*frost;
    lit+=vec3(1.,.96,.87)*frost*(.027+.063*key*key);
    lit+=vec3(.98,.965,.90)*.18*smoothstep(.16,.63,flake)*(.43+.57*key);
 }
 // Transmitted light is stronger through thin, back-lit liquid edges.
 lit+=scatter*(.39*rim*vec3(.78,.91,1.)+tint*(.62*sat(-n.y-.12)+.25*(1.-height)));
 // The existing background supplies real local colour through the lip.
 // Use the art under the toy, never a copy of the shell or a screen capture.
 if(transmission>.0){
    vec2 refraction=n.xy*(.005+.018*body)*vec2(1.,.462);
    vec3 ground=texture2D(underlay,clamp(medium.xy-refraction,vec2(.003),vec2(.997))).rgb;
    vec3 absorb=(1.-tint)*(.34+2.48*body)*(1.-.16*water);
    vec3 through=ground*exp(-absorb);
    float thin=1.-body;
    float bend=1.-.61*rim;
    float refracted=transmission*(.12+.69*thin)*bend;
    refracted=mix(refracted,.24+.71*thin,clearJuice);
    lit=mix(lit*(1.-transmission*body*vec3(.33,.31,.24)),through,refracted);
    lit+=water*vec3(.80,.92,1.)*(.022+.053*thin)*sat(.55+.45*n.y);
    lit+=transmission*tint*(.105*rim+.033*thin)*smoothstep(.0,.28,n.z);
    lit*=1.-.28*clearJuice*vec3(.44,.68,.93)*smoothstep(.13,.81,body);
    // A shallow meniscus shows the table through the outermost film.
    // Light is concentrated just inside the far bank of the pool.
    float lip=1.-smoothstep(.012,.16,depth);
    float band=exp(-pow(abs(depth-.062)*18.,2.));
    lit=mix(lit,ground,.34*clearJuice*lip);
    lit+=band*transmission*(.12+.27*clearJuice)*sat(-n.y+.41*n.x)*vec3(1.,.89,.64);
    lit+=tint*transmission*(.19*thin+.12)*sat(-n.y+.16*n.x)*bend;
 }else{
    lit*=1.-.108*body;
 }
 // One soft source and a weaker opposite bounce. Filter the reflection
 // by the change of the normal across this pixel so tiny folds do not
 // become a row of moving white points when the mesh is rebuilt.
 vec2 slope=n.xy+local.xy*.044;
 vec2 dx=dFdx(slope),dy=dFdy(slope);
 float variance=min(.11,.78*(dot(dx,dx)+dot(dy,dy)));
 float width2=rough*rough+variance;
 float energy=rough*rough/width2;
 vec2 diff=(slope-vec2(-.255,.365))*vec2(.63,1.);
 float lobe=width2/(width2+dot(diff,diff));
 float keySpec=energy*lobe*lobe*smoothstep(.15,.68,n.z);
 float opposite=sat(dot(n,vec3(.38,.73,.566)));
 opposite*=opposite;opposite*=opposite;opposite*=opposite;
 float shine=gloss*(.91*keySpec+.165*opposite+.10*rim);
 // A reflected strip narrows with curvature, with no dependence on
 // animation time. Most of the reflection vanishes in a milky fold.
 float wet=transmission+.23*substance.w*(1.-grains);
 vec2 strip=(slope-vec2(-.167,.32))*vec2(.28,1.);
 float band2=.0028+.045*rough*rough+variance;
 float reflection=band2/(band2+dot(strip,strip));
 shine+=wet*reflection*reflection*(.24+.34*energy)*smoothstep(.25,.74,n.z);
 lit*=1.-.26*wet*sat(.76-height*.7+.65*body)*smoothstep(.12,.69,n.x-n.y);
 lit+=vec3(1.,.92,.75)*wet*.19*rim*sat(-n.y+.34);
 lit+=scatter*tint*(.26*sat(-n.x-.08)*key+.20*(1.-height));
 lit*=1.-.11*transmission*body;
 lit+=vec3(.97,.99,1.)*shine*(1.-.62*clamp(lit,0.,1.));
 // Preserve hue near white by compressing the peak as a single value.
 float peak=max(lit.r,max(lit.g,lit.b));
 float excess=max(0.,peak-.86);
 lit*=(1.-excess*excess/((.145+excess)*max(.1,peak)));
 gl_FragColor=vec4(lit,coverage);
}
`,
  })
  juice.extensions = { derivatives: true }
  juice.forceSinglePass = true
  const bodyMesh = new Mesh(geometry, juice)
  bodyMesh.renderOrder = 1.68
  bodyMesh.frustumCulled = false
  const corners = [0, 1, stride, stride + 1, plane, plane + 1, plane + stride, plane + stride + 1],
    axis = [1, stride, plane]
  const crossings = []
  for (let mask = 0; mask < 256; mask++) {
    let cuts = []
    for (let v = 0; v < 8; v++)
      for (let ax = 0; ax < 3; ax++)
        if (!(v & (1 << ax))) {
          const b = v | (1 << ax)
          if (((mask >> v) ^ (mask >> b)) & 1) cuts.push(v, b, ax)
        }
    crossings.push(cuts)
  }
  const drops = makeBeads(vertexData, normData, uvw, bruise, optics, faces)
  const polish = finishMesh(vertexData, normData, uvw, bruise, optics, faces, ct, st)
  const rowMin = new Int16Array(34 * stride),
    rowMax = new Int16Array(34 * stride)
  let startZ = 0,
    endZ = 34
  const iso = 0.79
  function surface() {
    juice.uniforms.flavor.value = flavor
    let ly = stride - 1,
      lz = 35,
      uy = 1,
      uz = 1
    const begin = startZ * plane,
      end = endZ * plane
    vol.fill(0, begin, end)
    U.fill(0, begin, end)
    V.fill(0, begin, end)
    D.fill(0, begin, end)
    if (juice.uniforms.recipe.value.z) dye.fill(0, begin, end)
    pathLength.fill(0)
    if (slush) grainField.fill(0, begin, end)
    // Only reconstruct the damaged region plus a full kernel of support.
    // Skip the fast path when the entire mold has opened.
    let xlo = 3,
      xhi = -3,
      ylo = 3,
      yhi = -3
    if (!released) {
      for (const p of P)
        if (p.loose || p.damage > 0.012 || p.hot > 0.05) {
          xlo = min(xlo, p.x)
          xhi = max(xhi, p.x)
          ylo = min(ylo, p.y)
          yhi = max(yhi, p.y)
        }
      if (xhi < xlo) {
        xlo = ylo = -3
        xhi = yhi = 3
      } else {
        xlo -= 0.42
        xhi += 0.42
        ylo -= 0.42
        yhi += 0.42
      }
    }
    const blend = juice.uniforms.recipe.value.z
    const needUV = !released || juice.uniforms.recipe.value.w
    // Restrict each slice to columns touched by a kernel on this frame.
    rowMin.fill(stride)
    rowMax.fill(-1)
    const spread = 0.22 + 0.039 * (volume - 1) + 0.032 * cohesion + (flavor === 3 ? 0.02 * water : 0)
    const bodyMass = 1.11 + 0.21 * (volume - 1)
    for (let i = 0; i < P.length + plume.length; i++) {
      const jet = i >= P.length,
        p = jet ? plume[i - P.length] : P[i]
      if (!released && !jet && (p.x < xlo || p.x > xhi || p.y < ylo || p.y > yhi)) continue
      if (!jet && p.drop && drops.separate(p, P)) continue
      const grain = slush && !jet && p.loose ? p.grit : 0
      // Only some particles are ice. Their support varies continuously as
      // they are crushed, so a footprint cannot reappear at its old location.
      const crystal = min(1.07, grain * grain * (1.04 + 0.38 * solids) + grain * 0.14)
      // When a sticky particle is pressed against the table its footprint
      // widens and its height shrinks. Keep the contact film in this mesh.
      const drop = !jet && p.drop && !p.ray ? clamp((0.18 - p.z) * 9) : 0
      const film =
        flavor === 3 && water > 0.45 && released && !jet && p.loose && p.flight <= 0
          ? clamp((0.226 - p.z) * 7) * clamp((water - 0.45) * 2) * 0.28
          : 0
      const squash = drop
        ? 0.42 + 0.25 * drop
        : milk && !jet && p.loose && p.flight <= 0
          ? clamp((0.178 - p.z) * 10) * (0.28 + 0.72 * p.worked)
          : film
      // The shallow layer wets the table before the crest settles. Use the
      // moving lower samples themselves to join nearby banks. No disk under
      // the toy, and no material between the two banks of a deliberate tear.
      const grounded = !jet && p.loose && !p.drop && !p.ray && p.flight <= 0
      const pool = grounded ? clamp((0.207 - p.z) * 7.7) * (p.side ? 0.25 : 1) : 0
      const radius =
        (jet
          ? max(0.108, p.r)
          : drop
            ? 0.178 + 0.065 * p.drop
            : p.loose
              ? spread * (1 - 0.128 * crystal)
              : 0.218) / unit
      const r = min(6.58, radius * (1 + 0.47 * squash + pool * (0.32 - 0.14 * water)))
      const rz = (radius * (1 + 0.048 * pool)) / (1 + 0.84 * squash + 0.21 * pool),
        ir = 1 / (r * r),
        iz = 1 / (rz * rz)
      const pigment = blend
        ? blend + (clamp(0.5 + (blend - p.ink) * 16) - blend) * (1 - p.worked * 0.43)
        : 0

      // Pressure islands join through their lower layers. Intact columns
      // support a lip but must not give the filling a second silhouette.
      const mass = jet
        ? p.mass * min(1, (p.r / 0.108) ** 2)
        : p.loose
          ? (p.drop ? 1 : bodyMass) + 1.12 * crystal + 1.06 * p.drop
          : 0.18 + 0.82 * p.damage
      const cx = clamp(p.x, -2.03, 2.03) / unit + off,
        cy = clamp(p.y, -2.03, 2.03) / unit + off,
        cz = clamp(p.z + crystal * (milk ? 0.095 : 0.087) * (1 - drop), 0.01, 1.52) / unit + 5
      const x0 = ceil(cx - r),
        x1 = floor(cx + r),
        y0 = ceil(cy - r),
        y1 = floor(cy + r),
        z0 = max(2, ceil(cz - rz)),
        z1 = min(31, floor(cz + rz))
      ly = min(ly, y0)
      lz = min(lz, z0)
      uy = max(uy, y1)
      uz = max(uz, z1)
      for (let z = z0; z <= z1; z++) {
        const w1 = 1 - (z - cz) * (z - cz) * iz
        for (let y = y0; y <= y1; y++) {
          const w2 = w1 - (y - cy) * (y - cy) * ir
          if (w2 <= 0) continue
          const row = z * stride + y
          rowMin[row] = min(x0, rowMin[row])
          rowMax[row] = max(x1, rowMax[row])
          let k = row * stride + x0
          const line = y * stride
          for (let x = x0; x <= x1; x++, k++) {
            let d = w2 - (x - cx) * (x - cx) * ir
            if (drop) {
              // The edge facing backwards thins as a flying bead spreads on impact.
              const along = ((x - cx) * p.trailX + (y - cy) * p.trailY) / r
              d += along * along * (along < 0 ? 0.48 : -0.15) * drop
            }
            if (d <= 0) continue
            const w = d * d * d * mass
            vol[k] += w
            pathLength[line + x] += w
            if (crystal) grainField[k] += w * crystal
            if (needUV) {
              U[k] += w * p.u
              V[k] += w * p.v
            }
            if (!released) D[k] += w * p.damage
            if (blend) dye[k] += w * pigment
          }
        }
      }
    }
    startZ = max(lz - 2, 0)
    endZ = min(34, uz + 2)
    let count = 0,
      nf = 0
    for (let z = max(1, lz - 1); z <= uz; z++)
      for (let y = max(1, ly - 1); y <= uy; y++) {
        const row = z * stride + y
        const first =
          min(rowMin[row], rowMin[row + 1], rowMin[row + stride], rowMin[row + stride + 1]) - 1
        const last = max(rowMax[row], rowMax[row + 1], rowMax[row + stride], rowMax[row + stride + 1])
        if (first > last) continue
        let k = row * stride + first
        let right =
          (vol[k] >= iso) |
          ((vol[k + stride] >= iso) << 2) |
          ((vol[k + plane] >= iso) << 4) |
          ((vol[k + plane + stride] >= iso) << 6)
        for (let x = first; x <= last; x++, k++) {
          const left = right
          right =
            (vol[k + 1] >= iso) |
            ((vol[k + stride + 1] >= iso) << 2) |
            ((vol[k + plane + 1] >= iso) << 4) |
            ((vol[k + plane + stride + 1] >= iso) << 6)
          const mask = left | (right << 1)
          if (mask === 0 || mask === 255) continue
          const cuts = crossings[mask]
          let fx = 0,
            fy = 0,
            fz = 0,
            su = 0,
            sv = 0,
            sd = 0,
            sf = 0,
            sg = 0,
            nx = 0,
            ny = 0,
            nz = 0
          for (let j = 0; j < cuts.length; j += 3) {
            const a = cuts[j],
              b = cuts[j + 1],
              ax = cuts[j + 2],
              ia = k + corners[a],
              ib = k + corners[b]
            const t = (iso - vol[ia]) / (vol[ib] - vol[ia]),
              w = 1 - t
            fx += (a & 1) + (ax === 0 ? t : 0)
            fy += ((a >> 1) & 1) + (ax === 1 ? t : 0)
            fz += ((a >> 2) & 1) + (ax === 2 ? t : 0)
            if (needUV) {
              su += w * U[ia] + t * U[ib]
              sv += w * V[ia] + t * V[ib]
            }
            if (!released) sd += w * D[ia] + t * D[ib]
            if (blend) sf += w * dye[ia] + t * dye[ib]
            if (slush) sg += w * grainField[ia] + t * grainField[ib]
            nx += w * (vol[ia - 1] - vol[ia + 1]) + t * (vol[ib - 1] - vol[ib + 1])
            ny += w * (vol[ia - stride] - vol[ia + stride]) + t * (vol[ib - stride] - vol[ib + stride])
            nz += w * (vol[ia - plane] - vol[ia + plane]) + t * (vol[ib - plane] - vol[ib + plane])
          }
          const inv = 3 / cuts.length,
            weight = inv / iso,
            id = count * 3
          vertexData[id] = (x - off + fx * inv) * unit
          vertexData[id + 1] = (y - off + fy * inv) * unit
          vertexData[id + 2] = max(0.003, (z - 5 + fz * inv) * unit)
          const il = 1 / (sqrt(nx * nx + ny * ny + nz * nz) + 0.0000001)
          normData[id] = nx * il
          normData[id + 1] = ny * il
          normData[id + 2] = nz * il
          uvw[2 * count] = su * weight
          uvw[2 * count + 1] = sv * weight
          bruise[count * 2] = released ? 1 : sd * weight
          bruise[count * 2 + 1] = sf * weight
          const h = y * stride + x,
            tx = fx * inv,
            ty = fy * inv
          const a0 = pathLength[h] * (1 - tx) + pathLength[h + 1] * tx
          const a1 = pathLength[h + stride] * (1 - tx) + pathLength[h + stride + 1] * tx
          optics[count * 2] = (a0 * (1 - ty) + a1 * ty) * 0.028
          optics[count * 2 + 1] = sg * weight
          indices[k] = count
          for (let d = 0; d < 3; d++) {
            if (!(((mask >> (1 << d)) ^ mask) & 1)) continue
            const da = axis[(d + 1) % 3],
              db = axis[(d + 2) % 3]
            const u1 = indices[k - (mask & 1 ? da : db)],
              u2 = indices[k - (mask & 1 ? db : da)],
              u3 = indices[k - da - db]
            faces[nf++] = count
            faces[nf++] = u1
            faces[nf++] = u3
            faces[nf++] = count
            faces[nf++] = u3
            faces[nf++] = u2
          }
          count++
        }
      }
    count = polish.polish(count, nf, slush)
    count = drops.append(count, polish.size || nf, blend)
    nf = drops.size
    function update(a, n) {
      if (a.clearUpdateRanges) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, n)
      } else a.updateRange.count = n
      a.needsUpdate = true
    }
    for (const attr of Object.values(geometry.attributes)) update(attr, count * attr.itemSize)
    update(geometry.index, nf)
    geometry.setDrawRange(0, nf)
    vertexCount = count
    triCount = nf / 3
  }

  let owner = null,
    revision = -1,
    volume = 1,
    released = false,
    dyeOwner = null,
    dyeRev = -1
  function update(t, tex, baseMap, cutMap) {
    const m = t.material,
      body = t.pulp
    P = body.points
    plume = body.plume
    released = body.final
    bodyMesh.visible = P.length > 0 && !m.dry
    if (!bodyMesh.visible) return
    const isOrange = t.item === 65 && !m.custom && !t.recipe
    const u = juice.uniforms
    u.frame.value.x = body.size()
    u.coat.value = baseMap
    u.cut.value = cutMap
    u.underlay.value = tex
    const paint = body.dye
    if (paint !== dyeOwner) {
      dyeOwner = paint
      dyeRev = -1
      if (paint) {
        if (!u.dyeMap.value) {
          const map = new T.DataTexture(paint.data, paint.N, paint.N, T.RGBAFormat, T.UnsignedByteType)
          map.minFilter = map.magFilter = T.LinearFilter
          u.dyeMap.value = map
        } else u.dyeMap.value.image.data = paint.data
        u.dyeScale.value = 1 / paint.span
      }
    }
    if (paint && dyeRev !== paint.version) {
      dyeRev = paint.version
      u.dyeMap.value.needsUpdate = true
    }
    u.water.value = water = m.water
    slush = m.slush
    milk = m.milk
    cohesion = m.cohesion
    solids = m.solids
    u.substance.value.set(+milk, solids, slush, +m.ribbon)
    u.pigmentA.value = m.a
    u.pigmentB.value = m.b
    u.recipe.value.set(+isOrange, +!m.naturalColor, m.mix, +m.keys)
    flavor = m.mode
    volume = m.volume
    if (owner !== body || revision !== body.version) {
      owner = body
      revision = body.version
      if (slush > 0.26) frost.update(P, solids)
      surface()
    }
  }
  return {
    mesh: bodyMesh,
    update,
    get count() {
      return vertexCount
    },
    get triangles() {
      return triCount
    },
  }
}
