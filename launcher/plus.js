/* StreamStorm launcher: card «Пульт, сабатон и продвижение».
 * Phone remote (QR + room code, page /remote/, room.js), voice commands of the streamer, subathon timer, task templates for «Стример против чата»,
 * viewer achievements, skins (logo, mascot, name banner, frame), go-live notifications (Telegram, Discord), auto clips (OBS WebSocket),
 * stream history charts (injected into the «Статистика» tab).
 * Games get: h.rc / h.sub / h.ach through &st= (streamtools.js) and skins through #sk= (games/_tools/ssplus.js).
 * Uses launcher globals at call time: toast, user, bgOk, GAMES, cur. */
(function(){
"use strict";
const T=window.SSTools, L=window.SSLaunch; if(!T||!L) return;
const S=k=>{ try{ const v=localStorage.getItem("ml:"+k); return v?JSON.parse(v):null; }catch(e){ return null; } };
const W=(k,v)=>{ try{ localStorage.setItem("ml:"+k,JSON.stringify(v)); return true; }catch(e){ return false; } };
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const say=m=>{ try{ toast(m); }catch(e){} };
const $i=id=>document.getElementById(id);
const rid=n=>{ const a="abcdefghjkmnpqrstuvwxyz23456789", b=new Uint8Array(n); crypto.getRandomValues(b); return [...b].map(x=>a[x%a.length]).join(""); };

// ---------- settings ----------
const DEF={tab:"rc",
  rc:{on:0,code:""}, vc:{on:0,lang:"ru-RU",wake:"шторм"},
  sub:{on:0,m:60,c:5,l:10,f:30,cap:12,pos:"top"}, ach:{on:0},
  sk:{logo:"",lp:"tr",ls:160,lo:1,mas:"",mp:"bl",ms:280,nm:"",fc:"#8b5cf6",fr:0},
  nt:{tg:"",chat:"",dc:"",text:"🔴 Я в эфире TikTok LIVE: играем в {game}. Заходи и управляй игрой подарками {link}",auto:0,lastStream:0},
  clip:{on:0,host:"localhost",port:4455,pass:"",big:500,burst:1000,cd:60}};
function load(){ const s=S("plus1")||{}, o=JSON.parse(JSON.stringify(DEF)); for(const k in s){ if(o[k]&&typeof o[k]==="object"&&s[k]&&typeof s[k]==="object") Object.assign(o[k],s[k]); else if(s[k]!==undefined) o[k]=s[k]; } return o; }
let C=load(); if(C.tab!=="rc"&&C.tab!=="vc") C.tab="rc";
// since 2026-12-25 the phone remote is on for everyone: its code is part of the OBS link, so the QR works without extra steps
if(!C.rc.v2){ C.rc.v2=1; C.rc.on=1; if(!C.rc.code) C.rc.code=rid(8); W("plus1",C); }
function save(url){ W("plus1",C); if(url) L.refresh(); }
let moments=S("moments1")||[];

// engine config for games (merged into &st= by tools.js)
function h(){ const o={};
  if(C.rc.on&&C.rc.code) o.rc=C.rc.code;
  if(C.sub.on) o.sub={m:C.sub.m,c:C.sub.c,l:C.sub.l,f:C.sub.f,cap:C.sub.cap,pos:C.sub.pos};
  if(C.ach.on) o.ach=1;
  return o; }
// skins → #sk= (pictures can be big, the hash never reaches the server)
function b64(js){ const b=new TextEncoder().encode(js); let s=""; for(const x of b) s+=String.fromCharCode(x); return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""); }
function skinOn(){ const k=C.sk; return !!(k.logo||k.mas||k.nm||k.fr); }
function hash(obs){ if(!skinOn()) return ""; if(obs){ let ok=false; try{ ok=bgOk(); }catch(e){} if(!ok) return ""; }
  const k=C.sk, o={}; if(k.logo){ o.logo=k.logo; o.lp=k.lp; o.ls=k.ls; if(+k.lo<1) o.lo=k.lo; } if(k.mas){ o.mas=k.mas; o.mp=k.mp; o.ms=k.ms; } if(k.nm) o.nm=k.nm; if(k.fc) o.fc=k.fc; if(k.fr) o.fr=1;
  return "#sk="+b64(JSON.stringify(o)); }

// ---------- phone remote: the launcher sits in the same room (games/_tools/room.js) as the game in OBS and the phone ----------
// It answers the phone when no game is open, sends the full link when the phone changes the game, passes the words of the preview (PV) both ways.
// Connected only while there is a reason: free Supabase allows 200 connections at once.
const R={room:null,code:"",up:false,phone:0,live:new Map(),pv:null,ears:window.SSPlaylist?[SSPlaylist.hear]:[]};   // playlist.js уже загружен: список слушает превью и эфир с первого сообщения
const FRESH=45000, now=()=>Date.now(), pvWin=()=>{ const f=$i("pv"); return f&&f.contentWindow; };
const phoneOn=()=>now()-R.phone<30000;
function live(){ let b=null; R.live.forEach((x,w)=>{ if(now()-x.at>FRESH) R.live.delete(w); else if(!b||x.at>b.at) b=x; }); return b; }
const pvS=()=>R.pv&&now()-R.pv.at<FRESH?R.pv:null;
const rtSend=(ev,p)=>!!(R.room&&R.room.send(ev,p)), pvSend=(ev,p)=>{ try{ const w=pvWin(); w&&w.postMessage({type:"ss-rt",ev,p},"*"); }catch(e){} };
const why=()=>!!$i("rcDlg")||VC.on||now()-(C.rc.seen||0)<7*864e5||!!(window.SSPlaylist&&SSPlaylist.onAir());
function rtOpen(){ const want=C.rc.on&&C.rc.code&&window.SSRoom&&why()?C.rc.code:""; if(R.code===want) return; if(R.room) R.room.leave(); R.room=null; R.code=want; R.up=false; R.live.clear(); R.phone=0; paintLive(); if(!want) return;
  R.room=SSRoom.join(want,{on:roomGot,state:ok=>{ R.up=ok; if(ok) hi(1); paintLive(); }}); }
function hi(need){ rtSend("hi",{f:"l",need:need?1:0}); if(phoneOn()) lv(); }
// what the launcher itself knows: the playlist and the chosen game
let lvT=0; function lv(){ clearTimeout(lvT); lvT=setTimeout(()=>{ let g=null; try{ g=GAMES.find(x=>x.id===cur); }catch(e){} rtSend("lv",Object.assign({game:g?g.path:""},window.SSPlaylist?SSPlaylist.snap():{})); },120); }
const tellEars=(ev,p,from)=>R.ears.forEach(f=>{ try{ f(ev,p,from); }catch(e){} });
function roomGot(ev,p){
  if(ev==="hi"&&p.f==="p"){ const first=!phoneOn(); R.phone=now(); if(now()-(C.rc.seen||0)>36e5){ C.rc.seen=now(); save(); } if(first||p.need){ rtSend("hi",{f:"l"}); lv(); } if(!live()) pvSend("hi",{f:"p",need:p.need||first}); if(first) paintLive(); }
  else if(ev==="hi"&&p.f==="g") setTimeout(()=>hi(1),60);
  else if(ev==="s"&&p.w){ const was=!!live(); R.live.set(String(p.w),{s:p,at:now()}); if(C.rc.link!==C.rc.code){ C.rc.link=C.rc.code; save(); } tellEars(ev,p,"live"); if(!was) paintLive(); }
  else if(ev==="vl"&&p.w) tellEars(ev,p,"live");
  else if(ev==="bye"){ if(p.w==="phone") R.phone=0; else R.live.delete(String(p.w)); tellEars(ev,p,"live"); paintLive(); }
  else if(ev==="c") phoneCmd(p); }
// a command from the phone: some are for the launcher itself, the rest goes to the preview when no game is open in OBS
function phoneCmd(p){ if(p.by==="l") return; const L=live(), pv=pvS(), mine=pv&&(p.w?p.w===pv.s.w:!L), ack=msg=>rtSend("ack",{id:p.id,cmd:p.cmd,w:p.w||"l",msg:msg||""}), c=String(p.cmd||"");
  if(c==="clip"){ clip("с телефона"); ack(); return; }
  if(p.to==="l"||mine&&c==="video"){ const m=c==="game"?chooseGame(p.arg):window.SSPlaylist?SSPlaylist.phone(c,p.arg):"Обнови страницу лаунчера"; ack(m); lv(); return; }
  if(c==="game"){ if(mine){ ack(chooseGame(p.arg)); return; } const g=gameOf(p.arg); if(g&&L) try{ if(window.SSPlaylist) SSPlaylist.setMode(!!L.s.yt,!!L.s.yt&&!L.s.vid,g); rtSend("c",{cmd:"goto",arg:{id:g.path,url:overlayURL(g,cfg(g))},w:p.w,by:"l",id:rid(8)}); }catch(e){} return; }
  if(c==="video"&&window.SSPlaylist) SSPlaylist.phone(c,p.arg,true);
  if(mine) pvSend("c",p); }
const gameOf=path=>{ try{ return GAMES.find(x=>x.path===String(path)); }catch(e){ return null; } };
function chooseGame(path){ const g=gameOf(path); if(!g) return "Нет такой игры"; try{ choose(g.id); if(VIEW==="launch") renderAll(); else toLaunch(); }catch(e){ return "Не получилось"; } return ""; }
addEventListener("message",e=>{ const d=e.data; if(!d||d.type!=="ss-rt"||e.source!==pvWin()) return; const p=d.p||{};
  if(d.ev==="hi"){ pvSend("hi",{f:phoneOn()?"p":"l",need:1}); return; } if(d.ev==="s") R.pv={s:p,at:now()}; if(d.ev==="bye") R.pv=null; tellEars(d.ev,p,"pv"); if(phoneOn()&&!live()) rtSend(d.ev,p); });
setInterval(()=>{ rtOpen(); if(!document.hidden||phoneOn()){ if(!live()||!phoneOn()) pvSend("hi",{f:phoneOn()?"p":"l"}); } if(R.up&&!phoneOn()&&!document.hidden) rtSend("hi",{f:"l"}); paintLive(); },15000);
document.addEventListener("visibilitychange",()=>{ if(!document.hidden&&R.room){ R.room.wake(); setTimeout(()=>hi(1),250); } });
// a command goes to the game in OBS (room) and to the preview in the launcher
function send(cmd,arg){ const p={cmd,arg,id:rid(8),by:"l"}, ok=rtSend("c",p);
  try{ const w=pvWin(); w&&w.postMessage({type:"ss-cmd",cmd,arg},"*"); }catch(e){}
  return ok; }
function remoteURL(){ return (typeof HOSTED!=="undefined"&&HOSTED?new URL("../",location.href).href:typeof PUBLIC_BASE!=="undefined"?PUBLIC_BASE:"https://streamstorm.fun/")+"remote/?r="+C.rc.code; }

// ---------- voice commands (Web Speech API, Chrome / Edge) ----------
const VC_RU=[["пауза","pause",true],["стоп игра","pause",true],["продолж","pause",false],["поехали","pause",false],["бонус","boost",60],["викторин","quiz"],["приз","prize"],["таблиц","table"],["новый раунд","round"],["следующ","next"],["сброс","reset"]];
const VC_EN=[["pause","pause",true],["resume","pause",false],["go on","pause",false],["bonus","boost",60],["quiz","quiz"],["prize","prize"],["table","table"],["new round","round"],["next game","next"],["reset","reset"]];
const VC={rec:null,on:false,last:""};
function vcSupported(){ return !!(window.SpeechRecognition||window.webkitSpeechRecognition); }
function vcStart(){
  if(!vcSupported()){ say("Этот браузер не слышит голос, откройте лаунчер в Chrome или Edge"); return; }
  vcStop(); const SR=window.SpeechRecognition||window.webkitSpeechRecognition, r=new SR(); VC.rec=r; VC.on=true;
  r.lang=C.vc.lang||"ru-RU"; r.continuous=true; r.interimResults=false; r.maxAlternatives=2;
  r.onresult=e=>{ for(let i=e.resultIndex;i<e.results.length;i++){ if(!e.results[i].isFinal) continue; const alts=[...e.results[i]].map(a=>a.transcript.toLowerCase().trim()); vcHeard(alts); } };
  r.onerror=e=>{ if(e.error==="not-allowed"||e.error==="service-not-allowed"){ VC.on=false; C.vc.on=0; save(); say("Нет доступа к микрофону: разрешите его в адресной строке"); paintVC(); } };
  r.onend=()=>{ if(VC.on&&VC.rec===r) setTimeout(()=>{ try{ r.start(); }catch(e){} },300); };
  try{ r.start(); }catch(e){}
  paintVC(); }
function vcStop(){ VC.on=false; if(VC.rec){ const r=VC.rec; VC.rec=null; try{ r.abort(); }catch(e){} } }
function vcHeard(alts){
  const wake=String(C.vc.wake||"").toLowerCase().trim(), list=/^en/.test(C.vc.lang)?VC_EN:VC_RU;
  for(const t of alts){
    if(wake&&!t.includes(wake)) continue;
    const rest=wake?t.slice(t.indexOf(wake)+wake.length):t;
    const hit=list.find(([p])=>rest.includes(p)); if(!hit) continue;
    const [p,c,a]=hit; VC.last=`«${t}» → ${p}`;
    if(c==="clip") clip("голосом"); else send(c,a);
    say("🗣 "+p); paintVC(); return; }
  VC.last=`«${alts[0]}»`+(wake&&!alts[0].includes(wake)?` (нет слова «${wake}»)`:" (не команда)"); paintVC(); }
function paintVC(){ const el=$i("pv_heard"); if(el) el.textContent=VC.on?(VC.last?"Услышал: "+VC.last:"Слушаю…"):"Выключено"; }

// ---------- go-live notifications ----------
function liveText(){ let u=""; try{ u=String(user||"").replace(/^@/,""); }catch(e){} let g=""; try{ const x=GAMES.find(x=>x.id===cur); g=x?x.name:""; }catch(e){}
  const link=u?`https://www.tiktok.com/@${u}/live`:"";
  return String(C.nt.text||DEF.nt.text).replace(/\{link\}/g,link).replace(/\{user\}/g,u?"@"+u:"").replace(/\{game\}/g,g||"интерактивную игру").replace(/\s+$/,""); }
async function notify(manual){
  const n=C.nt, text=liveText(), out=[];
  if(!n.tg&&!n.dc){ if(manual) say("Впишите бота Telegram или вебхук Discord"); return; }
  if(n.tg&&n.chat){ try{ const r=await fetch(`https://api.telegram.org/bot${encodeURIComponent(n.tg.trim())}/sendMessage`,{method:"POST",body:new URLSearchParams({chat_id:n.chat.trim(),text})});
      const j=await r.json().catch(()=>({})); out.push(j.ok?"Telegram ✓":"Telegram: "+(j.description||"ошибка "+r.status)); }
    catch(e){ out.push("Telegram: нет связи"); } }
  if(n.dc){ if(!/^https:\/\/(discord|discordapp)\.com\/api\/webhooks\//.test(n.dc.trim())) out.push("Discord: это не ссылка вебхука");
    else try{ const fd=new FormData(); fd.append("payload_json",JSON.stringify({content:text,allowed_mentions:{parse:[]}})); await fetch(n.dc.trim(),{method:"POST",body:fd,mode:"no-cors"}); out.push("Discord ✓"); }catch(e){ out.push("Discord: нет связи"); } }
  say("📣 "+out.join(" · ")); const el=$i("pn_res"); if(el) el.textContent=new Date().toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"})+" · "+out.join(" · "); }

// ---------- auto clips through OBS WebSocket 5 (OBS 28+: Tools → WebSocket Server Settings) ----------
const OB={ws:null,ok:false,rid:0,cb:new Map(),err:""};
async function sha(s){ const d=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)); let b=""; for(const x of new Uint8Array(d)) b+=String.fromCharCode(x); return btoa(b); }
function obsConnect(){
  obsClose(); if(!C.clip.on) return; let ws;
  try{ ws=new WebSocket(`ws://${C.clip.host||"localhost"}:${+C.clip.port||4455}`); }catch(e){ OB.err="адрес не подходит"; paintClip(); return; }
  OB.ws=ws; OB.err="подключаюсь…"; paintClip();
  ws.onmessage=async e=>{ let m; try{ m=JSON.parse(e.data); }catch(_){ return; }
    if(m.op===0){ const d={rpcVersion:1,eventSubscriptions:0}; const a=m.d&&m.d.authentication; if(a){ if(!C.clip.pass){ OB.err="OBS просит пароль"; paintClip(); ws.close(); return; } d.authentication=await sha(await sha(C.clip.pass+a.salt)+a.challenge); } ws.send(JSON.stringify({op:1,d})); }
    else if(m.op===2){ OB.ok=true; OB.err=""; paintClip(); obsReq("GetReplayBufferStatus").then(r=>{ if(r&&r.outputActive===false) obsReq("StartReplayBuffer").then(()=>say("🎬 OBS: буфер повтора включён")); }); }
    else if(m.op===7){ const f=OB.cb.get(m.d.requestId); if(f){ OB.cb.delete(m.d.requestId); f(m.d.requestStatus&&m.d.requestStatus.result?(m.d.responseData||{}):Object.assign({__err:m.d.requestStatus&&m.d.requestStatus.comment||"ошибка"},{})); } } };
  ws.onclose=e=>{ const was=OB.ok; OB.ok=false; if(OB.ws===ws){ OB.ws=null; OB.err=e.code===4009?"неверный пароль OBS":e.code===4008?"нужен пароль":was?"соединение потеряно":"OBS не отвечает: включите WebSocket сервер"; paintClip(); if(C.clip.on&&e.code!==4009) setTimeout(()=>{ if(!OB.ws&&C.clip.on) obsConnect(); },8000); } };
  ws.onerror=()=>{};
}
function obsClose(){ if(OB.ws){ const w=OB.ws; OB.ws=null; try{ w.close(); }catch(e){} } OB.ok=false; }
function obsReq(type,data){ return new Promise(res=>{ if(!OB.ok||!OB.ws) return res(null); const id="r"+(++OB.rid); OB.cb.set(id,res); try{ OB.ws.send(JSON.stringify({op:6,d:{requestType:type,requestId:id,requestData:data||{}}})); }catch(e){ OB.cb.delete(id); res(null); } setTimeout(()=>{ if(OB.cb.has(id)){ OB.cb.delete(id); res(null); } },4000); }); }
let lastClip=0;
async function clip(why){
  const now=Date.now(); if(now-lastClip<Math.max(10,+C.clip.cd||60)*1000&&!/телефон|голос|кнопк/.test(why)) return; lastClip=now;
  const st=L.stats&&L.stats.streams, s=st&&st[st.length-1], at=s?Math.max(0,Math.round((now-s.start)/1000)):0;
  let saved=false;
  if(C.clip.on&&OB.ok){ const r=await obsReq("SaveReplayBuffer"); saved=!!(r&&!r.__err); if(r&&r.__err) say("OBS: "+r.__err); }
  moments.unshift({t:now,at,why,saved}); if(moments.length>60) moments.length=60; W("moments1",moments);
  say(saved?"🎬 Клип сохранён: "+why:"📍 Момент отмечен: "+why); paintClip(); }
const burst=[];
function clipTap(ev){
  if(ev.type!=="gift"||!ev.gift) return; const coins=(+ev.gift.coins||1)*Math.max(1,+ev.gift.count||1), now=Date.now();
  burst.push([now,coins]); while(burst.length&&now-burst[0][0]>30000) burst.shift();
  const sum=burst.reduce((a,b)=>a+b[1],0);
  if(+C.clip.big>0&&coins>=+C.clip.big) clip(`${ev.user.name}: ${ev.gift.name} на ${coins} монет`);
  else if(+C.clip.burst>0&&sum>=+C.clip.burst){ burst.length=0; clip(`подарочный шторм: ${sum} монет за 30 сек`); } }

// ---------- events from the launcher (TikFinity) ----------
const origEvent=L.onEvent;
L.onEvent=function(ev,live){ const out=origEvent.apply(this,arguments); if(!out||!live) return out;
  try{ if(C.clip.on||moments.length||+C.clip.big) clipTap(out); }catch(e){}
  try{ const st=L.stats.streams, s=st[st.length-1]; if(C.nt.auto&&s&&s.start!==C.nt.lastStream&&Date.now()-s.start<600e3){ C.nt.lastStream=s.start; save(); notify(false); } }catch(e){}
  return out; };

// ---------- achievements (launcher view, from the stream history in this browser) ----------
const ACH=[["first","🎁","Первый подарок",v=>v.g>=1],["fan","💎","Меценат: 1000 монет",v=>v.c>=1000],["legend","👑","Легенда: 10 000 монет",v=>v.c>=10000],
  ["row3","🔥","3 эфира подряд",v=>v.best>=3],["row10","🏆","10 эфиров подряд",v=>v.best>=10],["ten","🎖","10 эфиров со стримером",v=>v.n>=10],
  ["chat","💬","Душа чата: 200 сообщений",v=>v.m>=200],["likes","❤","Лайкомёт: 10 000 лайков",v=>v.l>=10000]];
function achTable(){ const st=(L.stats&&L.stats.streams)||[], m={};
  st.forEach((s,i)=>{ for(const k in s.v){ const x=s.v[k], r=m[k]||(m[k]={nm:x.n,c:0,g:0,m:0,l:0,n:0,row:0,best:0,li:-2}); r.nm=x.n; r.c+=x.c||0; r.g+=x.g||0; r.m+=x.m||0; r.l+=x.l||0; r.n++; r.row=r.li===i-1?r.row+1:1; r.li=i; r.best=Math.max(r.best,r.row); } });
  return Object.values(m).map(v=>Object.assign(v,{b:ACH.filter(a=>a[3](v))})).filter(v=>v.b.length).sort((a,b)=>b.b.length-a.b.length||b.c-a.c); }

// ---------- stream history (inside the «Статистика» tab) ----------
const n=x=>T.fmt(x||0);
function bars(rows,cls){ const max=Math.max(1,...rows.map(r=>r[1])); return `<div class="spl-bars ${cls||""}">${rows.map(([l,v,tip])=>`<div class="b" title="${E(tip||l+": "+n(v))}"><i style="height:${Math.max(2,v/max*100)}%"></i><span>${E(l)}</span></div>`).join("")}</div>`; }
function history(ST){
  const st=(ST&&ST.streams||[]).filter(s=>s.start>0); if(st.length<1) return "";
  const last=st.slice(-20), tot=st.reduce((a,s)=>a+s.coins,0), mins=st.reduce((a,s)=>a+Math.max(1,(s.end-s.start)/60000),0);
  const byGame={}, byHour=new Array(24).fill(0), byDay=new Array(7).fill(0), dayN=new Array(7).fill(0);
  for(const s of st){ for(const g in s.games) byGame[g]=(byGame[g]||0)+s.games[g];
    if(s.hours) for(const hh in s.hours) byHour[+hh]+=s.hours[hh]; else byHour[new Date(s.start).getHours()]+=s.coins;
    const d=(new Date(s.start).getDay()+6)%7; byDay[d]+=s.coins; dayN[d]++; }
  const gname=id=>{ try{ const g=GAMES.find(x=>x.id===id); return g?g.name:id; }catch(e){ return id; } };
  const games=Object.entries(byGame).sort((a,b)=>b[1]-a[1]).slice(0,8), best=st.reduce((a,s)=>s.coins>a.coins?s:a,st[0]);
  const bh=byHour.indexOf(Math.max(...byHour)), DAYS=["Пн","Вт","Ср","Чт","Пт","Сб","Вс"], bd=byDay.map((v,i)=>dayN[i]?v/dayN[i]:0), bdi=bd.indexOf(Math.max(...bd));
  return `<div class="spl-hist"><p class="sst-h4" style="margin-top:18px">📊 История всех эфиров <i class="opt" style="font-weight:400;color:#8f86b5">${st.length} ${T.plural(st.length,["эфир","эфира","эфиров"])}</i></p>
    <div class="sst-tiles">${[[n(tot),"🪙 монет всего"],[n(tot/st.length),"🪙 в среднем за эфир"],[n(tot/(mins/60)),"🪙 за час эфира"],[Math.round(mins/st.length)+" мин","⏱ средний эфир"]].map(([v,l])=>`<div class="sst-tile"><b>${v}</b><span>${l}</span></div>`).join("")}</div>
    <p class="sst-h4" style="margin-top:14px">Монеты по эфирам <i class="opt" style="font-weight:400;color:#8f86b5">последние ${last.length}</i></p>
    ${bars(last.map(s=>[new Date(s.start).toLocaleDateString("ru-RU",{day:"numeric",month:"numeric"}),s.coins,new Date(s.start).toLocaleString("ru-RU",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})+": "+n(s.coins)+" монет, "+Math.round((s.end-s.start)/60000)+" мин"]))}
    <div class="sst-two" style="margin-top:14px">
      <div><p class="sst-h4">🕐 Лучшие часы <i class="opt" style="font-weight:400;color:#8f86b5">монеты по часу дня</i></p>${bars(byHour.map((v,i)=>[i%3?"":String(i),v,i+":00–"+(i+1)+":00: "+n(v)+" монет"]),"hrs")}<p class="hint">Больше всего подарков в ${bh}:00–${bh+1}:00.</p></div>
      <div><p class="sst-h4">📅 Дни недели <i class="opt" style="font-weight:400;color:#8f86b5">в среднем за эфир</i></p>${bars(bd.map((v,i)=>[DAYS[i],Math.round(v)]))}<p class="hint">${bd[bdi]>0?`Самый щедрый день: ${["понедельник","вторник","среда","четверг","пятница","суббота","воскресенье"][bdi]}.`:""}</p></div>
    </div>
    ${games.length?`<p class="sst-h4" style="margin-top:14px">🎮 Какие игры приносят больше <i class="opt" style="font-weight:400;color:#8f86b5">за все эфиры</i></p><ol class="sst-list">${games.map(([id,c])=>`<li><span class="nm">${E(gname(id))}</span><span class="spl-gb"><i style="width:${Math.max(3,c/games[0][1]*100)}%"></i></span><span class="cc">${n(c)}</span></li>`).join("")}</ol>`:""}
    <p class="hint">Рекорд: ${new Date(best.start).toLocaleString("ru-RU",{day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"})}, ${n(best.coins)} монет.</p></div>`; }

// ---------- images for skins ----------
function shrink(file,max,limit){ return new Promise((res,rej)=>{ const u=URL.createObjectURL(file), im=new Image();
  im.onload=()=>{ URL.revokeObjectURL(u); const s=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)), w=Math.max(1,Math.round(im.naturalWidth*s)), hh=Math.max(1,Math.round(im.naturalHeight*s));
    const c=document.createElement("canvas"); c.width=w; c.height=hh; c.getContext("2d").drawImage(im,0,0,w,hh);
    let q=.9, d=c.toDataURL("image/webp",q); if(!/^data:image\/webp/.test(d)) d=c.toDataURL("image/png");
    while(d.length>limit&&q>.35){ q-=.1; d=c.toDataURL("image/webp",q); } res(d); };
  im.onerror=()=>{ URL.revokeObjectURL(u); rej(); }; im.src=u; }); }

