/* BIO-REVIVE 360 Brain AI Core (refined): smooth folded brain hologram + neurons, synapses, travelling signals,
   firing waves and a scan band. No extra rings or shapes. Used on the homepage hero, classic boot and cinematic neural intro. */
(function(){'use strict';
const PV=`attribute vec3 aC;attribute float aS;uniform float uPx,uT,uScan,uI;uniform vec4 uW;varying vec3 vC;varying float vB;
void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float sc=exp(-pow((position.y-uScan)*5.,2.)),wv=exp(-pow((distance(position,uW.xyz)-uW.w*1.7)*5.,2.))*max(0.,1.-uW.w/1.5);float fl=.55+.45*sin(uT*(1.5+aS*4.)+aS*40.);
vB=(.4+fl*.6+sc*2.6+wv*3.2)*uI;vC=mix(aC,vec3(.8,1.,.95),min(1.,sc*.7+wv));gl_PointSize=uPx*(1.+aS*1.6+sc*1.6+wv*1.8)*(3.4/-mv.z);gl_Position=projectionMatrix*mv;}`;
const PF='varying vec3 vC;varying float vB;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;if(r>1.)discard;float a=exp(-r*r*3.5);gl_FragColor=vec4(vC*vB*a,a);}';
const TV='attribute float aD;varying vec3 vN,vV,vP;varying float vD;void main(){vD=aD;vP=position;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}';
const TF=`uniform float uScan,uT,uI;uniform vec4 uW;varying vec3 vN,vV,vP;varying float vD;
void main(){vec3 n=normalize(vN),v=normalize(vV),L=normalize(vec3(.5,.8,.6)),H=normalize(L+v);float nl=max(dot(n,L),0.),f=pow(1.-max(dot(n,v),0.),2.5),ao=smoothstep(.1,.6,vD),sp=pow(max(dot(n,H),0.),60.)*smoothstep(.2,.8,vD);
 float sc=exp(-pow((vP.y-uScan)*7.,2.)),wv=exp(-pow((distance(vP,uW.xyz)-uW.w*1.7)*5.,2.))*max(0.,1.-uW.w/1.5);
 vec3 tis=mix(vec3(.5,.3,.38),vec3(.95,.72,.78),vD);tis=mix(tis,vec3(.62,.5,.7),smoothstep(.1,-.4,vP.y)*.5);
 vec3 col=tis*(.22+nl*.85)*ao*.9+vec3(1.,.85,.8)*sp*.55+vec3(1.,.5,.4)*pow(f,1.5)*.12*nl+vec3(.1,.9,.8)*f+vec3(.4,1.,.9)*(sc*1.5+wv*1.8)+vec3(.2,.5,1.)*pow(f,3.)*.5*(.5+.5*sin(uT*2.+vP.y*6.));
 gl_FragColor=vec4(col*uI,clamp(.3+f*.9+sc*.5+wv*.5,0.,.92));}`;
const C1=[.17,.96,.7],C2=[.3,.55,1],C3=[.78,.4,1],mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function gy(x,y,z){const g=Math.sin(x*7+3*Math.sin(y*5+z*2))+Math.sin(y*8+3*Math.sin(z*6+x))+Math.sin(z*7+3*Math.sin(x*5+y*3)),s=Math.sin(g*1.25);return Math.sqrt(s*s+.02)}
function cerebrum(x,y,z){let px=x*.88,py=y*.68,pz=z*1.2;const fr=Math.max(0,pz)/1.2;px*=1-.16*fr*fr;py*=1-.1*fr;
 if(py<0){const tb=Math.exp(-Math.pow((pz-.05)/.5,2));px*=1+.17*tb*(-py/.68);py*=.55;py-=.04*tb}
 px+=px>0?.028:-.028;const f=gy(px,py,pz),sy=py-(.12-.32*(pz-.1)),syl=Math.exp(-Math.pow(sy/.045,2))*Math.min(1,Math.abs(px)/.5),k=1+.065*Math.pow(f,.55)-.05*syl;
 return[px*k,py*k,pz*k,f*(1-.7*syl)]}
const cereb=(x,y,z)=>{const px=x*.5,py=-.52+y*.2,pz=-.82+z*.36;return[px,py,pz,.3+.55*Math.abs(Math.sin(py*70+px*5))]},stem=(x,y,z)=>[x*.1,-.52+y*.3,-.35+z*.1,.8];
function lobe(T,fn,seg,mat){const g=new T.SphereGeometry(1,seg,seg*.75|0),p=g.attributes.position,D=new Float32Array(p.count);
 for(let i=0;i<p.count;i++){const q=fn(p.getX(i),p.getY(i),p.getZ(i));p.setXYZ(i,q[0],q[1],q[2]);D[i]=q[3]}
 g.setAttribute('aD',new T.BufferAttribute(D,1));g.computeVertexNormals();
 const nm=g.attributes.normal,M=new Map(),key=i=>Math.round(p.getX(i)*1e4)+','+Math.round(p.getY(i)*1e4)+','+Math.round(p.getZ(i)*1e4); /* weld seam + poles so shading is perfectly smooth */
 for(let i=0;i<p.count;i++){const k=key(i),a=M.get(k)||[0,0,0];a[0]+=nm.getX(i);a[1]+=nm.getY(i);a[2]+=nm.getZ(i);M.set(k,a)}
 for(let i=0;i<p.count;i++){const a=M.get(key(i)),l=Math.hypot(a[0],a[1],a[2])||1;nm.setXYZ(i,a[0]/l,a[1]/l,a[2]/l)}
 return new T.Mesh(g,mat)}
function brainNodes(n){const P=[],C=[],S=[];
 for(let i=0;i<n;i++){let x,y,z;do{x=Math.random()*2-1;y=Math.random()*2-1;z=Math.random()*2-1}while(x*x+y*y+z*z>1||x*x+y*y+z*z<.01);const l=Math.hypot(x,y,z);x/=l;y/=l;z/=l;let q=i%9===0?cereb(x,y,z):cerebrum(x,y,z),px=q[0],py=q[1],pz=q[2];
  if(i%9&&Math.random()<.17){const f=.45+Math.random()*.4;px*=f;py*=f;pz*=f}
  P.push(px,py,pz);const t=(pz+1.2)/2.4,c=t<.5?mixc(C1,C2,t*2):mixc(C2,C3,(t-.5)*2);C.push(...c);S.push(Math.random())}
 return{P,C,S}}
function pts(T,P,C,S,U){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aC',new T.Float32BufferAttribute(C,3));g.setAttribute('aS',new T.Float32BufferAttribute(S,1));
 const p=new T.Points(g,new T.ShaderMaterial({uniforms:U,vertexShader:PV,fragmentShader:PF,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));p.frustumCulled=false;return p}
function make(cv,o){const T=BR3D.THREE,r=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,powerPreference:'low-power'});r.setClearColor(0,0);r.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
 const sc=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.1,100),B=brainNodes(o.n),px=(o.px||3)*Math.min(devicePixelRatio||1,1.75),UW={value:new T.Vector4(0,0,0,9)};
 const mk=k=>({uPx:{value:px*k},uT:{value:0},uScan:{value:-9},uI:{value:1},uW:UW}),U=mk(1),U2=mk(.8);U2.uW={value:new T.Vector4(0,0,0,9)};
 const grp=new T.Group();sc.add(grp);grp.add(pts(T,B.P,B.C,B.S,U));
 const TM=new T.ShaderMaterial({uniforms:{uScan:U.uScan,uT:U.uT,uI:U.uI,uW:UW},vertexShader:TV,fragmentShader:TF,transparent:true,depthWrite:false});
 grp.add(lobe(T,cerebrum,176,TM),lobe(T,cereb,48,TM),lobe(T,stem,24,TM));
 /* glowing nucleus: soft cluster of light, no hard shape */
 const NP=[],NC=[],NS=[];for(let i=0;i<70;i++){const a=Math.random()*6.283,b=Math.acos(Math.random()*2-1),d=Math.pow(Math.random(),1.6)*.2;NP.push(d*Math.sin(b)*Math.cos(a),d*Math.cos(b)*1.2,d*Math.sin(b)*Math.sin(a));NC.push(.7,1,.9);NS.push(.9+Math.random()*.1)}grp.add(pts(T,NP,NC,NS,U2));
 /* synapses + travelling signals */
 const m=Math.min(o.n,o.m),E=[],adj=[],LP=[],LC=[];for(let i=0;i<m;i++)adj[i]=[];
 for(let i=0;i<m;i++){const a=i*3,d=[];for(let j=0;j<m;j++){if(j===i)continue;const b=j*3,dx=B.P[a]-B.P[b],dy=B.P[a+1]-B.P[b+1],dz=B.P[a+2]-B.P[b+2];d.push([dx*dx+dy*dy+dz*dz,j])}
  d.sort((p,q)=>p[0]-q[0]);for(let k=0;k<2;k++){const j=d[k][1],b=j*3,e=[i,j];E.push(e);adj[i].push(e);LP.push(B.P[a],B.P[a+1],B.P[a+2],B.P[b],B.P[b+1],B.P[b+2]);LC.push(B.C[a],B.C[a+1],B.C[a+2],B.C[b],B.C[b+1],B.C[b+2])}}
 const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(LP,3));lg.setAttribute('color',new T.Float32BufferAttribute(LC,3));
 grp.add(new T.LineSegments(lg,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false})));
 const AR=[],AP=[],AC=[],ns=Math.min(o.n,400);
 for(let a=0;a<(o.arcs||0);a++){const i=Math.floor(Math.random()*ns)*3,j=Math.floor(Math.random()*ns)*3;if(B.P[i]*B.P[j]>0&&a%2)continue;const A=[B.P[i],B.P[i+1],B.P[i+2]],Z=[B.P[j],B.P[j+1],B.P[j+2]],M=[(A[0]+Z[0])*.1,(A[1]+Z[1])*.3+.1,(A[2]+Z[2])*.25],pl=[];
  for(let k=0;k<=20;k++){const u=k/20,w=1-u;pl.push([w*w*A[0]+2*w*u*M[0]+u*u*Z[0],w*w*A[1]+2*w*u*M[1]+u*u*Z[1],w*w*A[2]+2*w*u*M[2]+u*u*Z[2]]);if(k){AP.push(...pl[k-1],...pl[k]);AC.push(.17,.96,.7,.3,.55,1)}}AR.push(pl)}
 if(AR.length){const ag=new T.BufferGeometry();ag.setAttribute('position',new T.Float32BufferAttribute(AP,3));ag.setAttribute('color',new T.Float32BufferAttribute(AC,3));grp.add(new T.LineSegments(ag,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.18,blending:T.AdditiveBlending,depthWrite:false})))}
 const na=Math.min(AR.length,40),aq=[];for(let i=0;i<na;i++)aq.push({a:AR[Math.floor(Math.random()*AR.length)],t:Math.random(),v:.25+Math.random()*.4});
 const apg=na?pts(T,new Array(na*3).fill(0),Array(na).fill([.8,1,.95]).flat(),Array(na).fill(1.6),U2):null;if(apg)grp.add(apg);
 function arcPulse(dt){if(!apg)return;const at=apg.geometry.attributes.position;aq.forEach((q,i)=>{q.t+=dt*q.v;if(q.t>=1){q.t=0;q.a=AR[Math.floor(Math.random()*AR.length)]}const f=q.t*20,k=Math.floor(f),u=f-k,A=q.a[k],Bq=q.a[Math.min(20,k+1)];at.setXYZ(i,A[0]+(Bq[0]-A[0])*u,A[1]+(Bq[1]-A[1])*u,A[2]+(Bq[2]-A[2])*u)});at.needsUpdate=true}
 const pc=[],ps=[],pu=[];for(let i=0;i<o.pulses;i++){pc.push(.8,1,.95);ps.push(1.2+Math.random()*.6);pu.push({e:E[Math.floor(Math.random()*E.length)],t:Math.random(),v:.35+Math.random()*.6})}
 const pg=pts(T,new Array(o.pulses*3).fill(0),pc,ps,U2);grp.add(pg);const pa=pg.geometry.attributes.position;
 /* neural dust */
 const D=[],DC=[],DS=[];for(let i=0;i<o.dust;i++){const a=Math.random()*6.283,b=Math.acos(Math.random()*2-1),rr=(o.full?2.6:2.2)+Math.random()*(o.full?5:1.2);D.push(rr*Math.sin(b)*Math.cos(a),rr*Math.cos(b)*.8,rr*Math.sin(b)*Math.sin(a));DC.push(.25,.6,.8);DS.push(Math.random()*.6)}
 const dust=o.dust?pts(T,D,DC,DS,U2):null;if(dust)sc.add(dust);
 let cw=0,ch=0,mx=0,my=0,last=performance.now(),fireT=-9;addEventListener('pointermove',e=>{mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1},{passive:true});
 return{frame(t,wv){wv=wv||0;const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
   const w=cv.clientWidth,h=cv.clientHeight;if(w&&h&&(w!==cw||h!==ch)){cw=w;ch=h;r.setSize(w,h,false);cam.aspect=w/h;cam.position.set(0,.15,o.full?(w/h<1?5.6:4.3):3.9);cam.lookAt(0,0,0);cam.updateProjectionMatrix()}
   grp.scale.setScalar((o.full?1.28:1)*(1+.016*Math.sin(t*2.2)));grp.position.y=Math.sin(t*1.2)*.06;grp.rotation.y=t*(.24+Math.min(wv,6)*.05)+mx*.4;grp.rotation.x=.12+my*.15+Math.sin(t*.5)*.03;if(dust)dust.rotation.y=t*.02;
   if(t-fireT>2.3){fireT=t;const k=Math.floor(Math.random()*o.n)*3;UW.value.set(B.P[k],B.P[k+1],B.P[k+2],0)}UW.value.w=t-fireT;U2.uW.value.copy(UW.value);
   U.uScan.value=Math.sin(t*1.05)*.7;U.uT.value=U2.uT.value=t;U.uI.value=U2.uI.value=1+Math.min(1,wv/8)*.9;
   pu.forEach((p,i)=>{p.t+=dt*p.v;if(p.t>=1){p.t=0;const nx=adj[p.e[1]];p.e=nx&&nx.length?nx[Math.floor(Math.random()*nx.length)]:E[Math.floor(Math.random()*E.length)]}
    const a=p.e[0]*3,b=p.e[1]*3;pa.setXYZ(i,B.P[a]+(B.P[b]-B.P[a])*p.t,B.P[a+1]+(B.P[b+1]-B.P[a+1])*p.t,B.P[a+2]+(B.P[b+2]-B.P[a+2])*p.t)});pa.needsUpdate=true;arcPulse(dt);
   r.render(sc,cam)}}}
