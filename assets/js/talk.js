/* BIO-REVIVE Talk engine: mic (Web Speech) -> brain -> voice + lip-sync. Anyone can speak to the guide.
   Languages: English, Hindi, Bengali, Tamil, Telugu. Brain: offline knowledge base, or your own endpoint (see README). */
(function(){'use strict';
const $=id=>document.getElementById(id),SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const LC={en:'en-IN',hi:'hi-IN',bn:'bn-IN',ta:'ta-IN',te:'te-IN'};
const G={en:"Hello! I am your A I guide. Ask me anything about BIO-REVIVE, or tap the mic and just talk to me.",hi:"नमस्ते! मैं आपकी ए आई गाइड हूँ। बायो-रिवाइव के बारे में कुछ भी पूछिए, या माइक दबाकर सीधे बात कीजिए।",bn:"নমস্কার! আমি আপনার এ আই গাইড। বায়ো-রিভাইভ সম্পর্কে যা খুশি জিজ্ঞাসা করুন।",ta:"வணக்கம்! நான் உங்கள் ஏ ஐ வழிகாட்டி. எதை வேண்டுமானாலும் கேளுங்கள்.",te:"నమస్తే! నేను మీ ఏ ఐ గైడ్‌ని. ఏదైనా అడగండి."};
const NF={en:"I am not sure about that one. You can ask who built this lab, what the modules do, or about general wellness.",hi:"इस बारे में मुझे पक्का पता नहीं। आप पूछ सकते हैं कि लैब किसने बनाई, मॉड्यूल क्या करते हैं, या सामान्य सेहत के बारे में।",bn:"দুঃখিত, আমি নিশ্চিত নই। ল্যাব, নির্মাতা বা সুস্থতা নিয়ে জিজ্ঞাসা করুন।",ta:"மன்னிக்கவும், எனக்கு உறுதியாகத் தெரியவில்லை. ஆய்வகம் பற்றி கேளுங்கள்.",te:"క్షమించండి, నాకు ఖచ్చితంగా తెలియదు. ల్యాబ్ గురించి అడగండి."};
const EM={en:"This could be an emergency. Please call 1 1 2 or 1 0 8 right now, or go to the nearest hospital. I am only an education guide.",hi:"यह आपात स्थिति हो सकती है। कृपया अभी 112 या 108 पर कॉल करें, या नज़दीकी अस्पताल जाएँ। मैं केवल शिक्षा गाइड हूँ।",bn:"এটি জরুরি অবস্থা হতে পারে। এখনই ১১২ বা ১০৮ নম্বরে ফোন করুন।",ta:"இது அவசரநிலையாக இருக்கலாம். உடனே 112 அல்லது 108 ஐ அழையுங்கள்.",te:"ఇది అత్యవసరం కావచ్చు. వెంటనే 112 లేదా 108 కి కాల్ చేయండి."};
const EMR=/chest pain|can'?t breathe|cannot breathe|heart attack|stroke|suicid|overdose|unconscious|severe bleeding|सीने में दर्द|साँस नहीं|सांस नहीं|दिल का दौरा|आत्महत्या|বুকে ব্যথা|শ্বাস নিতে|நெஞ்சு வலி|ఛాతీ నొప్పి/i;
const KB=[
[/hello|hi\b|hey|namaste|good (morning|evening|afternoon)|नमस्ते|हेलो|नमस्कार|নমস্কার|வணக்கம்|నమస్తే/i,"Hello! Great to talk with you. How can I help?","नमस्ते! आपसे बात करके अच्छा लगा। मैं कैसे मदद करूँ?"],
[/who (made|built|created|developed)|founder|creator|ashish|amrendra|mva|किसने|बनाया|संस्थापक|आशीष|अमरेंद्र|কে বানিয়েছে|யார் உருவாக்கினார்|ఎవరు తయారు/i,"BIO-REVIVE 360 was built by M V A Robotics Innovation Organisation, a student led initiative of Jharkhand Rai University, Ranchi, under the leadership of Ashish Kumar, Director and Founder, and the mentorship of Doctor Kumar Amrendra Sir.","बायो-रिवाइव 360 को एम वी ए रोबोटिक्स इनोवेशन ऑर्गनाइज़ेशन ने बनाया है, जो झारखंड राय यूनिवर्सिटी, राँची की छात्र पहल है। नेतृत्व आशीष कुमार का है, और मार्गदर्शन डॉक्टर कुमार अमरेंद्र सर का।"],
[/what is this|about (this|the) lab|bio.?revive|tell me about|यह क्या|क्या है|लैब के बारे/i,"BIO-REVIVE 360 is the Future Health Intelligence Lab. It combines artificial intelligence, health data analytics and I o T sensors to explain wellness indicators in simple language. It is for education and research only.","बायो-रिवाइव 360 फ्यूचर हेल्थ इंटेलिजेंस लैब है। यह ए आई, हेल्थ डेटा और आई ओ टी सेंसर से सेहत के संकेत आसान भाषा में समझाती है। यह केवल शिक्षा और शोध के लिए है।"],
[/quantum|qubit|क्वांटम/i,"The quantum circuit simulator lets you apply gates to two qubits and watch superposition and entanglement change the probabilities live.","क्वांटम सर्किट सिमुलेटर में आप दो क्यूबिट पर गेट लगाकर सुपरपोज़िशन और एंटैंगलमेंट को लाइव देख सकते हैं।"],
[/swarm|agent|एजेंट/i,"The agent swarm shows several small A I agents splitting a task, working together and merging their results.","एजेंट स्वार्म में कई छोटे ए आई एजेंट काम बाँटकर साथ मिलकर नतीजे जोड़ते दिखते हैं।"],
[/\brag\b|retrieval|vector|आर ए जी/i,"Retrieval augmented generation first finds the most relevant documents using vectors, then lets the language model answer from them, which keeps answers grounded.","आर ए जी पहले वेक्टर से सबसे प्रासंगिक दस्तावेज़ ढूँढता है, फिर भाषा मॉडल उन्हीं के आधार पर जवाब देता है।"],
[/face|चेहरा|फेस/i,"Face intelligence analyses facial signals for wellness cues. It is a demonstration and not a diagnosis.","फेस इंटेलिजेंस चेहरे के संकेतों से सेहत के संकेत देखता है। यह प्रदर्शन है, निदान नहीं।"],
[/mri|brain|ब्रेन|एम आर आई/i,"The brain M R I module explains scan analysis visually. It is for learning, not for medical decisions.","ब्रेन एम आर आई मॉड्यूल स्कैन विश्लेषण को दृश्य रूप में समझाता है। यह सीखने के लिए है, चिकित्सा निर्णय के लिए नहीं।"],
[/hardware|sensor|iot|सेंसर|हार्डवेयर/i,"The hardware page covers the I o T sensors, like heart rate, temperature and oxygen, that feed the lab with live data.","हार्डवेयर पेज में हृदय गति, तापमान और ऑक्सीजन जैसे आई ओ टी सेंसर हैं जो लैब को लाइव डेटा देते हैं।"],
[/trinity|ट्रिनिटी/i,"Trinity A I is the Health A I Analyzer and Health Guide. It explains your wellness indicators in simple words.","ट्रिनिटी ए आई हेल्थ एनालाइज़र और हेल्थ गाइड है। यह आपके सेहत के संकेत सरल शब्दों में समझाता है।"],
[/water|hydrat|पानी|জল|தண்ணீர்|నీళ్లు/i,"Most adults do well with about two to three litres of fluids a day, more in heat or exercise. Needs vary, so ask your doctor if you have a medical condition.","ज़्यादातर वयस्कों को रोज़ लगभग दो से तीन लीटर तरल चाहिए, गर्मी या कसरत में ज़्यादा। किसी बीमारी में डॉक्टर से पूछें।"],
[/sleep|नींद|ঘুম|தூக்கம்|నిద్ర/i,"Adults generally need seven to nine hours of sleep. A fixed schedule, less screen time at night and a cool dark room help.","वयस्कों को आम तौर पर सात से नौ घंटे की नींद चाहिए। तय समय, रात में कम स्क्रीन और ठंडा अँधेरा कमरा मदद करते हैं।"],
[/stress|anxi|तनाव|चिंता/i,"For stress, try slow breathing for a few minutes, a short walk, and talking to someone you trust. If it feels heavy for many days, please speak to a professional.","तनाव में कुछ मिनट धीमी साँसें, छोटी सैर और भरोसेमंद व्यक्ति से बात मदद करती है। कई दिन भारी लगे तो विशेषज्ञ से मिलें।"],
[/exercise|workout|walk|कसरत|व्यायाम/i,"Aim for about one hundred fifty minutes of moderate activity a week, such as brisk walking, plus two days of strength work.","हफ़्ते में लगभग 150 मिनट मध्यम गतिविधि, जैसे तेज़ चलना, और दो दिन ताक़त वाली कसरत का लक्ष्य रखें।"],
[/diagnos|medicine|doctor|symptom|fever|pain|दवा|बुखार|दर्द|डॉक्टर/i,"I cannot diagnose or prescribe. I can explain general wellness, but for symptoms or medicines please see a qualified doctor.","मैं निदान या दवा नहीं बता सकती। मैं सामान्य जानकारी दे सकती हूँ, लेकिन लक्षणों या दवा के लिए योग्य डॉक्टर से मिलें।"],
[/thank|धन्यवाद|शुक्रिया|ধন্যবাদ|நன்றி|ధన్యవాదాలు/i,"You are most welcome!","आपका बहुत स्वागत है!"],
[/how are you|कैसी हो|कैसे हो|आप कैसे/i,"I am running smoothly, thank you for asking! How are you?","मैं बिल्कुल ठीक हूँ, पूछने के लिए शुक्रिया! आप कैसे हैं?"],
[/your name|who are you|तुम कौन|आप कौन|नाम/i,"I am the BIO-REVIVE A I guide, a talking assistant for this lab.","मैं बायो-रिवाइव की ए आई गाइड हूँ, इस लैब की बोलने वाली सहायक।"],
[/\btime\b|\bdate\b|\bday\b|समय|तारीख/i,null,null]];
let lang='en',rec=null,on=false,say_id=0,talking=false,actx,an,buf,voices=[];
const det=t=>/[\u0900-\u097F]/.test(t)?'hi':/[\u0980-\u09FF]/.test(t)?'bn':/[\u0B80-\u0BFF]/.test(t)?'ta':/[\u0C00-\u0C7F]/.test(t)?'te':null;
const LS=/(speak|talk|switch|बोलो|बात करो)\s*(in\s*)?(english|hindi|bengali|bangla|tamil|telugu|हिंदी|अंग्रेज़ी|अंग्रेजी)/i,LM={english:'en',hindi:'hi',bengali:'bn',bangla:'bn',tamil:'ta',telugu:'te','हिंदी':'hi','अंग्रेज़ी':'en','अंग्रेजी':'en'};
function local(t,l){const m=t.match(LS);if(m){lang=LM[m[3].toLowerCase()]||lang;$('tkL').value=lang;if(on)restart();return lang==='hi'?'ठीक है, अब हिंदी में बात करते हैं।':'Sure, switching language.'}
 for(const [re,en,hi] of KB)if(re.test(t)){if(en===null){const d=new Date();return 'It is '+d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})+', '+d.toLocaleDateString([], {weekday:'long',day:'numeric',month:'long'})+'.'}
  return l==='hi'?hi:en}
 return NF[l]||NF.en}
