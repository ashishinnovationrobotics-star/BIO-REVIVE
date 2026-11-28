/* BIO-REVIVE lip-sync engine.
   Converts the spoken sentence into a viseme timeline (Latin + all Indic scripts), keeps it locked to the
   browser voice via word-boundary events and learned speaking speed, then drives the avatar's viseme / jaw /
   lip morph targets with coarticulation, plus natural blinking, eye saccades, brows, smile and head motion. */
(function(){
'use strict';
const V=['sil','PP','FF','TH','DD','kk','CH','SS','nn','RR','aa','E','I','O','U'];
/* jaw, funnel, pucker, smile, stretch */
const SH={sil:[0,0,0,0,0],PP:[0,0,0,0,0],FF:[.06,0,0,0,0],TH:[.12,0,0,0,0],DD:[.12,0,0,0,.05],kk:[.16,0,0,0,0],CH:[.1,.4,.25,0,0],SS:[.06,0,0,.12,.25],nn:[.1,0,0,0,0],RR:[.12,.3,.3,0,0],aa:[.5,0,0,0,0],E:[.28,0,0,.2,.25],I:[.12,0,0,.28,.35],O:[.34,.6,.4,0,0],U:[.1,.5,.7,0,0]};
const WT={PP:.5,FF:.6,TH:.6,DD:.5,kk:.5,CH:.7,SS:.65,nn:.5,RR:.55,aa:1.1,E:1,I:.9,O:1.1,U:.9,sil:.4};
const LET={a:'aa',e:'E',i:'I',o:'O',u:'U',b:'PP',p:'PP',m:'PP',f:'FF',v:'FF',t:'DD',d:'DD',l:'DD',n:'nn',k:'kk',c:'kk',g:'kk',q:'kk',x:'kk',s:'SS',z:'SS',j:'CH',r:'RR',w:'U',y:'I'};
const NAME={a:'E I',b:'PP I',c:'SS I',d:'DD I',e:'I',f:'E FF',g:'CH I',h:'E CH',i:'aa I',j:'CH E I',k:'kk E I',l:'E DD',m:'E PP',n:'E nn',o:'O U',p:'PP I',q:'kk U',r:'aa RR',s:'E SS',t:'DD I',u:'I U',v:'I',w:'DD aa U',x:'E kk SS',y:'U aa I',z:'I SS'};
const DIG={igh:'I',th:'TH',sh:'CH',ch:'CH',ph:'FF',ng:'nn',ck:'kk',ee:'I',ea:'I',oo:'U',ou:'O',ow:'O',oa:'O',ai:'E',ay:'E',ie:'I',qu:'kk'};
function latin(w,out){
 const s=w.toLowerCase().replace(/[^a-z]/g,'');if(!s)return;
 if(s.length===1){if(s==='a'&&w!=='A')out.push('aa');else NAME[s].split(' ').forEach(v=>out.push(v));return}
 for(let i=0;i<s.length;){
  const t3=s.substr(i,3),t2=s.substr(i,2),c=s[i];
  if(DIG[t3]){out.push(DIG[t3]);i+=3;continue}
  if(DIG[t2]){out.push(DIG[t2]);i+=2;continue}
  if(c==='e'&&i===s.length-1&&i>1&&!'aeiou'.includes(s[i-1])){i++;continue}
  if(c==='c'&&'eiy'.includes(s[i+1]||'')){out.push('SS');i++;continue}
  if(c==='h'){i++;continue}
  out.push(LET[c]||'sil');i++}}
/* Indic blocks share the same internal layout (ISCII order), so one table serves Hindi, Bengali, Tamil, Telugu and more */
const IV=['a_','aa','I','I','U','U','RR','nn','E','E','E','E','O','O','O','O'];
const MT={0x3e:'aa',0x3f:'I',0x40:'I',0x41:'U',0x42:'U',0x43:'RR',0x44:'RR',0x45:'E',0x46:'E',0x47:'E',0x48:'E',0x49:'O',0x4a:'O',0x4b:'O',0x4c:'O'};
function indic(w,out){
 const cs=[...w];
 for(let i=0;i<cs.length;i++){
  const c=cs[i].codePointAt(0);
  if(c<0x900||c>0xD7F){latin(cs[i],out);continue}
  const o=c&127;
  if(o>=5&&o<=0x14){out.push(IV[o-5]);continue}
  if(o>=0x15&&o<=0x39){
   const v=o<=0x19?'kk':o<=0x1e?'CH':o<=0x23?'DD':o<=0x27?'TH':o<=0x29?'nn':o<=0x2e?'PP':o===0x2f?'I':o<=0x31?'RR':o<=0x34?'DD':o===0x35?'FF':o<=0x38?'SS':null;
   if(v)out.push(v);
   const n=cs[i+1]?cs[i+1].codePointAt(0):0,no=n&127,ind=n>=0x900&&n<=0xD7F;
   if(ind&&no>=5&&!(no>=0x3c&&no<=0x4d))out.push('a_');
   continue}
  if(MT[o]){out.push(MT[o]);continue}
  if(o===2)out.push('nn')}}
function build(text){
 const tl=[],words=[];let cum=0;
 const push=(v,w)=>{tl.push({v:v==='a_'?'aa':v,c:cum,w});cum+=w};
 const re=/\S+/g;let m;
 while((m=re.exec(text))){
  const tok=m[0],vs=[];
  if(/[\u0900-\u0D7F]/.test(tok))indic(tok,vs);else latin(tok,vs);
  words.push({ci:m.index,c:cum});
  vs.forEach(v=>push(v,v==='a_'?.5:(WT[v]||.6)));
  const l=tok[tok.length-1];
  push('sil',/[.!?।]/.test(l)?1.8:/[,;:]/.test(l)?1:.32)}
 return{tl,words,total:cum}}

const cal={},st={};V.forEach(v=>st[v]=0);
let beat=0,mode='idle',lvl=0,cur=null,smile=0,brow=0,nod=0;
const blink={t:-1,next:2},gaze={x:0,y:0,tx:0,ty:0,next:1};
function begin(text,lang,estMs,key){
 const b=build(text);cur=Object.assign(b,{key:key||lang,t0:performance.now(),started:false,bw:-1,bt:0,bpos:0,i:0,active:true});
 cur.rate=cal[cur.key]||cur.total/Math.max(1,estMs/1000);smile=.45}
function start(){if(cur){cur.t0=performance.now();cur.started=true}}
function boundary(ci){
 if(!cur)return;let w=-1;
 for(let i=0;i<cur.words.length;i++){if(cur.words[i].ci<=ci)w=i;else break}
 if(w<0)return;cur.bw=w;cur.bt=performance.now();cur.bpos=cur.words[w].c;cur.started=true;
 beat=Math.random()<.6?1:beat;if(Math.random()<.35)brow=.4;if(Math.random()<.3)nod=1}
function end(natural){
 if(!cur)return;const el=(performance.now()-cur.t0)/1000;
 if(natural&&cur.started&&el>1&&cur.total){const r=cur.total/el;cal[cur.key]=cal[cur.key]?cal[cur.key]*.5+r*.5:r}
 cur.active=false}
function stop(){cur=null}
function position(now){
 const c=cur;let p;
 if(c.bw>=0){p=c.bpos+(now-c.bt)/1000*c.rate;const nx=c.words[c.bw+1],cap=(nx?nx.c:c.total)+.25;if(p>cap)p=cap}
 else p=(now-c.t0)/1000*c.rate;
 return Math.min(p,c.total)}
const ex=(dt,tau)=>1-Math.exp(-dt/tau);
function rot(b,x,y,z){if(b)b.o.rotation.set(b.b.x+x,b.b.y+y,b.b.z+z)}

const MALE=/\bmale\b|ravi|hemant|prabhat|david|mark|guy|alex|daniel|fred|rishi|george|james|ryan|thomas|brian|eric|liam|madhur|valluvar|mohan|sagar|pallab/i,FEMN=/female|woman|aria|jenny|neerja|swara|sonia|libby|samantha|karen|veena|heera|priya|zira|kalpana|lekha|tessa|moira|fiona|susan|hazel|ava|allison|serena|kanya|amala|sangeeta|raveena|shruti|emma|michelle|jane|kajal|pallavi|swati/i;
window.BRVoicePick=function(l,code){const vs=speechSynthesis.getVoices();if(!vs.length)return null;const n=x=>x.lang.toLowerCase().replace('_','-'),pool=vs.filter(v=>n(v).startsWith(l));if(!pool.length)return null;
 const sc=v=>(/natural|neural|online|premium|enhanced/i.test(v.name)?12:0)+(FEMN.test(v.name)?7:0)-(MALE.test(v.name)?14:0)+(n(v)===code.toLowerCase()?3:0)+(l==='en'&&/aria|jenny|neerja|libby|sonia|samantha|google uk english female/i.test(v.name)?4:0)+(/microsoft|google|apple/i.test(v.name)?2:0)-(/espeak|compact/i.test(v.name+v.voiceURI)?10:0);
 return pool.sort((a,b)=>sc(b)-sc(a))[0]};
window.BRVoiceTune=function(u,s){const q=/\?\s*$/.test(s),e=/!\s*$/.test(s);u.rate=.93+Math.random()*.05;u.pitch=(q?1.16:e?1.14:1.08)+(Math.random()-.5)*.05;u.volume=1};
function aim(b,c,x,y,z,k){const T=BR3D.THREE;b.updateWorldMatrix(true,false);c.updateWorldMatrix(true,false);const a=new T.Vector3().setFromMatrixPosition(b.matrixWorld),d=new T.Vector3().setFromMatrixPosition(c.matrixWorld).sub(a).normalize(),q=new T.Quaternion().setFromUnitVectors(d,new T.Vector3(x,y,z).normalize()),wq=new T.Quaternion(),pq=new T.Quaternion();b.getWorldQuaternion(wq);b.parent.getWorldQuaternion(pq);b.quaternion.slerp(pq.invert().multiply(q.multiply(wq)),k)}
function body(B,t,dt,spk){const s=spk?1:0;beat*=Math.exp(-dt/.35);
 rot(B.Spine,0,Math.sin(t*.45)*.05*s,Math.sin(t*.35)*.025*s);
 const ref=B.Spine2||B.Spine1;if(!ref)return;ref.o.updateWorldMatrix(true,false);
 const arm=(N,ph)=>{const A=B[N+'Arm']||B[N+'UpperArm'],F=B[N+'ForeArm'],Hd=B[N+'Hand'];if(!A||!F||!A.o.parent)return;A.o.updateWorldMatrix(true,false);
  const sd=A.o.matrixWorld.elements[12]>=ref.o.matrixWorld.elements[12]?1:-1,act=s*Math.pow(Math.max(0,Math.sin(t*.9+ph)),.6),w=Math.sin(t*2.3+ph*2)*.5+Math.sin(t*3.7+ph)*.3;
  aim(A.o,F.o,sd*(.22+.16*act),-.92+.62*act,.12+.5*act,.13);
  if(Hd){aim(F.o,Hd.o,sd*(.05-.18*act*w),-.5+.85*act+.3*beat*act,.8,.15);Hd.o.rotation.z=Hd.b.z+w*.3*act}};
 arm('Left',0);arm('Right',2.4)}
function frame(rig,bones,t,dt){
 if(!rig)return;
 const now=performance.now(),a={};V.forEach(v=>a[v]=0);
 const speaking=!!(cur&&cur.active&&(cur.started||now-cur.t0<1500)&&cur.started);
 let amp=.9;
 if(speaking){
  const p=position(now),tl=cur.tl;let i=cur.i;
  while(i<tl.length-1&&tl[i+1].c<=p)i++;while(i>0&&tl[i].c>p)i--;cur.i=i;
  const s=tl[i],f=Math.min(1,(p-s.c)/s.w);a[s.v]=1;
  const nx=tl[i+1];if(nx&&f>.6)a[nx.v]=Math.max(a[nx.v],(f-.6)/.4*.55);
  amp=.88+.18*Math.sin(t*3.1)*Math.sin(t*1.3)}
 for(const v of V){st[v]+=(a[v]-st[v])*ex(dt,a[v]>st[v]?(v==='PP'?.02:.03):.055)}
 let jaw=0,fun=0,puc=0,smi=0,str=0;
 for(const v of V){const s=st[v],h=SH[v];jaw+=s*h[0];fun+=s*h[1];puc+=s*h[2];smi+=s*h[3];str+=s*h[4]}
 smile*=Math.exp(-dt/2.2);brow*=Math.exp(-dt/.5);nod*=Math.exp(-dt/.45);
 const set=(n,v)=>{for(const o of rig){const i=o.morphTargetDictionary[n];if(i!==undefined)o.morphTargetInfluences[i]=v}};
 for(const v of V)set('viseme_'+v,v==='sil'?0:st[v]*amp*(v==='PP'?1:.9));
 set('jawOpen',jaw*amp*.55);set('mouthClose',st.PP*.75);set('mouthPressLeft',st.PP*.35);set('mouthPressRight',st.PP*.35);set('mouthRollLower',st.FF*.4);set('mouthShrugUpper',st.FF*.2);set('tongueOut',st.TH*.22);set('mouthLowerDownLeft',jaw*.25);set('mouthLowerDownRight',jaw*.25);set('mouthFunnel',fun*amp*.5);set('mouthPucker',puc*amp*.5);
 const sm=(speaking?.16+.05*Math.sin(t*.4):.1)+smile*.35+smi*.4;
 set('mouthSmileLeft',sm);set('mouthSmileRight',sm);set('mouthStretchLeft',str*.3);set('mouthStretchRight',str*.3);
 set('cheekSquintLeft',sm*.35);set('cheekSquintRight',sm*.35);
 set('browInnerUp',.1+brow*.45+smile*.2+(mode==='thinking'?.25:0)+(mode==='listening'?.1:0));set('browOuterUpLeft',brow*.3+smile*.15);set('browOuterUpRight',brow*.3+smile*.15);
 if(blink.t<0&&t>blink.next)blink.t=0;
 let bl=0;
 if(blink.t>=0){blink.t+=dt;const d=blink.t/.16;bl=d<.35?d/.35:Math.max(0,1-(d-.35)/.65);if(d>=1){blink.t=-1;blink.next=t+(Math.random()<.15?.14:1.8+Math.random()*3.6)}}
 set('eyeBlinkLeft',bl);set('eyeBlinkRight',bl);
 if(mode==='thinking'){gaze.tx=-.22;gaze.ty=.22;gaze.next=t+.5}else if(mode==='listening'){gaze.tx=0;gaze.ty=0;gaze.next=t+.4;if(lvl>.12&&Math.random()<.03)nod=.8;if(lvl>.2)brow=Math.max(brow,.25)}else if(t>gaze.next){gaze.tx=(Math.random()-.5)*.5;gaze.ty=(Math.random()-.5)*.3;gaze.next=t+.7+Math.random()*2.2;if(speaking&&Math.random()<.6){gaze.tx*=.3;gaze.ty*=.3}}
 gaze.x+=(gaze.tx-gaze.x)*ex(dt,.05);gaze.y+=(gaze.ty-gaze.y)*ex(dt,.05);
 const gx=gaze.x,gy=gaze.y;
 set('eyeLookOutLeft',Math.max(0,-gx));set('eyeLookInRight',Math.max(0,-gx));set('eyeLookInLeft',Math.max(0,gx));set('eyeLookOutRight',Math.max(0,gx));
 set('eyeLookUpLeft',Math.max(0,gy));set('eyeLookUpRight',Math.max(0,gy));set('eyeLookDownLeft',Math.max(0,-gy));set('eyeLookDownRight',Math.max(0,-gy));
 if(bones){
  const sp=speaking?1:.4,n=nod*.07,hy=Math.sin(t*.55)*.05*sp+Math.sin(t*.23)*.03,hx=Math.sin(t*.4)*.02+n,hz=Math.sin(t*.31)*.015+(mode==='listening'?.045:0),br=Math.sin(t*1.25)*.006;
  rot(bones.Head,hx*.6,hy*.6,hz*.6);rot(bones.Neck,hx*.4,hy*.4,hz*.4);rot(bones.Spine1,br+beat*.03,Math.sin(t*.6)*.03*sp,0);rot(bones.Spine2,br+beat*.02,0,0);body(bones,t,dt,speaking)}}
window.BRLip={setState:s=>{mode=s},level:v=>{lvl=v},begin,start,boundary,end,stop,frame,get speaking(){return !!(cur&&cur.active&&cur.started)}};
})();
