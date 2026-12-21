import {RGBELoader} from 'three/addons/loaders/RGBELoader.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import handData from './docs/grip.json'
const files=['road','normal','ice','snow','taiga','leather']
const loader=new T.TextureLoader()
const out=document.createElement('canvas')
let gpu
async function init(){
 const ctx=out.getContext('webgl2',{alpha:false,antialias:false})
 if(!ctx)return
 gpu=new T.WebGLRenderer({canvas:out,context:ctx,antialias:false,alpha:false})
 gpu.autoClear=false;gpu.info.autoReset=false
 const textures=await Promise.all(files.map(async k=>{
 let t=await loader.loadAsync(window.packed?.[k]||k+'.webp')
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=k==='road'?4:2;return t
 }))
 const alpine=await loader.loadAsync(window.packed?.alpine||'alpine.jpg')
 alpine.wrapS=T.MirroredRepeatWrapping
 const [roadTex,norm,ice,snow,wood,hide]=textures
 const forestScene=new T.Scene(),eye=new T.PerspectiveCamera(62,2,.08,240)
 const cabinScene=new T.Scene(),driver=new T.PerspectiveCamera(62,2,30,2600)
 const skyProbe=await new RGBELoader().loadAsync(window.packed?.probe||'snowy.hdr')
 skyProbe.mapping=T.EquirectangularReflectionMapping
 cabinScene.environment=skyProbe
 cabinScene.environmentIntensity=.22
 const mesh=(g,m,parent=forestScene,x=0,y=0,z=0)=>{
 let a=new T.Mesh(g,m);parent.add(a);a.position.set(x,y,z);return a}
 const U={};function uniform(k,v){U[k]={value:v}}
 uniform("alpine",alpine);textures.forEach((v,i)=>uniform('tex'+i,v))
 for(const k of ['at','off','heading','slope0','base','secs','vel','spin'])uniform(k,0)
 const shared=`
 uniform float at,off,heading,slope0,base,secs,vel,spin;
 uniform sampler2D alpine,tex0,tex1,tex2,tex3,tex4;
 float curve(float z){float s=at+z;float m=mod(s,1500.);
 float gate=smoothstep(560.,680.,m)*(1.-smoothstep(1220.,1400.,m));
 return gate*(14.*sin(s*.036)+4.*sin(s*.053))+21.*sin(s*.008)+8.*sin(s*.015)+72.*sin(s*.003)-base-slope0*z;}
 float rise(float s){
 float m=mod(s,1500.);
 return smoothstep(580.,735.,m)*(1.-smoothstep(1220.,1400.,m))*(3.25+2.6*sin(s*.024));
 }
 float relief(float z){return rise(at+z)-rise(at)-z*(rise(at+.5)-rise(at-.5));}
 float town(float s){return 1.-smoothstep(141.,164.,abs(mod(s,1500.)-400.));}
 float villageLane(float s){
 float m=mod(s,1500.);
 return (14.+1.6*sin(s*.041))*smoothstep(239.,319.,m)*(1.-smoothstep(478.,565.,m));
 }
 float verge(float s){
 float m=mod(s,1500.);
 return 17.*smoothstep(228.,279.,m)*(1.-smoothstep(493.,565.,m));
 }
 float lampSide(float k);
 float lampX(float k){return lampSide(k)*5.35+max(0.,lampSide(k))*verge(k*44.+12.);}
 bool lit(float k){return mod(k,10.)>=5.;}
 float lampSide(float k){return mod(k,2.)<.5?1.:-1.;}
 vec3 lampPos(float k){
  float z=k*44.+12.-at;
  return vec3(curve(z)-off+lampX(k),relief(z),-z);
 }
 float hash(float x){return fract(sin(x*13.72)*4358.2);}
 vec3 haze(vec3 col,float d,float h){
 float a=1.-exp(-pow(max(d,0.)*.015,1.7));
 return mix(col,mix(vec3(.051,.14,.212),vec3(.014,.036,.078),smoothstep(0.,44.,h)),a);}
 float beam(vec3 p){
 float d=-p.z,x=p.x-heading*d;
 float spread=1.48+d*.211;
 float cones=exp(-pow(abs((x-1.-.048*d)/spread),3.7))+exp(-pow(abs((x+1.+.037*d)/spread),3.7));
 float cutoff=1.-smoothstep(.41,.97,p.y+.007*d-.16*smoothstep(-1.,3.,x));
 return cones*.63*cutoff*smoothstep(.4,3.,d)/(1.+d*d*.00192);}
 `
 function shader(v,f,opts={}){
 f=f.replace('void main()', 'void drawColor()')+'\nvoid main(){drawColor();gl_FragColor.rgb=pow(max(gl_FragColor.rgb,vec3(0.)),vec3(2.2));}'
 return new T.ShaderMaterial({uniforms:U,vertexShader:shared+v,fragmentShader:shared+f,...opts})}
 const settlement=[]
 const villageLights=Array.from({length:6},()=>new T.Vector2(1000,-1000))
 uniform('lightsTown',villageLights)
 let lightIndex=0
 const buildings=async()=>{
 const atlas=await loader.loadAsync(window.packed?.village||'village.webp')
 atlas.flipY=false
 uniform('villageMap',atlas)
 let buf=await fetch(window.packed?.houses||'village.gz').then(r=>r.arrayBuffer())
 if(new Uint8Array(buf)[0]===31)buf=await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const houses=shader(`
 attribute vec4 tone;
 varying vec3 p,N,local;
 varying vec4 tint;
 varying vec2 coord;
 void main(){
 local=position;p=(modelMatrix*vec4(position,1.)).xyz;
 N=mat3(modelMatrix)*normal;coord=uv;tint=tone;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,`
 uniform sampler2D villageMap;
 varying vec3 p,N,local;
 varying vec4 tint;
 varying vec2 coord;
 void main(){
 float tile=mod(floor(tint.a+.5),16.);
 vec2 st=(vec2(mod(tile,4.),floor(tile/4.))+.004+.992*fract(coord))*.25;
 vec3 wood=tint.rgb*(tile>14.5?vec3(1.):texture2D(villageMap,st).rgb);
 vec3 n=normalize(N);
 float up=smoothstep(.42,.88,n.y);
 vec3 base=mix(wood,vec3(.76,.84,.96),up*.67);
 vec3 warm=vec3(1.,.51,.19);
 vec3 light=vec3(.135,.23,.36)*(.52+.55*max(0.,dot(n,normalize(vec3(-.6,.8,.42))))+up*.48);
 float w=exp(-abs(p.y-2.)*.62)*(.65+.35*cos(local.x*1.6));
 light+=warm*(.34*w+.1)*max(.1,abs(n.x));
 vec3 col=base*light*(.3+.7*smoothstep(.21,.98,p.y));
 if(tint.a>15.5)col=vec3(1.45,.89,.43)*(.86+.14*cos(local.x*3.));
 gl_FragColor=vec4(haze(col,length(p)*.71,p.y),1.);
 }`,{side:T.DoubleSide})
 const bank={}
 for(let i=0;i<buf.byteLength;){
 const [id,n,c]=new Uint32Array(buf,i,3);i+=12
 const v=new Int16Array(buf,i,n*12);i+=24*n
 const g=new T.BufferGeometry()
 for(const [name,start,count,scale] of [['position',0,3,1000],['normal',3,3,32000],['uv',6,2,512],['tone',8,4,20000]]){
 const a=new Float32Array(n*count)
 for(let j=0;j<n;j++)for(let k=0;k<count;k++)a[j*count+k]=v[12*j+start+k]/(start+k===11?1:scale)
 g.setAttribute(name,new T.BufferAttribute(a,count))
 }
 g.setIndex(new T.BufferAttribute(new Uint32Array(buf,i,c),1));i+=c*4
 bank[id]=g
 }
 const rand=k=>.5+.5*sin(k*73.113+17)
 for(let j=0;j<12;j++){
 let cache={}
 settlement.push(()=>{
 const district=Math.floor((dist+90)/1500),seed=district*17+j
 const s=1500*district+274+23*j+rand(seed)*5,z=s-dist
 for(const a of Object.values(cache))a.visible=false
 if(z< -14||z>112)return
 const side=(j+district)%2?1:-1
 const id=j===3+district%3?49:j===1+district%2?48:rand(seed+13)>.53?4:8
 const a=cache[id]??=mesh(bank[id],houses)
 a.visible=true
 a.position.set(bend(s)-bend(dist)-slope(dist)*z-offset+(side>0?16:0)+side*(12.4+rand(seed+5)*3),.25,-z)
 if(z<102&&lightIndex<6)villageLights[lightIndex++].set((side>0?16:0)+side*(8.1+rand(seed+5)*3),z)
 a.rotation.y=-side*1.571-Math.atan(slope(s)-slope(dist))+.22*(rand(seed+37)-.5)
 a.scale.setScalar(.85+.17*rand(seed+92))
 })
 }
 }
 buildings().catch(e=>console.warn('Village',e))
 const sky=mesh(new T.PlaneGeometry(2,2),shader(`
 varying vec2 q;
 void main(){q=position.xy;gl_Position=vec4(position.xy,.99999,1.);}`,`
 varying vec2 q;
 void main(){
 vec2 uv=vec2(q.x*.54+spin,(q.y-.2)*.49+rise(at+.5)-rise(at-.5));
 float n=texture2D(tex3,uv*vec2(.55,1.7)).r;
 vec3 sky=mix(vec3(.051,.14,.212),vec3(.006,.032,.069),smoothstep(.0,.48,uv.y));
 sky+=vec3(.03,.113,.163)*exp(-length((uv-vec2(.12,.22))*vec2(1.,.75))*6.)*(.25+n);
 vec2 mountain=vec2(.48+uv.x*.62,.622+uv.y*1.03);
 mountain.x=.385+.37*sin(uv.x*1.66);
 float forest=texture2D(alpine,mountain).g;
 
 vec3 background=vec3(.008,.025,.048)+vec3(.122,.251,.36)*forest;
 sky=mix(sky,background,(1.-smoothstep(.85,1.,mountain.y))*.93);
 float veil=1.-smoothstep(.0,.187,uv.y);
 sky=mix(sky,vec3(.051,.14,.212),veil*.96);
 float moonDist=length((uv-vec2(-.105,.236))*vec2(1.72,1.));
 sky+=vec3(.25,.32,.38)*(exp(-moonDist*17.)+.76*(1.-smoothstep(.014,.017,moonDist)))*smoothstep(.32,.68,forest);
 float ribbon=uv.y-.15-.046*sin(uv.x*9.+secs*.041)-.022*sin(uv.x*23.+secs*.09);
 float curtain=exp(-abs(ribbon)*13.)*smoothstep(-.018,.025,ribbon);
 float shafts=texture2D(tex3,vec2(uv.x*1.6+secs*.009,uv.y*.05)).r;
 sky+=vec3(.043,.28,.21)*curtain*(.25+shafts)*smoothstep(-.45,.75,sin(at*.0038-2.6))*smoothstep(.32,.68,forest);
 gl_FragColor=vec4(sky,1.);
 }`,{depthWrite:false}))
 sky.frustumCulled=false;sky.renderOrder=-10
 let g=new T.PlaneGeometry(1,1,144,185)
 const terrain=mesh(g,shader(`
 uniform vec2 lightsTown[6];varying vec3 p;varying vec2 world;
 void main(){
 float x=position.x*2.;x=x*(8.+31.*pow(abs(x),6.));
 float z=(position.y+.5)*185.-3.-fract(at);
 float s=at+z;
 float edge=abs(x)-4.31+.23*sin(s*.39+x)+.13*sin(s*1.27);
 float h=smoothstep(.0,1.24,edge)*(.41+.16*sin(.7*s)+.06*cos(s*3.+x));
 h+=smoothstep(.6,9.,edge)*(.95+sin(s*.126+x*.21)*.58+sin(x*1.35+s*.33)*.24);
 h=mix(h,.32,smoothstep(1.,2.8,edge)*town(s));
 float edgeSnow=x-4.55-verge(s);
 float clear=smoothstep(.01,1.,verge(s))*smoothstep(3.55,4.4,x)*(1.-smoothstep(.0,1.45,edgeSnow));
 h=mix(h,.035+.012*sin(s*.63+x)*sin(x*2.),clear);
 p=vec3(x+curve(z)-off,h+relief(z),-z);
 world=vec2(x,s);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,`
 uniform vec2 lightsTown[6];varying vec3 p;varying vec2 world;
 void main(){
 float x=abs(world.x),d=-p.z;
 vec2 uv=world*.285;
 vec3 n=texture2D(tex1,uv).rgb-.5;
 float grit=texture2D(tex0,uv).r;
 float grain=texture2D(tex0,uv*2.9).g;
 grit=grit*.73+grain*.27;
 float frosty=texture2D(tex2,world*.107).r;
 float sn=texture2D(tex3,world*.17).r;
 float drift=.115*cos(world.y*.23)+.09*sin(world.y*.089);
 float t=abs(abs(x-2.+drift)-.84);
 float frost=texture2D(tex2,world*vec2(.34,.21)).r;
 float crack=texture2D(tex0,world*vec2(.66,.09)).g;
 float ruts=smoothstep(.1,.51,t+.085*sin(world.y*.71)+n.g*.52+frost*.26);
 float powder=smoothstep(3.83,4.76,x+frosty*.46+n.x*.44+.11*cos(.79*world.y));
 float paint=(1.-smoothstep(.052,.085,abs(x-3.98)))+(1.-smoothstep(.065,.098,x))*step(mod(world.y,10.),3.8);
 float rock=.016+.313*grit+.069*frosty*ruts+.061*ruts*sn+.054*frost*crack;
 rock+=paint*(.17+.71*grit+.13*frost);
 float salt=texture2D(tex2,world*vec2(.38,.145)).g;
 float packedIce=smoothstep(.25,.82,salt+.44*ruts+.18*frosty-.16);
 float albedo=mix(rock+.089*packedIce+.056*ruts*frost,.4+.46*sn,powder);
 albedo+=.19*pow(frost,3.)*ruts;
 albedo+=.085*smoothstep(.86,1.,crack);
 float snowLane=0.;
 if(world.x>3.55&&verge(world.y)>.01){
 float snowX=world.x-villageLane(world.y);
 snowLane=smoothstep(3.55,4.52,world.x+grit*.22)*(1.-smoothstep(4.4,5.6,world.x-verge(world.y)));
 float margin=abs(snowX)+sn*.4;
 float rut=abs(abs(snowX+drift+frost*.07)-.81);
 float trace=1.-smoothstep(.08,.38,rut+grain*.08);
 float churn=texture2D(tex2,vec2(snowX*.64,world.y*.096)).g;
 float path=mix(.37+.25*churn+.11*sn-.19*trace,.46+.43*sn,smoothstep(2.35,4.9,margin));
 albedo=mix(albedo,path,snowLane);ruts=mix(ruts,1.-trace,snowLane);
 }
 float b=beam(p);
 b*=1.-.25*smoothstep(3.,4.7,x)*(1.-snowLane);
 vec3 ambient=vec3(.056,.097,.161)*albedo;
 vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
 float shade=.28+.72*max(0.,dot(normal,normalize(vec3(-.25,.84,.38))));
 vec3 col=ambient+vec3(1.,.959,.86)*albedo*b*(.89+n.y*.85)*shade;
 // Lamp pools and view-dependent, broken specular streaks on damp tyre tracks.
 float k=floor((world.y+10.)/44.);
 vec3 warm=vec3(1.,.625,.30);
 if(lit(k)){
  vec2 rel=world-vec2(lampX(k),k*44.+12.);
  float pool=exp(-dot(rel,rel)*.018);
  col+=warm*pool*albedo*(.85+.22*sn);
 }
 if(x>3.9&&town(world.y)>.0){
 float spill=0.;
 for(int i=0;i<6;i++){
 vec2 dv=vec2(world.x,-p.z)-lightsTown[i];
 spill+=max(0.,1.-dot(dv,dv*vec2(.043,.024)));
 float foot=world.x-lightsTown[i].x*d/max(lightsTown[i].y,.01)+off*(d/max(lightsTown[i].y,.01)-1.);
 float shine=exp(-abs(foot+n.x*.92)*1.5-abs(d-lightsTown[i].y*.43)*.13);
 col+=warm*shine*abs(n.g)*.62*snowLane;
 }
 col+=warm*albedo*.50*spill*spill;
 }
 float front=floor((at-12.)/44.)+1.;
 for(int i=0;i<2;i++){
  float j=front+float(i);
  if(lit(j)){
   vec3 light=lampPos(j);
   float range=max(1.,-light.z);
   float dx=p.x-light.x*d/range;
   float scatter=.19+.056*d;
   float broken=.14+.9*abs(n.g)+.7*abs(crack-.45);
   float across=(dx+scatter*(n.r+frost-.34))/scatter;
   float streak=exp(-across*across-abs(d-range*.27)*.121);
   col+=warm*streak*broken*(.75+.57*(1.-ruts))*(1.-powder+.31*snowLane)*(1.-smoothstep(45.,115.,range));
  }
 }
 float glint=pow(max(.0,1.-abs(n.r+.08*sin(world.y)) *3.),10.)*abs(n.g)*.88;
 col+=(1.-powder)*vec3(.63,.78,1.)*(glint+.022)*(.22+b)*smoothstep(4.,12.,d);
 gl_FragColor=vec4(haze(col,d,p.y),1.);
 }`,{side:T.DoubleSide}))
 terrain.frustumCulled=false
 function instances(geom,count,mat){
 const obj=new T.InstancedMesh(geom,mat,count);forestScene.add(obj);obj.frustumCulled=false;return obj}
 const trees3=instances(new T.PlaneGeometry(1,1),2*4*60*2,shader(`
 varying vec2 v;varying vec3 p;varying float shade;
 void main(){
 float id=floor(float(gl_InstanceID)/2.),layer=mod(id,4.),side=mod(floor(id/4.),2.)*2.-1.;
 float slot=floor(id/8.);
 float s=(floor(at/3.)+slot-2.)*3.;
 float key=s+side*2.7+layer*.81;
 float z=s-at+hash(key)*2.9;
 float clearing=smoothstep(.35,.91,sin(s*.021)+.4*sin(s*.048))*smoothstep(.0,.5,side);
 float x=side*(7.25+max(0.,side)*verge(s)+19.*town(s)+14.*smoothstep(.72,.99,sin(s*.009+side*1.3))+layer*5.5+3.4*hash(key+8.)+clearing*10.);
 float type=floor(hash(key+.34)*8.);
 float h=(5.8+hash(key+.17)*12.6-clearing*4.)*(type>=2.&&type<6.?.62:1.)+layer*2.;
 float a=mod(float(gl_InstanceID),2.)*1.5708+hash(key+.46)*1.57;
 if(z>65.||layer>1.){
 if(mod(float(gl_InstanceID),2.)>.5){gl_Position=vec4(2.,2.,2.,1.);return;}
 a=0.;
 }
 float w=position.x*h*.51;
 p=vec3(x+curve(z)-off+w*cos(a)+position.y*.7*sin(key),relief(z)+h*uv.y-.1+layer*.22,-z+w*sin(a));
 v=(vec2(mod(type,4.),floor(type/4.))+uv)*vec2(.25,.5);
 shade=.68+.62*hash(key+3.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,`
 varying vec2 v;varying vec3 p;varying float shade;
 void main(){
 vec4 tree=texture2D(tex4,v);if(tree.a<.32)discard;
 float d=length(p);
 vec3 col=(vec3(.012,.024,.044)+vec3(.165,.26,.34)*pow(tree.r,1.65))*shade;
 col+=beam(p)*tree.r*.32;
 float k=floor((at-p.z+10.)/44.);
 if(lit(k)){
 vec3 vL=p-lampPos(k)-vec3(0.,4.81,0.);
 col+=vec3(.64,.347,.115)*exp(-dot(vL,vL)*.029)*(.06+tree.r);
 }
 gl_FragColor=vec4(haze(col,d*.91,p.y),1.);
 }`,{side:T.DoubleSide}))
 // A single roadside mesh per material, shared by the visible stretch.
 const lampVertex=`
 varying vec3 p;
 varying float shade;
 void main(){
 float k=floor((at-12.)/44.)+float(gl_InstanceID);
 if(!lit(k)){gl_Position=vec4(2.,2.,2.,1.);return;}
 p=lampPos(k)+position*.0029;
 shade=.45+.45*normal.x+.1*normal.y;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`
 function street(geo,bulb){
  instances(geo,5,shader(lampVertex,`
   varying vec3 p;
   varying float shade;
   void main(){
    float d=length(p);
    vec3 col=vec3(.023,.037,.06)+shade*vec3(.056,.076,.085);
    col+=vec3(.43,.21,.05)*exp(-abs(p.y-4.8)*4.)*shade;
    col+=vec3(.21,.21,.22)*beam(p);
    ${bulb?'col=vec3(2.4,1.56,.74);':''}
    gl_FragColor=vec4(haze(col,d*.58,p.y),1.);
   }`,{side:T.DoubleSide}))
 }
 const lamps=instances(new T.PlaneGeometry(1,1),5,shader(`
 varying vec2 q;
 varying float fade;
 void main(){
 float k=floor((at-12.)/44.)+float(gl_InstanceID);
 vec3 h=lampPos(k)+vec3(0.,4.81,0.);
 vec4 eye=modelViewMatrix*vec4(h,1.);
 float d=-eye.z;
 if(!lit(k)||d<.1){gl_Position=vec4(2.,2.,2.,1.);return;}
 q=position.xy*2.;
 fade=smoothstep(.0,7.,d)*(1.-smoothstep(74.,151.,d));
 eye.xy+=q*vec2(4.4,5.9);
 eye.z+=.34;
 gl_Position=projectionMatrix*eye;
 }`,`
 varying vec2 q;
 varying float fade;
 void main(){
 float r=length(q*vec2(1.,1.34));
 float shaft=exp(-abs(q.x)*5./max(.22,.32-q.y))*smoothstep(-.83,-.5,q.y)*(1.-smoothstep(-.2,.0,q.y));
 float a=(.6*exp(-r*14.)+.075*exp(-r*5.)+.036*shaft)*(1.-smoothstep(.76,1.,abs(q.x)));
 gl_FragColor=vec4(1.,.658,.33,a*fade);
 }`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 // Retroreflective chevrons face traffic on the outside of tight bends.
 instances(new T.PlaneGeometry(1,1),16,shader(`
 varying vec2 uvSign;varying float distanceSign;
 void main(){
 float z=(floor(at/9.)+float(gl_InstanceID))*9.-at;
 float curvature=curve(z+6.)+curve(z-6.)-2.*curve(z);
 if(abs(curvature)<.375){gl_Position=vec4(2.,2.,2.,1.);return;}
 float dir=sign(curvature);
 vec3 p=vec3(curve(z)-off-dir*5.45+position.x*1.14,relief(z)+1.21+position.y*2.42,-z);
 uvSign=vec2(uv.x*dir+(1.-dir)*.5,uv.y);
 distanceSign=z;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,`
 varying vec2 uvSign;varying float distanceSign;
 void main(){
 vec2 a=uvSign;
 vec3 c=vec3(.11,.15,.19);
 if(a.y<.59){
 if(abs(a.x-.5)>.033)discard;
 }else{
 float y=abs(a.y-.795)*4.88;
 float stripe=abs(a.x+.38*y-.71);
 float white=1.-smoothstep(.134,.134+fwidth(stripe),stripe);
 c=mix(vec3(.84,.062,.025),vec3(1.34,1.27,1.1),white);
 c*=.93-.29*smoothstep(22.,60.,distanceSign);
 }
 gl_FragColor=vec4(haze(c,distanceSign*.84,2.),1.);
 }`,{side:T.DoubleSide}))
 const markers=instances(new T.BoxGeometry(.115,1.14,.135),40,shader(`
 varying vec3 p;varying float height;varying float side;
 void main(){
 float id=float(gl_InstanceID);side=mod(id,2.)*2.-1.;
 float z=(floor(at/9.)+floor(id*.5))*9.-at;
 height=position.y;
 p=vec3(curve(z)-off+side*4.75+max(0.,side)*verge(at+z),.48+relief(z),-z)+position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,`
 varying vec3 p;varying float height;varying float side;
 void main(){
 vec3 c=vec3(.11,.155,.20)+beam(p)*.62;
 if(height>.20&&height<.51)c*=.12;
 if(abs(height-.38)<.071)c=side>0.?vec3(1.,.16,.039):vec3(.91,.97,1.);
 gl_FragColor=vec4(haze(c,-p.z,p.y),1.);
 }`))
 const flakes3=instances(new T.PlaneGeometry(1,1),3200,shader(`
 varying vec2 v;varying float br;
 void main(){
 float i=float(gl_InstanceID);
 float z=mod(hash(i)*37.-at,37.);
 float gust=smoothstep(.15,.95,sin(secs*.31+z*.07));
 vec3 p=vec3(2.4*gust+hash(i+.42)*29.-14.5+sin(secs+i)*.67,mod(hash(i+.17)*13.-secs*(1.+hash(i+.3)),13.)-1.,-z);
 float size=.008+hash(i+.82)*.022;
 br=(.13+beam(p)*1.57+(1.-smoothstep(.0,2.,z))*.32)*smoothstep(.38,1.7,z);
 float k=floor((at+z+10.)/44.);
 if(lit(k)){
 vec3 delta=p-lampPos(k)-vec3(0.,4.81,0.);
 br+=.72*exp(-dot(delta,delta)*.045);
 }
 br*=.78+.73*gust;
 vec3 end=vec3(.035*gust+.008+.013*sin(secs*.51),-.037,vel*.009);
 v=uv-.5;
 vec3 along=normalize(vec3(p.xy*vel*.009/max(z,1.)+end.xy,.0));
 p+=vec3(along.y,-along.x,0.)*position.x*size*2.3+position.y*end;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,`varying vec2 v;varying float br;
 void main(){gl_FragColor=vec4(.8,.9,1.,br*(1.-smoothstep(.05,.5,length(v))));}`,{transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}))
 // Interior dimensions in millimetres
 const vec=(...a)=>new T.Vector3(...a)
 const group=(parent,x,y,z)=>{let o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
 function finish(color,roughness=.64,metalness=.13,grain=0){
 let m=new T.MeshStandardMaterial({color,roughness,metalness})
 if(grain){m.normalMap=hide;m.normalScale=new T.Vector2(grain,grain)}
 return m}
 const leather=finish(0x2d2b2c,.55,.1,.65),rubber=finish(0x121319,.8,.04,.18),trim=finish(0x66636a,.35,.64),chrome=finish(0xb2b7bc,.24,.68),cloth=finish(0x212433,.85,.02,.56),glove=finish(0x67564a,.54,.04,.68)
 const basic=color=>new T.MeshBasicMaterial({color})
 const amberLight=basic(0xff673a),coal=basic(0x030507)
 const block=(parent,m,x,y,z,w,h,d,r=3)=>mesh(new RoundedBoxGeometry(w,h,d,2,r),m,parent,x,y,z)
 const tube=(parent,m,r,points)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>vec(...p))),32,r,12),m,parent)
 function plate(parent,m,x,y,z,w,h){return mesh(new T.PlaneGeometry(w,h),m,parent,x,y,z)}
 function surfaceMap(w,h,draw){
 let t=new T.CanvasTexture(surface(w,h,draw));t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return new T.MeshBasicMaterial({map:t})}
 function disc(parent,m,x,y,z,r,depth){
 let obj=mesh(new T.CylinderGeometry(r,r,depth,80),m,parent,x,y,z);obj.rotation.x=Math.PI/2;return obj}
 function hoop(parent,m,x,y,z,r,d){
 return mesh(new T.TorusGeometry(r,d,14,100),m,parent,x,y,z)}
 function loft(parent,m,sections){
 const positions=[],indices=[],uv=[]
 for(let i=0;i<sections.length;i++){
 const [x,y,z,w,h]=sections[i]
 for(let j=0;j<=32;j++){
 let a=Math.PI*j/16
 positions.push(x+w*cos(a),y+h*sin(a),z);uv.push(j/8,i/sections.length)
 let k=i*33+j
 if(i&&j)indices.push(k-34,k-33,k,k-34,k,k-1)
 }}
 let geo=new T.BufferGeometry();geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
 m.side=T.DoubleSide;return mesh(geo,m,parent)}
 const rim=group(cabinScene,0,-323,-583)
 rim.rotation.x=-.428
 const steering=group(rim,0,0,0)
 const glass=surfaceMap(512,120,()=>{})
 const radio=surfaceMap(512,80,()=>{})
 const interiorFiles=[1,5,8,13,19,20,21,22]
 const maps={}
 const bytes=await fetch(window.packed?.bmw||'318.gz').then(r=>r.arrayBuffer())
 const buffer=new Uint8Array(bytes)[0]===31?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():bytes
 await Promise.all(interiorFiles.map(async n=>{
  const k='trim'+n
  const t=await loader.loadAsync(window.packed?.[k]||k+'.webp')
  t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;maps[n]=t
 }))
 maps[5].repeat.set(5,5)
 const material=finish(0xaeacb2,.69,.08,.28);material.map=maps[5]
 const cluster=surfaceMap(1024,1024,()=>{})
 cluster.map.flipY=false
 const original=surface(1024,1024,()=>{
 c.drawImage(maps[22].image,0,0)
 path('#333236',8,228,495,329,544);path('#27252b',8,507,494,604,543)
 path('#333236',14,354,549,370,565);path('#27252b',14,632,550,649,564)
 c.globalCompositeOperation='multiply';box(0,0,1024,1024,'#ff934d')
 })
 function gauges(){
 let old=c;c=cluster.map.image.getContext('2d')
 c.drawImage(original,0,0)
 c.save();c.translate(0,789);c.scale(1,-1)
 for(let [x,v,span] of [[340,speed*3.6/240,3.8],[619,rpm/7000,4.14]]){
  c.save();c.translate(x,238);c.rotate(2.68+span*v)
  c.shadowBlur=14;c.shadowColor='#ff3411'
  path('#ff4c1a',0,-32,-5,119,-1,119,1,-32,5)
  dot(0,0,18,'#211613');c.restore()
 }
 rect(276,299,137,45,5,'#4e1706')
 txt((dist/1000).toFixed(1)+' km',344,319,19,'#ff9b49','monospace')
 txt('D'+gear+'  −12°C',344,339,18,'#ff9b49','monospace')
 c.restore();c=old;cluster.map.needsUpdate=true
 }
 const face=t=>new T.MeshBasicMaterial({map:t,color:0xff8540,side:T.DoubleSide})
 const badge=new T.MeshBasicMaterial({map:maps[1],color:0xbfc9dc})
 const mats={0:rubber,6:badge,10:chrome,15:material,16:rubber,18:face(maps[8]),24:leather,25:glass,33:face(maps[13]),40:face(maps[19]),41:face(maps[20]),42:face(maps[21]),43:cluster}
 for(let offset=0;offset<buffer.byteLength;){
  const [id,mid,n,count]=new Uint32Array(buffer,offset,4);offset+=16
  const vertices=new Int16Array(buffer,offset,8*n);offset+=16*n
  const indices=new Uint16Array(buffer,offset,count);offset+=2*(count+count%2)
  const geo=new T.BufferGeometry(),pos=new Float32Array(3*n),nor=new Float32Array(3*n),uv=new Float32Array(2*n)
  for(let i=0;i<n;i++){
   for(let j=0;j<3;j++){pos[3*i+j]=vertices[8*i+j]/10;nor[3*i+j]=vertices[8*i+3+j]/32000}
   uv[i*2]=vertices[8*i+6]/2048;uv[i*2+1]=vertices[8*i+7]/2048
   if([116,141,146,147,159,182,183,203,255].includes(id)){
    let height=pos[3*i+1];pos[3*i+1]+=75*Math.min(1,Math.max(0,(height+225)/298))
   }
   if(id===121){uv[2*i]=(pos[i*3]-311)/174;uv[2*i+1]=(pos[i*3+1]-35)/43}
  }
  geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(nor,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  geo.setIndex(new T.BufferAttribute(indices,1))
  if(id>=900){street(geo,id===901);continue}
  const m=mats[mid]||rubber;m.side=T.DoubleSide
  const obj=mesh(geo,m,id===201||id===199?steering:cabinScene)
  if(id===120||id===121)obj.position.set(-43,71,-10)
 }
 plate(cabinScene,radio,425,-397,-633,104,17)
 let hands=[]
 const gripGeo=new T.BufferGeometry()
 gripGeo.setAttribute('position',new T.Float32BufferAttribute(handData[0],3));gripGeo.setIndex(handData[1]);gripGeo.computeVertexNormals()
 let v=handData[0],uv=[]
 for(let i=0;i<v.length;i+=3)uv.push(v[i]/92,v[i+1]/95)
 gripGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 for(let d of [-1,1]){
 const anchor=group(steering,0,0,0)
 const palm=group(anchor,d*176,0,0);palm.scale.x=d;palm.rotation.y=d*.45
 mesh(gripGeo,glove,palm)
 hands.push([d,palm,anchor])
 }
 const radii=[32,39,41,42,41,42,43,43,49,54,52,48,54,56,52,57,59,61,65]
 const arms=hands.map(()=>loft(cabinScene,cloth,radii.map(()=>[0,0,0,1,1])))
 function poseHands(){
 const turn=steering.rotation.z
 for(const [d,palm,anchor] of hands){
 anchor.rotation.z=d*.40+.86*Math.tanh(turn/.86)-turn
 palm.rotation.x=.15+d*turn*.13
 }
 steering.updateWorldMatrix(true,true)
 for(let i=0;i<2;i++){
 let [d,palm]=hands[i],start=palm.localToWorld(vec(29,0,66)),end=vec(d*325,-565,-177)
 const path=new T.CubicBezierCurve3(start,palm.localToWorld(vec(38,-6,139)),end.clone().lerp(start,.44).add(vec(0,0,52)),end)
 let geo=arms[i].geometry,attr=geo.attributes.position
 for(let j=0;j<radii.length;j++){
 let t=(j/(radii.length-1))**1.8,mid=path.getPoint(t),axis=path.getTangent(t)
 let u=vec(0,1,0).cross(axis).normalize(),v=axis.clone().cross(u)
 for(let k=0;k<=32;k++){
 let a=k*pi/16,r=radii[j]+(j<8?.5*cos(16*a):2.6*sin(a*4+j*.81))
 let pos=mid.clone().addScaledVector(u,r*cos(a)).addScaledVector(v,r*.88*sin(a))
 attr.setXYZ(j*33+k,pos.x,pos.y,pos.z)
 }}
 attr.needsUpdate=true;geo.computeVertexNormals();arms[i].frustumCulled=false
 }}
 const lensScene=new T.Scene()
 const lens=mesh(new T.PlaneGeometry(2,2),shader(`
 varying vec2 q;
 void main(){q=position.xy;gl_Position=vec4(q,0.,1.);}`,`
 varying vec2 q;
 void main(){
 float edge=smoothstep(.62,1.47,length(q*vec2(.94,1.04)));
 vec2 coord=q*vec2(.97,.51);
 float frost=texture2D(tex3,coord*.93).r;
 float grit=texture2D(tex0,coord).r;
 float side=smoothstep(.44,1.,abs(q.x));
 float upper=smoothstep(.38,1.11,q.y);
 float glass=(side+upper)*smoothstep(-.28,-.16,q.y);
 float droplets=smoothstep(.37,.48,texture2D(tex1,coord).r-.5);
 float film=glass*(.095*frost+.039*grit+.38*droplets);
 float mist=smoothstep(-.28,-.17,q.y)*(1.-smoothstep(.0,.32,q.y))*.018;
 float alpha=edge*.54+film+mist;
 vec3 tint=(vec3(.31,.52,.78)*film+vec3(.56,.68,.86)*mist)/max(alpha,.001);
 gl_FragColor=vec4(tint,alpha);
 }`,{transparent:true,depthTest:false,depthWrite:false}),lensScene)
 lens.frustumCulled=false
 function reflection(){
 let old=c;c=glass.map.image.getContext('2d')
 box(0,0,512,120,grad(0,120,'#07101c','#1d3950','#0b0e17'))
 path('#111d2a',0,0,120,236,55,278,55,512,120)
 for(let i=0;i<62;i++){
 let k=1/(1+(i*3+dist)%93*.19)
 for(let d of [-1,1]){
 let x=256+d*k*324
 c.drawImage(wood.image,(i%4)*512,0,512,1024,x-k*103,55-k*358,k*206,k*443)
 if(i%3===0)box(256+d*251*k,55+43*k,4*k,3*k,'#ff6c48')
 }}
 box(0,0,512,120,'#03122283')
 c=old;glass.map.needsUpdate=true
 }
 let mirrorTime=-1, gaugeTime=-1
 const ambient=new T.HemisphereLight(0xb8cffa,0x6a483d,.42);cabinScene.add(ambient)
 const moon=new T.DirectionalLight(0x9ebeff,1.25);moon.position.set(-4,7,-4);cabinScene.add(moon)
 const bounce=new T.PointLight(0xff6a2a,11000,560,2);bounce.position.set(0,-297,-650);cabinScene.add(bounce)
 const passLight=new T.PointLight(0xffa456,0,1650,2);cabinScene.add(passLight)
 const front=new T.DirectionalLight(0xffdabd,.33);front.position.set(2,4,3);cabinScene.add(front)
 const cabinFill=new T.PointLight(0xff6e1d,7800,430,2)
 cabinFill.position.set(380,-380,-505);cabinScene.add(cabinFill)
 // Scene-linear render targets and a reduced-resolution highlight pyramid.
 const hdr=!!ctx.getExtension('EXT_color_buffer_float')
 const frameTarget=new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true})
 const glowTarget=new T.WebGLRenderTarget(1,1,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
 const down=new T.Scene(),finalPass=new T.Scene()
 const filter=(scene,code,uniforms)=>{const quad=mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'varying vec2 v;uniform sampler2D frame,glare;uniform float amount;uniform vec2 pixel;'+code
 }),scene);quad.frustumCulled=false}
 const source={frame:{value:frameTarget.texture},pixel:{value:new T.Vector2()}}
 const composite={...source,glare:{value:glowTarget.texture},amount:{value:1}}
 filter(down,`
 void main(){
 vec3 a=texture2D(frame,v+pixel).rgb+texture2D(frame,v-pixel).rgb;
 vec2 b=pixel*vec2(1.,-1.);
 a=(a+texture2D(frame,v+b).rgb+texture2D(frame,v-b).rgb)*.25;
 gl_FragColor=vec4(a*smoothstep(.135,.61,max(a.r,max(a.g,a.b))),1.);
 }`,source)
 filter(finalPass,`
 vec3 grade(vec3 x){
 return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);
 }
 void main(){
 vec3 col=texture2D(frame,v).rgb;
 // Only filter high-contrast edges, along their tangent.
 vec3 lum=vec3(.2126,.7152,.0722);
 vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
 float l=dot(texture2D(frame,v-dx).rgb,lum),r=dot(texture2D(frame,v+dx).rgb,lum);
 float t=dot(texture2D(frame,v+dy).rgb,lum),b=dot(texture2D(frame,v-dy).rgb,lum);
 vec2 edge=vec2(t-b,l-r);
 if(length(edge)>.022){
 vec2 stepUV=normalize(edge)*pixel*.64;
 col=mix(col,(texture2D(frame,v-stepUV).rgb+texture2D(frame,v+stepUV).rgb)*.5,.58);
 }
 if(amount>.0){
  vec3 halo=.42*textureLod(glare,v,1.).rgb+.35*textureLod(glare,v,2.4).rgb+.23*textureLod(glare,v,4.).rgb;
  col+=halo*.45;
 }
 vec3 film=grade(col*.86);
 col=mix(col,film,.49);
 col=pow(max(col,vec3(0.)),vec3(.4545))*vec3(.96,1.,1.05);
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 gl_FragColor=vec4(col+(grain-.5)*.009,1.);
 }`,composite)
 let quality=1,avg=0,frames=0,clock=0
 function pipeline(){
  gpu.info.reset();gpu.setRenderTarget(frameTarget)
  gpu.clear();gpu.render(forestScene,eye);gpu.clearDepth()
  gpu.render(cabinScene,driver);gpu.render(lensScene,driver)
  if(quality>.68){gpu.setRenderTarget(glowTarget);gpu.render(down,driver)}
  composite.amount.value=quality>.68?1:0
  gpu.setRenderTarget(null);gpu.render(finalPass,driver)
  window.frameBudget={calls:gpu.info.render.calls,triangles:gpu.info.render.triangles,...gpu.info.memory,quality}
  let t=performance.now()
  if(clock&&t-clock<1500&&!document.hidden&&!paused){avg+=t-clock;frames++}
  clock=t
  if(frames>=32){
   let ms=avg/frames
   if(ms>38&&quality>.64){quality=Math.max(.64,quality-.18);size=''}
   if(ms<19&&quality<1){quality=Math.min(1,quality+.09);size=''}
   avg=0;frames=0
  }
 }

 let prev='',size=''
 window.nightFrame=()=>{
 const id=view.width+'x'+view.height
 if(size!==id){
 size=id;const budget=matchMedia('(any-pointer:coarse)').matches?970000:1700000
 const scale=quality*Math.min(1,Math.sqrt(budget/(view.width*view.height)))
 gpu.setSize(Math.floor(view.width*scale),Math.floor(view.height*scale),false)
 frameTarget.setSize(out.width,out.height);glowTarget.setSize(Math.ceil(out.width/4),Math.ceil(out.height/4))
 source.pixel.value.set(1/out.width,1/out.height)
 for(let cam of [eye,driver]){
 cam.setViewOffset(view.width,view.height,0,view.height*.104,view.width,view.height)
 cam.updateProjectionMatrix()
 }}
 let values={at:dist,off:offset,heading:yaw,slope0:slope(dist),base:bend(dist),secs:time,vel:speed,spin:slope(dist)+yaw}
 for(let k in values)U[k].value=values[k]
 const k=Math.round((dist-12)/44),ahead=k*44+12-dist
 const lampOffset=(k%2?-5.35:5.35+17*ramp(228,279,(k*44+12)%1500)*(1-ramp(493,565,(k*44+12)%1500)))-offset
 passLight.position.set(lampOffset*137,310,-470-ahead*72)
 passLight.intensity=k%10>=5?260000/(1+lampOffset*lampOffset*.018)*Math.exp(-((ahead-1)**2)/48):0
 const roll=sin(dist*1.07)*.0015+sin(dist*.37)*.003
 eye.position.set(0,1.29+roll,0)
 eye.rotation.set(0,-yaw,.018*steer+.025*slip,'YXZ')
 driver.position.set(55+steer*8+slip*14,-13+2*sin(time*5),-32)
 if(time-gaugeTime>.041){gauges();gaugeTime=time}
 steering.rotation.z=-steer*.74-slip*.7
 poseHands()
 lightIndex=0
 for(const place of settlement)place()
 for(let i=lightIndex;i<6;i++)villageLights[i].set(1000,-1000)
 if(time-mirrorTime>.08){reflection();mirrorTime=time}
 let label=airing?'FM  '+dates[(indexFM-1)%dates.length]+'  2026':song.paused?'BMW   BUSINESS  CD':track.textContent.slice(0,19).toUpperCase()
 if(prev!==label){
 prev=label;let old=c;c=radio.map.image.getContext('2d')
 box(0,0,512,80,'#290d04');txt(label,256,55,36,'#fc7127','monospace');c=old;radio.map.needsUpdate=true
 }
 pipeline()
 if(!out.isConnected){view.after(out);view.hidden=true;out.id='night';out.onclick=view.onclick}
 }
 out.addEventListener('webglcontextlost',()=>{window.nightFrame=null;out.remove();view.hidden=false})
}
window.loadingScene=true
init().catch(console.error).finally(()=>{window.loadingScene=false;dirty=true})
setTimeout(()=>{window.loadingScene=false},9000)