async function remote(t,l){let u='';try{u=localStorage.getItem('brBrain')||''}catch(e){}if(!u)return null;
 try{const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:t,lang:l,history:hist.slice(-8)})});const j=await r.json();return j.reply||j.text||null}catch(e){return null}}
const hist=[];
/* ---- UI ---- */
const css=document.createElement('style');css.textContent=`#tk{position:fixed;left:254px;bottom:14px;z-index:71;width:340px;max-width:calc(100vw - 28px);display:none;flex-direction:column;gap:8px;padding:10px;border:1px solid #22d3ee55;border-radius:14px;background:#050c16f2;backdrop-filter:blur(14px);box-shadow:0 14px 50px #000a;font:13px Inter,sans-serif;color:#dbeafe}#tk.show{display:flex}
#tk .h{display:flex;gap:6px;align-items:center}#tk .h b{flex:1;font:700 .64rem 'JetBrains Mono',monospace;letter-spacing:.14em;color:#2cf6b3}#tk select,#tk input{background:#0b1c2c;color:#e2e8f0;border:1px solid #22d3ee44;border-radius:8px;padding:6px 8px;font:inherit}#tk button{background:#0b1c2c;color:#cfe9f5;border:1px solid #22d3ee44;border-radius:8px;padding:6px 10px;cursor:pointer;font:inherit}
#tkW{width:100%;height:34px;border-radius:8px;background:#030a12}#tkLog{height:170px;overflow:auto;display:flex;flex-direction:column;gap:6px}#tkLog div{padding:6px 9px;border-radius:10px;max-width:88%;line-height:1.4}#tkLog .you{align-self:flex-end;background:#12385a}#tkLog .ai{align-self:flex-start;background:#0f2a22;border:1px solid #2cf6b333}#tkLog .int{opacity:.6;font-style:italic}
#tk .f{display:flex;gap:6px}#tk .f input{flex:1;min-width:0}#tkM.on{background:#ef4444;color:#fff;animation:tkp 1.1s infinite}#tkSt{font:.6rem 'JetBrains Mono',monospace;color:#94a3b8;letter-spacing:.1em}@keyframes tkp{50%{box-shadow:0 0 0 7px #ef444433}}
@media(max-width:900px){#tk{left:7px;bottom:250px;width:calc(100vw - 14px)}}`;document.head.appendChild(css);
const tk=document.createElement('div');tk.id='tk';tk.innerHTML=`<div class="h"><b>TALK TO AI GUIDE</b><select id="tkL"><option value="en">English</option><option value="hi">हिन्दी</option><option value="bn">বাংলা</option><option value="ta">தமிழ்</option><option value="te">తెలుగు</option></select><button id="tkG" title="Connect your own AI endpoint">⚙</button><button id="tkX">×</button></div><canvas id="tkW" width="320" height="34"></canvas><div id="tkSt">READY</div><div id="tkLog"></div><div class="f"><input id="tkIn" placeholder="Type, or tap the mic and speak…"><button id="tkM" title="Talk">🎤</button></div>`;document.body.appendChild(tk);
const st=s=>{$('tkSt').textContent=s.toUpperCase();window.BRLip&&BRLip.setState(s==='listening'||s==='thinking'?s:'idle')};
const add=(c,t)=>{const d=document.createElement('div');d.className=c;d.textContent=t;$('tkLog').appendChild(d);$('tkLog').scrollTop=1e9;return d};
/* ---- mic level + waveform ---- */
async function meter(){if(an)return;try{const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});actx=new(window.AudioContext||window.webkitAudioContext)();an=actx.createAnalyser();an.fftSize=256;actx.createMediaStreamSource(s).connect(an);buf=new Uint8Array(an.fftSize)}catch(e){}}
const cv=$('tkW'),cx=cv.getContext('2d');let ph=0;
(function w(){requestAnimationFrame(w);if(!tk.classList.contains('show'))return;cx.clearRect(0,0,320,34);let lv=0;
 if(an&&on&&!talking){an.getByteTimeDomainData(buf);let s=0;for(const v of buf)s+=((v-128)/128)**2;lv=Math.min(1,Math.sqrt(s/buf.length)*5)}else if(talking)lv=.35+.25*Math.sin(ph*3);
 window.BRLip&&BRLip.level(on&&!talking?lv:0);ph+=.08;cx.strokeStyle=talking?'#2cf6b3':on?'#ef4444':'#22d3ee66';cx.lineWidth=2;cx.beginPath();
 for(let x=0;x<=320;x+=4){const y=17+Math.sin(x*.05+ph*2)*lv*14*Math.sin(x/320*Math.PI)+(on||talking?0:Math.sin(x*.03+ph)*1.5);x?cx.lineTo(x,y):cx.moveTo(x,y)}cx.stroke()})();