// ---------- UI ----------
const css=`
.spl-qr{display:flex;gap:16px;align-items:center;flex-wrap:wrap}
.spl-qr .qr{appearance:none;border:0;cursor:zoom-in;width:168px;height:168px;border-radius:16px;background:#fff;padding:8px;flex:none;display:grid;place-items:center}
.spl-qr .qr svg,.spl-qr .qr img{width:100%;height:100%;display:block}
.spl-qr .code{font:800 26px Unbounded,Manrope,system-ui,sans-serif;letter-spacing:.12em;background:linear-gradient(90deg,#22d3ee,#c084fc,#ff2bd6);-webkit-background-clip:text;background-clip:text;color:transparent}
.spl-live{display:inline-flex;align-items:center;gap:7px;font-size:12.5px;font-weight:700;color:#a99fd0}
.spl-live::before{content:"";width:9px;height:9px;border-radius:50%;background:#64748b}
.spl-live.on{color:#d1fae5}.spl-live.on::before{background:#34d399;box-shadow:0 0 10px #34d399}
.spl-btns{display:flex;flex-wrap:wrap;gap:8px}
.spl-btns button{padding:9px 12px;border-radius:12px;border:1px solid rgba(167,139,250,.3);background:rgba(140,90,255,.1);color:#efeaff;font:600 13px Manrope,system-ui,sans-serif;cursor:pointer}
.spl-btns button:hover{background:rgba(140,90,255,.2)}
.spl-cats{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 10px}
.spl-cats button{padding:7px 12px;border-radius:20px;border:1px solid rgba(167,139,250,.28);background:transparent;color:#d9d1f5;font:600 13px Manrope,system-ui,sans-serif;cursor:pointer}
.spl-cats button[aria-pressed=true]{background:linear-gradient(100deg,rgba(124,77,255,.5),rgba(255,43,214,.35));border-color:#ff2bd6;color:#fff}
.spl-tasks{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px}
.spl-tasks button{text-align:left;padding:9px 12px;border-radius:12px;border:1px solid rgba(167,139,250,.18);background:rgba(10,7,24,.5);color:#efeaff;font:500 13px/1.35 Manrope,system-ui,sans-serif;cursor:pointer}
.spl-tasks button:hover{border-color:#ff2bd6;background:rgba(255,43,214,.08)}
.spl-tasks button.on{border-color:#34d399;box-shadow:0 0 0 1px #34d399}
.spl-bars{display:flex;align-items:flex-end;gap:3px;height:110px;padding:6px 4px 18px;border-radius:12px;background:rgba(10,7,24,.45);position:relative}
.spl-bars .b{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;position:relative;min-width:0}
.spl-bars .b i{display:block;border-radius:4px 4px 1px 1px;background:linear-gradient(180deg,#ff2bd6,#8b5cf6 60%,#22d3ee);min-height:2px}
.spl-bars .b span{position:absolute;bottom:-16px;left:50%;transform:translateX(-50%);font-size:10px;color:#8f86b5;white-space:nowrap}
.spl-bars.hrs .b i{background:linear-gradient(180deg,#fbbf24,#ff2bd6)}
.spl-gb{flex:0 0 32%;height:8px;border-radius:4px;background:rgba(255,255,255,.07);overflow:hidden}.spl-gb i{display:block;height:100%;background:linear-gradient(90deg,#22d3ee,#8b5cf6,#ff2bd6)}
.spl-ach{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px}
.spl-ach div{display:flex;gap:8px;align-items:center;padding:8px 10px;border-radius:12px;background:rgba(10,7,24,.5);font-size:13px}.spl-ach b{font-size:20px}
.spl-img{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.spl-img img{width:64px;height:64px;object-fit:contain;border-radius:10px;background:repeating-conic-gradient(#2a2150 0 25%,#1a1338 0 50%) 0 0/14px 14px}
.spl-mom{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px;max-height:220px;overflow:auto}
.spl-mom li{display:flex;gap:10px;padding:7px 10px;border-radius:10px;background:rgba(10,7,24,.45);font-size:13px}.spl-mom li b{font-variant-numeric:tabular-nums;color:#67e8f9;flex:none}
.spl-cmds{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:4px 14px;font-size:12.5px;color:#a99fd0}.spl-cmds b{color:#efeaff}
.rc-top{display:inline-flex;align-items:center;gap:7px;min-height:38px;padding:0 15px;border:0;border-radius:999px;background:linear-gradient(97deg,#0891b2,#7c3aed 55%,#d61fb4);color:#fff;font:800 14px/1 Manrope,system-ui,sans-serif;cursor:pointer;position:relative;box-shadow:0 8px 22px -8px rgba(124,58,237,.9);margin-left:auto;transition:transform .15s,filter .15s}.rc-top:hover{filter:brightness(1.12)}.rc-top:active{transform:scale(.96)}.rc-top b{font:inherit}.rc-top span{font-size:16px}
.rc-top i{position:absolute;right:-1px;top:-1px;width:12px;height:12px;border-radius:50%;border:2px solid #120530;background:#64748b;display:none}.rc-top[data-on="p"] i,.rc-top[data-on="g"] i{display:block;background:#34d399;box-shadow:0 0 10px #34d399}.top .rc-top~.win-dl{margin-left:0!important}.top .vt~.rc-top{margin-left:0}
@media (max-width:760px){.rc-top{flex:none;width:44px;height:44px;min-height:44px;padding:0;justify-content:center}.rc-top b{display:none}.rc-top span{font-size:20px}.ss-l .top .vt button{padding:0 7px;font-size:13.5px;gap:4px}}
.rcd{text-align:center;max-height:calc(100dvh - 24px);overflow-y:auto}.rcd .pick-h{justify-content:center;padding:0 30px}@media (max-width:480px){.rcd .pick-h{font-size:17px}.rcd .pick-ico{font-size:24px}}.rcd .pick-q{margin:6px 0 12px}.rcd-qr{width:min(248px,62vw);aspect-ratio:1;margin:0 auto;padding:14px;border-radius:24px;background:#fff;box-shadow:0 0 0 5px rgba(232,121,249,.35),0 0 50px rgba(168,85,247,.6)}.rcd-qr svg{width:100%;height:100%;display:block}
.rcd-code{margin:14px 0 8px;font:800 25px Unbounded,Manrope,system-ui,sans-serif;letter-spacing:.14em;background:linear-gradient(90deg,#22d3ee,#c084fc,#ff2bd6);-webkit-background-clip:text;background-clip:text;color:transparent}.rcd-st{display:flex;flex-direction:column;align-items:center;gap:5px;margin-bottom:12px}
.rcd-l{display:flex;align-items:center;gap:12px;text-align:left;margin:0 0 12px;padding:11px 13px;border-radius:15px;background:rgba(34,211,238,.12);box-shadow:inset 0 0 0 1.5px rgba(34,211,238,.45);color:#d9fbff;font:600 13.5px/1.35 Manrope,system-ui,sans-serif}.rcd-l[hidden]{display:none}.rcd-l span{flex:1}.rcd-l button{appearance:none;border:0;min-height:40px;padding:0 14px;border-radius:12px;background:linear-gradient(100deg,#0891b2,#7c3aed);color:#fff;font:800 13px Manrope,system-ui,sans-serif;cursor:pointer}
.rcd .spl-btns{justify-content:center}.rcd .hint{margin:12px 0 0}.rcd-go{display:flex;align-items:center;justify-content:center;min-height:52px;border-radius:16px;background:linear-gradient(97deg,#7c3aed,#db2777)!important;color:#fff!important;font:800 15.5px Manrope,system-ui,sans-serif!important;text-decoration:none;margin:0 0 14px;border:0!important}
`;
function injectCss(){ if($i("spl-ui")) return; const s=document.createElement("style"); s.id="spl-ui"; s.textContent=css; document.head.appendChild(s); }
const sw=(id,label,on,sub)=>`<label class="sst-sw"><span>${label}${sub?`<small>${sub}</small>`:""}</span><input type="checkbox" id="${id}" ${on?"checked":""}></label>`;
const sel=(id,label,v,opts)=>`<label class="field"><span>${label}</span><select id="${id}">${opts.map(([k,t])=>`<option value="${E(k)}" ${String(k)===String(v)?"selected":""}>${E(t)}</option>`).join("")}</select></label>`;
const inp=(id,label,v,ph,type)=>`<label class="field"><span>${label}</span><input type="${type||"text"}" id="${id}" value="${E(v)}" placeholder="${E(ph||"")}" autocomplete="off"></label>`;
const TABS=[["rc","📱 Пульт"],["vc","🗣 Голосовые команды"]]; // phone remote only; subathon, skins, clips etc. stay off
function ui(){
  injectCss(); const open=S("splOpen")===true;
  const on=[C.rc.on&&"пульт",VC.on&&"голос",C.sub.on&&"сабатон",C.ach.on&&"значки",skinOn()&&"скин",(C.nt.tg||C.nt.dc)&&"оповещения",C.clip.on&&"клипы"].filter(Boolean);
  return `<details class="step adv sst-card" id="spl" ${open?"open":""}><summary class="step-h"><span class="n">5</span><h3>Пульт с телефона</h3><span class="sst-badge">новое</span><span class="adv-n ${on.length?"on":""}" id="splN" title="${E(on.join(", "))}">${on.length?on.length+" вкл.":"выключено"}</span><span class="chev" aria-hidden="true"></span></summary>
  <div class="adv-body"><div class="sst-tabs" role="tablist">${TABS.map(([k,t])=>`<button type="button" role="tab" data-splt="${k}" aria-selected="${C.tab===k}">${t}</button>`).join("")}</div><div id="splBody">${body()}</div></div></details>`; }
