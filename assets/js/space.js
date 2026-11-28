/* BIO-REVIVE 360° — realistic space engine. Fully procedural (no downloads), works offline.
   Needs BR3D.THREE from assets/vendor/br3d.js. Falls back to the original 2D starfield if WebGL fails. */
(function(){
'use strict';
const NOISE=`
float hsh(float n){return fract(sin(n)*43758.5453123);}
float vnoise(vec3 x){vec3 p=floor(x),f=fract(x);f=f*f*(3.-2.*f);float n=p.x+p.y*57.+113.*p.z;
return mix(mix(mix(hsh(n),hsh(n+1.),f.x),mix(hsh(n+57.),hsh(n+58.),f.x),f.y),mix(mix(hsh(n+113.),hsh(n+114.),f.x),mix(hsh(n+170.),hsh(n+171.),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vnoise(p);p=p*2.02+vec3(11.7,5.3,8.1);a*=.5;}return s;}
vec3 dirUv(vec2 uv){float lo=(uv.x-.5)*6.2831853,la=(uv.y-.5)*3.1415927;return vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo));}
`;
const FSV='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const SKY=`varying vec2 vUv;
void main(){vec3 d=dirUv(vUv);
 vec3 gp=normalize(vec3(.35,.8,.5));float g=dot(d,gp);
 float band=exp(-g*g*34.),core=exp(-g*g*120.);
 vec3 gc=normalize(vec3(.7,-.2,-.55));float toC=max(dot(d,gc),0.);
 float dust=fbm(d*5.+vec3(3.,1.,7.)),dust2=fbm(d*13.+dust*2.);
 float lane=smoothstep(.46,.72,fbm(d*8.+2.3))*exp(-g*g*200.);
 vec3 warm=vec3(1.,.8,.58),cool=vec3(.5,.65,1.);
 float st=band*(.3+.7*dust2)*(.5+1.*pow(toC,3.));
 vec3 col=mix(cool,warm,toC)*st*.28;
 col+=warm*core*toC*toC*.3*(.6+.4*dust);
 col*=1.-.85*lane;
 col+=vec3(.5,.12,.4)*smoothstep(.56,.86,fbm(d*2.2+vec3(9.,4.,1.)))*.09*(1.-.6*band);
 col+=vec3(.1,.28,.6)*smoothstep(.58,.9,fbm(d*2.7+vec3(2.,8.,5.)))*.11;
 col+=vec3(.7,.8,1.)*pow(fbm(d*55.),5.)*.9*band;
 gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(.4545)),1.);}`;
const EARTH=`varying vec2 vUv;
void main(){vec3 d=dirUv(vUv);
 float h=fbm(d*1.7+3.)*.78+fbm(d*6.2)*.22;
 float lat=abs(d.y);
 float land=smoothstep(.505,.52,h);
 float ice=smoothstep(.8,.88,lat+(fbm(d*9.)-.5)*.14);
 float elev=smoothstep(.52,.74,h);
 float arid=smoothstep(.4,.62,fbm(d*2.3+8.))*(1.-smoothstep(.35,.95,lat))*smoothstep(.1,.3,lat);
 vec3 veg=mix(vec3(.010,.032,.008),vec3(.03,.05,.012),fbm(d*14.));
 vec3 lc=mix(veg,vec3(.32,.2,.09),arid);
 lc=mix(lc,vec3(.11,.095,.085),smoothstep(.55,.8,elev+(fbm(d*20.)-.5)*.2));
 lc=mix(lc,vec3(.75,.78,.82),ice);
 vec3 oc=mix(vec3(.002,.011,.045),vec3(.004,.045,.11),smoothstep(.36,.515,h));
 oc=mix(oc,vec3(.7,.75,.8),ice*.85);
 vec3 col=mix(oc,lc,land);
 gl_FragColor=vec4(pow(col,vec3(.4545)),(1.-land)*(1.-ice));}`;
const CLOUD=`varying vec2 vUv;
void main(){vec3 d=dirUv(vUv);
 vec3 q=d*2.6;float w=fbm(q*.6+4.)*2.2;
 float c=fbm(q+vec3(w,w*.7,-w)+9.);
 float bands=.5+.5*sin(d.y*9.+fbm(d*3.)*4.);
 c=smoothstep(.46,.74,c*(.82+.3*bands));
 float h=fbm(d*1.7+3.)*.78+fbm(d*6.2)*.22;
 float land=smoothstep(.505,.52,h),lat=abs(d.y);
 float pop=smoothstep(.52,.74,fbm(d*5.+17.))*(1.-smoothstep(.35,.82,lat))*land;
 float lights=pop*pow(fbm(d*70.),5.)*28.;
 gl_FragColor=vec4(c,clamp(lights,0.,1.),0.,1.);}`;
const VP=`varying vec2 vUv;varying vec3 vN,vP;
void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 wp=modelMatrix*vec4(position,1.);vP=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`;
const FP=`uniform sampler2D tS,tC;uniform vec3 uSun;varying vec2 vUv;varying vec3 vN,vP;
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP),L=normalize(uSun);
 float nl=dot(N,L),dl=max(nl,0.);
 vec4 s=texture2D(tS,vUv);vec4 cl=texture2D(tC,vUv);vec3 alb=pow(s.rgb,vec3(2.2));
 vec3 col=alb*dl*3.4;
 vec3 H=normalize(L+V);col+=vec3(1.,.9,.75)*pow(max(dot(N,H),0.),120.)*s.a*smoothstep(0.,.1,nl)*14.;
 float fr=pow(1.-max(dot(N,V),0.),4.);col+=vec3(.05,.12,.25)*fr*s.a*dl*3.;
 col*=1.-cl.r*.35*smoothstep(0.,.3,nl);
 col+=vec3(1.,.62,.28)*cl.g*smoothstep(.06,-.14,nl)*1.4*(1.-cl.r*.75);
 col+=alb*vec3(.35,.12,.04)*8.*smoothstep(0.,.25,nl)*(1.-smoothstep(.1,.55,nl));
 col+=alb*.05;
 float rim=pow(1.-max(dot(N,V),0.),2.6);
 vec3 sky=mix(vec3(.18,.42,1.),vec3(1.,.5,.22),(1.-smoothstep(0.,.45,nl))*smoothstep(-.25,.1,nl));
 col+=sky*rim*(smoothstep(-.35,.5,nl)*1.7+.02);
 gl_FragColor=vec4(col,1.);}`;
const FC=`uniform sampler2D tC;uniform vec3 uSun;uniform float uRot;varying vec2 vUv;varying vec3 vN,vP;
void main(){float c=texture2D(tC,vUv+vec2(uRot,0.)).r;vec3 N=normalize(vN),L=normalize(uSun);float nl=dot(N,L),dl=max(nl,0.);
 vec3 col=vec3(1.,.97,.95)*(dl*3.4+.012);
 col=mix(col,vec3(1.,.5,.25)*dl*3.,(1.-smoothstep(0.,.3,nl))*.7*step(0.,nl));
 gl_FragColor=vec4(col,c*.92);}`;
const FA=`uniform vec3 uSun;uniform float uR,uRs;varying vec3 vP;
void main(){vec3 ro=cameraPosition,rd=normalize(vP-ro);
 float b=length(cross(ro,rd));float h=clamp((b-uR)/(uRs-uR),0.,1.);
 float g=exp(-h*3.4)*(1.-h);
 vec3 tp=normalize(ro+rd*dot(-ro,rd));float sl=dot(tp,uSun);
 float day=smoothstep(-.3,.45,sl);
 float tw=smoothstep(-.28,0.,sl)*(1.-smoothstep(0.,.4,sl));
 vec3 c=mix(vec3(.22,.5,1.),vec3(1.,.48,.16),tw);
 float fw=pow(max(dot(rd,uSun),0.),5.);
 gl_FragColor=vec4(c*g*(day*1.8+.03)*(1.+fw*7.),1.);}`;
const PV='varying vec3 vN,vP,vO;void main(){vO=normalize(position);vN=normalize(mat3(modelMatrix)*normal);vec4 wp=modelMatrix*vec4(position,1.);vP=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}';
const PF=`uniform vec3 uSun,uA,uB,uAtm;uniform float uBand,uSeed,uCr;varying vec3 vN,vP,vO;
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP),L=normalize(uSun);float nl=dot(N,L),dl=max(nl,0.);vec3 d=vO;float f=fbm(d*3.+uSeed),f2=fbm(d*11.+uSeed*2.),t;
 if(uBand>0.){float y=d.y*uBand+f*1.6+f2*.35;t=.5+.5*sin(y);t=mix(t,fbm(vec3(d.x*2.,y*.5,d.z*2.)+uSeed),.35);float st=1.-smoothstep(0.,.06,length((d-normalize(vec3(.8,-.25,.5)))*vec3(1.,2.4,1.)));t=mix(t,.98,st*step(11.,uBand));}
 else{t=f*.8+f2*.4;float c=abs(fbm(d*24.+uSeed)-.5)*2.;t-=uCr*smoothstep(.12,0.,c)*.55;}
 vec3 alb=mix(uA,uB,clamp(t,0.,1.));vec3 col=alb*dl*3.3+alb*.02;
 float fr=pow(1.-max(dot(N,V),0.),3.);col+=uAtm*fr*(smoothstep(-.3,.6,nl)*1.5+.02);gl_FragColor=vec4(col,1.);}`;
const RV='varying vec2 vR;void main(){vR=position.xy;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}';
const RF=`uniform float uIn,uOut;uniform vec3 uC;varying vec2 vR;
void main(){float r=(length(vR)-uIn)/(uOut-uIn);float b=.5+.5*sin(r*70.+sin(r*13.)*2.)*(.6+.4*sin(r*23.));float gap=smoothstep(0.,.03,abs(r-.62));
 float a=smoothstep(0.,.05,r)*(1.-smoothstep(.93,1.,r))*(.35+.65*b)*gap;gl_FragColor=vec4(uC*(.8+.6*b)*3.,a*.85);}`;
const BRIGHT=`uniform sampler2D t;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb;float l=max(max(c.r,c.g),c.b);gl_FragColor=vec4(c*smoothstep(1.,1.6,l),1.);}`;
const BLUR=`uniform sampler2D t;uniform vec2 d;varying vec2 vUv;
void main(){vec3 s=texture2D(t,vUv).rgb*.227027;
 s+=(texture2D(t,vUv+d*1.3846).rgb+texture2D(t,vUv-d*1.3846).rgb)*.3162162;
 s+=(texture2D(t,vUv+d*3.2308).rgb+texture2D(t,vUv-d*3.2308).rgb)*.0702703;
 gl_FragColor=vec4(s,1.);}`;
const COMP=`uniform sampler2D tS,tB1,tB2;uniform vec2 uSunUV;uniform float uVis,uAsp,uTime,uWarpF;varying vec2 vUv;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 uv=vUv,c=uv-.5;vec2 off=c*dot(c,c)*.012*(1.+uWarpF);
 vec3 col=vec3(texture2D(tS,uv+off).r,texture2D(tS,uv).g,texture2D(tS,uv-off).b);
 col+=texture2D(tB1,uv).rgb*.55+texture2D(tB2,uv).rgb*.9;
 vec2 toC=vec2(.5)-uSunUV;
 for(int i=0;i<5;i++){float fi=float(i);vec2 g=uSunUV+toC*(.22+fi*.34);float dd=length((uv-g)*vec2(uAsp,1.));
  float rr=.02+.012*fi+.02*fract(fi*.37);
  float ring=(1.-smoothstep(0.,.006,abs(dd-rr)))*.5+(1.-smoothstep(0.,rr,dd))*.12;
  col+=mix(vec3(1.,.6,.3),vec3(.3,.6,1.),fract(fi*.41))*ring*.35*uVis;}
 float sd=length((uv-uSunUV)*vec2(uAsp,1.));
 col+=vec3(1.,.8,.55)*pow(max(0.,1.-sd*1.5),3.)*.25*uVis;
 col=pow(aces(col),vec3(1./2.2));
 col*=mix(.55,1.,1.-smoothstep(.35,1.15,length(c*vec2(uAsp*.8,1.)*1.6)));
 col+=(fract(sin(dot(uv+fract(uTime),vec2(12.9898,78.233)))*43758.5453)-.5)*.018;
 gl_FragColor=vec4(col,1.);}`;
const SD='varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SDF='uniform sampler2D t;uniform float g,uInv;varying vec3 vD;void main(){vec3 d=normalize(vD);vec2 uv=vec2(atan(d.z,d.x)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.1415927+.5);gl_FragColor=vec4(pow(pow(texture2D(t,uv).rgb,vec3(2.2))*g,vec3(uInv)),1.);}';
const STV='attribute float aM;attribute vec3 aC;uniform float uPx,uT;varying vec3 vC;varying float vM;void main(){vC=aC;float tw=.86+.14*sin(uT*(2.+aM*5.)+position.x*.01);vM=aM*tw;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=uPx*(1.+aM*3.2)*tw;}';
const STF='uniform float uInv;varying vec3 vC;varying float vM;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;float core=exp(-r*r*5.);float sp=(exp(-abs(p.x)*40.)*exp(-abs(p.y)*6.)+exp(-abs(p.y)*40.)*exp(-abs(p.x)*6.))*step(.75,vM)*.5;gl_FragColor=vec4(pow(vC*(core+sp)*(.25+vM*1.8),vec3(uInv)),1.);}';
const WV='attribute float aE,aM;uniform float uScroll,uDepth,uLen,uLine;varying float vA;void main(){vec3 p=position;p.z=mod(p.z+uScroll,uDepth)-uDepth;p.z-=aE*uLen;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float d=-mv.z;vA=(1.-aE*uLine)*smoothstep(uDepth,uDepth*.7,d)*smoothstep(1.,12.,d)*(.4+aM);gl_PointSize=1.6+aM*1.8;}';
const WF='uniform float uI;varying float vA;void main(){gl_FragColor=vec4(vec3(.72,.86,1.)*vA*uI,1.);}';

function bake(T,r,frag,w,h){
 const rt=new T.WebGLRenderTarget(w,h,{type:T.UnsignedByteType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,generateMipmaps:false});
 const m=new T.ShaderMaterial({vertexShader:FSV,fragmentShader:NOISE+frag,depthTest:false,depthWrite:false});
 const q=new T.Mesh(new T.PlaneGeometry(2,2),m);q.frustumCulled=false;const s=new T.Scene();s.add(q);
 r.setRenderTarget(rt);r.render(s,new T.OrthographicCamera(-1,1,1,-1,0,1));r.setRenderTarget(null);
 q.geometry.dispose();m.dispose();return rt.texture}
function skyDome(T,tex,gain,inv){
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{t:{value:tex},g:{value:gain},uInv:{value:inv}},vertexShader:SD,fragmentShader:SDF});
 const s=new T.Mesh(new T.SphereGeometry(20000,32,16),m);s.renderOrder=-10;s.frustumCulled=false;return s}
function stars(T,n,px,inv){
 const pos=new Float32Array(n*3),mag=new Float32Array(n),col=new Float32Array(n*3),gp=new T.Vector3(.35,.8,.5).normalize(),v=new T.Vector3();
 const pal=[[1,.72,.52],[1,.88,.74],[.92,.94,1],[.74,.82,1],[.62,.72,1]];
 for(let i=0;i<n;i++){v.set(Math.random()*2-1,Math.random()*2-1,Math.random()*2-1);const l=v.lengthSq();if(l>1||l<.01){i--;continue}v.normalize();
  if(Math.random()<.55)v.addScaledVector(gp,-v.dot(gp)*(.55+Math.random()*.4)).normalize();
  pos.set([v.x*15000,v.y*15000,v.z*15000],i*3);mag[i]=Math.pow(Math.random(),4);col.set(pal[Math.floor(Math.random()*5)],i*3)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('aM',new T.BufferAttribute(mag,1));g.setAttribute('aC',new T.BufferAttribute(col,3));
 const p=new T.Points(g,new T.ShaderMaterial({uniforms:{uPx:{value:px},uT:{value:0},uInv:{value:inv}},vertexShader:STV,fragmentShader:STF,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 p.frustumCulled=false;return p}
function warpObj(T,n,lines){
 const P=[],E=[],M=[];
 for(let i=0;i<n;i++){const a=Math.random()*6.2832,rad=8+Math.sqrt(Math.random())*140,z=-Math.random()*600,m=Math.random(),x=Math.cos(a)*rad,y=Math.sin(a)*rad;
  P.push(x,y,z);E.push(0);M.push(m);if(lines){P.push(x,y,z);E.push(1);M.push(m)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aE',new T.Float32BufferAttribute(E,1));g.setAttribute('aM',new T.Float32BufferAttribute(M,1));
 const u={uScroll:{value:0},uDepth:{value:600},uLen:{value:.4},uLine:{value:lines?1:0},uI:{value:lines?1.4:.5}};
 const m=new T.ShaderMaterial({uniforms:u,vertexShader:WV,fragmentShader:WF,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const o=lines?new T.LineSegments(g,m):new T.Points(g,m);o.frustumCulled=false;o.userData.u=u;return o}
const sstep=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
function glow(T,stops){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),g=x.createRadialGradient(128,128,0,128,128,128);stops.forEach(([o,k])=>g.addColorStop(o,k));x.fillStyle=g;x.fillRect(0,0,256,256);return new T.CanvasTexture(c)}
const isSmall=()=>Math.min(innerWidth,innerHeight)<700||/Android|iPhone|iPad|Mobi/i.test(navigator.userAgent);

/* ---------- intro space scene ---------- */
function create(){
 const T=window.BR3D&&BR3D.THREE,old=document.getElementById('cWarp');if(!T||!old)return{ok:false};
 const S={ok:true,ready:false},cv=document.createElement('canvas');let r;
 cv.id='cSpace3d';cv.setAttribute('aria-hidden','true');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:0;display:none';old.after(cv);
 try{r=new T.WebGLRenderer({canvas:cv,antialias:false,alpha:false,powerPreference:'high-performance'})}catch(e){cv.remove();return{ok:false}}
 const fail=()=>{if(S.ok){S.ok=false;S.ready=false;cv.remove();old.style.display=''}};
 r.debug.onShaderError=fail;cv.addEventListener('webglcontextlost',e=>{e.preventDefault();fail()});
 const R=637,ALT=70,eHor=-Math.acos(R/(R+ALT)),sun=new T.Vector3(0,0,-1),cam=new T.PerspectiveCamera(55,1,1,40000),sc=new T.Scene();
 let PL=[],planet,cloud,sprites,warpP,warpL,qm,qs,qc,rtS,rA,rB,rC,rD,mBr,mBl,mCo,U,hdrT,cw=0,ch=0,fov=55,uS=0,last=performance.now(),tt0=0,mx=0,my=0,sCore,sH1,sH2,sStr;
 addEventListener('pointermove',e=>{mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1},{passive:true});
 function pass(m,t){qm.material=m;r.setRenderTarget(t);r.render(qs,qc)}
 function blur(src,dst,k){mBl.uniforms.t.value=src.texture;mBl.uniforms.d.value.set(k/src.width,0);pass(mBl,dst)}
 function build(){
  hdrT=(r.extensions.has('EXT_color_buffer_float')||r.extensions.has('EXT_color_buffer_half_float'))?T.HalfFloatType:T.UnsignedByteType;
  const sm=isSmall(),eS=bake(T,r,EARTH,sm?1024:2048,sm?512:1024),eC=bake(T,r,CLOUD,sm?1024:2048,sm?512:1024),skyT=bake(T,r,SKY,sm?1024:1536,sm?512:768);
  cam.rotation.order='YXZ';cam.position.set(0,R+ALT,0);sc.add(cam);
  const sg=new T.Group();sg.position.copy(cam.position);sg.add(skyDome(T,skyT,.6,1),stars(T,sm?4500:8000,2*Math.min(devicePixelRatio||1,1.5),1));sc.add(sg);S.sky=sg;
  planet=new T.Mesh(new T.SphereGeometry(R,128,96),new T.ShaderMaterial({uniforms:{tS:{value:eS},tC:{value:eC},uSun:{value:sun}},vertexShader:VP,fragmentShader:FP}));
  cloud=new T.Mesh(new T.SphereGeometry(R*1.006,96,72),new T.ShaderMaterial({uniforms:{tC:{value:eC},uSun:{value:sun},uRot:{value:0}},vertexShader:VP,fragmentShader:FC,transparent:true,depthWrite:false}));
  const atm=new T.Mesh(new T.SphereGeometry(R*1.035,96,72),new T.ShaderMaterial({uniforms:{uSun:{value:sun},uR:{value:R},uRs:{value:R*1.035}},vertexShader:VP,fragmentShader:FA,side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  sc.add(planet,cloud,atm);
   [{dir:[-.62,.07,-.78],d:11000,r:430,a:0xa88b5e,b:0xf0e2b8,band:10,seed:5,sp:.07,atm:0x2a2418,ring:0xd9c7a0},
    {dir:[-.12,.10,-.99],d:9500,r:520,a:0x9a6e48,b:0xeedcc0,band:14,seed:3,sp:.09,atm:0x2a1c10},
    {dir:[-.35,-.07,-.93],d:7000,r:170,a:0x7a2e16,b:0xd58f5a,cr:.8,seed:7,sp:.05,atm:0x401810},
    {dir:[.62,.03,-.78],d:4000,r:120,a:0x606066,b:0xd2d2d6,cr:1,seed:1,sp:.03,atm:0x080808}].forEach(o=>{
    const g=new T.Group(),U={uSun:{value:sun},uA:{value:new T.Color(o.a)},uB:{value:new T.Color(o.b)},uAtm:{value:new T.Color(o.atm)},uBand:{value:o.band||0},uSeed:{value:o.seed},uCr:{value:o.cr||0}};
    const m=new T.Mesh(new T.SphereGeometry(o.r,64,48),new T.ShaderMaterial({uniforms:U,vertexShader:PV,fragmentShader:NOISE+PF}));g.add(m);
    if(o.ring){const rg=new T.Mesh(new T.RingGeometry(o.r*1.35,o.r*2.3,128),new T.ShaderMaterial({uniforms:{uIn:{value:o.r*1.35},uOut:{value:o.r*2.3},uC:{value:new T.Color(o.ring)}},vertexShader:RV,fragmentShader:RF,transparent:true,depthWrite:false,side:T.DoubleSide}));rg.rotation.set(Math.PI/2-.42,0,.15);g.add(rg)}
    g.position.set(...o.dir).normalize().multiplyScalar(o.d).add(cam.position);m.rotation.z=.2;g.userData={m,sp:o.sp};sc.add(g);PL.push(g)});
  const spr=(tex,dt,rgb,sx,sy)=>{const m=new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,depthTest:dt,blending:T.AdditiveBlending,toneMapped:false});m.color.setRGB(rgb[0],rgb[1],rgb[2],T.LinearSRGBColorSpace);const s=new T.Sprite(m);s.scale.set(sx,sy,1);sc.add(s);return s};
  const core=glow(T,[[0,'rgba(255,255,255,1)'],[.18,'rgba(255,244,220,.95)'],[.4,'rgba(255,200,130,.25)'],[1,'rgba(255,160,80,0)']]),
        halo=glow(T,[[0,'rgba(255,220,170,.55)'],[.25,'rgba(255,170,100,.2)'],[.6,'rgba(255,120,60,.05)'],[1,'rgba(255,100,50,0)']]),
        str=glow(T,[[0,'rgba(170,200,255,.9)'],[.3,'rgba(120,160,255,.35)'],[1,'rgba(80,120,255,0)']]);
  sCore=spr(core,true,[7,6,4.6],150,150);sH1=spr(halo,false,[1.5,1.05,.65],1500,1500);sH2=spr(halo,false,[.55,.38,.22],6500,6500);sStr=spr(str,false,[.6,.85,1.6],8000,110);
  sprites=[sCore,sH1,sH2,sStr];
  warpP=warpObj(T,sm?900:1800,false);warpL=warpObj(T,sm?1400:2800,true);cam.add(warpP,warpL);
  const mk=(f,u)=>new T.ShaderMaterial({vertexShader:FSV,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false});
  mBr=mk(BRIGHT,{t:{value:null}});mBl=mk(BLUR,{t:{value:null},d:{value:new T.Vector2()}});
  U={tS:{value:null},tB1:{value:null},tB2:{value:null},uSunUV:{value:new T.Vector2(.5,.5)},uVis:{value:0},uAsp:{value:1},uTime:{value:0},uWarpF:{value:0}};mCo=mk(COMP,U);
  qm=new T.Mesh(new T.PlaneGeometry(2,2),mBr);qm.frustumCulled=false;qs=new T.Scene();qs.add(qm);qc=new T.OrthographicCamera(-1,1,1,-1,0,1);
  resize()}
 function resize(){
  const W=innerWidth,H=innerHeight,d=Math.max(.7,Math.min(devicePixelRatio||1,1.5,Math.sqrt(2.4e6/(W*H)))),w=Math.max(4,Math.floor(W*d)),h=Math.max(4,Math.floor(H*d));
  if(w===cw&&h===ch)return;cw=w;ch=h;r.setPixelRatio(1);r.setSize(w,h,false);cam.aspect=W/H;cam.updateProjectionMatrix();
  [rtS,rA,rB,rC,rD].forEach(x=>x&&x.dispose());
  const mk=(sw,sh,dep)=>new T.WebGLRenderTarget(Math.max(2,sw|0),Math.max(2,sh|0),{type:hdrT,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:!!dep,generateMipmaps:false});
  rtS=mk(w,h,1);rA=mk(w/2,h/2);rB=mk(w/2,h/2);rC=mk(w/4,h/4);rD=mk(w/4,h/4);U.uAsp.value=W/H}
 S.reset=t=>{tt0=t};
 S.frame=function(tt,wv){
  if(!S.ok||!S.ready)return;
  const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;resize();
  const t=Math.max(0,tt-tt0),e=(-31+11*(1-Math.exp(-t/22)))*Math.PI/180,az=.42*Math.min(1,cam.aspect);
  sun.set(Math.sin(az)*Math.cos(e),Math.sin(e),-Math.cos(az)*Math.cos(e));
  cam.rotation.set(-.314+Math.sin(t*.05)*.008+my*.012,Math.sin(t*.07)*.025-mx*.03+(wv>6?(Math.random()-.5)*.003*wv/28:0),Math.sin(t*.04)*.01);
  const nf=55+Math.min(40,Math.max(0,(wv-3)*1.6));if(Math.abs(nf-fov)>.05){fov=nf;cam.fov=nf;cam.updateProjectionMatrix()}
  cam.updateMatrixWorld(true);
  planet.rotation.y=t*.004;PL.forEach(g=>g.userData.m.rotation.y=t*g.userData.sp);cloud.rotation.y=t*.0056;S.sky.rotation.y=t*.002;
  const sp=sun.clone().multiplyScalar(9000).add(cam.position);sprites.forEach(s=>s.position.copy(sp));
  const vis=sstep(eHor-.014,eHor+.02,e),np=sp.clone().project(cam),fe=np.z>1?0:Math.min(1,Math.max(0,(1.6-Math.max(Math.abs(np.x),Math.abs(np.y)))/.8));
  sH1.material.opacity=.2+.8*vis;sH2.material.opacity=.15+.55*vis;sStr.material.opacity=.05+.95*vis*fe;
  const v=30*(.4+wv);uS+=v*dt;
  warpP.visible=wv<2.5;warpL.visible=wv>=2.5;
  [warpP,warpL].forEach(o=>{o.userData.u.uScroll.value=uS;o.userData.u.uLen.value=Math.max(.4,v*.06)});
  S.sky.children[1].material.uniforms.uT.value=t;
  r.setClearColor(0x000000,1);r.setRenderTarget(rtS);r.clear();r.render(sc,cam);
  mBr.uniforms.t.value=rtS.texture;pass(mBr,rA);
  blur(rA,rB,1);mBl.uniforms.d.value.set(0,1/rB.height);mBl.uniforms.t.value=rB.texture;pass(mBl,rA);
  mBl.uniforms.t.value=rA.texture;mBl.uniforms.d.value.set(0,0);pass(mBl,rC);
  blur(rC,rD,2.5);mBl.uniforms.t.value=rD.texture;mBl.uniforms.d.value.set(0,2.5/rD.height);pass(mBl,rC);
  blur(rC,rD,5);mBl.uniforms.t.value=rD.texture;mBl.uniforms.d.value.set(0,5/rD.height);pass(mBl,rC);
  U.tS.value=rtS.texture;U.tB1.value=rA.texture;U.tB2.value=rC.texture;U.uSunUV.value.set(np.x*.5+.5,np.y*.5+.5);U.uVis.value=vis*fe;U.uTime.value=(now/1000)%10;U.uWarpF.value=Math.min(1,wv/28);
  pass(mCo,null)};
 setTimeout(()=>{try{build();S.ready=true;cv.style.display='block';old.style.display='none'}catch(e){console.warn('BRSpace',e);fail()}},60);
 return S}

/* ---------- homepage background: Milky Way + stars, paused while the intro plays ---------- */
function bg(cv){
 const T=window.BR3D&&BR3D.THREE;if(!T||!cv)return{ok:false};
 let r;try{r=new T.WebGLRenderer({canvas:cv,antialias:false,alpha:false,powerPreference:'low-power'})}catch(e){return{ok:false}}
 const S={ok:true},sc=new T.Scene(),cam=new T.PerspectiveCamera(62,1,1,40000),g=new T.Group(),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let st,cw=0,ch=0,lastR=0;
 const fail=()=>{S.ok=false;cv.style.display='none'};r.debug.onShaderError=fail;cv.addEventListener('webglcontextlost',e=>{e.preventDefault();fail()});
 const intro=()=>{const c=document.getElementById('cine');return !!c&&c.style.display!=='none'&&!c.classList.contains('reveal')};
 function size(){const W=innerWidth,H=innerHeight;if(W===cw&&H===ch)return;cw=W;ch=H;r.setPixelRatio(1);r.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix()}
 function draw(now){if(!S.ok)return;requestAnimationFrame(draw);if(document.hidden||intro()||now-lastR<33)return;lastR=now;size();
  const t=now/1000;g.rotation.y=t*.003+scrollY*.00012;g.rotation.x=scrollY*.00005;st.material.uniforms.uT.value=t;r.render(sc,cam)}
 setTimeout(()=>{try{const sm=isSmall();st=stars(T,sm?2200:3600,1.7,.4545);g.add(skyDome(T,bake(T,r,SKY,sm?768:1024,sm?384:512),.5,.4545),st);sc.add(g);size();
  cv.style.display='block';r.render(sc,cam);if(!reduce)requestAnimationFrame(draw);addEventListener('resize',()=>{size();r.render(sc,cam)})}catch(e){console.warn('BRSpace bg',e);fail()}},250);
 return S}
window.BRSpace={create,bg};
})();