/* ---- voice output with lip-sync ---- */
const FEM=/female|woman|aria|jenny|neerja|swara|sonia|libby|samantha|veena|heera|priya|zira|kalpana|lekha|tessa|google/i;
function voiceFor(l){if(window.BRVoicePick)return BRVoicePick(l,LC[l]);const vs=speechSynthesis.getVoices(),n=x=>x.lang.toLowerCase().replace('_','-'),p=LC[l].toLowerCase();let pool=vs.filter(v=>n(v)===p);if(!pool.length)pool=vs.filter(v=>n(v).startsWith(l));if(!pool.length)return null;
 const sc=v=>(/natural|neural|online/i.test(v.name)?5:0)+(FEM.test(v.name)?3:0)-(/\bmale\b|ravi|hemant|david|mark|guy|alex|rishi/i.test(v.name)?4:0)+(v.localService?1:0);return pool.sort((a,b)=>sc(b)-sc(a))[0]}
async function say(text,l){const id=++say_id;l=l||lang;try{speechSynthesis.cancel()}catch(e){}
 const parts=text.split(/(?<=[.!?।])\s+/).filter(Boolean);talking=true;st('speaking');if(rec){try{rec.abort()}catch(e){}}
 for(const s of parts){if(id!==say_id)return;await new Promise(res=>{let d=false;const est=Math.max(1800,s.length*72),fin=n=>{if(!d){d=true;BRLip.end(n===true);res()}};setTimeout(fin,est+7000);
  if(!('speechSynthesis' in window)){BRLip.begin(s,l,est,l);BRLip.start();return setTimeout(fin,est)}
  const u=new SpeechSynthesisUtterance(s),v=voiceFor(l);u.lang=LC[l];if(v)u.voice=v;BRVoiceTune(u,s);BRLip.begin(s,l,est,l+'|'+(v?v.name:''));
  u.onstart=()=>BRLip.start();u.onboundary=e=>BRLip.boundary(e.charIndex);u.onend=()=>fin(true);u.onerror=()=>{BRLip.start();setTimeout(fin,est)};speechSynthesis.speak(u)})}
 if(id===say_id){talking=false;st(on?'listening':'ready');if(on)setTimeout(listen,200)}}