function qrSVG(text){ try{ const q=qrcode(0,"M"); q.addData(text); q.make(); return q.createSvgTag({cellSize:4,margin:0,scalable:true}); }catch(e){ return ""; } }
function body(){
  const t=C.tab;
  if(t==="rc"){ const r=C.rc;
    return `<div class="adv-grid">${sw("pr_on","Пульт с телефона",r.on,"видео и плейлист, смена игры, пауза, бонус x2, 160 эффектов, перерыв, сообщения и задания")}</div>
    ${r.on&&r.code?`<div class="spl-qr" style="margin-top:12px"><button type="button" class="qr" id="pr_big" aria-label="Показать QR-код крупно">${qrSVG(remoteURL())}</button><div style="flex:1;min-width:220px"><p class="hint" style="margin:0 0 6px">Наведите камеру телефона на QR или откройте <b>streamstorm.fun/remote</b> и введите код:</p><div class="code">${E(r.code)}</div>
      <p style="margin:8px 0;display:grid;gap:5px"><span class="spl-live" data-rcs="p"></span><span class="spl-live" data-rcs="g"></span></p>
      <div class="spl-btns"><button type="button" id="pr_dlg">📱 Показать крупно</button><button type="button" id="pr_copy">📋 Скопировать ссылку</button><button type="button" id="pr_open">↗ Открыть пульт здесь</button><button type="button" id="pr_new">🔁 Новый код</button></div></div></div>
      <p class="hint">Ссылка для OBS хранит код пульта. Если вы скопировали её раньше, чем появился пульт, скопируйте ещё раз. Пульт работает через интернет, телефон может быть в мобильной сети. Код не показывайте в эфире: с ним можно управлять игрой. Если код попал в чужие руки, нажмите «Новый код».</p>
      <p class="sst-h4" style="margin-top:10px">Проверить прямо сейчас</p><div class="spl-btns">${[["pause","⏸ Пауза"],["boost","⚡ Бонус x2"],["quiz","🧠 Викторина"],["prize","🏆 Приз"],["fx","🎆 Эффект"]].map(([c,l])=>`<button type="button" data-splc="${c}">${l}</button>`).join("")}</div>`
    :`<p class="hint">Включите пульт, и здесь появится QR-код для телефона.</p>`}`; }
  if(t==="vc"){ const v=C.vc;
    return `${vcSupported()?"":`<p class="sst-warn">Этот браузер не распознаёт речь. Откройте лаунчер в Chrome или Edge.</p>`}
    <div class="adv-grid">${sw("pv_on","Слушать голосовые команды",VC.on,"микрофон этой вкладки, держите её открытой в эфире")}
      ${sel("pv_lang","Язык команд",v.lang,[["ru-RU","Русский"],["uk-UA","Українська (команди російською)"],["en-US","English"]])}
      ${inp("pv_wake","Слово-активатор",v.wake,"например шторм","text")}</div>
    <p class="hint">Скажите слово-активатор и команду: «шторм, бонус». Без активатора команда сработает от любой фразы, где есть слово «пауза» или «приз», поэтому лучше оставить его. Команды уходят в игру через пульт: включите его во вкладке «📱 Пульт».</p>
    <p class="hint" id="pv_heard" style="color:#efeaff">${VC.on?"Слушаю…":"Выключено"}</p>
    <p class="sst-h4" style="margin-top:8px">Команды</p><div class="spl-cmds">${(/^en/.test(v.lang)?[["bonus","x2 for 60 s"],["pause / resume","pause"],["quiz","quiz now"],["prize","stream prize"],["table","tournament table"],["new round","battle or streamer vs chat"],["next game","playlist"],["reset","reset goal and top"]]:[["бонус","x2 на 60 секунд"],["пауза / продолжить","пауза игры"],["викторина","вопрос чату сейчас"],["приз","главный зритель"],["таблица","турнир и сезон"],["новый раунд","батл или стример против чата"],["следующая игра","в плейлисте"],["сброс","цель и топ заново"]]).map(([a,b])=>`<span><b>${a}</b> · ${b}</span>`).join("")}</div>`; }
  if(t==="sub"){ const s=C.sub;
    return `<div class="adv-grid">${sw("ps_on","Сабатон-таймер на экране",s.on,"каждый подарок добавляет время к эфиру")}
      ${sel("ps_m","Старт",s.m,[[30,"30 минут"],[60,"1 час"],[90,"1,5 часа"],[120,"2 часа"],[180,"3 часа"],[240,"4 часа"]])}
      ${sel("ps_c","1 монета добавляет",s.c,[[1,"1 секунду"],[3,"3 секунды"],[5,"5 секунд"],[10,"10 секунд"],[30,"30 секунд"],[60,"1 минуту"]])}
      ${sel("ps_l","100 лайков добавляют",s.l,[[0,"ничего"],[2,"2 секунды"],[5,"5 секунд"],[10,"10 секунд"],[30,"30 секунд"]])}
      ${sel("ps_f","Подписка добавляет",s.f,[[0,"ничего"],[10,"10 секунд"],[30,"30 секунд"],[60,"1 минуту"],[120,"2 минуты"]])}
      ${sel("ps_cap","Максимум эфира",s.cap,[[0,"без предела"],[4,"4 часа"],[6,"6 часов"],[8,"8 часов"],[12,"12 часов"],[24,"24 часа"]])}
      ${sel("ps_pos","Где таймер",s.pos,[["top","сверху, под целью"],["bottom","снизу"]])}</div>
    <p class="hint">Таймер живёт в игре в OBS и не сбрасывается, если перезапустить OBS или сменить игру. Добавить или убавить время, поставить на паузу и начать заново можно с телефона (вкладка «📱 Пульт»). Изменили правила, скопируйте ссылку для OBS ещё раз: таймер начнётся заново.</p>`; }
  if(t==="task"){ const g=L.cfg.goal, svc=L.cfg.goalOn&&g.type==="svc", TS=((window.SSI18N&&SSI18N.lang==="en"&&window.SS_TASKS_EN)||window.SS_TASKS||[]), cat=C.tcat||(TS[0]&&TS[0].id), c=TS.find(x=>x.id===cat)||TS[0];
    return `<p class="hint" style="margin-top:0">Задание стример выполняет, если чат победит в режиме «Стример против чата». Нажмите на задание, и оно появится на экране игры.</p>
    ${svc?`<p class="sst-h4">Сейчас: <span style="color:#fff">${E(g.title||"задание не выбрано")}</span></p>`:`<p class="sst-warn">Режим «Стример против чата» выключен. Выберите задание, и режим включится сам (HP 500, раунд 5 минут).</p>`}
    <div class="spl-cats">${TS.map(x=>`<button type="button" data-splk="${x.id}" aria-pressed="${x.id===cat}">${E(x.name)}</button>`).join("")}<button type="button" data-splk="rnd">🎲 Случайное</button></div>
    <div class="spl-tasks">${c?c.list.map(s=>`<button type="button" data-splx="${E(s)}" class="${svc&&g.title===s?"on":""}">${E(s)}</button>`).join(""):""}</div>
    <p class="hint">Свои задания пишите во вкладке «🏆 Цели и топ» (поле «Задание стримеру»). С телефона задания тоже выбираются в один клик.</p>`; }
  if(t==="ach"){ const rows=achTable().slice(0,24);
    return `<div class="adv-grid">${sw("pa_on","Значки зрителей в игре",C.ach.on,"видны рядом с ником в топе и всплывают, когда зритель получает новый")}</div>
    <p class="sst-h4" style="margin-top:10px">Какие бывают</p><div class="spl-ach">${ACH.map(a=>`<div><b>${a[1]}</b><span>${E(a[2])}</span></div>`).concat([`<div><b>🌅</b><span>Ранняя пташка: первым в эфире</span></div>`]).join("")}</div>
    <p class="sst-h4" style="margin-top:14px">У ваших зрителей <i class="opt" style="font-weight:400;color:#8f86b5">по статистике этого браузера</i></p>
    ${rows.length?`<ol class="sst-list">${rows.map(v=>`<li><span class="nm">${E(v.nm)}</span><span style="letter-spacing:.05em">${v.b.map(a=>`<span title="${E(a[2])}">${a[1]}</span>`).join("")}</span><span class="cc">${T.fmt(v.c)}</span></li>`).join("")}</ol>`:`<p class="hint">Значки появятся после первых эфиров.</p>`}
    <p class="hint">Игра в OBS считает значки сама и помнит зрителей между эфирами. Лаунчер показывает их по своей статистике.</p>`; }
  if(t==="skin"){ const k=C.sk; let ok=false; try{ ok=bgOk(); }catch(e){}
    const pos=[["tl","слева сверху"],["tr","справа сверху"],["ml","слева по центру"],["mr","справа по центру"],["bl","слева снизу"],["br","справа снизу"]];
    return `${ok?"":`<p class="sst-warn">Скины видны в предпросмотре всем, а в OBS попадают после покупки ключа (как и свой фон).</p>`}
    <div class="sst-two"><div><p class="sst-h4">🏷 Логотип</p><div class="spl-img">${k.logo?`<img src="${E(k.logo)}" alt="Логотип">`:""}<label class="btn" tabindex="0" role="button">📁 Загрузить<input type="file" id="pk_logo" accept="image/png,image/webp,image/jpeg,image/gif" hidden></label>${k.logo?`<button class="btn ghost" type="button" id="pk_logo_rm">Убрать</button>`:""}</div>
        <div class="adv-grid">${sel("pk_lp","Где",k.lp,pos)}${sel("pk_ls","Размер",k.ls,[[100,"маленький"],[160,"средний"],[240,"большой"],[340,"очень большой"]])}${sel("pk_lo","Прозрачность",k.lo,[[1,"нет"],[.8,"80%"],[.6,"60%"],[.4,"40%"]])}</div></div>
      <div><p class="sst-h4">🐱 Талисман <i class="opt" style="font-weight:400;color:#8f86b5">прыгает и благодарит за подарки</i></p><div class="spl-img">${k.mas?`<img src="${E(k.mas)}" alt="Талисман">`:""}<label class="btn" tabindex="0" role="button">📁 Загрузить<input type="file" id="pk_mas" accept="image/png,image/webp,image/gif" hidden></label>${k.mas?`<button class="btn ghost" type="button" id="pk_mas_rm">Убрать</button>`:""}</div>
        <div class="adv-grid">${sel("pk_mp","Где",k.mp,pos)}${sel("pk_ms","Размер",k.ms,[[200,"маленький"],[280,"средний"],[380,"большой"]])}</div></div></div>
    <div class="adv-grid" style="margin-top:10px">${inp("pk_nm","Надпись внизу экрана",k.nm,"например: Канал Маши · подпишись")}<label class="field"><span>Цвет рамки и надписи</span><input type="color" id="pk_fc" value="${E(k.fc||"#8b5cf6")}"></label>${sw("pk_fr","Светящаяся рамка вокруг кадра",k.fr)}</div>
    <p class="hint">Лучше PNG без фона. Картинки сжимаются и хранятся прямо в ссылке для OBS, после изменений скопируйте ссылку ещё раз. Свой фон настраивается в карточке игры («🖼 Свой фон»). Ссылки на картинки по https тоже подходят: вставьте ссылку вместо файла.</p>
    <div class="adv-grid">${inp("pk_logo_url","…или ссылка на логотип",/^https/.test(k.logo)?k.logo:"","https://…png")}${inp("pk_mas_url","…или ссылка на талисман",/^https/.test(k.mas)?k.mas:"","https://…png")}</div>`; }
  if(t==="nt"){ const x=C.nt;
    return `<p class="hint" style="margin-top:0">Сообщение подписчикам, что вы вышли в эфир. Отправляется из этого браузера, ключи никуда больше не уходят.</p>
    <div class="adv-grid">${inp("pn_tg","Telegram: токен бота",x.tg,"123456:ABC… от @BotFather","password")}${inp("pn_chat","Telegram: канал или чат",x.chat,"@mychannel или -100…")}${inp("pn_dc","Discord: ссылка вебхука",x.dc,"https://discord.com/api/webhooks/…","password")}</div>
    <label class="field" style="margin-top:8px"><span>Текст <i class="opt">{link} ссылка на эфир, {user} ваш ник, {game} игра</i></span><textarea id="pn_text" maxlength="600">${E(x.text)}</textarea></label>
    <div class="adv-grid" style="margin-top:8px">${sw("pn_auto","Отправлять само при старте эфира",x.auto,"когда из TikFinity придёт первое событие нового эфира")}</div>
    <div class="spl-btns" style="margin-top:10px"><button type="button" id="pn_send">📣 Отправить сейчас</button><button type="button" id="pn_prev">👁 Показать текст</button></div><p class="hint" id="pn_res"></p>
    <p class="hint"><b>Telegram:</b> создайте бота у @BotFather, добавьте его администратором в свой канал, впишите токен и @канал. <b>Discord:</b> настройки канала → Интеграции → Вебхуки → Новый вебхук → Скопировать URL.</p>`; }
  if(t==="clip"){ const c=C.clip;
    return `<div class="adv-grid">${sw("pc_on","Сохранять клипы в OBS",c.on,"через буфер повтора OBS 28+ (Сервис → Настройки сервера WebSocket)")}
      ${inp("pc_pass","Пароль WebSocket OBS",c.pass,"из окна настроек WebSocket","password")}${inp("pc_port","Порт",c.port,"4455","number")}
      ${sel("pc_big","Клип за подарок от",c.big,[[0,"не надо"],[100,"100 монет"],[300,"300 монет"],[500,"500 монет"],[1000,"1000 монет"],[5000,"5000 монет"]])}
      ${sel("pc_burst","Клип за подарочный шторм",c.burst,[[0,"не надо"],[300,"300 монет за 30 сек"],[1000,"1000 монет за 30 сек"],[3000,"3000 монет за 30 сек"]])}
      ${sel("pc_cd","Не чаще",c.cd,[[30,"раза в 30 сек"],[60,"раза в минуту"],[180,"раза в 3 мин"],[300,"раза в 5 мин"]])}</div>
    <p style="margin:10px 0"><span class="spl-live ${OB.ok?"on":""}" id="pc_live">${c.on?(OB.ok?"OBS на связи":E(OB.err||"не подключено")):"выключено"}</span></p>
    <div class="spl-btns"><button type="button" id="pc_now">🎬 Клип сейчас</button><button type="button" id="pc_csv">⬇ Моменты .csv</button><button type="button" id="pc_clr">Очистить список</button></div>
    <p class="hint">В OBS: Настройки → Вывод → Запись → Включить буфер повтора (30–60 секунд). Клип ложится в папку записей OBS, его удобно выложить в TikTok. Без OBS (LIVE Studio) лаунчер всё равно отмечает горячие моменты со временем от начала эфира, чтобы быстро найти их в записи. Клип можно сделать с телефона и голосом («шторм, клип»).</p>
    <p class="sst-h4" style="margin-top:10px">🔥 Горячие моменты</p><ul class="spl-mom" id="pc_list">${momHTML()}</ul>`; }
  return ""; }
