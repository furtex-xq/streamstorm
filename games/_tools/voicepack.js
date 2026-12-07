/* StreamStorm VoicePack v1 — used by the launcher (not by games).
 * 1) Phrases: picks a fresh «спасибо» line for gifts, follows, shares, greetings, like milestones (bank in phrases.js),
 *    no repeats until the category is used up, streamer gender {рад|рада}, own phrases.
 * 2) Neural voice right in the browser: Piper (VITS) on onnxruntime-web + espeak-ng phonemizer, all files in ./neural,
 *    voice models (~60 MB) are downloaded once from Hugging Face and kept in the browser cache. Works offline after that.
 * 3) Own local TTS server: any http endpoint that returns audio (Piper http_server, Silero, XTTS, etc.), URL template with {text}.
 * 4) AI host: OpenAI-compatible chat endpoint on this computer (Ollama, LM Studio) writes a unique line; phrase bank on timeout.
 * window.SSVoice
 */
(function(){
"use strict";
if(window.SSVoice) return;
const BASE=(()=>{ try{ const s=document.currentScript&&document.currentScript.src; if(s) return s.replace(/[^/]*$/,""); }catch(e){} return "../games/_tools/"; })();
const NEURAL=BASE+"neural/";
const HF="https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/";

// ---------- gift names said in the voice's language ----------
const GIFT_RU={"rose":"роза","tiktok":"тикток","finger heart":"сердечко","heart me":"сердечко","hand hearts":"сердечки из рук","doughnut":"пончик","donut":"пончик","galaxy":"галактика","corgi":"корги","hat and mustache":"шляпа с усами","ice cream cone":"мороженое","gg":"джи джи","perfume":"духи","cap":"кепка","love you":"я тебя люблю","sunglasses":"очки","hearts":"сердечки","confetti":"конфетти","money gun":"денежная пушка","lion":"лев","universe":"вселенная","tiktok universe":"вселенная тикток","whale diving":"кит","swan":"лебедь","train":"поезд","fireworks":"фейерверк","mirror":"зеркало","sports car":"спорткар","interstellar":"интерстеллар","rocket":"ракета","planet":"планета","gamepad":"геймпад","mic":"микрофон","microphone":"микрофон","friendship necklace":"браслет дружбы","heart":"сердце","star":"звезда","crown":"корона","panda":"панда","balloon":"шарик","teddy bear":"мишка","cake":"тортик","coffee":"кофе","tea":"чай","doughnuts":"пончики","rosa":"роза","thumbs up":"лайк","weights":"гантели","flowers":"цветы","bouquet":"букет","kiss":"поцелуй","wink":"подмигивание","cheer you up":"поддержка","pinch face":"щипок за щёку","pinch cheek":"щипок за щёку","paper crane":"журавлик","little crown":"корона","lightning bolt":"молния","drama queen":"королева драмы","castle":"замок","yacht":"яхта","private jet":"самолёт","falcon":"сокол","phoenix":"феникс","dragon":"дракон","unicorn":"единорог","motorcycle":"мотоцикл","car drifting":"дрифт","gift box":"подарочная коробка","diamond":"бриллиант","flame heart":"пламенное сердце","journey pass":"пропуск","sceptre":"скипетр","sushi":"суши","pizza":"пицца","fire":"огонь","love bang":"любовный взрыв","boxing gloves":"перчатки"};
const GIFT_UK={"rose":"троянда","finger heart":"сердечко","heart me":"сердечко","doughnut":"пончик","galaxy":"галактика","lion":"лев","universe":"всесвіт","tiktok universe":"всесвіт тікток","hearts":"сердечка","ice cream cone":"морозиво","perfume":"парфуми","confetti":"конфеті","corgi":"коргі","money gun":"грошова гармата","sunglasses":"окуляри","rocket":"ракета","planet":"планета","crown":"корона","cake":"тортик","coffee":"кава","swan":"лебідь","train":"потяг","fireworks":"феєрверк","sports car":"спорткар","hat and mustache":"капелюх з вусами","gamepad":"геймпад","gg":"джі джі","tiktok":"тікток","cap":"кепка","mic":"мікрофон","heart":"серце","star":"зірка","panda":"панда","balloon":"кулька","teddy bear":"ведмедик","tea":"чай","flowers":"квіти","kiss":"поцілунок","castle":"замок","yacht":"яхта","dragon":"дракон","unicorn":"єдиноріг","diamond":"діамант","pizza":"піца","fire":"вогонь","love you":"я тебе кохаю","hand hearts":"сердечка з рук","whale diving":"кит","mirror":"дзеркало","interstellar":"інтерстеллар","gift box":"подарунок","sushi":"суші","phoenix":"фенікс","motorcycle":"мотоцикл","private jet":"літак","flame heart":"полум'яне серце","friendship necklace":"браслет дружби","thumbs up":"лайк","doughnuts":"пончики","rosa":"троянда","bouquet":"букет"};
function giftWord(g,lang){
  const s=String(g||"").trim(); if(!s||lang==="en") return s; const k=s.toLowerCase();
  const m=lang==="uk"?GIFT_UK:GIFT_RU; if(m[k]) return m[k];
  if(/[а-яёіїєґ]/i.test(s)) return s.toLowerCase();
  return translit(s,lang);
}
// ---------- nicknames: «masha_2009» → «маша», «xXx_Dima_xXx» → «дима» ----------
const TR=[["shch","щ"],["sch","щ"],["zh","ж"],["kh","х"],["ch","ч"],["sh","ш"],["ts","ц"],["ya","я"],["yu","ю"],["yo","ё"],["ye","е"],["ja","я"],["ju","ю"],["jo","ё"],["ph","ф"],["th","т"],["ck","к"],["ee","и"],["oo","у"],
  ["a","а"],["b","б"],["c","к"],["d","д"],["e","е"],["f","ф"],["g","г"],["h","х"],["i","и"],["j","дж"],["k","к"],["l","л"],["m","м"],["n","н"],["o","о"],["p","п"],["q","к"],["r","р"],["s","с"],["t","т"],["u","у"],["v","в"],["w","в"],["x","кс"],["y","и"],["z","з"]];
function translit(w,lang){
  let o=String(w).toLowerCase();
  for(const [a,b] of TR) o=o.split(a).join(lang==="uk"?b.replace("и","і").replace("ё","йо").replace("е","е"):b);
  return o;
}
function nick(name,lang,on){
  let s=String(name||"").replace(/[​-‏️]/g,"");
  try{ s=s.normalize("NFKC"); }catch(e){}
  try{ s=s.replace(/\p{Extended_Pictographic}|\p{Emoji_Modifier}/gu,""); }catch(e){}
  s=s.replace(/^(x+|_+|\.+)(?=[a-z])/i,"").replace(/(?<=[a-zа-яё])(x+|_+|\.+)$/i,"");
  s=s.replace(/[_.\-]+/g," ").replace(/\d{3,}/g," ").replace(/\s+/g," ").trim();
  { const w=s.split(" "), k=w.filter(x=>!/^x+$/i.test(x)&&!(w.length>1&&[...x].length===1)); if(k.length) s=k.join(" "); }
  if(!s) return lang==="en"?"friend":lang==="uk"?"друже":"зритель";
  if(on!==false&&lang!=="en"&&/[a-z]/i.test(s)&&!/[а-яёіїєґ]/i.test(s)){
    s=s.split(" ").map(w=>/^[a-z]+$/i.test(w)?(w.length<=2?w.toUpperCase().split("").join(" "):translit(w,lang)):w).join(" ");
    s=s.replace(/(^|\s)(\p{Ll})/gu,(m,a,c)=>a+c.toUpperCase());
  }
  const a=[...s]; if(a.length>22) s=a.slice(0,22).join("");
  return s;
}
// ---------- plurals and tokens ----------
function plural(n,f){ n=Math.abs(n)%100; const n1=n%10; return n>10&&n<20?f[2]:n1>1&&n1<5?f[1]:n1===1?f[0]:f[2]; }
function numWord(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g," "); }
const UNITS={ru:{times:["раз","раза","раз"],coins:["монета","монеты","монет"],likes:["лайк","лайка","лайков"]},
             uk:{times:["раз","рази","разів"],coins:["монета","монети","монет"],likes:["лайк","лайки","лайків"]},
             en:{times:["time","times","times"],coins:["coin","coins","coins"],likes:["like","likes","likes"]}};
function unit(lang,k,n){ const u=(UNITS[lang]||UNITS.ru)[k]; if(lang==="en") return numWord(n)+" "+(n===1?u[0]:u[1]); return numWord(n)+" "+plural(n,u); }
// «за розу», «за вселенную», «за денежную пушку»: feminine words to accusative, the rest stays as is
const ANIM={"лев":"льва","кит":"кита","единорог":"единорога","дракон":"дракона","сокол":"сокола","феникс":"феникса","лебедь":"лебедя","лебідь":"лебедя","єдиноріг":"єдинорога","фенікс":"фенікса"};
function acc(g){ let stop=false; return String(g).split(" ").map(w=>{ if(stop||/^(из|с|з|и|і|от|в)$/i.test(w)){ stop=true; return w; } if(ANIM[w.toLowerCase()]) return ANIM[w.toLowerCase()];
  return w.replace(/ая$/i,"ую").replace(/яя$/i,"юю").replace(/([^аеёиоуыэюяіїє])а$/i,"$1у").replace(/([^аеёиоуыэюяіїє])я$/i,"$1ю"); }).join(" "); }
function fill(t,ctx,o){
  const lang=o.lang||"ru", f=o.gender==="f";
  t=t.replace(/\{([^{}|]+)\|([^{}|]+)\}/g,(m,a,b)=>f?b:a);
  if(lang!=="en") t=t.replace(/(^|\s)(за|про)\s+\{gift\}/gi,(m,a,p)=>a+p+" "+acc(ctx.gift||""));
  return t.replace(/\{name\}/g,ctx.name||"").replace(/\{gift\}/g,ctx.gift||"")
    .replace(/\{times\}/g,unit(lang,"times",ctx.n||1)).replace(/\{coins\}/g,unit(lang,"coins",ctx.coins||0)).replace(/\{likes\}/g,unit(lang,"likes",ctx.likes||0))
    .replace(/\s+([.,!?])/g,"$1").replace(/\s+/g," ").trim().replace(/(^|[.!?…]\s+)(\p{Ll})/gu,(m,a,c)=>a+c.toUpperCase());
}
// ---------- phrase picking: shuffle bag per category, own phrases ----------
const bags={};
function pool(cat,o){
  const P=window.SSPhrases||{}, lang=o.lang||"ru", L=P[lang]||P.ru||{}, st=o.style||"mix";
  let list=[];
  const own=(o.own&&o.own[cat]||[]).filter(Boolean);
  if(o.ownOnly&&own.length) return own.slice();
  if(st==="mix"||!L[st]) for(const k in L){ if(L[k][cat]) list=list.concat(L[k][cat]); }
  else list=(L[st][cat]||[]).slice();
  return list.concat(own,own); // own lines come up twice as often
}
function pick(cat,ctx,o){
  o=o||{}; const key=[o.lang,o.style,o.ownOnly?1:0,cat,JSON.stringify(o.own&&o.own[cat]||"")].join("|");
  let b=bags[key];
  if(!b||!b.left.length){ const all=pool(cat,o); if(!all.length) return ""; const last=b&&b.last;
    const left=all.slice(); for(let i=left.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [left[i],left[j]]=[left[j],left[i]]; }
    if(left.length>1&&left[left.length-1]===last) left.unshift(left.pop());
    b=bags[key]={left,last}; }
  const t=b.left.pop(); b.last=t;
  return fill(t,ctx,o);
}
function giftCat(coins,n){ if(n>=5&&Math.random()<.6) return "combo"; return coins>=1000?"gh":coins>=100?"gb":coins>=10?"gm":"gs"; }

// ---------- audio playback (shared by neural, server and AI voices) ----------
let el=null;
function play(blob,o){
  return new Promise(res=>{
    try{
      stop(); const url=URL.createObjectURL(blob); el=new Audio(url);
      el.volume=Math.max(0,Math.min(1,o.vol==null?1:+o.vol));
      try{ el.preservesPitch=true; }catch(e){}
      el.playbackRate=Math.max(.5,Math.min(2,+o.playRate||1));
      if(o.sink&&el.setSinkId) el.setSinkId(o.sink).catch(()=>{});
      const a=el, done=()=>{ clearTimeout(wd); URL.revokeObjectURL(url); if(el===a) el=null; res(); };
      const wd=setTimeout(done,40000);
      a.onended=done; a.onerror=done; a._done=done;
      a.play().catch(done);
    }catch(e){ res(); }
  });
}
function stop(){ if(el){ const a=el; el=null; try{ a.pause(); }catch(e){} try{ a._done&&a._done(); }catch(e){} } }

// ---------- 1) neural voice in the browser (Piper) ----------
const NEURAL_VOICES=[
  {id:"ru_RU-dmitri-medium",name:"Дмитрий",lang:"ru",g:"м",mb:63,p:"ru/ru_RU/dmitri/medium/"},
  {id:"ru_RU-irina-medium",name:"Ирина",lang:"ru",g:"ж",mb:63,p:"ru/ru_RU/irina/medium/"},
  {id:"ru_RU-denis-medium",name:"Денис",lang:"ru",g:"м",mb:63,p:"ru/ru_RU/denis/medium/"},
  {id:"ru_RU-ruslan-medium",name:"Руслан",lang:"ru",g:"м",mb:63,p:"ru/ru_RU/ruslan/medium/"},
  {id:"uk_UA-ukrainian_tts-medium#0",name:"Лада",lang:"uk",g:"ж",mb:76,p:"uk/uk_UA/ukrainian_tts/medium/"},
  {id:"uk_UA-ukrainian_tts-medium#1",name:"Микита",lang:"uk",g:"м",mb:76,p:"uk/uk_UA/ukrainian_tts/medium/"},
  {id:"uk_UA-ukrainian_tts-medium#2",name:"Тетяна",lang:"uk",g:"ж",mb:76,p:"uk/uk_UA/ukrainian_tts/medium/"},
  {id:"en_US-lessac-medium",name:"Lessac",lang:"en",g:"м",mb:63,p:"en/en_US/lessac/medium/"},
  {id:"en_US-amy-medium",name:"Amy",lang:"en",g:"ж",mb:63,p:"en/en_US/amy/medium/"},
  {id:"en_US-ryan-medium",name:"Ryan",lang:"en",g:"м",mb:63,p:"en/en_US/ryan/medium/"}
];
const CACHE="ss-piper-v1";
const N={ort:null,phon:null,model:null,modelId:"",cfg:null,loading:null,status:"idle",progress:0,err:"",onstatus:null,chain:Promise.resolve()};
function nstat(s,p,err){ N.status=s; if(p!=null) N.progress=p; N.err=err||""; try{ N.onstatus&&N.onstatus(N); }catch(e){} }
function script(src){ return new Promise((res,rej)=>{ const s=document.createElement("script"); s.src=src; s.async=true; s.onload=res; s.onerror=()=>rej(new Error("не загрузился "+src)); document.head.appendChild(s); }); }
async function fetchCached(url,onp){
  let cache=null; try{ cache=await caches.open(CACHE); const hit=await cache.match(url); if(hit) return await hit.arrayBuffer(); }catch(e){ cache=null; }
  const r=await fetch(url); if(!r.ok) throw new Error("HTTP "+r.status);
  const total=+(r.headers.get("content-length")||0), rd=r.body&&r.body.getReader();
  let buf;
  if(rd){ const parts=[]; let got=0; for(;;){ const {done,value}=await rd.read(); if(done) break; parts.push(value); got+=value.length; if(onp&&total) onp(got/total); }
    buf=new Uint8Array(got); let o=0; for(const p of parts){ buf.set(p,o); o+=p.length; } buf=buf.buffer; }
  else buf=await r.arrayBuffer();
  if(cache) try{ await cache.put(url,new Response(buf.slice(0),{headers:{"content-type":"application/octet-stream"}})); }catch(e){}
  return buf;
}
async function isCached(v){ try{ const c=await caches.open(CACHE); return !!(await c.match(HF+v.p+v.id.split("#")[0]+".onnx")); }catch(e){ return false; } }
async function dropCached(v){ try{ const c=await caches.open(CACHE); await c.delete(HF+v.p+v.id.split("#")[0]+".onnx"); await c.delete(HF+v.p+v.id.split("#")[0]+".onnx.json"); }catch(e){} }
async function neuralLoad(id){
  const v=NEURAL_VOICES.find(x=>x.id===id)||NEURAL_VOICES[0], file=v.id.split("#")[0];
  if(N.modelId===file&&N.model) return v;
  if(N.loading&&N.loadingId===file) { await N.loading; return v; }
  N.loadingId=file;
  N.loading=(async()=>{
    nstat("load",0);
    if(!window.ort) await script(NEURAL+"ort.wasm.min.js");
    if(!window.createPiperPhonemize) await script(NEURAL+"piper_phonemize.js");
    const ort=window.ort; ort.env.wasm.numThreads=1; ort.env.wasm.simd=true; ort.env.wasm.wasmPaths=NEURAL; N.ort=ort;
    N.cfg=JSON.parse(new TextDecoder().decode(await fetchCached(HF+v.p+file+".onnx.json")));
    const buf=await fetchCached(HF+v.p+file+".onnx",p=>nstat("load",p));
    nstat("init",1);
    N.model=await ort.InferenceSession.create(buf,{executionProviders:["wasm"]}); N.modelId=file;
    nstat("ready",1);
  })().catch(e=>{ N.model=null; N.modelId=""; nstat("error",0,String(e&&e.message||e)); throw e; }).finally(()=>{ N.loading=null; });
  await N.loading; return v;
}
// phonemizer: one emscripten instance per call is the safe way (callMain is not re-entrant)
function phonemize(text,voice){
  return new Promise((res,rej)=>{
    let out=null;
    window.createPiperPhonemize({print:d=>{ try{ out=JSON.parse(d).phoneme_ids; res(out); }catch(e){} },printErr:()=>{},
      locateFile:u=>u.endsWith(".wasm")?NEURAL+"piper_phonemize.wasm":u.endsWith(".data")?NEURAL+"piper_phonemize.data":u})
      .then(m=>{ try{ m.callMain(["-l",voice,"--input",JSON.stringify([{text}]),"--espeak_data","/espeak-ng-data"]); }catch(e){} if(!out) setTimeout(()=>out||rej(new Error("phonemize")),50); })
      .catch(rej);
  });
}
function wav(pcm,rate){
  const n=pcm.length, b=new ArrayBuffer(44+n*2), d=new DataView(b), w=(o,s)=>{ for(let i=0;i<s.length;i++) d.setUint8(o+i,s.charCodeAt(i)); };
  w(0,"RIFF"); d.setUint32(4,36+n*2,true); w(8,"WAVE"); w(12,"fmt "); d.setUint32(16,16,true); d.setUint16(20,1,true); d.setUint16(22,1,true);
  d.setUint32(24,rate,true); d.setUint32(28,rate*2,true); d.setUint16(32,2,true); d.setUint16(34,16,true); w(36,"data"); d.setUint32(40,n*2,true);
  let peak=0; for(let i=0;i<n;i++){ const a=Math.abs(pcm[i]); if(a>peak) peak=a; }
  const g=peak>0?Math.min(4,.92/peak):1; // normalize loudness
  for(let i=0;i<n;i++){ const v=Math.max(-1,Math.min(1,pcm[i]*g)); d.setInt16(44+i*2,v<0?v*32768:v*32767,true); }
  return new Blob([b],{type:"audio/wav"});
}
async function neuralSynth(text,o){
  const v=await neuralLoad(o.neural);
  const sid=+(v.id.split("#")[1]||0), cfg=N.cfg, ort=N.ort;
  const parts=String(text).match(/[^.!?…]+[.!?…]*/g)||[text], pcm=[];
  for(const part of parts){ const t=part.trim(); if(!t) continue;
    const ids=await phonemize(t,cfg.espeak.voice);
    const feeds={input:new ort.Tensor("int64",BigInt64Array.from(ids.map(BigInt)),[1,ids.length]),input_lengths:new ort.Tensor("int64",BigInt64Array.from([BigInt(ids.length)]),[1]),
      scales:new ort.Tensor("float32",Float32Array.from([cfg.inference.noise_scale,cfg.inference.length_scale/Math.max(.5,Math.min(2,+o.rate||1)),cfg.inference.noise_w]),[3])};
    if(cfg.num_speakers>1) feeds.sid=new ort.Tensor("int64",BigInt64Array.from([BigInt(sid)]),[1]);
    const r=await N.model.run(feeds); pcm.push(r.output.data);
    pcm.push(new Float32Array(Math.round(cfg.audio.sample_rate*.12)));
  }
  let len=0; for(const p of pcm) len+=p.length; const all=new Float32Array(len); let off=0; for(const p of pcm){ all.set(p,off); off+=p.length; }
  return wav(all,cfg.audio.sample_rate);
}

// ---------- 2) own local server ----------
async function serverSynth(text,o){
  const tpl=String(o.server||"").trim(); if(!/^https?:\/\//i.test(tpl)) throw new Error("нет адреса сервера");
  const ctl=new AbortController(), t=setTimeout(()=>ctl.abort(),20000);
  try{
    let r;
    if(/\{text\}/.test(tpl)) r=await fetch(tpl.replace(/\{text\}/g,encodeURIComponent(text)).replace(/\{voice\}/g,encodeURIComponent(o.serverVoice||"")),{signal:ctl.signal});
    else r=await fetch(tpl,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({text,voice:o.serverVoice||undefined,speaker:o.serverVoice||undefined}),signal:ctl.signal});
    if(!r.ok) throw new Error("HTTP "+r.status);
    const b=await r.blob(); if(b.size<200) throw new Error("пустой звук");
    return b;
  } finally { clearTimeout(t); }
}

// engine-level synth: serial chain so CPU is never doubled and lines stay in order
function synth(text,o){
  const job=N.chain.then(()=>o.engine==="neural"?neuralSynth(text,o):serverSynth(text,o));
  N.chain=job.catch(()=>{});
  return job;
}

// ---------- 3) AI host (OpenAI-compatible chat: Ollama, LM Studio, llama.cpp server) ----------
const AI_SYS={
  ru:"Ты весёлый и добрый ведущий TikTok LIVE эфира с мини-играми. Отвечай ОДНОЙ короткой фразой до 14 слов, на русском, без эмодзи, без кавычек, без хэштегов. Не говори о политике, войне, религии, деньгах, азартных играх. Не проси дарить подарки. Не используй глаголы прошедшего времени с родом про зрителя.",
  uk:"Ти веселий і добрий ведучий TikTok LIVE ефіру з міні-іграми. Відповідай ОДНІЄЮ короткою фразою до 14 слів, українською, без емодзі, без лапок. Не говори про політику, війну, релігію, гроші, азартні ігри. Не проси дарувати подарунки.",
  en:"You are a cheerful, kind host of a TikTok LIVE mini-game stream. Answer with ONE short sentence up to 14 words, in English, no emoji, no quotes, no hashtags. No politics, war, religion, money talk or gambling. Never ask for gifts."
};
const AI_ASK={
  gift:{ru:"Поблагодари зрителя {name} за подарок «{gift}» ({n} шт., {coins}).",uk:"Подякуй глядачу {name} за подарунок «{gift}» ({n} шт., {coins}).",en:"Thank viewer {name} for the gift \"{gift}\" (x{n}, {coins})."},
  follow:{ru:"Поблагодари {name} за подписку.",uk:"Подякуй {name} за підписку.",en:"Thank {name} for following."},
  share:{ru:"Поблагодари {name} за репост эфира.",uk:"Подякуй {name} за репост ефіру.",en:"Thank {name} for sharing the stream."},
  hello:{ru:"Поприветствуй нового зрителя {name}.",uk:"Привітай нового глядача {name}.",en:"Greet new viewer {name}."},
  back:{ru:"Поприветствуй постоянного зрителя {name}, который вернулся.",uk:"Привітай постійного глядача {name}.",en:"Welcome back regular viewer {name}."},
  chat:{ru:"Зритель {name} пишет в чат: «{text}». Ответь ему коротко и дружелюбно.",uk:"Глядач {name} пише в чат: «{text}». Відповідай коротко і дружньо.",en:"Viewer {name} writes in chat: \"{text}\". Reply briefly and kindly."}
};
const AI={busy:0,fails:0,last:""};
async function aiLine(kind,ctx,o){
  const a=o.ai||{}; if(!a.on||!a.url) return "";
  if(AI.busy>=2) return ""; // never let the AI pile up: phrase bank answers instead
  const lang=o.lang||"ru", q=(AI_ASK[kind]||AI_ASK.gift)[lang]||AI_ASK[kind].ru;
  const user=q.replace(/\{name\}/g,ctx.name||"").replace(/\{gift\}/g,ctx.gift||"").replace(/\{n\}/g,ctx.n||1).replace(/\{coins\}/g,unit(lang,"coins",ctx.coins||0)).replace(/\{text\}/g,String(ctx.text||"").slice(0,200));
  const sys=(AI_SYS[lang]||AI_SYS.ru)+(o.gender==="f"?(lang==="en"?"":" Ты девушка-стример, говори о себе в женском роде."):(lang==="en"?"":" Ты парень-стример."))+(a.persona?" "+String(a.persona).slice(0,300):"");
  const url=String(a.url).replace(/\/+$/,"")+(/\/chat\/completions$/.test(a.url)?"":"/chat/completions");
  const ctl=new AbortController(), t=setTimeout(()=>ctl.abort(),(+a.wait||4)*1000); AI.busy++;
  try{
    const r=await fetch(url,{method:"POST",headers:{"content-type":"application/json"},signal:ctl.signal,
      body:JSON.stringify({model:a.model||"qwen2.5:3b",messages:[{role:"system",content:sys},{role:"user",content:user}],max_tokens:60,temperature:.9,stream:false})});
    if(!r.ok) throw new Error("HTTP "+r.status);
    const j=await r.json(); let s=(j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content)||"";
    s=s.replace(/<think>[\s\S]*?<\/think>/g,"").replace(/["«»“”*#]/g,"").split(/\n/).map(x=>x.trim()).filter(Boolean)[0]||"";
    if(s.length>160) s=s.slice(0,160);
    AI.fails=0; AI.last=s; return s;
  }catch(e){ AI.fails++; AI.err=String(e&&e.message||e); return ""; }
  finally{ clearTimeout(t); AI.busy--; }
}
async function aiTest(o){ const t0=Date.now(); const s=await aiLine("hello",{name:"Маша"},Object.assign({},o,{ai:Object.assign({},o.ai,{on:1,wait:20})})); return {text:s,ms:Date.now()-t0,err:s?"":AI.err}; }

window.SSVoice={v:1,pick,giftCat,giftWord,nick,fill,unit,play,stop,synth,NEURAL_VOICES,neural:N,neuralLoad,isCached,dropCached,aiLine,aiTest,AI,BASE};
})();