function hush(){say_id++;talking=false;BRLip.stop();try{speechSynthesis.cancel()}catch(e){}}
/* ---- conversation ---- */
async function ask(t){t=t.trim();if(!t)return;hush();const l=det(t)||lang;add('you',t);hist.push({role:'user',content:t});st('thinking');
 let r=EMR.test(t)?(EM[l]||EM.en):(await remote(t,l))||local(t,l);await new Promise(x=>setTimeout(x,350+Math.random()*350));
 hist.push({role:'assistant',content:r});add('ai',r);await say(r,det(r)||l)}
/* ---- speech recognition ---- */
let itm;
function listen(){if(!SR||!on||talking)return;rec=new SR();rec.lang=LC[lang];rec.interimResults=true;rec.continuous=false;rec.maxAlternatives=1;st('listening');
 rec.onresult=e=>{let f='',i='';for(let k=e.resultIndex;k<e.results.length;k++){const r=e.results[k];(r.isFinal?(f+=r[0].transcript):(i+=r[0].transcript))}
  if(i){if(talking)hush();itm=itm||add('you int','');itm.textContent=i;$('tkLog').scrollTop=1e9}
  if(f){if(itm){itm.remove();itm=null}ask(f)}};
 rec.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){on=false;$('tkM').classList.remove('on');st('mic blocked');add('ai','Microphone is blocked. Allow mic access in your browser, or type below.')}};
 rec.onend=()=>{if(itm){itm.remove();itm=null}if(on&&!talking&&!say_busy())setTimeout(listen,250)};try{rec.start()}catch(e){}}