function momHTML(){ return moments.length?moments.slice(0,40).map(m=>`<li><b>${Math.floor(m.at/3600)}:${String(Math.floor(m.at%3600/60)).padStart(2,"0")}:${String(m.at%60).padStart(2,"0")}</b><span>${m.saved?"🎬":"📍"} ${E(m.why)}</span><span style="margin-left:auto;color:#8f86b5">${new Date(m.t).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"})}</span></li>`).join(""):`<li><span>Пока пусто. Моменты появятся во время эфира.</span></li>`; }
// lights «телефон» and «игра»: on the header button, in the card and in the big QR window
function paintLive(){ const ph=phoneOn(), L=live(), pv=!L&&pvS(), nm=x=>{ const g=gameOf(x); return g?g.name:x; };
  document.querySelectorAll("[data-rcs]").forEach(el=>{ const k=el.dataset.rcs, on=k==="p"?ph:!!(L||pv); el.classList.toggle("on",on);
    el.textContent=k==="p"?(ph?"телефон подключён":"телефон пока не подключён"):L?"игра в OBS на связи: "+nm(L.s.game):pv?"на связи превью: "+nm(pv.s.game)+", игра в OBS не открыта":"игра в OBS пока не на связи"; });
  const b=$i("rcTop"); if(b){ b.dataset.on=ph?"p":L?"g":""; b.title=ph?"Телефон подключён":"Пульт с телефона по QR-коду"; b.hidden=!C.rc.on; }
  const st=$i("rcLink"); if(st) st.hidden=C.rc.link===C.rc.code; }
