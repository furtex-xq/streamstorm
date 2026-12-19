/* StreamStorm launcher: «Голос, алерты и защита чата» — one settings card for all games.
 * Voice (TTS) of chat, gifts and follows; greetings for new and returning viewers; sound alerts with custom sounds;
 * stream goal + top donors on the game screen; nickname filter + automod + command aliases; stream stats and week top;
 * profiles (quiet / marathon / battle); host hotkeys.
 * Engine: ../games/_tools/streamtools.js (window.SSTools). Settings → games via &st= (GAME-CONTRACT §9).
 * Uses the launcher's globals at call time: store, esc, toast, GIFTS, wsState, openWS, cur, GAMES. */
(function(){
"use strict";
const T=window.SSTools; if(!T) return;
const S=k=>{ try{ const v=localStorage.getItem("ml:"+k); return v?JSON.parse(v):null; }catch(e){ return null; } };
const W=(k,v)=>{ try{ localStorage.setItem("ml:"+k,JSON.stringify(v)); return true; }catch(e){ return false; } };
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const say=m=>{ try{ toast(m); }catch(e){} };

// ---------- settings ----------
const DEF={
  preset:"custom", tab:"voice",
  voice:{on:0,chat:1,gifts:1,follows:1,greet:1,regulars:1,paid:0,paidMin:5,minGift:1,prefix:"",readName:1,voice:"",rate:1.05,pitch:1,vol:1,len:140,max:10,cooldown:4,cmds:0,bad:"skip",engine:"browser",neural:"ru_RU-dmitri-medium",server:"",serverVoice:""},
  thx:{lang:"ru",style:"mix",gender:"m",own:{},ownOnly:0,giftName:1,translit:1,shares:1,joins:0,likesStep:1000,top:1},
  ai:{on:0,url:"http://localhost:11434/v1",model:"qwen2.5:3b",wait:4,gifts:1,greet:1,chat:0,prefix:"!бот",persona:""},
  alerts:{on:1,vol:.6,min:1},
  f:T.merge({}).f, a:"", m:T.merge({}).m,
  h:{goal:null,top:0,fol:1,keys:1,quiz:0,ev:""}, bt:{on:0,room:"",side:"A",me:"",min:5}, pl:{games:[],t:180,v:1,s:0,quick:0}, goalOn:0, goal:{type:"likes",n:1000,gift:"Роза",title:"",next:1,min:5}
};
function load(){
  const s=S("tools1")||{}, o=JSON.parse(JSON.stringify(DEF));
  for(const k in s){ if(o[k]&&typeof o[k]==="object"&&!Array.isArray(o[k])&&s[k]&&typeof s[k]==="object") Object.assign(o[k],s[k]); else if(s[k]!==undefined) o[k]=s[k]; }
  return o;
}
let C=load();
function aliasList(){ return String(C.a||"").split(/\n|;/).map(l=>l.split("=").map(x=>x.trim())).filter(x=>x[0]&&x[1]).slice(0,30); }
function engineCfg(){ return {f:C.f,a:aliasList(),m:C.m,h:Object.assign({},C.h,{goal:C.goalOn?C.goal:null,battle:C.bt&&C.bt.on&&C.bt.room?{room:C.bt.room,side:C.bt.side,me:C.bt.me,min:C.bt.min}:null},window.SSPlus?SSPlus.h():{})}; }
function save(){ W("tools1",C); T.setConfig(engineCfg()); }
T.setConfig(engineCfg());
function stParam(){ return T.encode(engineCfg()); }

// ---------- profiles ----------
const PRESETS={
  quiet:{name:"🌙 Тихий эфир",d:"голос только за подарок, мягкие алерты",set:c=>{Object.assign(c.voice,{on:1,chat:1,gifts:1,follows:0,greet:0,regulars:0,paid:1,paidMin:5,minGift:10,vol:.8,rate:1});Object.assign(c.alerts,{on:1,vol:.3,min:30});c.goalOn=0;c.h.top=0;c.h.fol=0}},
  marathon:{name:"🏃 Марафон",d:"цель с ростом, викторина, приветствия",set:c=>{Object.assign(c.voice,{on:1,chat:1,gifts:1,follows:1,greet:1,regulars:1,paid:0,minGift:1,cooldown:10});Object.assign(c.alerts,{on:1,vol:.5,min:5});c.goalOn=1;Object.assign(c.goal,{type:"likes",n:2000,next:1,title:""});c.h.top=1;c.h.fol=1;c.h.quiz=c.h.quiz||10;c.h.season=1}},
  battle:{name:"⚔️ Битва",d:"босс эфира, король горы, громкие алерты",set:c=>{Object.assign(c.voice,{on:1,chat:0,gifts:1,follows:0,greet:0,regulars:0,minGift:5});Object.assign(c.alerts,{on:1,vol:.8,min:1});c.goalOn=1;Object.assign(c.goal,{type:"boss",n:500,next:1,title:""});c.h.top=2;c.h.fol=1}}
};

// ---------- voice ----------
const V=new T.Voice({});
function syncVoice(){ V.set({voice:C.voice.voice,rate:C.voice.rate,pitch:C.voice.pitch,vol:C.voice.vol,max:C.voice.max,len:C.voice.len,engine:C.voice.engine,neural:C.voice.neural,server:C.voice.server,serverVoice:C.voice.serverVoice}); }
syncVoice();
let muted=false;
V.onchange=()=>{ const q=document.getElementById("vq"); if(q) q.innerHTML=queueHTML(); };
if(T.Voice.supported()) try{ speechSynthesis.onvoiceschanged=()=>{ const s=document.getElementById("tv_voice"); if(s) s.innerHTML=voiceOpts(); }; }catch(e){}
function speak(t,prio){ if(muted||!C.voice.on||!t) return; V.say(t,prio); }
// ---------- thanks: phrase bank (phrases.js) + local AI host (voicepack.js) ----------
const SV=()=>window.SSVoice;
function popt(){ return {lang:C.thx.lang,style:C.thx.style,gender:C.thx.gender,own:C.thx.own,ownOnly:C.thx.ownOnly,ai:C.ai}; }
function sayName(n){ return SV()?SV().nick(n,C.thx.lang,!!C.thx.translit):n; }
function thank(cat,ctx,prio,aiKind){
  if(muted||!C.voice.on) return;
  const sv=SV(); if(!sv){ speak(ctx.fallback,prio); return; }
  const o=popt(), line=()=>aiKind==="chat"?"":(sv.pick(cat,ctx,o)||ctx.fallback);
  if(aiKind&&C.ai.on&&((aiKind==="gift"||aiKind==="follow"||aiKind==="share")?C.ai.gifts:aiKind==="chat"?C.ai.chat:C.ai.greet))
    sv.aiLine(aiKind,ctx,o).then(t=>{ const bad=t&&T.findBad(t); speak(t&&!bad?t:line(),prio); });
  else speak(line(),prio);
}
function giftCtx(ev,name,n,coins){ const g=ev.gift.name||""; return {name:sayName(name),gift:C.thx.giftName&&SV()?SV().giftWord(g,C.thx.lang):(C.thx.lang==="en"?"gift":C.thx.lang==="uk"?"подарунок":"подарок"),n,coins,fallback:`${name}, спасибо за ${g}`}; }
function queueHTML(){
  const items=(V.cur?[Object.assign({now:1},V.cur)]:[]).concat(V.q);
  return items.length?items.slice(0,6).map(x=>`<li class="${x.now?"now":""}">${x.now?"▶ ":""}${E(x.text)}</li>`).join("")+(items.length>6?`<li class="more">и ещё ${items.length-6}</li>`:""):`<li class="more">${V.paused?"Пауза":"Очередь пуста"}</li>`;
}
function voiceOpts(){
  const vs=T.Voice.list(); if(!vs.length) return `<option value="">Голос системы</option>`;
  const rank=v=>(/^ru/i.test(v.lang)?0:/^uk/i.test(v.lang)?1:/^en/i.test(v.lang)?2:3);
  return `<option value="">Авто (лучший русский)</option>`+vs.slice().sort((a,b)=>rank(a)-rank(b)).map(v=>`<option value="${E(v.voiceURI)}" ${v.voiceURI===C.voice.voice?"selected":""}>${E(v.name)} · ${E(v.lang)}</option>`).join("");
}

// ---------- stats (stream + week) and viewers memory ----------
let ST=S("stats1")||{streams:[]}; let seen=S("seen1")||{};
const GAP=2*3600e3;
function stream(){
  let s=ST.streams[ST.streams.length-1]; const now=Date.now();
  if(!s||now-s.end>GAP){ s={start:now,end:now,coins:0,gifts:0,likes:0,comments:0,follows:0,games:{},v:{}}; ST.streams.push(s); if(ST.streams.length>40) ST.streams.splice(0,ST.streams.length-40); }
  return s;
}
let saveT=0; function saveStats(){ clearTimeout(saveT); saveT=setTimeout(()=>{ W("stats1",ST); const ks=Object.keys(seen); if(ks.length>6000){ ks.sort((a,b)=>seen[a]-seen[b]).slice(0,ks.length-5000).forEach(k=>delete seen[k]); } W("seen1",seen); if(C.tab==="stats") paintStats(); },800); }
function viewer(s,u){ const k=String(u.id||u.name); const v=s.v[k]||(s.v[k]={n:u.name,c:0,g:0,m:0,l:0}); v.n=u.name; return v; }
// season = calendar week from Monday; points like in games: 1 coin = 1, 100 likes = 1 (+ follows/quiz are counted in the game itself)
function seasonTop(){
  const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-((d.getDay()+6)%7)); const since=d.getTime(), m={};
  for(const s of ST.streams){ if(s.end<since) continue; for(const k in s.v){ const v=s.v[k], p=(v.c||0)+(v.l||0)/100; if(p<1) continue; const r=m[k]||(m[k]={n:v.n,p:0}); r.p+=p; r.n=v.n; } }
  return Object.entries(m).sort((a,b)=>b[1].p-a[1].p);
}
function weekTop(){
  const since=Date.now()-7*24*3600e3, m={};
  for(const s of ST.streams){ if(s.end<since) continue; for(const k in s.v){ const v=s.v[k]; if(!v.c) continue; const r=m[k]||(m[k]={n:v.n,c:0}); r.c+=v.c; r.n=v.n; } }
  return Object.entries(m).sort((a,b)=>b[1].c-a[1].c);
}

// ---------- event handler (called by the launcher's dispatch) ----------
const lastSaid=new Map(), greeted=new Set(); let greetStream=0, lastJoin=0;
function onEvent(ev,live){
  if(!ev||!ev.user) return ev;
  const r=T.filterName(ev.user.name,ev.user.id);
  ev=Object.assign({},ev,{user:Object.assign({},ev.user,{name:r.name})});
  const test=!live;
  const s=test?{start:-1,end:0,coins:0,gifts:0,likes:0,comments:0,follows:0,games:{},v:{}}:stream(); s.end=Date.now(); try{ const g=(typeof cur!=="undefined")&&cur; if(g) s.games[g]=s.games[g]||0; }catch(e){}
  const v=viewer(s,ev.user), name=r.name, uid=String(ev.user.id||name);
  if(!test&&s.start!==greetStream){ greetStream=s.start; greeted.clear(); }
  if(ev.type==="gift"&&ev.gift){
    const n=Math.max(1,+ev.gift.count||1), coins=(+ev.gift.coins||1)*n;
    s.coins+=coins; s.gifts+=n; v.c+=coins; v.g+=n; v.lastGift=Date.now(); try{ if(cur) s.games[cur]=(s.games[cur]||0)+coins; }catch(e){}
    alert(ev.gift.name,coins);
    if(C.voice.gifts&&coins>=C.voice.minGift){ const ctx=giftCtx(ev,name,n,coins); thank(SV()?SV().giftCat(coins,n):"gs",ctx,coins>=100?3:2,"gift"); }
    if(!test&&C.thx.top&&C.voice.gifts){ let lead="",best=0; for(const k in s.v){ if(s.v[k].c>best){ best=s.v[k].c; lead=k; } }
      if(lead===uid&&s.lead!==uid&&best>=50&&s.lead!==undefined&&Date.now()-(s.leadT||0)>60e3){ s.leadT=Date.now(); thank("top",{name:sayName(name),fallback:name+" в топе, спасибо"},2); }
      s.lead=lead; }
  } else if(ev.type==="like"){ const was=s.likes; s.likes+=+ev.likes||1; v.l+=+ev.likes||1;
    const st=+C.thx.likesStep; if(st>0&&C.voice.on&&Math.floor(s.likes/st)>Math.floor(was/st)) thank("likes",{likes:Math.floor(s.likes/st)*st,fallback:"Спасибо за лайки"},1); }
  else if(ev.type==="follow"){ s.follows++; if(C.voice.follows) thank("follow",{name:sayName(name),fallback:`${name}, спасибо за подписку`},1,"follow"); }
  else if(ev.type==="share"){ if(C.thx.shares&&!r.masked) thank("share",{name:sayName(name),fallback:`${name}, спасибо за репост`},1,"share"); if(!test){ seen[uid]=Date.now(); saveStats(); } return null; }
  else if(ev.type==="join"){ if(C.thx.joins&&!r.masked&&!greeted.has(uid)&&Date.now()-(lastJoin||0)>8000){ lastJoin=Date.now(); greeted.add(uid); thank("join",{name:sayName(name),fallback:`Привет, ${name}`},0); } return null; }
  else if(ev.type==="comment"){
    if(r.blocked||T.spam(uid,ev.text)) return null;
    s.comments++; v.m++;
    const text=T.alias(T.filterText(ev.text).text); ev=Object.assign({},ev,{text});
    const first=!greeted.has(uid); greeted.add(uid);
    const known=!!seen[uid]&&(test||seen[uid]<s.start);
    if(first&&C.voice.on&&!r.masked){
      if(known&&C.voice.regulars) thank("back",{name:sayName(name),fallback:`С возвращением, ${name}`},1,"back");
      else if(!known&&C.voice.greet) thank("hello",{name:sayName(name),fallback:`Привет, ${name}`},1,"hello");
    }
    voiceChat(ev,v,name,uid,r);
  }
  if(!test){ seen[uid]=Date.now(); saveStats(); }
  return ev;
}
function voiceChat(ev,v,name,uid,r){
  const o=C.voice; if(!o.on||muted) return;
  let t=String(ev.text||"").trim(); if(!t) return;
  const ap=String(C.ai.prefix||"").trim().toLowerCase();
  if(C.ai.on&&C.ai.chat&&ap&&t.toLowerCase().startsWith(ap)){ const q=t.slice(ap.length).trim(); const now=Date.now();
    if(q&&!T.findBad(q)&&now-(lastSaid.get("ai:"+uid)||0)>20000){ lastSaid.set("ai:"+uid,now); thank("hello",{name:sayName(name),text:T.speakable(q),fallback:""},1,"chat"); } return; }
  if(!o.chat) return;
  if(o.prefix){ if(!t.toLowerCase().startsWith(o.prefix.toLowerCase())) return; t=t.slice(o.prefix.length).trim(); if(!t) return; }
  else if(!o.cmds&&(/^[!\/]/.test(t)||/^\S{1,2}$/.test(t))) return; // commands, «1», «+», «го» stay silent
  if(o.paid){ const since=Date.now()-30*60e3; if(!(v.c>=o.paidMin&&v.lastGift>since)) return; }
  const bad=T.findBad(t); if(bad&&o.bad==="skip") return;
  const now=Date.now(); if(o.cooldown>0&&now-(lastSaid.get(uid)||0)<o.cooldown*1000) return; lastSaid.set(uid,now);
  t=T.speakable(bad?T.filterText(t).text.replace(/\S*\*\*\*\S*/g,"пи-ип"):t); if(!t||!/[a-zа-яё0-9]/i.test(t)) return;
  speak(o.readName&&!r.masked?`${name} пишет: ${t}`:o.readName?`Зритель пишет: ${t}`:t, o.paid?2:0);
}

// ---------- alerts ----------
function sounds(){ return S("tsnd1")||{}; }
let audio=null;
function alert(gift,coins){
  if(muted||!C.alerts.on||coins<C.alerts.min) return;
  const snd=sounds()[String(gift||"").toLowerCase()];
  if(snd&&snd.d){ try{ audio&&audio.pause(); audio=new Audio(snd.d); audio.volume=Math.max(0,Math.min(1,+C.alerts.vol)); audio.play().catch(()=>{}); }catch(e){} return; }
  T.chime(coins>=100?3:coins>=10?2:1,C.alerts.vol);
}

// ---------- UI ----------
const css=`
.sst-card .sst-badge{margin-left:8px;font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:999px;background:rgba(34,211,238,.14);color:#a5f3fc;box-shadow:inset 0 0 0 1px rgba(34,211,238,.35)}
.sst-pre{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px}
.sst-pre button{text-align:left;padding:10px 12px;border-radius:12px;border:1px solid var(--stroke-2,rgba(167,139,250,.3));background:rgba(140,90,255,.08);color:#efeaff;cursor:pointer;font:inherit;display:flex;flex-direction:column;gap:2px;transition:background .2s,border-color .2s,transform .16s}
.sst-pre button b{font-size:14px}.sst-pre button span{font-size:12px;color:#a99fd0}
.sst-pre button:hover{background:rgba(140,90,255,.16)}.sst-pre button:active{transform:scale(.97)}
.sst-pre button[aria-pressed="true"]{background:linear-gradient(100deg,rgba(124,77,255,.42),rgba(255,43,214,.3));border-color:#ff2bd6;box-shadow:0 6px 18px -8px rgba(255,43,214,.9)}
.sst-tabs{display:flex;gap:6px;flex-wrap:wrap;border-bottom:1px solid rgba(167,139,250,.18);padding-bottom:10px}
.sst-tabs button{padding:8px 13px;border-radius:10px;border:0;background:transparent;color:#c9bff0;font:600 13.5px Manrope,system-ui,sans-serif;cursor:pointer}
.sst-tabs button:hover{background:rgba(140,90,255,.12)}
.sst-tabs button[aria-selected="true"]{background:rgba(140,90,255,.2);color:#fff;box-shadow:inset 0 -2px 0 #ff2bd6}
.sst-sw{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;border-radius:12px;background:rgba(10,7,24,.5);border:1px solid rgba(167,139,250,.18);cursor:pointer}
.sst-sw span{font-size:13.5px;color:#e6defc}.sst-sw small{display:block;font-size:12px;color:#8f86b5;margin-top:2px}
.sst-sw input{appearance:none;-webkit-appearance:none;flex:none;width:42px;height:24px;border-radius:12px;background:rgba(148,163,184,.25);position:relative;cursor:pointer;transition:background .2s;margin:0}
.sst-sw input::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .25s cubic-bezier(.2,.9,.3,1.3)}
.sst-sw input:checked{background:linear-gradient(90deg,#8b5cf6,#ff2bd6)}.sst-sw input:checked::after{transform:translateX(18px)}
.sst-sw input:focus-visible{outline:2px solid #22d3ee;outline-offset:2px}
.sst-card textarea{width:100%;min-height:74px;resize:vertical;box-sizing:border-box;background:rgba(10,7,24,.7);color:inherit;border:1px solid var(--stroke-2,rgba(167,139,250,.3));border-radius:12px;padding:9px 11px;font:13.5px/1.45 Manrope,system-ui,sans-serif}
.sst-card textarea:focus{outline:none;border-color:#a78bfa;box-shadow:0 0 0 4px rgba(167,139,250,.18)}
.sst-q{list-style:none;margin:0;padding:8px;border-radius:12px;background:rgba(10,7,24,.55);border:1px solid rgba(167,139,250,.16);display:flex;flex-direction:column;gap:4px;min-height:40px}
.sst-q li{font-size:13px;color:#d9d1f5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sst-q li.now{color:#fff;font-weight:700}.sst-q li.more{color:#8f86b5}
.sst-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:8px}
.sst-tile{padding:12px;border-radius:14px;background:linear-gradient(160deg,rgba(124,77,255,.2),rgba(10,7,24,.6));border:1px solid rgba(167,139,250,.22)}
.sst-tile b{display:block;font:800 22px Unbounded,Manrope,system-ui,sans-serif;font-variant-numeric:tabular-nums;background:linear-gradient(90deg,#22d3ee,#c084fc,#ff2bd6,#fbbf24);-webkit-background-clip:text;background-clip:text;color:transparent}
.sst-tile span{font-size:12px;color:#a99fd0}
.sst-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px;counter-reset:n}
.sst-list li{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:10px;background:rgba(10,7,24,.45);font-size:13.5px}
.sst-list li::before{counter-increment:n;content:counter(n);width:20px;color:#8f86b5;font-weight:700;font-variant-numeric:tabular-nums}
.sst-list li .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sst-list li .cc{color:#fbbf24;font-weight:800;font-variant-numeric:tabular-nums}
.sst-list li button{border:0;background:transparent;color:#8f86b5;cursor:pointer;font-size:12px;padding:2px 6px;border-radius:6px}.sst-list li button:hover{color:#fda4af;background:rgba(244,63,94,.12)}
.sst-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}
.sst-h4{margin:0 0 6px;font-size:13px;font-weight:700;color:#c9bff0;letter-spacing:.02em}
.sst-keys{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12.5px;color:#a99fd0}.sst-keys kbd{font:700 11.5px Manrope,system-ui,sans-serif;padding:2px 6px;border-radius:6px;background:rgba(167,139,250,.16);color:#efeaff;box-shadow:inset 0 -1px 0 rgba(0,0,0,.4)}
.sst-snd{display:flex;flex-direction:column;gap:6px}.sst-snd div{display:flex;align-items:center;gap:8px;font-size:13px;padding:6px 10px;border-radius:10px;background:rgba(10,7,24,.45)}.sst-snd div span{flex:1}
.sst-snd button{border:0;background:rgba(167,139,250,.15);color:#efeaff;border-radius:8px;padding:4px 9px;cursor:pointer;font-size:12px}
#tp_url{display:block;max-height:76px;overflow:hidden;word-break:break-all;font-size:12px;opacity:.85}
.sst-warn{font-size:12.5px;color:#fde68a;background:rgba(251,191,36,.1);border:1px solid rgba(251,191,36,.3);border-radius:10px;padding:8px 10px;margin:0}
@media (max-width:520px){.sst-tabs button{padding:7px 9px;font-size:12.5px}.sst-card .sst-badge{display:none}}
.sst-card .adv-n{white-space:nowrap}
`;
function injectCss(){ if(document.getElementById("sst-ui")) return; const s=document.createElement("style"); s.id="sst-ui"; s.textContent=css; document.head.appendChild(s); }
const sw=(id,label,on,sub)=>`<label class="sst-sw"><span>${label}${sub?`<small>${sub}</small>`:""}</span><input type="checkbox" id="${id}" ${on?"checked":""}></label>`;
const rng=(id,label,v,min,max,step,show)=>`<label class="field"><span>${label}: <b id="${id}V">${show(v)}</b></span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;
const sel=(id,label,v,opts)=>`<label class="field"><span>${label}</span><select id="${id}">${opts.map(([k,t])=>`<option value="${E(k)}" ${String(k)===String(v)?"selected":""}>${E(t)}</option>`).join("")}</select></label>`;
const TABS=[["voice","🎙 Озвучка"],["thx","💖 Благодарности"],["ai","🧠 ИИ-голос"],["alerts","🔔 Алерты"],["goal","🏆 Цели и топ"],["fun","🎉 Викторина и ивенты"],["pl","🔁 Плейлист"],["filter","🛡 Фильтр и чат"],["stats","📈 Статистика"]];

function ui(){
  injectCss();
  const open=S("sstOpen")===true, on=[C.voice.on&&"голос",C.alerts.on&&"алерты",C.goalOn&&(C.goal.type==="boss"?"босс":C.goal.type==="svc"?"стример против чата":"цель"),C.bt&&C.bt.on&&C.bt.room&&"батл",C.h.top&&(+C.h.top===2?"король":"топ"),+C.h.quiz&&"викторина",C.h.ev&&"ивент",C.h.season&&"сезон",C.f.on&&"фильтр"].filter(Boolean);
  return `<details class="step adv sst-card" id="sst" ${open?"open":""}><summary class="step-h"><span class="n">4</span><h3>Голос, алерты и защита чата</h3><span class="sst-badge">для всех игр</span><span class="adv-n ${on.length?"on":""}" title="${E(on.join(", "))}">${on.length?on.length+" вкл.":"выключено"}</span><span class="chev" aria-hidden="true"></span></summary>
  <div class="adv-body">
    <div class="sst-pre" role="group" aria-label="Профиль эфира">${Object.entries(PRESETS).map(([k,p])=>`<button type="button" data-sstp="${k}" aria-pressed="${C.preset===k}"><b>${p.name}</b><span>${p.d}</span></button>`).join("")}<button type="button" data-sstp="custom" aria-pressed="${C.preset==="custom"}"><b>🎛 Свой</b><span>всё настраиваете сами</span></button></div>
    <div class="sst-tabs" role="tablist">${TABS.map(([k,t])=>`<button type="button" role="tab" data-sstt="${k}" aria-selected="${C.tab===k}">${t}</button>`).join("")}</div>
    <div id="sstBody">${body()}</div>
  </div></details>`;
}
function body(){
  const v=C.voice, a=C.alerts;
  if(C.tab==="voice") return `
    ${V.ok()?"":`<p class="sst-warn">Этот браузер не умеет озвучивать текст. Откройте лаунчер в Chrome или Edge или включите нейроголос на вкладке «🧠 ИИ-голос».</p>`}
    ${v.engine!=="browser"?`<p class="hint">Сейчас говорит ${v.engine==="neural"?"нейроголос":"ваш локальный сервер"}, выбор на вкладке «🧠 ИИ-голос». Голос ниже нужен как запасной.</p>`:""}
    <div class="adv-grid">
      ${sw("tv_on","Озвучка включена",v.on,"звучит из этой вкладки, держите её открытой в эфире")}
      ${sw("tv_chat","Читать сообщения чата",v.chat,"команды вроде !join и «1» не читаются")}
      ${sw("tv_gifts","Благодарить за подарки",v.gifts)}
      ${sw("tv_follows","Благодарить за подписку",v.follows)}
      ${sw("tv_greet","Приветствовать новых зрителей",v.greet,"«Привет, Маша» на первое сообщение")}
      ${sw("tv_regulars","Узнавать постоянных зрителей",v.regulars,"«С возвращением, Маша»")}
      ${sw("tv_paid","Голос только за подарок",v.paid,"читаем чат зрителя, если он подарил подарок за последние 30 минут")}
      ${sw("tv_name","Читать ник перед сообщением",v.readName)}
    </div>
    <div class="adv-grid">
      ${sel("tv_voice","Голос",v.voice,[]).replace("</select>",voiceOpts()+"</select>")}
      ${rng("tv_rate","Скорость",v.rate,.6,1.8,.05,x=>(+x).toFixed(2)+"×")}
      ${rng("tv_pitch","Высота",v.pitch,.5,1.6,.05,x=>(+x).toFixed(2))}
      ${rng("tv_vol","Громкость",v.vol,0,1,.05,x=>Math.round(x*100)+"%")}
      ${sel("tv_min","Озвучивать подарки от",v.minGift,[[1,"1 монеты"],[5,"5 монет"],[10,"10 монет"],[30,"30 монет"],[100,"100 монет"],[500,"500 монет"]])}
      ${sel("tv_paidMin","Голос за подарок: от",v.paidMin,[[1,"1 монеты"],[5,"5 монет"],[10,"10 монет"],[30,"30 монет"],[100,"100 монет"]])}
      ${sel("tv_cd","Один зритель не чаще",v.cooldown,[[0,"без ограничений"],[4,"раза в 4 сек"],[10,"раза в 10 сек"],[30,"раза в 30 сек"],[60,"раза в минуту"]])}
      ${sel("tv_len","Длина сообщения",v.len,[[80,"до 80 символов"],[140,"до 140 символов"],[220,"до 220 символов"]])}
      ${sel("tv_max","Очередь",v.max,[[5,"до 5 фраз"],[10,"до 10 фраз"],[20,"до 20 фраз"]])}
      ${sel("tv_bad","Если в сообщении мат",v.bad,[["skip","пропустить сообщение"],["mask","прочитать с «пи-ип»"]])}
      <label class="field"><span>Читать только с префиксом <i class="opt">пусто = всё</i></span><input type="text" id="tv_prefix" maxlength="12" placeholder="например !say" value="${E(v.prefix)}"></label>
    </div>
    <div class="sst-two"><div><p class="sst-h4">Очередь озвучки</p><ul class="sst-q" id="vq" aria-live="polite">${queueHTML()}</ul></div>
      <div><p class="sst-h4">Управление</p><div class="row"><button class="btn" type="button" id="tv_test">🔊 Проверить голос</button><button class="btn ghost" type="button" id="tv_skip">Пропустить</button><button class="btn ghost" type="button" id="tv_pause">${V.paused?"Продолжить":"Пауза"}</button><button class="btn ghost" type="button" id="tv_clear">Очистить</button></div>
      <div class="sst-keys" style="margin-top:10px"><span><kbd>Alt</kbd>+<kbd>S</kbd> пропустить</span><span><kbd>Alt</kbd>+<kbd>P</kbd> пауза голоса</span><span><kbd>Alt</kbd>+<kbd>M</kbd> тишина (голос и алерты)</span></div></div></div>
    <p class="hint">Голос и алерты звучат из этой вкладки. Чтобы их слышали зрители, в OBS добавьте «Захват звука с рабочего стола», в TikTok LIVE Studio включите звук системы. После открытия лаунчера один раз нажмите в любом месте страницы, иначе браузер не даст говорить.</p>`;
  if(C.tab==="alerts"){ const snd=sounds(), names=[...new Set((typeof GIFTS!=="undefined"?GIFTS:[]).map(g=>g.name))];
    return `<div class="adv-grid">
      ${sw("ta_on","Звук на подарки",a.on,"мелодия зависит от цены подарка, или ваш звук")}
      ${rng("ta_vol","Громкость",a.vol,0,1,.05,x=>Math.round(x*100)+"%")}
      ${sel("ta_min","Звучать от",a.min,[[1,"1 монеты"],[5,"5 монет"],[10,"10 монет"],[30,"30 монет"],[100,"100 монет"]])}
    </div>
    <div class="row"><button class="btn" type="button" data-chime="1">🔔 Маленький</button><button class="btn" type="button" data-chime="2">🔔 Средний</button><button class="btn" type="button" data-chime="3">🔔 Крупный</button></div>
    <div><p class="sst-h4">Свой звук на подарок</p>
      <div class="row"><label class="field"><span>Подарок</span><input type="text" id="ta_gift" list="ta_gl" placeholder="Роза" maxlength="24"></label><datalist id="ta_gl">${names.map(n=>`<option value="${E(n)}">`).join("")}</datalist>
      <label class="btn" style="cursor:pointer">🎵 Выбрать звук<input type="file" id="ta_file" accept="audio/*" hidden></label></div>
      <p class="hint" style="margin-top:6px">mp3, ogg или wav до 400 КБ, лучше короткий, 1–4 секунды. Звук хранится только в этом браузере.</p>
      <div class="sst-snd" style="margin-top:8px">${Object.entries(snd).map(([k,x])=>`<div><span>🎁 ${E(x.name)}</span><button type="button" data-sp="${E(k)}">▶</button><button type="button" data-sd="${E(k)}">Удалить</button></div>`).join("")||`<p class="hint">Пока своих звуков нет.</p>`}</div></div>`; }
  if(C.tab==="goal"){ const g=C.goal, h=C.h;
    return `<div class="adv-grid">
      ${sw("tg_on","Цель или босс эфира на экране",C.goalOn,"тонкая шкала над игрой, при выполнении конфетти")}
      ${sel("tg_top","Дарители на экране",+h.top||0,[[0,"Не показывать"],[1,"🥇 Топ-3 эфира"],[2,"👑 Король горы: лучший держит трон"]])}
      ${sw("tg_fol","Анимация новой подписки",h.fol,"плашка «Новый подписчик» сверху")}
      ${sw("tg_keys","Горячие клавиши в игре",h.keys,"в OBS: правый клик по источнику → Взаимодействовать")}
    </div>
    <div class="adv-grid">
      ${sel("tg_type","Что считаем",g.type,[["likes","❤ Цель: лайки"],["coins","🪙 Цель: монеты"],["follows","➕ Цель: подписки"],["gift","🎁 Цель: конкретный подарок"],["boss","👹 Босс эфира: лайки бьют, подарки критуют"],["svc","🎙 Стример против чата: подарки бьют стримера, лайки лечат"]])}
      <label class="field"><span id="tg_nL">${g.type==="boss"?"Здоровье босса, HP":g.type==="svc"?"Здоровье стримера, HP":"Сколько нужно"}</span><input type="number" id="tg_n" min="1" max="10000000" value="${E(g.n)}"></label>
      <label class="field" ${g.type==="gift"?"":"hidden"} id="tg_giftF"><span>Подарок</span><input type="text" id="tg_gift" maxlength="24" list="ta_gl2" value="${E(g.gift)}"><datalist id="ta_gl2">${[...new Set((typeof GIFTS!=="undefined"?GIFTS:[]).map(x=>x.name))].map(n=>`<option value="${E(n)}">`).join("")}</datalist></label>
      ${g.type==="svc"?sel("tg_min","Длина раунда",+g.min||5,[[2,"2 минуты"],[3,"3 минуты"],[5,"5 минут"],[10,"10 минут"]]):""}
      <label class="field"><span>${g.type==="svc"?"Задание, если чат победит":"Подпись"} <i class="opt">необязательно</i></span><input type="text" id="tg_title" maxlength="40" placeholder="${g.type==="svc"?"Спою песню":"Цель"}" value="${E(g.title)}"></label>
      ${g.type==="boss"||g.type==="svc"?"":sw("tg_next","После выполнения цель растёт ×2",g.next)}
    </div>
    ${g.type==="svc"?`<p class="hint">Хардкор режим: подарок снимает со стримера монеты ×5 HP, лайки лечат (10 лайков = 1 HP), подписка лечит на 10. Сняли всё здоровье до конца таймера, чат победил и стример выполняет задание. Выстоял, победил стример. Новый раунд сам через 30 секунд или клавиша <kbd>4</kbd>.</p>`:""}
    ${g.type==="boss"?`<p class="hint">Лайк = 1 удар, подарок = монеты ×5 (от 10 монет пишется «КРИТ»), подписка = 20. Каждый следующий босс сильнее в 1,5 раза.</p>`:""}
    <div class="sst-keys"><span><kbd>9</kbd> пауза игры</span><span><kbd>8</kbd> вопрос викторины</span><span><kbd>7</kbd> главный зритель эфира</span><span><kbd>4</kbd> новый раунд батла или стримера против чата</span><span><kbd>0</kbd> сбросить цель, топ и очки</span><span><kbd>R</kbd> новый раунд</span><span><kbd>G</kbd> <kbd>S</kbd> <kbd>M</kbd> тестовые подарки</span><span><kbd>H</kbd> панель</span></div>
    <p class="hint">Цель и топ хранятся в самой игре и продолжаются после перезагрузки источника. Через 6 часов без событий начинаются заново. Изменили настройки, скопируйте ссылку для OBS ещё раз.</p>
    <div class="sst-two" style="margin-top:14px"><div><p class="sst-h4">⚔️ Батл двух стримеров</p><p class="hint">Два стримера ставят любую игру StreamStorm с одним кодом комнаты. Над игрой у обоих появляется общая шкала: очки своего эфира против очков соперника (монета = 1, 50 лайков = 1, подписка = 5). Сторона A ведёт таймер.</p></div>
      <div class="adv-grid">${sw("tb_on","Батл включён",C.bt.on)}
      <label class="field"><span>Код комнаты</span><span style="display:flex;gap:6px"><input type="text" id="tb_room" maxlength="12" placeholder="например duel42" value="${E(C.bt.room)}"><button type="button" class="btn btn-ghost" id="tb_gen">🎲</button></span></label>
      ${sel("tb_side","Моя сторона",C.bt.side,[["A","A, я создал комнату"],["B","B, меня позвали"]])}
      <label class="field"><span>Имя на шкале</span><input type="text" id="tb_me" maxlength="16" placeholder="Мой ник" value="${E(C.bt.me)}"></label>
      ${sel("tb_min","Длина раунда",+C.bt.min||5,[[3,"3 минуты"],[5,"5 минут"],[10,"10 минут"]])}</div></div>
    <p class="hint">Отправьте сопернику код комнаты, он выбирает сторону B. Нужен интернет у обоих, связь идёт через наш сервер. Пока соперник не подключился, на шкале написано «ждём соперника».</p>`; }
  if(C.tab==="fun"){ const h=C.h;
    return `<div class="adv-grid">
      ${sel("tq_on","🧠 Викторина чата",+h.quiz||0,[[0,"Выключена"],[3,"вопрос раз в 3 минуты"],[5,"раз в 5 минут"],[10,"раз в 10 минут"],[20,"раз в 20 минут"]])}
      ${sw("ts_on","🏆 Турнир эфира и сезон недели",C.h.season,"очки за поддержку, роли Новичок → Фанат → Чемпион → Легенда, таблица в игре после раундов")}
      ${sel("te_ev","🎉 Праздничный ивент",h.ev||"",[["","Без ивента"],["newyear","🎄 Новый год: снег и гирлянда"],["halloween","🎃 Хэллоуин: листья, летучие мыши, тыквы"],["valentine","💗 День влюблённых: сердечки"],["spring","🌸 Весна: лепестки"]])}
    </div>
    <p class="hint">Викторина: вопрос появляется над игрой на 20 секунд, кто первым напишет правильный ответ в чат, получает очко знатока. 60 простых вопросов без политики, ответы словами, чтобы не путать с командами «1» и «2».</p>
    <div class="sst-two"><div><p class="sst-h4">🏆 Приз эфира без случайности</p><p class="hint">Нажмите <kbd>7</kbd> в игре: на экране появится главный зритель эфира (кто больше всех поддержал), самый активный в чате и лучший знаток викторины. Никакой лотереи, всё по честному счёту, правила TikTok это разрешают.</p></div>
      <div><p class="sst-h4">⌨️ Клавиши в игре</p><div class="sst-keys"><span><kbd>9</kbd> пауза</span><span><kbd>8</kbd> вопрос сейчас</span><span><kbd>7</kbd> главный зритель</span><span><kbd>5</kbd> турнир и сезон</span><span><kbd>0</kbd> сброс</span></div><p class="hint" style="margin-top:6px">В OBS: правый клик по источнику → «Взаимодействовать», дальше нажимайте клавиши в этом окне.</p></div></div>
    <p class="hint">Изменили настройки, скопируйте ссылку для OBS ещё раз.</p>`; }
  if(C.tab==="pl"){ const o=C.pl, all=(typeof GAMES!=="undefined"?GAMES:[]);
    return `<p class="hint">Одна ссылка для OBS, а игры меняются сами: между раундами, по таймеру. Перед сменой чат голосует буквами А, Б, В, чтобы не путать с командами «1» и «2». Настройки каждой игры берутся из лаунчера, как в обычной ссылке.</p>
    <div><p class="sst-h4">Игры в плейлисте <i class="opt" style="font-weight:400;color:#8f86b5">${o.games.length} выбрано</i></p><div class="chips" role="group">${all.map(g=>`<button type="button" class="chip" data-plg="${E(g.id)}" aria-pressed="${o.games.includes(g.id)}">${E(g.name)}</button>`).join("")}</div>
      <div class="row" style="margin-top:8px"><button class="btn ghost" type="button" id="tp_all">Выбрать все</button><button class="btn ghost" type="button" id="tp_none">Очистить</button></div></div>
    <div class="adv-grid">
      ${sel("tp_t","Каждая игра идёт",o.t,[[90,"1,5 минуты"],[180,"3 минуты"],[300,"5 минут"],[600,"10 минут"],[1200,"20 минут"]])}
      ${sw("tp_v","Голосование чата за следующую игру",o.v,"нужно 3 игры и больше")}
      ${sw("tp_q","Быстрые раунды по 60 секунд",o.quick,"в играх, где есть длина раунда")}
      ${sw("tp_s","Случайный порядок",o.s)}
    </div>
    <div class="url"><output id="tp_url">${E(plURL(false)||"Выберите хотя бы 2 игры")}</output><button class="mg-btn hot" type="button" id="tp_copy" ${o.games.length<2?"disabled":""}>Скопировать ссылку</button></div>
    <div class="row"><button class="btn" type="button" id="tp_demo" ${o.games.length<2?"disabled":""}>▶ Открыть демо плейлиста</button></div>
    <p class="hint">В игре в OBS (Взаимодействовать) клавиша <kbd>6</kbd> сразу включает следующую игру. Поменяли настройки игр или плейлиста, скопируйте ссылку заново.</p>`; }
  if(C.tab==="thx") return thxHTML();
  if(C.tab==="ai") return aiHTML();
  if(C.tab==="filter"){ const f=C.f;
    return `<div class="adv-grid">
      ${sw("tf_on","Фильтр ников и чата",f.on,"ловит хитрости: х.у.й, латиница вместо кириллицы, цифры вместо букв")}
      ${sw("tf_chat","Прятать мат в сообщениях",f.chat)}
      ${sw("tm_spam","Антиспам",C.m.spam,"повтор того же сообщения за 8 сек и флуд не засчитываются")}
      ${sel("tf_mode","Как прятать плохой ник",f.mode,[["part","Плохую часть: Маша с***"],["stars","Звёздочки: М***"],["viewer","«Зритель 4821»"],["all","Скрывать все ники"]])}
      ${sel("tf_len","Длина ника на экране",f.len,[[14,"до 14 символов"],[20,"до 20 символов"],[26,"до 26 символов"]])}
    </div>
    <div><p class="sst-h4">Что считать плохим</p><div class="chips" role="group">${Object.entries(T.CATS).map(([k,n])=>`<button type="button" class="chip" data-cat="${k}" aria-pressed="${f.cats.includes(k)}">${E(n)}</button>`).join("")}</div></div>
    <div class="sst-two">
      <label class="field"><span>Свои запретные слова <i class="opt">через запятую</i></span><textarea id="tf_words" placeholder="например: конкурент, спам">${E(f.words.join(", "))}</textarea></label>
      <label class="field"><span>Разрешённые слова <i class="opt">если фильтр ошибся</i></span><textarea id="tf_allow" placeholder="например: Хуан">${E(f.allow.join(", "))}</textarea></label>
      <label class="field"><span>Чёрный список зрителей <i class="opt">@ник через запятую</i></span><textarea id="tf_block" placeholder="@troll123, @spam_bot">${E(f.block.map(x=>"@"+x).join(", "))}</textarea></label>
      <label class="field"><span>Синонимы команд <i class="opt">по строке: слово = команда</i></span><textarea id="tf_alias" placeholder="го = !join&#10;+ = !join&#10;красные = 1">${E(C.a)}</textarea></label>
    </div>
    <div class="row"><label class="field"><span>Проверить ник или фразу</span><input type="text" id="tf_try" placeholder="впишите что угодно" maxlength="60"></label><output id="tf_res" class="hint" style="flex:1 1 220px;padding-bottom:10px"></output></div>
    <p class="hint">Зрители из чёрного списка не попадают в игру через чат, их ник скрыт. Подарки всё равно засчитываются, так что ни одна монета не теряется. Изменили настройки, скопируйте ссылку для OBS ещё раз.</p>`; }
  return statsHTML();
}
function statsHTML(){
  const s=ST.streams[ST.streams.length-1], live=s&&Date.now()-s.end<GAP;
  const top=s?Object.entries(s.v).filter(([,v])=>v.c>0).sort((a,b)=>b[1].c-a[1].c).slice(0,10):[], wk=weekTop().slice(0,5), sea=seasonTop().slice(0,7);
  const dur=s?Math.max(1,Math.round((s.end-s.start)/60000)):0, n=x=>T.fmt(x||0);
  const gname=id=>{ try{ const g=GAMES.find(x=>x.id===id); return g?g.name:id; }catch(e){ return id; } };
  return `<div id="sstStats">
    <p class="sst-h4">${s?(live?"Текущий эфир":"Последний эфир")+` · ${new Date(s.start).toLocaleString("ru-RU",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})} · ${dur} мин`:"Эфиров пока не было. Статистика начнётся с первого события из TikFinity."}</p>
    <div class="sst-tiles">${[["🪙",s&&s.coins,"монет"],["🎁",s&&s.gifts,"подарков"],["❤",s&&s.likes,"лайков"],["💬",s&&s.comments,"сообщений"],["➕",s&&s.follows,"подписок"],["👥",s&&Object.keys(s.v).length,"зрителей"]].map(([i,v,l])=>`<div class="sst-tile"><b>${n(v)}</b><span>${i} ${l}</span></div>`).join("")}</div>
    <div class="sst-two" style="margin-top:14px">
      <div><p class="sst-h4">🏆 Топ дарителей эфира</p>${top.length?`<ol class="sst-list">${top.map(([k,v])=>`<li><span class="nm">${E(v.n)}</span><span class="cc">${n(v.c)}</span><button type="button" data-blk="${E(k)}" title="В чёрный список">🚫</button></li>`).join("")}</ol>`:`<p class="hint">Пока никто не дарил.</p>`}</div>
      <div><p class="sst-h4">📅 Сезон недели <i class="opt" style="font-weight:400;color:#8f86b5">с понедельника, роли по очкам</i></p>${sea.length?`<ol class="sst-list">${sea.map(([,v])=>`<li><span class="nm">${E(v.n)}</span><span style="font-size:12px;color:#a99fd0">${E(T.roleOf(v.p))}</span><span class="cc">${n(v.p)}</span></li>`).join("")}</ol>`:`<p class="hint">Сезон соберётся за эфиры этой недели.</p>`}
        ${wk.length?`<p class="sst-h4" style="margin-top:12px">💰 Топ дарителей за 7 дней</p><ol class="sst-list">${wk.map(([,v])=>`<li><span class="nm">${E(v.n)}</span><span class="cc">${n(v.c)}</span></li>`).join("")}</ol>`:""}
        ${s&&Object.keys(s.games).length?`<p class="sst-h4" style="margin-top:12px">🎮 Игры эфира</p><ol class="sst-list">${Object.entries(s.games).sort((a,b)=>b[1]-a[1]).map(([id,c])=>`<li><span class="nm">${E(gname(id))}</span><span class="cc">${n(c)}</span></li>`).join("")}</ol>`:""}</div>
    </div>
    <div class="row" style="margin-top:12px"><button class="btn" type="button" id="ts_story" ${s?"":"disabled"}>🖼 Картинка для сторис</button><button class="btn" type="button" id="ts_csv">⬇ Отчёт .csv</button><button class="btn ghost" type="button" id="ts_new">Начать новый эфир</button><button class="btn ghost" type="button" id="ts_clear">Стереть статистику</button></div>
    <p class="hint">Новый эфир начинается сам, если событий не было 2 часа. Хранится в этом браузере, последние 40 эфиров.</p></div>`;
}
function paintStats(){ const b=document.getElementById("sstBody"); if(b&&C.tab==="stats"){ b.innerHTML=statsHTML(); bindBody(); } }

// ---------- playlist link ----------
function plURL(demo){
  const o=C.pl; if(!o||o.games.length<2) return "";
  try{
    const list=o.games.map(id=>GAMES.find(g=>g.id===id)).filter(Boolean).map(g=>{ let q=gameParams(g,cfg(g),demo?"demo":"tikfinity");
      if(o.quick&&g.round) q=q.replace(/(^|&)round=\d+/,"$1round=60");
      return {p:g.path,n:g.name,q}; });
    const js=JSON.stringify({g:list,t:o.t,v:o.v?1:0,s:o.s?1:0}), b=new TextEncoder().encode(js); let bin=""; for(const x of b) bin+=String.fromCharCode(x);
    const pl=btoa(bin).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
    return GAME_HOST+"_playlist/?pl="+pl+(!demo&&lkey?"&key="+encodeURIComponent(lkey):"");
  }catch(e){ return ""; }
}

let onChange=null;
function changed(urlToo){ if(C.preset!=="custom"){ C.preset="custom"; document.querySelectorAll("[data-sstp]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.sstp==="custom")); } save(); syncVoice(); if(urlToo&&onChange) onChange(); }
function bind(g,cb){
  onChange=cb; const d=document.getElementById("sst"); if(!d) return;
  d.addEventListener("toggle",()=>W("sstOpen",d.open));
  d.querySelectorAll("[data-sstp]").forEach(b=>b.onclick=()=>{ const k=b.dataset.sstp; if(PRESETS[k]) PRESETS[k].set(C); C.preset=k; save(); syncVoice(); rerender(); if(onChange) onChange(); if(PRESETS[k]) say("Профиль «"+PRESETS[k].name.replace(/^\S+\s/,"")+"» включён"); });
  d.querySelectorAll("[data-sstt]").forEach(b=>b.onclick=()=>{ C.tab=b.dataset.sstt; W("tools1",C); d.querySelectorAll("[data-sstt]").forEach(x=>x.setAttribute("aria-selected",x===b)); document.getElementById("sstBody").innerHTML=body(); bindBody(); });
  bindBody();
}
function rerender(){ const d=document.getElementById("sst"); if(!d) return; const o=d.open; const tmp=document.createElement("div"); tmp.innerHTML=ui(); const n=tmp.firstElementChild; n.open=o; d.replaceWith(n); bind(null,onChange); }
function bindBody(){
  const $i=id=>document.getElementById(id);
  const chk=(id,fn,url)=>{ const el=$i(id); if(el) el.onchange=()=>{ fn(el.checked?1:0); changed(url); }; };
  const val=(id,fn,url,ev)=>{ const el=$i(id); if(el) el[ev||"onchange"]=()=>{ fn(el.value); changed(url); }; };
  const range=(id,fn,show)=>{ const el=$i(id); if(!el) return; const f=()=>el.style.setProperty("--p",((el.value-el.min)/(el.max-el.min)*100)+"%"); f(); el.oninput=()=>{ f(); fn(+el.value); const o=$i(id+"V"); if(o) o.textContent=show(el.value); changed(); }; };
  const v=C.voice;
  chk("tv_on",x=>{v.on=x; if(x&&!V.ok()) say("Этот браузер не умеет говорить, откройте Chrome");}); chk("tv_chat",x=>v.chat=x); chk("tv_gifts",x=>v.gifts=x); chk("tv_follows",x=>v.follows=x);
  chk("tv_greet",x=>v.greet=x); chk("tv_regulars",x=>v.regulars=x); chk("tv_paid",x=>v.paid=x); chk("tv_name",x=>v.readName=x);
  val("tv_voice",x=>v.voice=x); range("tv_rate",x=>v.rate=x,x=>(+x).toFixed(2)+"×"); range("tv_pitch",x=>v.pitch=x,x=>(+x).toFixed(2)); range("tv_vol",x=>v.vol=x,x=>Math.round(x*100)+"%");
  val("tv_min",x=>v.minGift=+x); val("tv_paidMin",x=>v.paidMin=+x); val("tv_cd",x=>v.cooldown=+x); val("tv_len",x=>v.len=+x); val("tv_max",x=>v.max=+x); val("tv_bad",x=>v.bad=x);
  val("tv_prefix",x=>v.prefix=x.trim(),false,"oninput");
  const on=(id,fn)=>{ const el=$i(id); if(el) el.onclick=fn; };
  on("tv_test",()=>{ const was=v.on; if(!V.ok()) return say("Этот браузер не умеет говорить, откройте Chrome"); V.say("Привет, чат. Так будет звучать озвучка StreamStorm.",5); if(!was) say("Проверка звучит, даже если озвучка выключена"); });
  on("tv_skip",()=>V.skip()); on("tv_clear",()=>V.clear()); on("tv_pause",e=>{ V.pause(); e.target.textContent=V.paused?"Продолжить":"Пауза"; });
  // alerts
  const a=C.alerts; chk("ta_on",x=>a.on=x); range("ta_vol",x=>a.vol=x,x=>Math.round(x*100)+"%"); val("ta_min",x=>a.min=+x);
  document.querySelectorAll("[data-chime]").forEach(b=>b.onclick=()=>T.chime(+b.dataset.chime,a.vol));
  const file=$i("ta_file"); if(file) file.onchange=()=>{ const f=file.files[0], gift=($i("ta_gift").value||"").trim(); file.value="";
    if(!gift) return say("Сначала впишите название подарка"); if(!f) return; if(f.size>400*1024) return say("Файл больше 400 КБ, возьмите покороче");
    const rd=new FileReader(); rd.onload=()=>{ const m=sounds(); m[gift.toLowerCase()]={name:gift,d:rd.result}; if(!W("tsnd1",m)) return say("Не хватило места в браузере, удалите старый звук"); say("Звук для «"+gift+"» сохранён"); document.getElementById("sstBody").innerHTML=body(); bindBody(); }; rd.readAsDataURL(f); };
  document.querySelectorAll("[data-sp]").forEach(b=>b.onclick=()=>{ const x=sounds()[b.dataset.sp]; if(x){ try{ const au=new Audio(x.d); au.volume=a.vol; au.play(); }catch(e){} } });
  document.querySelectorAll("[data-sd]").forEach(b=>b.onclick=()=>{ const m=sounds(); delete m[b.dataset.sd]; W("tsnd1",m); document.getElementById("sstBody").innerHTML=body(); bindBody(); });
  // goal + hud
  const g=C.goal, h=C.h;
  chk("tg_on",x=>C.goalOn=x,1); val("tg_top",x=>h.top=+x,1); chk("tg_fol",x=>h.fol=x,1); chk("tg_keys",x=>h.keys=x,1); chk("tg_next",x=>g.next=x,1);
  val("tg_type",x=>{ const was=g.type, big=t=>t==="boss"||t==="svc"; g.type=x; if(big(was)!==big(x)||was==="svc"||x==="svc"){ g.n=big(x)?500:1000; document.getElementById("sstBody").innerHTML=body(); bindBody(); } else { const f=$i("tg_giftF"); if(f) f.hidden=x!=="gift"; } },1);
  val("tg_n",x=>g.n=Math.max(1,Math.min(1e7,Math.round(+x)||1000)),1); val("tg_gift",x=>g.gift=x.trim(),1); val("tg_title",x=>g.title=x.trim(),1);
  val("tg_min",x=>g.min=+x,1);
  chk("tb_on",x=>C.bt.on=x,1); val("tb_room",x=>C.bt.room=x.trim().replace(/[^A-Za-z0-9]/g,"").slice(0,12),1); val("tb_side",x=>C.bt.side=x,1); val("tb_me",x=>C.bt.me=x.trim(),1); val("tb_min",x=>C.bt.min=+x,1);
  on("tb_gen",()=>{ const r="ss"+Math.random().toString(36).slice(2,8); C.bt.room=r; const el=$i("tb_room"); if(el) el.value=r; changed(1); say("Код комнаты: "+r+". Отправьте его сопернику"); });
  val("tq_on",x=>C.h.quiz=+x,1); chk("ts_on",x=>C.h.season=x,1); val("te_ev",x=>C.h.ev=x,1);
  // playlist
  const plRefresh=()=>{ const u=$i("tp_url"); if(u) u.textContent=plURL(false)||"Выберите хотя бы 2 игры"; const ok=C.pl.games.length>=2; ["tp_copy","tp_demo"].forEach(id=>{ const b=$i(id); if(b) b.disabled=!ok; }); const h=document.querySelector("#sstBody .sst-h4 i"); if(h) h.textContent=C.pl.games.length+" выбрано"; };
  document.querySelectorAll("[data-plg]").forEach(b=>b.onclick=()=>{ const id=b.dataset.plg, a=C.pl.games, i=a.indexOf(id); if(i<0) a.push(id); else a.splice(i,1); b.setAttribute("aria-pressed",i<0); save(); plRefresh(); });
  on("tp_all",()=>{ C.pl.games=GAMES.map(g=>g.id); save(); document.querySelectorAll("[data-plg]").forEach(b=>b.setAttribute("aria-pressed","true")); plRefresh(); });
  on("tp_none",()=>{ C.pl.games=[]; save(); document.querySelectorAll("[data-plg]").forEach(b=>b.setAttribute("aria-pressed","false")); plRefresh(); });
  const plc=(id,fn)=>{ const el=$i(id); if(el) el.onchange=()=>{ fn(el.type==="checkbox"?(el.checked?1:0):+el.value); save(); plRefresh(); }; };
  plc("tp_t",x=>C.pl.t=x); plc("tp_v",x=>C.pl.v=x); plc("tp_q",x=>C.pl.quick=x); plc("tp_s",x=>C.pl.s=x);
  on("tp_copy",()=>{ const t=plURL(false); if(!t) return; try{ navigator.clipboard.writeText(t).then(()=>say("Ссылка плейлиста скопирована. Вставьте её в OBS как браузер 1080×1920"),()=>say("Выделите ссылку и нажмите Ctrl+C")); }catch(e){ say("Выделите ссылку и нажмите Ctrl+C"); } });
  on("tp_demo",()=>{ const t=plURL(true); if(t) window.open(t,"_blank","noopener"); });
  // filter
  const f=C.f, list=x=>x.split(/[,\n]/).map(s=>s.trim()).filter(Boolean).slice(0,200);
  chk("tf_on",x=>f.on=x,1); chk("tf_chat",x=>f.chat=x,1); chk("tm_spam",x=>C.m.spam=x,1); val("tf_mode",x=>f.mode=x,1); val("tf_len",x=>f.len=+x,1);
  document.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{ const k=b.dataset.cat, i=f.cats.indexOf(k); if(i<0) f.cats.push(k); else f.cats.splice(i,1); b.setAttribute("aria-pressed",i<0); changed(1); });
  val("tf_words",x=>f.words=list(x),1); val("tf_allow",x=>f.allow=list(x),1); val("tf_block",x=>f.block=list(x).map(s=>s.replace(/^@/,"").toLowerCase()),1); val("tf_alias",x=>C.a=x,1);
  const tr=$i("tf_try"); if(tr) tr.oninput=()=>{ const t=tr.value.trim(), o=$i("tf_res"); if(!t){ o.textContent=""; return; } const why=T.findBad(t), r=T.filterName(t,"preview"), al=T.alias(t);
    o.innerHTML=why?`🛡 Поймал (${E(T.CATS[why]||"свой список")}). На экране: <b>${E(r.name)}</b>`:al!==t?`💬 Синоним: станет <b>${E(al)}</b>`:"✅ Чисто, покажется как есть"; };
  bindThx($i,chk,val,on);
  // stats
  on("ts_csv",csv); on("ts_story",story); on("ts_new",()=>{ const s=ST.streams[ST.streams.length-1]; if(s) s.end=0; stream(); W("stats1",ST); paintStats(); say("Новый эфир начат"); });
  on("ts_clear",()=>{ if(!confirmClear()) return; ST={streams:[]}; W("stats1",ST); paintStats(); });
  document.querySelectorAll("[data-blk]").forEach(b=>b.onclick=()=>{ const k=b.dataset.blk.toLowerCase(); if(!C.f.block.includes(k)) C.f.block.push(k); changed(1); say("@"+k+" в чёрном списке. Скопируйте ссылку для OBS заново"); });
}

// ---------- tab «💖 Благодарности» ----------
const SAMPLE={name:"Маша",gift:"роза",n:7,coins:30,likes:1000};
function bankSize(){ const P=window.SSPhrases; if(!P) return 0; const L=P[C.thx.lang]||{}; let n=0; for(const st in L){ if(C.thx.style!=="mix"&&st!==C.thx.style&&L[C.thx.style]) continue; for(const c in L[st]) n+=L[st][c].length; } return n; }
function samples(){ const sv=SV(), P=window.SSPhrases; if(!sv||!P) return ""; const o=popt(); o.gender=C.thx.gender;
  return Object.keys(P.CATS).map(c=>{ const ctx=Object.assign({},SAMPLE,{name:sayName(c==="gb"||c==="gh"?"Dima_2010":"Маша"),gift:sv.giftWord(c==="gh"?"Universe":c==="gb"?"Corgi":c==="gm"?"Doughnut":"Rose",C.thx.lang)});
    return `<li><span class="nm"><b style="color:#c4b5fd;font-weight:700">${E(P.CATS[c])}</b> · ${E(sv.pick(c,ctx,o))}</span><button type="button" data-thx="${c}" title="Послушать">▶</button></li>`; }).join(""); }
function thxHTML(){
  const t=C.thx, P=window.SSPhrases;
  if(!P||!SV()) return `<p class="sst-warn">Банк фраз не загрузился. Обновите страницу.</p>`;
  const cat=t.ownCat||"gs", own=(t.own[cat]||[]).join("\n");
  return `<p class="hint">На каждый подарок, подписку и приветствие голос берёт новую фразу из банка, не повторяясь, пока не пройдёт все. Сейчас в банке <b>${bankSize()}</b> фраз${t.own&&Object.values(t.own).flat().length?` и ваших ${Object.values(t.own).flat().length}`:""}. Чем дороже подарок, тем ярче спасибо.</p>
    <div class="adv-grid">
      ${sel("th_lang","Язык фраз",t.lang,[["ru","Русский"],["uk","Українська"],["en","English"]])}
      ${sel("th_style","Стиль",t.style,Object.entries(P.STYLES).filter(([k])=>k==="mix"||t.lang==="ru"))}
      ${sel("th_gender","Стример",t.gender,[["m","Он: «рад тебя видеть»"],["f","Она: «рада тебя видеть»"]])}
      ${sel("th_likes","Спасибо за лайки каждые",+t.likesStep,[[0,"не благодарить"],[500,"500 лайков"],[1000,"1 000 лайков"],[5000,"5 000 лайков"],[10000,"10 000 лайков"]])}
    </div>
    <div class="adv-grid">
      ${sw("th_gift","Называть подарок",t.giftName,"«Маша, спасибо за розу», названия переводятся")}
      ${sw("th_tr","Ники латиницей читать по-русски",t.translit,"masha_2009 → «маша», без цифр и подчёркиваний")}
      ${sw("th_share","Спасибо за репост",t.shares)}
      ${sw("th_join","Привет каждому, кто зашёл",t.joins,"не чаще раза в 8 секунд, для небольших эфиров")}
      ${sw("th_top","Объявлять нового лидера топа",t.top,"когда кто-то обгоняет всех по монетам")}
    </div>
    <div><p class="sst-h4">Примеры прямо сейчас <button type="button" class="btn ghost" id="th_more" style="padding:3px 10px;font-size:12px;margin-left:6px">🎲 Ещё</button></p><ol class="sst-list" id="th_list">${samples()}</ol></div>
    <div class="sst-two">
      <div><p class="sst-h4">Свои фразы</p>
        ${sel("th_cat","Для чего",cat,Object.entries(P.CATS))}
        <label class="field" style="margin-top:8px"><span>По одной на строку <i class="opt">{name} ник, {gift} подарок, {times} «5 раз», {likes}, {рад|рада}</i></span><textarea id="th_own" placeholder="{name}, ты лучший, спасибо за {gift}&#10;Обожаю тебя, {name}">${E(own)}</textarea></label>
        ${sw("th_only","Только мои фразы",t.ownOnly,"если для события есть свои, банк не используется")}</div>
      <div><p class="sst-h4">Как это звучит</p><p class="hint">Подарок 1–9 монет получает короткое спасибо, 10–99 тёплое, от 100 громкое, от 1000 эпичное. Серия из 5 и больше подарков звучит как комбо. Фразы без политики и без просьб дарить, правила TikTok соблюдены.</p>
        <p class="hint">Хотите, чтобы каждый раз звучало по-новому без банка? Включите ИИ-ведущего на вкладке «🧠 ИИ-голос».</p></div>
    </div>`;
}
// ---------- tab «🧠 ИИ-голос» ----------
function nsText(){ const sv=SV(); if(!sv) return ""; const n=sv.neural;
  return n.status==="load"?`⬇ Скачиваю голос… ${Math.round(n.progress*100)}%`:n.status==="init"?"⚙️ Запускаю модель…":n.status==="ready"?"✅ Голос готов, работает без интернета":n.status==="error"?"⚠️ Не вышло: "+n.err:""; }
function aiHTML(){
  const v=C.voice, a=C.ai, sv=SV(); if(!sv) return `<p class="sst-warn">Модуль голоса не загрузился. Обновите страницу.</p>`;
  const vs=sv.NEURAL_VOICES, grp={ru:"Русские",uk:"Українські",en:"English"};
  const vopts=Object.keys(grp).map(l=>`<optgroup label="${grp[l]}">${vs.filter(x=>x.lang===l).map(x=>`<option value="${E(x.id)}" ${x.id===v.neural?"selected":""}>${E(x.name)} · ${x.g==="ж"?"женский":"мужской"} · ${x.mb} МБ</option>`).join("")}</optgroup>`).join("");
  return `<div><p class="sst-h4">Чем говорить</p><div class="sst-pre" role="radiogroup">
      <button type="button" data-eng="browser" aria-pressed="${v.engine==="browser"}"><b>🔈 Голос браузера</b><span>мгновенно, звучит как робот</span></button>
      <button type="button" data-eng="neural" aria-pressed="${v.engine==="neural"}"><b>🧠 Нейроголос</b><span>живой голос, бесплатно, прямо на вашем ПК</span></button>
      <button type="button" data-eng="server" aria-pressed="${v.engine==="server"}"><b>🖥 Свой сервер</b><span>Piper, Silero, XTTS на вашем компьютере</span></button></div></div>
    ${v.engine==="neural"?`<div class="adv-grid">${sel("ai_nv","Нейроголос",v.neural,[]).replace("</select>",vopts+"</select>")}
      <div class="field"><span>Состояние</span><output id="ai_ns" class="hint" style="padding:9px 0">${E(nsText())||"Голос скачается один раз, потом работает без интернета"}</output></div></div>
      <div class="row"><button class="btn" type="button" id="ai_dl">⬇ Скачать и проверить</button><button class="btn ghost" type="button" id="ai_del">Удалить скачанный голос</button></div>
      <p class="hint">Нейросеть Piper работает внутри браузера на вашем процессоре, без серверов и без подписок. Первый раз скачивается модель голоса (60–75 МБ) и хранится в браузере. Фраза готовится за полсекунды, следующая готовится, пока звучит текущая. Скорость и громкость берутся с вкладки «🎙 Озвучка». Если нейроголос не успел или не загрузился, фраза прозвучит голосом браузера.</p>`:""}
    ${v.engine==="server"?`<div class="adv-grid"><label class="field" style="grid-column:1/-1"><span>Адрес сервера <i class="opt">{text} подставится текст, без {text} шлём POST JSON {text, voice}</i></span><input type="text" id="ai_srv" placeholder="http://localhost:5000/?text={text}" value="${E(v.server)}"></label>
      <label class="field"><span>Голос или спикер <i class="opt">необязательно</i></span><input type="text" id="ai_sv" maxlength="40" placeholder="например xenia" value="${E(v.serverVoice)}"></label></div>
      <div class="row"><button class="btn" type="button" id="ai_stest">▶ Проверить сервер</button><output id="ai_sres" class="hint"></output></div>
      <p class="hint">Подойдёт любой TTS, который отдаёт звук по ссылке. Пример с Piper: <code>pip install piper-tts</code>, затем <code>python -m piper.http_server -m ru_RU-dmitri-medium</code> и адрес <code>http://localhost:5000/?text={text}</code>. Сервер должен разрешать запросы из браузера (CORS).</p>`:""}
    <div style="margin-top:16px"><p class="sst-h4">🤖 ИИ-ведущий: каждый раз своя фраза</p>
    <div class="adv-grid">
      ${sw("ai_on","ИИ придумывает благодарности",a.on,"локальная нейросеть на вашем ПК, бесплатно и без интернета")}
      ${sw("ai_g","Подарки, подписки, репосты",a.gifts)}
      ${sw("ai_h","Приветствия зрителей",a.greet)}
      ${sw("ai_c","Отвечать зрителям в чате по команде",a.chat,"зритель пишет «"+E(a.prefix||"!бот")+" вопрос», ИИ отвечает голосом")}
    </div>
    <div class="adv-grid">
      <label class="field"><span>Адрес <i class="opt">Ollama или LM Studio</i></span><input type="text" id="ai_url" value="${E(a.url)}" placeholder="http://localhost:11434/v1"></label>
      <label class="field"><span>Модель</span><input type="text" id="ai_model" value="${E(a.model)}" placeholder="qwen2.5:3b" list="ai_ml"><datalist id="ai_ml"><option value="qwen2.5:3b"><option value="qwen2.5:7b"><option value="gemma3:4b"><option value="llama3.2:3b"></datalist></label>
      ${sel("ai_wait","Ждать ответ ИИ",+a.wait,[[2,"2 секунды"],[4,"4 секунды"],[8,"8 секунд"]])}
      <label class="field"><span>Команда в чате</span><input type="text" id="ai_pre" maxlength="12" value="${E(a.prefix)}" placeholder="!бот"></label>
      <label class="field" style="grid-column:1/-1"><span>Характер ведущего <i class="opt">необязательно</i></span><input type="text" id="ai_per" maxlength="300" value="${E(a.persona)}" placeholder="например: шутишь про котов, называешь зрителей «котики»"></label>
    </div>
    <div class="row"><button class="btn" type="button" id="ai_test">🔌 Проверить связь с ИИ</button><output id="ai_res" class="hint" style="flex:1 1 240px"></output></div>
    <p class="hint">Как включить за 5 минут: 1) установите <b>Ollama</b> с ollama.com; 2) в командной строке <code>ollama pull qwen2.5:3b</code>; 3) разрешите доступ из браузера: <code>setx OLLAMA_ORIGINS "*"</code> и перезапустите Ollama. Для LM Studio адрес <code>http://localhost:1234/v1</code> и галочка «Enable CORS». Если ИИ думает дольше выбранного времени, звучит фраза из банка, так что эфир не ждёт. Ответы ИИ проходят тот же фильтр мата.</p></div>`;
}
function bindThx($i,chk,val,on){
  const t=C.thx, a=C.ai, v=C.voice, P=window.SSPhrases, sv=SV(); if(!sv) return;
  const repaint=()=>{ const b=document.getElementById("sstBody"); if(b){ b.innerHTML=body(); bindBody(); } };
  const lst=()=>{ const l=$i("th_list"); if(l){ l.innerHTML=samples(); hear(); } };
  const hear=()=>document.querySelectorAll("[data-thx]").forEach(b=>b.onclick=()=>{ const li=b.closest("li"), txt=li?li.querySelector(".nm").textContent.replace(/^[^·]*·\s*/,""):""; if(txt) V.say(txt,5); });
  hear();
  val("th_lang",x=>{ t.lang=x; if(x!=="ru") t.style="mix"; repaint(); }); val("th_style",x=>{ t.style=x; lst(); }); val("th_gender",x=>{ t.gender=x; lst(); });
  val("th_likes",x=>t.likesStep=+x); chk("th_gift",x=>{ t.giftName=x; lst(); }); chk("th_tr",x=>{ t.translit=x; lst(); });
  chk("th_share",x=>t.shares=x); chk("th_join",x=>t.joins=x); chk("th_top",x=>t.top=x); chk("th_only",x=>{ t.ownOnly=x; lst(); });
  on("th_more",lst);
  val("th_cat",x=>{ t.ownCat=x; const o=$i("th_own"); if(o) o.value=(t.own[x]||[]).join("\n"); });
  val("th_own",x=>{ const c=t.ownCat||"gs"; t.own[c]=x.split("\n").map(s=>s.trim()).filter(Boolean).slice(0,60).map(s=>s.slice(0,160)); },false,"oninput");
  // engine
  document.querySelectorAll("[data-eng]").forEach(b=>b.onclick=()=>{ v.engine=b.dataset.eng; changed(); repaint(); if(v.engine==="neural") prep(false); });
  const ns=()=>{ const o=$i("ai_ns"); if(o) o.textContent=nsText()||"Голос скачается один раз, потом работает без интернета"; };
  sv.neural.onstatus=ns;
  const prep=async(test)=>{ try{ const x=await sv.neuralLoad(v.neural); ns(); if(test) V.say(t.lang==="uk"||x.lang==="uk"?"Привіт, чат. Так звучить нейроголос StreamStorm.":x.lang==="en"?"Hi chat. This is the StreamStorm neural voice.":`Привет, чат. Меня зовут ${x.name}, так звучит нейроголос StreamStorm.`,5); }catch(e){ ns(); } };
  val("ai_nv",x=>{ v.neural=x; prep(true); });
  on("ai_dl",()=>prep(true));
  on("ai_del",async()=>{ const x=sv.NEURAL_VOICES.find(y=>y.id===v.neural); if(x){ await sv.dropCached(x); say("Голос удалён из браузера"); } });
  if(v.engine==="neural"&&sv.neural.status==="idle") sv.isCached(sv.NEURAL_VOICES.find(y=>y.id===v.neural)||sv.NEURAL_VOICES[0]).then(c=>{ if(c) prep(false); });
  val("ai_srv",x=>v.server=x.trim(),false,"oninput"); val("ai_sv",x=>v.serverVoice=x.trim(),false,"oninput");
  on("ai_stest",async()=>{ const o=$i("ai_sres"); if(o) o.textContent="⏳ Жду ответ…"; try{ const b=await sv.synth("Проверка связи. Сервер озвучки работает.",{engine:"server",server:v.server,serverVoice:v.serverVoice}); if(o) o.textContent="✅ Работает, "+Math.round(b.size/1024)+" КБ звука"; sv.play(b,{vol:v.vol,playRate:v.rate}); }catch(e){ if(o) o.textContent="⚠️ "+(e&&e.message||e)+". Проверьте адрес и CORS"; } });
  // AI host
  chk("ai_on",x=>a.on=x); chk("ai_g",x=>a.gifts=x); chk("ai_h",x=>a.greet=x); chk("ai_c",x=>a.chat=x);
  val("ai_url",x=>a.url=x.trim(),false,"oninput"); val("ai_model",x=>a.model=x.trim(),false,"oninput"); val("ai_wait",x=>a.wait=+x); val("ai_pre",x=>a.prefix=x.trim(),false,"oninput"); val("ai_per",x=>a.persona=x,false,"oninput");
  on("ai_test",async()=>{ const o=$i("ai_res"); if(o) o.textContent="⏳ Спрашиваю ИИ…"; const r=await sv.aiTest(popt());
    if(o) o.textContent=r.text?`✅ ${(r.ms/1000).toFixed(1)} с: «${r.text}»`:`⚠️ Нет ответа${r.err?" ("+r.err+")":""}. Запущена ли Ollama, скачана ли модель, разрешён ли доступ (OLLAMA_ORIGINS)?`;
    if(r.text) V.say(r.text,5); });
}
let clearArm=0; function confirmClear(){ const b=document.getElementById("ts_clear"); if(Date.now()-clearArm<4000) return true; clearArm=Date.now(); if(b) b.textContent="Нажмите ещё раз, чтобы стереть"; return false; }
// ---------- story picture 1080×1920 (Ansaro style) ----------
function story(){
  const s=ST.streams[ST.streams.length-1]; if(!s) return;
  const cv=document.createElement("canvas"); cv.width=1080; cv.height=1920; const x=cv.getContext("2d"), F='Unbounded, Manrope, "Segoe UI", system-ui, sans-serif';
  const bg=x.createLinearGradient(0,0,0,1920); bg.addColorStop(0,"#140b33"); bg.addColorStop(.55,"#0a0718"); bg.addColorStop(1,"#1a0b2e"); x.fillStyle=bg; x.fillRect(0,0,1080,1920);
  for(const [cx,cy,r,c] of [[180,260,520,"rgba(139,92,246,.35)"],[930,520,480,"rgba(255,43,214,.25)"],[540,1650,620,"rgba(34,211,238,.18)"]]){ const g=x.createRadialGradient(cx,cy,0,cx,cy,r); g.addColorStop(0,c); g.addColorStop(1,"rgba(0,0,0,0)"); x.fillStyle=g; x.fillRect(0,0,1080,1920); }
  x.fillStyle="rgba(255,255,255,.05)"; for(let yy=0;yy<1920;yy+=36) for(let xx=0;xx<1080;xx+=36){ x.beginPath(); x.arc(xx,yy,1.6,0,6.28); x.fill(); }
  const rb=w=>{ const g=x.createLinearGradient(540-w/2,0,540+w/2,0); g.addColorStop(0,"#22d3ee"); g.addColorStop(.35,"#8b5cf6"); g.addColorStop(.7,"#ff2bd6"); g.addColorStop(1,"#fbbf24"); return g; };
  const t=(str,y,size,col,w)=>{ x.font=`${w||800} ${size}px ${F}`; x.textAlign="center"; x.textBaseline="middle"; let sz=size; while(sz>16&&x.measureText(str).width>960){ sz-=2; x.font=`${w||800} ${sz}px ${F}`; } x.fillStyle=col; x.fillText(str,540,y); };
  const rr=(X,Y,W,H,R)=>{ x.beginPath(); x.moveTo(X+R,Y); x.arcTo(X+W,Y,X+W,Y+H,R); x.arcTo(X+W,Y+H,X,Y+H,R); x.arcTo(X,Y+H,X,Y,R); x.arcTo(X,Y,X+W,Y,R); x.closePath(); };
  t("STREAMSTORM",170,40,"#c4b5fd",800);
  t("ИТОГИ ЭФИРА",260,92,rb(760),900);
  t(new Date(s.start).toLocaleDateString("ru-RU",{day:"numeric",month:"long"})+" · "+Math.max(1,Math.round((s.end-s.start)/60000))+" мин",350,34,"#e9e5ff",700);
  const PL=(n,f)=>T.plural(n||0,f), nv=Object.keys(s.v).length, tiles=[[PL(s.coins,["монета","монеты","монет"]),s.coins],[PL(s.gifts,["подарок","подарка","подарков"]),s.gifts],[PL(s.likes,["лайк","лайка","лайков"]),s.likes],[PL(s.comments,["сообщение","сообщения","сообщений"]),s.comments],[PL(s.follows,["подписка","подписки","подписок"]),s.follows],[PL(nv,["зритель","зрителя","зрителей"]),nv]];
  tiles.forEach(([l,v],i)=>{ const X=70+(i%3)*320, Y=430+Math.floor(i/3)*200; rr(X,Y,300,176,30); x.fillStyle="rgba(40,24,92,.72)"; x.fill(); x.strokeStyle="rgba(167,139,250,.45)"; x.lineWidth=2; x.stroke();
    x.font=`900 58px ${F}`; x.textAlign="center"; x.fillStyle=rb(260); x.fillText(T.fmt(v||0),X+150,Y+76); x.font=`700 26px ${F}`; x.fillStyle="#c4b5fd"; x.fillText(l,X+150,Y+136); });
  t("🏆 ТОП ДАРИТЕЛЕЙ",900,44,"#fde68a",900);
  const top=Object.values(s.v).filter(v=>v.c>0).sort((a,b)=>b.c-a.c).slice(0,5);
  (top.length?top:[{n:"Здесь будешь ты",c:0}]).forEach((v,i)=>{ const Y=960+i*118; rr(90,Y,900,96,48); x.fillStyle=i===0?"rgba(251,191,36,.18)":"rgba(255,255,255,.06)"; x.fill(); if(i===0){ x.strokeStyle="#fbbf24"; x.lineWidth=3; x.stroke(); }
    x.textBaseline="middle"; x.textAlign="left"; x.font=`900 40px ${F}`; x.fillStyle=["#fbbf24","#e5e7eb","#f59e0b","#c4b5fd","#c4b5fd"][i]; x.fillText(String(i+1),130,Y+50);
    x.font=`800 38px ${F}`; x.fillStyle="#fff"; let nm=String(v.n); while(nm.length>2&&x.measureText(nm).width>560) nm=nm.slice(0,-2); if(nm!==String(v.n)) nm+="…"; x.fillText(nm,200,Y+50);
    if(v.c){ x.textAlign="right"; x.font=`900 36px ${F}`; x.fillStyle="#fbbf24"; x.fillText(T.fmt(v.c),950,Y+50); } });
  const gs=Object.entries(s.games||{}).sort((a,b)=>b[1]-a[1]); let gn=""; try{ const g=gs.length&&GAMES.find(z=>z.id===gs[0][0]); gn=g?g.name:""; }catch(e){}
  if(gn) t("🎮 Игра эфира: "+gn,1600,36,"#e9e5ff",700);
  t("Спасибо, что были в эфире",1700,46,rb(700),900);
  t("streamstorm.fun",1800,30,"#8f86b5",700);
  cv.toBlob(b=>{ const a=document.createElement("a"); a.href=URL.createObjectURL(b); a.download="itogi-efira.png"; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500); say("Картинка сохранена: itogi-efira.png"); },"image/png");
}

