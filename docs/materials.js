import { pouchVS } from './pouchSpace.js'
export const meshVS =
  pouchVS +
  `
uniform vec4 viewport;
attribute vec3 shift;
attribute vec3 coatShift;
attribute vec3 lean;
varying vec3 tilt;
varying vec3 faceDirection;
uniform vec2 dir;
uniform vec2 pivot;
uniform float part;
uniform float split;
uniform float impulse;
uniform float puff;
varying vec3 orig;
varying vec3 obj;
varying vec2 vSkin;
void main(){
 faceDirection=normal;
 vec3 pos=position;
 tilt=lean+vec3(coatShift.xy*57.,0.);
 orig=pos;vSkin=pos.xy+vec2(0.5);
 vec3 p=pos+shift+coatShift;
 p.y-=(shift.z+coatShift.z)*.31;
 float a=dot(p.xy-pivot,vec2(-dir.y,dir.x));
 float r=dot(p.xy-pivot,dir);
 float z=clamp(pos.z*3.+.28,0.,1.);
 p.xy+=dir*part*split*(.94+.21*z-.27*abs(a));
 p.xy+=vec2(-dir.y,dir.x)*part*(impulse*r*.055+.009*part*split);
 p.z+=impulse*(.013+.036*sin(r*13.))*z;
 p.xy*=1.+puff*.058;
 p.y+=.009*puff;
 p.xy=sign(p.xy)*mix(abs(p.xy),.414+vec2(.098)*tanhApprox((abs(p.xy)-.414)/.098),step(vec2(.414),abs(p.xy)));
 obj=p;
 gl_Position=vec4(viewport.xy+enclosed(p.xy)*viewport.zw,-p.z*.91,1.);
}`.replace(
    'void main(){',
    'vec2 tanhApprox(vec2 v){vec2 a=exp(2.*clamp(v,-4.,4.));return (a-1.)/(a+1.);} void main(){',
  )