setInterval(paintLive,3000);
// ---------- big QR window ----------
function openQR(){ let d=$i("rcDlg"); if(d) d.remove(); injectCss(); if(!C.rc.on||!C.rc.code){ C.rc.on=1; if(!C.rc.code) C.rc.code=rid(8); save(1); repaint(); }
  const touch=matchMedia("(pointer:coarse)").matches&&innerWidth<900; d=document.createElement("div"); d.id="rcDlg"; d.className="pick-dlg"; d.setAttribute("role","dialog"); d.setAttribute("aria-modal","true"); d.setAttribute("aria-label","Пульт на телефоне");
  const draw=()=>{ d.innerHTML=`<div class="pick-card rcd"><button type="button" class="pick-x" aria-label="Закрыть">✕</button><div class="pick-h"><span class="pick-ico">📱</span><b>Пульт на телефоне</b></div>
    <p class="pick-q">${touch?"Открой пульт прямо здесь или наведи на код камеру другого телефона":"Наведи камеру телефона на код, пульт откроется сам"}</p>
    ${touch?`<a class="btn rcd-go" href="${E(remoteURL())}" target="_blank" rel="noopener">📱 Открыть пульт на этом телефоне</a>`:""}
    <div class="rcd-qr">${qrSVG(remoteURL())}</div><div class="rcd-code" aria-label="Код пульта">${E(C.rc.code)}</div>
    <div class="rcd-st"><span class="spl-live" data-rcs="p"></span><span class="spl-live" data-rcs="g"></span></div>
    <div class="rcd-l" id="rcLink"><span><b>Один раз:</b> скопируй ссылку для OBS заново, в неё добавился код пульта</span><button type="button" data-q="obs">Скопировать</button></div>
    <div class="spl-btns"><button type="button" data-q="copy">🔗 Ссылка на пульт</button>${touch?"":`<button type="button" data-q="open">↗ Открыть здесь</button>`}<button type="button" data-q="new">🔁 Новый код</button></div>
    <p class="hint">С пульта: видео и плейлист, смена игры, пауза, бонус x2, 160 эффектов, перерыв, сообщения на экран. Код не показывай в эфире.</p></div>`;
    d.querySelector(".pick-x").onclick=close; d.querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>{ const q=b.dataset.q; if(q==="new"){ newCode(); draw(); paintLive(); return; } if(q==="open"){ window.open(remoteURL(),"_blank","noopener"); return; }
      const obs=q==="obs"; let u=remoteURL(); if(obs) try{ const g=GAMES.find(x=>x.id===cur); u=overlayURL(g,cfg(g)); }catch(e){} const done=()=>{ say(obs?"Ссылка для OBS скопирована":"Ссылка на пульт скопирована"); b.textContent="✓ Готово"; }; navigator.clipboard?navigator.clipboard.writeText(u).then(done,()=>say(u)):say(u); }); };
  const esck=e=>{ if(e.key==="Escape") close(); }, close=()=>{ d.remove(); document.removeEventListener("keydown",esck); const t=$i("rcTop"); t&&t.focus(); };
  document.addEventListener("keydown",esck); d.onclick=e=>{ if(e.target===d) close(); }; draw(); document.body.appendChild(d); d.querySelector(".pick-x").focus({preventScroll:true}); rtOpen(); hi(1); paintLive(); }