function csv(){
  const rows=[["Начало","Минут","Монеты","Подарки","Лайки","Сообщения","Подписки","Зрители","Топ дарителей"]];
  for(const s of ST.streams.slice().reverse()){ const top=Object.values(s.v).filter(v=>v.c).sort((a,b)=>b.c-a.c).slice(0,5).map(v=>v.n+" "+v.c).join("; ");
    rows.push([new Date(s.start).toLocaleString("ru-RU"),Math.round((s.end-s.start)/60000),s.coins,s.gifts,s.likes,s.comments,s.follows,Object.keys(s.v).length,top]); }
  const txt="\ufeff"+rows.map(r=>r.map(x=>`"${String(x).replace(/"/g,'""')}"`).join(";")).join("\r\n");
  const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([txt],{type:"text/csv;charset=utf-8"})); a.download="streamstorm-efiry.csv"; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500);
}

// ---------- launcher hotkeys + auto reconnect while voice/stats need events ----------
document.addEventListener("keydown",e=>{ if(!e.altKey||e.ctrlKey||e.metaKey) return; const k=(e.code||"").replace("Key","").toLowerCase();
  if(k==="s"){ e.preventDefault(); V.skip(); say("Пропущено"); }
  else if(k==="p"){ e.preventDefault(); V.pause(); say(V.paused?"Озвучка на паузе":"Озвучка продолжается"); const b=document.getElementById("tv_pause"); if(b) b.textContent=V.paused?"Продолжить":"Пауза"; }
  else if(k==="m"){ e.preventDefault(); muted=!muted; if(muted) V.clear(); say(muted?"Тишина: голос и алерты выключены":"Звук снова включён"); } });
setInterval(()=>{ try{ if((C.voice.on||C.alerts.on)&&wsState==="bad"&&!document.hidden&&/^https?:/.test(location.protocol)) openWS(); }catch(e){} },15000);

window.SSLaunch={ui,bind,onEvent,stParam,get cfg(){return C;},get stats(){return ST;},voice:V,refresh(){ save(); if(onChange) onChange(); }};
})();