function hero(host,mini){if(!host||!window.BR3D||!BR3D.THREE)return;
 try{const cv=document.createElement('canvas');cv.className='bc';cv.setAttribute('aria-hidden','true');host.appendChild(cv);host.classList.add('has-core');
  const S=make(cv,{n:mini?1100:2800,m:mini?260:560,pulses:mini?30:80,dust:0,arcs:mini?0:46,px:mini?2.6:3}),t0=performance.now();let vis=true;
  if('IntersectionObserver' in window)new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(host);
  (function loop(){requestAnimationFrame(loop);if(!vis||document.hidden)return;try{S.frame((performance.now()-t0)/1000,0)}catch(e){}})()}catch(e){console.warn('BRCore hero',e)}}
function cine(old){const T=window.BR3D&&BR3D.THREE;if(!T||!old)return{ok:false};
 const S={ok:true,ready:false},cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:0;display:none';old.after(cv);S.cv=cv;let B,t0=0;const small=Math.min(innerWidth,innerHeight)<700;
 setTimeout(()=>{try{B=make(cv,{n:small?1800:3400,m:small?420:700,pulses:small?70:130,dust:small?80:200,arcs:small?24:50,px:3.4,full:true});cv.addEventListener('webglcontextlost',e=>{e.preventDefault();S.ok=false;S.ready=false;cv.remove();old.style.display=''});S.ready=true;cv.style.display='block';old.style.display='none'}catch(e){console.warn('BRCore cine',e);S.ok=false;cv.remove()}},60);
 S.reset=t=>{t0=t};S.frame=(tt,wv)=>{if(S.ok&&S.ready)B.frame(Math.max(0,tt-t0),wv)};return S}
window.BRCore={hero,cine};
})();