function newCode(){ C.rc.code=rid(8); C.rc.link=""; C.rc.seen=0; save(1); rtOpen(); repaint(); say("Новый код пульта. Скопируйте ссылку для OBS ещё раз"); }
(function top(){ const h=document.querySelector("header.top"); if(!h||$i("rcTop")) return; injectCss(); const b=document.createElement("button"); b.type="button"; b.id="rcTop"; b.className="rc-top"; b.setAttribute("aria-haspopup","dialog"); b.innerHTML='<span aria-hidden="true">📱</span><b>Пульт</b><i></i>'; b.setAttribute("aria-label","Пульт с телефона по QR-коду"); b.onclick=openQR; const w=h.querySelector(".win-dl"); w?h.insertBefore(b,w):h.appendChild(b); })();
function paintClip(){ const el=$i("pc_live"); if(el){ el.classList.toggle("on",OB.ok); el.textContent=C.clip.on?(OB.ok?"OBS на связи":OB.err||"не подключено"):"выключено"; } const l=$i("pc_list"); if(l) l.innerHTML=momHTML(); }
function badge(){ const el=$i("splN"); if(!el) return; const on=[C.rc.on,VC.on,C.sub.on,C.ach.on,skinOn(),C.nt.tg||C.nt.dc,C.clip.on].filter(Boolean).length; el.textContent=on?on+" вкл.":"выключено"; el.classList.toggle("on",!!on); }
function repaint(){ const b=$i("splBody"); if(b){ b.innerHTML=body(); bindBody(); } badge(); }
function bindBody(){
  const chk=(id,fn,url)=>{ const el=$i(id); if(el) el.onchange=()=>{ fn(el.checked?1:0); save(url); badge(); }; };
  const val=(id,fn,url,ev)=>{ const el=$i(id); if(el) el[ev||"onchange"]=()=>{ fn(el.value); save(url); badge(); }; };
  const on=(id,fn)=>{ const el=$i(id); if(el) el.onclick=fn; };
  // remote
  chk("pr_on",x=>{ C.rc.on=x; if(x&&!C.rc.code) C.rc.code=rid(8); rtOpen(); setTimeout(()=>{ repaint(); paintLive(); },0); },1); on("pr_big",openQR); on("pr_dlg",openQR); paintLive();
  on("pr_copy",()=>{ navigator.clipboard&&navigator.clipboard.writeText(remoteURL()).then(()=>say("Ссылка на пульт скопирована"),()=>say(remoteURL())); });
  on("pr_open",()=>window.open(remoteURL(),"_blank","noopener"));
  on("pr_new",newCode);
  document.querySelectorAll("[data-splc]").forEach(b=>b.onclick=()=>{ const c=b.dataset.splc; send(c,c==="boost"?60:c==="sub+"?300:c==="fx"?"rnd":undefined); say("Отправлено: "+b.textContent); });
  // voice
  chk("pv_on",x=>{ C.vc.on=x; if(x) vcStart(); else vcStop(); paintVC(); });
  val("pv_lang",x=>{ C.vc.lang=x; if(VC.on) vcStart(); repaint(); }); val("pv_wake",x=>C.vc.wake=x.trim().toLowerCase(),false,"oninput");
  // subathon
  const s=C.sub; chk("ps_on",x=>s.on=x,1); val("ps_m",x=>s.m=+x,1); val("ps_c",x=>s.c=+x,1); val("ps_l",x=>s.l=+x,1); val("ps_f",x=>s.f=+x,1); val("ps_cap",x=>s.cap=+x,1); val("ps_pos",x=>s.pos=x,1);
  // tasks
  document.querySelectorAll("[data-splk]").forEach(b=>b.onclick=()=>{ const k=b.dataset.splk; if(k==="rnd"){ const all=((window.SSI18N&&SSI18N.lang==="en"&&window.SS_TASKS_EN)||window.SS_TASKS||[]).flatMap(x=>x.list); setTask(all[Math.floor(Math.random()*all.length)]); return; } C.tcat=k; save(); repaint(); });
  document.querySelectorAll("[data-splx]").forEach(b=>b.onclick=()=>setTask(b.dataset.splx));
  // achievements
  chk("pa_on",x=>C.ach.on=x,1);
  // skins
  const k=C.sk;
  const file=(id,key,max,limit)=>{ const el=$i(id); if(!el) return; el.onchange=async()=>{ const f=el.files&&el.files[0]; el.value=""; if(!f) return; if(f.size>15e6) return say("Файл слишком большой");
    try{ k[key]=await shrink(f,max,limit); }catch(e){ return say("Не получилось открыть картинку"); } save(1); repaint(); say("Картинка добавлена, скопируйте ссылку для OBS ещё раз"); }; };
  file("pk_logo","logo",360,90000); file("pk_mas","mas",420,110000);
  on("pk_logo_rm",()=>{ k.logo=""; save(1); repaint(); }); on("pk_mas_rm",()=>{ k.mas=""; save(1); repaint(); });
  val("pk_lp",x=>k.lp=x,1); val("pk_ls",x=>k.ls=+x,1); val("pk_lo",x=>k.lo=+x,1); val("pk_mp",x=>k.mp=x,1); val("pk_ms",x=>k.ms=+x,1);
  val("pk_nm",x=>k.nm=x.trim().slice(0,40),1); val("pk_fc",x=>k.fc=x,1); chk("pk_fr",x=>k.fr=x,1);
  const url=(id,key)=>val(id,x=>{ x=x.trim(); if(x&&!/^https:\/\//i.test(x)){ say("Нужна ссылка, которая начинается с https://"); return; } if(x||/^https/.test(k[key])) k[key]=x; setTimeout(repaint,0); },1);
  url("pk_logo_url","logo"); url("pk_mas_url","mas");
  // notifications
  const n=C.nt; val("pn_tg",x=>n.tg=x.trim()); val("pn_chat",x=>n.chat=x.trim()); val("pn_dc",x=>n.dc=x.trim()); val("pn_text",x=>n.text=x,false,"oninput"); chk("pn_auto",x=>n.auto=x);
  on("pn_send",()=>notify(true)); on("pn_prev",()=>{ const el=$i("pn_res"); if(el) el.textContent=liveText(); });
  // clips
  const c=C.clip; chk("pc_on",x=>{ c.on=x; if(x) obsConnect(); else obsClose(); paintClip(); });
  val("pc_pass",x=>{ c.pass=x; if(c.on) obsConnect(); }); val("pc_port",x=>{ c.port=+x||4455; if(c.on) obsConnect(); });
  val("pc_big",x=>c.big=+x); val("pc_burst",x=>c.burst=+x); val("pc_cd",x=>c.cd=+x);
  on("pc_now",()=>clip("кнопка в лаунчере")); on("pc_clr",()=>{ moments=[]; W("moments1",moments); paintClip(); });
  on("pc_csv",()=>{ const rows=[["время","от начала эфира","что","клип"]].concat(moments.map(m=>[new Date(m.t).toLocaleString("ru-RU"),m.at,m.why,m.saved?"да":"нет"]));
    const b=new Blob(["﻿"+rows.map(r=>r.map(x=>`"${String(x).replace(/"/g,'""')}"`).join(";")).join("\n")],{type:"text/csv"}), a=document.createElement("a"); a.href=URL.createObjectURL(b); a.download="streamstorm-moments.csv"; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); });
}
function setTask(s){ if(!s) return; const lc=L.cfg; if(!(lc.goalOn&&lc.goal.type==="svc")){ lc.goalOn=1; lc.goal.type="svc"; lc.goal.n=500; lc.goal.min=lc.goal.min||5; }
  lc.goal.title=s; L.refresh(); send("task",s); repaint(); say("🎯 Задание: "+s); }
let onCh=null;
function bind(g,cb){ onCh=cb; const d=$i("spl"); if(!d) return; d.addEventListener("toggle",()=>W("splOpen",d.open));
  d.querySelectorAll("[data-splt]").forEach(b=>b.onclick=()=>{ C.tab=b.dataset.splt; save(); d.querySelectorAll("[data-splt]").forEach(x=>x.setAttribute("aria-selected",x===b)); repaint(); });
  bindBody(); paintLive(); paintVC(); }

// hook into the launcher's card rendering
const origUi=L.ui, origBind=L.bind;
L.ui=function(){ return origUi.apply(this,arguments)+ui(); };
L.bind=function(g,cb){ origBind.apply(this,arguments); bind(g,cb); };
window.SSPlus={h,hash,history,send,clip,notify,openQR,get cfg(){ return C; },
  rt:{on:f=>{ R.ears.push(f); },live,pv:pvS,room:rtSend,toPv:pvSend,open:rtOpen,lv:()=>{ if(phoneOn()) lv(); },get phone(){ return phoneOn(); }}};
// tools.js already pushed its config to the engine; push again with ours
try{ T.setConfig(Object.assign({},T.config,{h:Object.assign({},T.config.h,h())})); }catch(e){}
rtOpen(); if(C.clip.on) obsConnect();
// the browser asks for the microphone again after a reload, so voice commands start on the first click
if(C.vc.on){ const go=()=>{ removeEventListener("pointerdown",go); vcStart(); }; addEventListener("pointerdown",go); }
})();