export const meshFS = `

precision highp float;
uniform sampler2D baseMap;
varying vec3 tilt;
varying vec3 faceDirection;
uniform sampler2D damageMap;
uniform sampler2D cutMap;
uniform vec4 breakMode;
uniform vec4 segments;
uniform vec4 upperSegments;
uniform float coatKind;
uniform float coloredKeys;
uniform float grain;

uniform float strength;
uniform float gloss;

uniform vec2 dir;
uniform vec2 pivot;
uniform float part;
uniform float split;
uniform float impulse;
uniform vec3 jamColor;
varying vec3 orig;
varying vec3 obj;
varying vec2 vSkin;

void main(){
 vec4 tex=texture2D(baseMap,vSkin);

 if(tex.a<.032)discard;
 if(breakMode.w>.0){
   float trail=sin(34.*orig.x+sin(orig.y*21.))+cos(36.*orig.y-orig.x*11.);
   float thinning=smoothstep(.05,1.,breakMode.w);
   tex*=1.-thinning*(.64+.11*trail);
   if(thinning>.65 && trail<-.9 && length(obj.xy-pivot)<.24)discard;
 }
 if(breakMode.x>.5){
   float amount=breakMode.y;
   if(breakMode.x<1.5){
     // Opposing halves peel away along the baked crescent.
     float cut=orig.x+.014*sin(orig.y*66.)+.012*sin(orig.y*29.);
     if(abs(cut)<amount*.047)discard;
     if(abs(cut)<amount*.061)tex.rgb*=.73;
   }else if(breakMode.x<2.5){
     tex*=1.-amount*.82;
   }else if(breakMode.x<5.5){
     vec2 uv=orig.xy;
     float id=step(0.,uv.x)+2.*step(0.,uv.y);
     vec2 local=abs(uv)-.176;
     if(breakMode.x>4.5){
       vec2 key=clamp(floor(uv/vec2(.211,.192)+1.5),vec2(0.),vec2(2.));
       id=key.x+3.*key.y;
       local=uv-(key-1.)*vec2(.211,.192);
     }else if(breakMode.x>3.5){
       id=mod(floor(atan(uv.y,uv.x+.0001)*1.27324+.5)+8.,8.);
       local=vec2(length(uv)-.18,.0);
     }
     vec4 flags=id<4.?segments:upperSegments;
     float section=mod(id,4.);
     float open=section<.5?flags.x:section<1.5?flags.y:section<2.5?flags.z:flags.w;
     if(id>7.5)open=breakMode.z;
     if(open>.5)discard;
   }
 }
 tex.rgb=clamp(tex.rgb/max(.035,tex.a),0.,1.);
 float a=dot(orig.xy-pivot,vec2(-dir.y,dir.x));
 float r=dot(orig.xy-pivot,dir);
 float edge=(r+.017*sin(a*34.)+.005*sin(a*94.)+.002*sin(a*228.))*part;
 if(part!=0. && edge<0.)discard;
 // Match the moving reflection to each sculpted part and the local lattice slope.
 vec3 b=normalize(vec3(faceDirection.xy*sign(faceDirection.z),abs(faceDirection.z)+.0001));
 vec3 n=normalize(b+tilt*(.41+.59*b.z));
 vec3 L=normalize(vec3(-.58,-.76,1.));
 vec3 H=normalize(vec3(-.37,-.43,1.));
 float sh=dot(n,L)-dot(b,L);
 float p=mix(15.,66.,gloss);
 float sp=pow(max(0.,dot(n,H)),p)-pow(max(0.,dot(b,H)),p);
 float side=pow(max(0.,dot(n,normalize(vec3(.61,-.27,1.)))),p*1.4);
 float dep=clamp((obj.z-orig.z)*.47,-.063,.08);
 vec3 c=tex.rgb*(1.+clamp(.45*sh,-.24,.24)+dep);
 c+=clamp(gloss*sp,-.13,.23)+gloss*.19*side;
 c+=vec3(1.,.89,.73)*gloss*.15*pow(1.-n.z,3.);
 float lip=step(.0001,abs(part))*(1.-smoothstep(.0,.015+impulse*.013,edge));
 c=mix(c,jamColor*.7+.095+.075*sin(78.*a),lip*.74);
 c+=lip*.40*pow(max(0.,sin(157.*a+edge*284.)),3.);
 // Fine relief locked to the undeformed surface, modulated by the raking light.
 vec2 seed=floor(vSkin*491.);
 vec3 h3=fract(vec3(seed.xyx)*.1031);
 h3+=dot(h3,h3.yzx+33.33);
 float tooth=fract((h3.x+h3.y)*h3.z)-.5;
 c+=grain*tooth*(.82+.65*abs(dot(n,L))) + gloss*.085*pow(max(0.,dot(n,H)),81.);
 vec4 dm=texture2D(damageMap,vSkin);
 vec3 surface=(dm.rgb/max(dm.a,.001))*clamp(1.+.34*sh+dep,.80,1.21)+.14*sp;
 c=mix(c,surface,dm.a*strength);

 // Replace each lifted face in material coordinates. The same boundary
 // drives coatShift, the exposed filling and the flake's original UVs.
 vec4 cut=texture2D(cutMap,vSkin);
 float missing=cut.r;
 if(missing>.87)discard;
 if(missing>0.){
   // Soft folds and pores are continuous across adjacent holes. No
   // original shell pigment, printing or seams are baked into the filling.
   vec2 uv=orig.xy;
   float fold=sin(uv.x*91.+uv.y*51.+1.65*sin(uv.y*68.+uv.x*15.));
   float wave=sin(uv.y*95.-uv.x*62.+fold*1.15);
   float speck=sin(uv.y*370.+wave*3.)*cos(uv.x*402.+fold*2.);
   float lit=clamp(dot(n,L),0.,1.);
   float valley=clamp(.85+.13*lit+.055*fold+.038*wave,.72,1.08);
   vec3 cream=vec3(1.,.966,.837);
   bool dry=coatKind>1.5;
   bool printed=coatKind>.5 && !dry;
   vec3 base=mix(jamColor,cream,printed?.63:dry?.54:.15);
   if(coloredKeys>.5)base=tex.rgb;
   vec3 flesh=mix(base,surface,dm.a*(printed?.9:dry?.65:.78));
   vec3 inner=flesh*valley;
   if(dry){
     inner+=vec3(.065,.042,.012)*(speck+2.4*tooth);
     inner*=1.-.21*smoothstep(.52,1.,speck+.45*tooth);
   }else{
     float sheen=pow(max(0.,.59*fold+.41*wave),6.);
     inner+=vec3(1.,.96,.89)*(.04*tooth+.018*speck+.17*sheen);
   }
   inner*=1.-.30*cut.a;
   c=mix(c,inner,missing);
 }
 // A thin, locally coloured trough with a bright fractured bevel on one
 // side. The core stays clear even at a bilinearly filtered transition.
 float shell=(1.-missing)*(1.-smoothstep(.25,.93,dm.a));
 float opening=cut.g*shell;
 float bevel=cut.b*shell;
 c*=1.-opening*(.68+.04*tooth);
 c=mix(c,vec3(1.,.972,.875),bevel*(.71-.50*opening));
 gl_FragColor=vec4(c,tex.a);
}`
export const gelVS =
  pouchVS +
  `
uniform vec4 viewport;
attribute vec3 surface;
varying vec3 lightNormal;
void main(){
 lightNormal=surface;
 gl_Position=vec4(viewport.xy+enclosed(position.xy)*viewport.zw,-.82-position.z*.1,1.);
}`
export const gelFS = `
precision highp float;
uniform vec3 jamColor;
varying vec3 lightNormal;
void main(){
 vec3 n=normalize(lightNormal);
 float gl=max(0.,dot(n,normalize(vec3(-.37,-.62,1.))));
 float shine=pow(gl,16.)*.62+pow(gl,65.)*.43;
 float rim=pow(1.-max(0.,n.z),2.);
 vec3 c=jamColor*(.68+.28*gl+.15*n.z)+vec3(shine+rim*.18);
 gl_FragColor=vec4(c,1.);
}`