const say_busy=()=>false;
function restart(){try{rec&&rec.abort()}catch(e){}if(on)setTimeout(listen,300)}
function toggle(){if(!SR){add('ai','Voice input needs Chrome, Edge or Safari. You can still type.');return}on=!on;$('tkM').classList.toggle('on',on);if(on){hush();meter();listen()}else{try{rec&&rec.abort()}catch(e){}st('ready')}}
$('tkM').onclick=toggle;$('tkX').onclick=()=>{tk.classList.remove('show');if(on)toggle();hush()};$('tkL').onchange=e=>{lang=e.target.value;restart()};
$('tkIn').onkeydown=e=>{if(e.key==='Enter'&&e.target.value.trim()){const v=e.target.value;e.target.value='';ask(v)}};
$('tkG').onclick=()=>{try{const u=prompt('Optional: your AI endpoint URL (POST {message,lang,history} → {reply}). Leave empty for the built-in offline brain.',localStorage.getItem('brBrain')||'');if(u!==null)localStorage.setItem('brBrain',u.trim())}catch(e){}};
/* ---- dock button + voice-start on the gate ---- */
function dockBtn(){const b=document.querySelector('#presenterDock .d-bar');if(!b||$('dkTalk'))return;const x=document.createElement('button');x.id='dkTalk';x.textContent='🎤 Talk';x.onclick=()=>{tk.classList.toggle('show');if(tk.classList.contains('show')&&!on)toggle()};b.insertBefore(x,b.firstChild)}
function gateVoice(){const g=document.querySelector('#cGate .g-in');if(!g||!SR)return;const b=document.createElement('button');b.id='cVoiceStart';b.className='c-btn';b.style.marginTop='10px';b.textContent='🎤 SAY “START” TO LAUNCH';g.appendChild(b);
 b.onclick=()=>{const r=new SR();r.lang=LC[$('cLang').value]||'en-IN';r.interimResults=false;b.textContent='🎤 LISTENING…';r.onresult=e=>{const t=e.results[0][0].transcript;if(/start|begin|launch|activate|open|go\b|शुरू|चालू|सुरु|শুরু|ஆரம்ப|ప్రారంభ/i.test(t))$('cStart').click();else b.textContent='🎤 HEARD “'+t+'” — TRY “START”'};r.onerror=()=>b.textContent='🎤 MIC BLOCKED — USE BUTTON';r.onend=()=>{if(b.textContent==='🎤 LISTENING…')b.textContent='🎤 SAY “START” TO LAUNCH'};try{r.start()}catch(e){}}}
window.BRTalk={greet(l){lang=l||lang;$('tkL').value=lang;dockBtn();tk.classList.add('show');add('ai',G[lang]);say(G[lang],lang)},dock(){dockBtn()},ask};
gateVoice();
})();
