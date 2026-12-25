/* StreamStorm: пульт стримера на телефоне. Открывается по QR-коду из лаунчера: /remote/?r=<код>.
   Связь: комната SSRoom (games/_tools/room.js). Игра в OBS шлёт состояние «s» и список видео «vl», пульт шлёт команды «c».
   Окон может быть несколько (Мультиэфир, превью лаунчера): W хранит каждое, cur() отвечает, каким управляем сейчас.
   Команды и состояние описаны в games/_tools/ssplus.js, список видео в games/_tools/video.js, его правка в vlist.js. */
(function(){
"use strict";
const $=(s,r)=>(r||document).querySelector(s), $$=(s,r)=>[...(r||document).querySelectorAll(s)], V=window.SSVideo, q=new URLSearchParams(location.search);
const LS={get(k){ try{ return JSON.parse(localStorage.getItem("ssr_"+k)); }catch(e){ return null; } },set(k,v){ try{ localStorage.setItem("ssr_"+k,JSON.stringify(v)); }catch(e){} }};
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const EN=document.documentElement.lang==="en", D=window.SSR_EN||{}, t=s=>EN&&D[s]||s;
const num=n=>(+n||0).toLocaleString(EN?"en-US":"ru-RU"), short=n=>n>=1e6?(n/1e6).toFixed(1)+(EN?"M":" млн"):n>=1e4?(n/1e3).toFixed(n>=1e5?0:1)+(EN?"K":" тыс."):num(n);
const clock=s=>{ s=Math.max(0,Math.round(s)); const h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=s%60; return (h?h+":"+String(m).padStart(2,"0"):m)+":"+String(x).padStart(2,"0"); };
const NAMES={"lava-rising":"Лава поднимается","country-race":"Гонка стран","horse-race":"Скачки стран","balloon-race":"Шары стран","paint-map":"Цветная карта","paint-balls":"Шарики-маляры","tower":"Башня до неба","girls-vs-boys":"Девушки против парней","help-or-hinder":"Помоги или помешай","chat-snake":"Змейка чата","tug-of-war":"Перетягивание над пропастью","chat-football":"Чат-футбол стран","hot-bomb":"Горячая бомба","duel-fans":"Битва болельщиков","duel-summit":"Саммит","duel-trade":"Торговая битва","duel-space":"Космическая гонка","duel-snow":"Снежный ком","duel-energy":"Энергошар","throne":"Трон королевства","zodiac-duel":"Битва зодиаков","blade-arena":"Арена лезвий","plinko":"Плинко звёзд","sumo-balls":"Сумо-шары","orb-eaters":"Обжорики","boss-fight":"Битва с боссом","garden-defense":"Сад против зрителей","gift-car":"Машина на подарках","boarding":"Рейс эфира","bubble-pop":"Бабл-бум"};
const gname=id=>t(NAMES[id]||id||"Игра"), cover=id=>"/games/_covers/"+(NAMES[id]?id:"tower")+".jpg";

// ---------- значки ----------
const ic=(d,w)=>`<svg viewBox="0 0 24 24" width="${w||22}" height="${w||22}" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const F='fill="currentColor" stroke="none"', T10=`<text x="12" y="16" font-size="8" font-weight="800" text-anchor="middle" ${F} font-family="Manrope,sans-serif">10</text>`;
const I={play:`<path d="M7.5 4.6v14.8a.8.8 0 0 0 1.2.7l11.6-7.4a.8.8 0 0 0 0-1.4L8.7 3.9a.8.8 0 0 0-1.2.7z" ${F}/>`,pause:`<rect x="6" y="4.5" width="4.2" height="15" rx="1.4" ${F}/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4" ${F}/>`,
  next:`<path d="M5 5.6v12.8a.7.7 0 0 0 1.1.6l9.4-6.4a.7.7 0 0 0 0-1.2L6.1 5a.7.7 0 0 0-1.1.6z" ${F}/><rect x="16.8" y="5" width="2.9" height="14" rx="1.2" ${F}/>`,prev:`<path d="M19 5.6v12.8a.7.7 0 0 1-1.1.6l-9.4-6.4a.7.7 0 0 1 0-1.2L17.9 5a.7.7 0 0 1 1.1.6z" ${F}/><rect x="4.3" y="5" width="2.9" height="14" rx="1.2" ${F}/>`,
  back:`<path d="M5.2 8.2A8.3 8.3 0 1 1 3.7 13"/><path d="M4.6 3.8v4.6h4.6"/>${T10}`,fwd:`<path d="M18.8 8.2A8.3 8.3 0 1 0 20.3 13"/><path d="M19.4 3.8v4.6h-4.6"/>${T10}`,
  vol:`<path d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z" ${F}/><path d="M15.5 9a4.3 4.3 0 0 1 0 6M18 6.4a8 8 0 0 1 0 11.2"/>`,mute:`<path d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z" ${F}/><path d="M16 9.6l4.8 4.8M20.8 9.6L16 14.4"/>`,
  shf:'<path d="M3 7h3.6c4.6 0 5.2 10 10 10H21M3 17h3.6c1.7 0 2.8-1.4 3.7-3M13.6 9.4C14.4 8 15.4 7 16.6 7H21"/><path d="M18.4 4.4L21 7l-2.6 2.6M18.4 14.4L21 17l-2.6 2.6"/>',rep:'<path d="M17 3.5L20.5 7 17 10.5M7 13.5L3.5 17 7 20.5"/><path d="M20 7H8a4.5 4.5 0 0 0-4.5 4.5M4 17h12a4.5 4.5 0 0 0 4.5-4.5"/>',
  fit:'<rect x="3" y="5" width="18" height="14" rx="2.6"/><path d="M8.5 9v6M15.5 9v6"/>',spd:'<path d="M4.6 17.5a9 9 0 1 1 14.8 0"/><path d="M12 13.5l4-4.5"/>',lock:'<rect x="5" y="10.5" width="14" height="10" rx="2.8"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',dots:`<circle cx="5" cy="12" r="1.9" ${F}/><circle cx="12" cy="12" r="1.9" ${F}/><circle cx="19" cy="12" r="1.9" ${F}/>`,
  x:'<path d="M6 6l12 12M18 6L6 18"/>',vid:`<rect x="2.8" y="5.2" width="18.4" height="13.6" rx="3.6"/><path d="M10.2 9.2v5.6l4.9-2.8z" ${F}/>`,pad:`<path d="M7.6 7h8.8a5 5 0 0 1 4.9 4.2l.6 3.8a2.7 2.7 0 0 1-4.8 2L15.4 15H8.6l-1.7 2a2.7 2.7 0 0 1-4.8-2l.6-3.8A5 5 0 0 1 7.6 7z"/><path d="M7.4 10v3M5.9 11.5h3"/><circle cx="16.4" cy="11.5" r="1.1" ${F}/>`,
  fx:`<path d="M11 3l1.9 5.6L18.5 10.5l-5.6 1.9L11 18l-1.9-5.6L3.5 10.5l5.6-1.9z" ${F}/><path d="M18.5 15l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z" ${F}/>`,stat:'<path d="M4.5 19.5V12M10 19.5V5M15.5 19.5v-9M21 19.5v-5"/>',star:`<path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" ${F}/>`,wave:'<path d="M4 9.5a11.5 11.5 0 0 1 16 0M7 13a7.2 7.2 0 0 1 10 0"/><circle cx="12" cy="17" r="1.5" '+F+"/>"};

// ---------- сообщения и отклик ----------
let tt=0; const toastEl=$("#toast");
function toast(m,bad){ toastEl.textContent=t(m); toastEl.classList.toggle("bad",!!bad); toastEl.classList.add("on"); clearTimeout(tt); tt=setTimeout(()=>toastEl.classList.remove("on"),bad?3600:2200); }
const buzz=n=>{ try{ navigator.vibrate&&navigator.vibrate(n||12); }catch(e){} };

// ---------- код пульта ----------
let code=SSRoom.clean(q.get("r")||LS.get("code")||(()=>{ try{ return localStorage.getItem("ssr_room")||""; }catch(e){ return ""; } })());
const app=$("#app");
if(code.length<6){ app.innerHTML=`<div class="join"><img class="lg" src="icon-180.png" alt=""><h1>${t("Пульт StreamStorm")}</h1><p>${t("Наведи камеру телефона на QR-код в лаунчере: кнопка «📱 Пульт» сверху. Или впиши код из-под QR.")}</p><form><input id="code" maxlength="24" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="k7m2q9xa" aria-label="${t("Код пульта")}"><button class="btn hot w">${t("Подключить")}</button></form></div>`;
  $("form").onsubmit=e=>{ e.preventDefault(); const v=SSRoom.clean($("#code").value); if(v.length<6){ toast("Код короткий, в нём 8 знаков",1); return; } LS.set("code",v); location.href=location.pathname+"?r="+v+(EN?"&lang=en":""); }; return; }
LS.set("code",code); if(q.get("r")!==code) history.replaceState(null,"",location.pathname+"?r="+code+(EN?"&lang=en":""));

// ---------- комната ----------
const W=new Map(), pend=new Map(); let up=false, born=Date.now(), pick="", LA=null, busy=null;   // LA = лаунчер на компьютере, busy = «меняю игру…»
const alive=w=>!!w&&!w.bye&&Date.now()-w.at<16000, lOn=()=>!!LA&&Date.now()-LA.at<42000;
function cur(){ const p=W.get(pick); if(alive(p)) return p; const l=[...W.values()].filter(alive).sort((a,b)=>a.s.demo-b.s.demo||b.at-a.at); return l[0]||null; }
const S=()=>{ const w=cur(); return w?w.s:null; };
const room=SSRoom.join(code,{on:rx,state:ok=>{ up=ok; if(ok) hello(1); paint(); }});
function hello(need){ room.send("hi",{f:"p",need:need?1:0}); }
setInterval(()=>{ if(!document.hidden) hello(![...W.values()].some(alive)); },12000);
document.addEventListener("visibilitychange",()=>{ if(document.hidden) room.send("bye",{w:"phone"}); else { room.wake(); setTimeout(()=>hello(1),200); awake(); } });
function rx(ev,p){ const now=Date.now();
  if(ev==="s"&&p.w){ const id=String(p.w), old=W.get(id), w=old||{id,L:V.core(),feed:[],max:0}; if(busy&&(!busy.ok||busy.ok(p))) busy=null; w.s=p; w.at=now; w.bye=0; W.set(id,w);
    const sec=(p.tot||[])[5]||0; if(sec<(w.sec||0)-3) w.max=0; w.sec=sec; (p.ev||[]).forEach(e=>{ if(e[0]>w.max){ w.max=e[0]; w.feed.unshift([now].concat(e)); } }); w.feed.length=Math.min(40,w.feed.length);
    if(p.vid){ w.L.i=p.vid.i; if(!w.set||p.vid.at!==w.sat){ w.L.set=V.fixSet(p.vid,w.L.set); w.sat=p.vid.at; } } paint(); }
  else if(ev==="vl"&&p.w){ const w=W.get(String(p.w)); if(w&&ow&&!ow.to&&ow.w===w.id) ow.late=p; else if(w){ take(w,p); paint(); } }
  else if(ev==="lv"){ LA=Object.assign({},p,{at:now}); if(Array.isArray(p.items)&&(p.lat||0)>=(DR.at||0)){ DR.load(p.items,p.set,p.lat); vert=!!p.vert; } paint(); }
  else if(ev==="hi"&&p.f==="g") setTimeout(()=>hello(1),80);
  else if(ev==="bye"&&p.w){ const w=W.get(String(p.w)); if(w){ w.bye=now; paint(); } }
  else if(ev==="ack"){ const x=pend.get(p.id); if(!x) return; pend.delete(p.id); clearTimeout(x.tm); x.done&&x.done(true,p.msg); if(p.msg){ toast(p.msg,1); busy=null; } else if(x.el&&x.el.isConnected){ x.el.classList.remove("ok-fl"); void x.el.offsetWidth; x.el.classList.add("ok-fl"); setTimeout(()=>x.el.classList.remove("ok-fl"),720); } } }
const take=(w,p)=>{ const i=w.s.vid?w.s.vid.i:w.L.i; w.L.load(p.items,p.set,p.at); w.L.i=i; LS.set("list",{items:w.L.items,set:w.L.set}); };
// команда в игру (или лаунчеру: o.to="l"); o.done(ответила ли, текст ошибки) вызывается один раз
const mute=o=>o.to?"Лаунчер не ответил":"Игра не ответила. Она открыта в OBS?";
function cmd(c,arg,o){ o=o||{}; const w=cur(), id=Math.random().toString(36).slice(2,10), no=m=>{ if(!o.hush) toast(m,1); if(o.done) setTimeout(()=>o.done(false),0); return false; }; if(!o.hush) buzz();
  if(!up||!room.send("c",{cmd:c,arg,id,by:"p",w:o.to?undefined:w&&w.s.w,to:o.to})){ room.wake(); return no("Нет связи с интернетом, пробую снова"); }
  if(!o.to&&!w) return no("Игра не на связи. Открой её в OBS");
  pend.set(id,{el:o.el,done:o.done,tm:setTimeout(()=>{ if(!pend.delete(id)) return; if(o.done) o.done(false); else if(!o.quiet) toast(mute(o),1); },o.done?3000:4500)}); if(!o.to) setTimeout(paint,30); return true; }
// Правка плейлиста не теряется. Пока ответа нет, помним весь список: при молчании или обрыве шлём его целиком, порядок прежних правок тогда не важен
let ow=null, owN=0, owBad=false, owT=0;   // ow = список без подтверждения, owN = сколько правок ждут ответа, owBad = хоть одна пропала
const owEnd=()=>{ const o=ow, w=o&&W.get(o.w), p=o&&o.late; ow=null; owBad=false; clearTimeout(owT); if(p&&w&&V.encode(p.items)===V.encode(o.a.items)){ take(w,p); paint(); } };
function owe(c,a,to){ const L=list(); ow={to,w:to?"":cur().id,n:0,a:JSON.parse(JSON.stringify({items:L.items,set:L.set}))}; owN++;
  cmd("v."+c,a,{to,quiet:1,done:(ok,msg)=>{ owN--; if(!ow) return; if(msg){ owEnd(); hello(1); return; } if(!ok) owBad=true; if(owBad){ clearTimeout(owT); owT=setTimeout(owAgain,300); } else if(!owN) owEnd(); }}); }
function owAgain(){ const o=ow; if(!o) return; if(o.n++>9){ owEnd(); toast(mute(o),1); hello(1); return; }
  cmd("v.load",o.a,{to:o.to,quiet:1,hush:1,done:ok=>{ if(ok&&ow===o){ owEnd(); return; } if(!ow) return; clearTimeout(owT); owT=setTimeout(owAgain,ok?50:Math.min(8000,o.n*1000)); }}); }
const wait=(text,ok)=>{ const t0=Date.now(); busy={text,ok:p=>ok(p)&&((p.tot||[])[5]||0)<(Date.now()-t0)/1000+1,end:t0+15000}; paint(); };   // готово, когда игра перезапустилась и стала такой, как просили
// экран не гаснет, пока пульт открыт
let wl=null; async function awake(){ try{ if(navigator.wakeLock&&!document.hidden&&(!wl||wl.released)) wl=await navigator.wakeLock.request("screen"); }catch(e){} } awake(); addEventListener("pointerdown",awake,{passive:true});

// ---------- разметка ----------
let tab=LS.get("tab")||"v"; const TABS=[["v","Видео","vid"],["g","Игра","pad"],["f","Эффекты","fx"],["s","Эфир","stat"]];
const PHR=["Скоро продолжим","Через 5 минут новая игра","Пиши страну в чат","Спасибо, что смотрите","Сейчас отвечу на вопросы","Голосуем за следующую игру"];
app.innerHTML=`<div id="amb"></div>
<header class="hd"><div><span class="cov"><img id="hCov" alt="" src="icon-180.png"></span><div class="hd-t"><b id="hName">StreamStorm</b><span id="hSt" class="st wait">${t("Соединяюсь…")}</span></div><button class="ib" id="bLock" aria-label="${t("Заблокировать экран")}">${ic(I.lock,20)}</button><button class="ib" id="bMenu" aria-label="${t("Меню")}">${ic(I.dots,20)}</button></div></header>
<div class="wrap"><div class="wins" id="wins" hidden></div><section class="card off" id="off" hidden></section>
<main>
 <section class="tab" id="t-v" role="tabpanel">
  <div class="card" id="vP" hidden><div class="art" id="art"><img class="bl" alt="" hidden><img class="im" alt=""><div class="tg"><span id="vN"></span><span class="lv" id="vLv" hidden>LIVE</span></div><div class="mid" id="vMid" hidden></div></div>
   <div class="ttl" id="vT"></div><p class="sub" id="vS"></p>
   <div class="seek"><input type="range" id="vSeek" min="0" max="1000" value="0" aria-label="${t("Место в видео")}"><div><span id="vA">0:00</span><span id="vB"></span></div></div>
   <div class="tp"><button data-v="prev" aria-label="${t("Предыдущее видео")}">${ic(I.prev,30)}</button><button data-v="rel" data-a="-10" aria-label="${t("Назад на 10 секунд")}">${ic(I.back,32)}</button><button class="pp" id="vPP" aria-label="${t("Пауза")}">${ic(I.pause,36)}</button><button data-v="rel" data-a="10" aria-label="${t("Вперёд на 10 секунд")}">${ic(I.fwd,32)}</button><button data-v="next" aria-label="${t("Следующее видео")}">${ic(I.next,30)}</button></div>
   <div class="vol"><button class="ib" id="vMute" aria-label="${t("Звук")}">${ic(I.vol)}</button><input type="range" id="vVol" min="0" max="100" aria-label="${t("Громкость")}"><b id="vVn"></b></div>
   <div class="tgl"><button id="gShf">${ic(I.shf)}<span>${t("Вперемешку")}</span></button><button id="gRep">${ic(I.rep)}<span></span></button><button id="gFit">${ic(I.fit)}<span>${t("Целиком")}</span></button><button id="gSpd">${ic(I.spd)}<span></span></button></div>
   <div class="note" id="vNote" hidden><span></span><button hidden></button></div></div>
  <div class="card" id="vOff" hidden><h3>🎬 ${t("Окно с видео выключено")}</h3><p class="hint" id="vOffT" style="margin:0 2px 12px"></p><div class="chips" style="margin-bottom:12px"><button class="chip" data-vert="0">${t("Сверху, широкое")}</button><button class="chip" data-vert="1">${t("Справа, для Shorts")}</button></div><button class="btn hot w" id="vOn">${ic(I.play,20)}<span>${t("Включить видео в эфире")}</span></button></div>
  <div class="card" id="vL"><h3>${t("Плейлист")}<small id="vLn"></small></h3><div id="vList"></div></div>
  <div class="card" id="vW" hidden><h3>${t("Окно в эфире")}</h3><div class="chips" style="margin-bottom:12px"><button class="chip" data-vert="0">${t("Сверху, широкое")}</button><button class="chip" data-vert="1">${t("Справа, для Shorts")}</button></div><button class="btn red w" id="vOffB">${t("Убрать окно с видео")}</button><p class="hint">${t("Игра перезапустится в новом виде за пару секунд.")}</p></div>
 </section>
 <section class="tab" id="t-g" role="tabpanel">
  <div class="card gm" id="gC"><img class="bg" id="gBg" alt=""><div class="in"><div class="t"><h2><i id="gN" style="font-style:normal"></i><span id="gR"></span></h2><div class="clk" id="gK"></div></div><div class="tm" id="gT"></div></div></div>
  <div class="row" style="margin-bottom:10px"><button class="btn" id="gP"></button><button class="btn red" id="gE">🏁 ${t("Закончить раунд")}</button></div>
  <div class="row" style="margin-bottom:12px"><button class="btn hot" id="gG">🎮 ${t("Сменить игру")}</button><button class="btn" id="gX" hidden>${ic(I.next,20)}${t("Следующая")}</button></div>
  <div class="card"><h3>⚡ ${t("Бонус x2")}<small id="gBt"></small></h3><div class="seg" id="gB">${[[30,"30 сек"],[60,"1 мин"],[180,"3 мин"],[300,"5 мин"]].map(([a,l])=>`<button data-c="boost" data-a="${a}">${t(l)}</button>`).join("")}</div></div>
  <div class="card"><h3>☕ ${t("Перерыв")}<small id="gKt"></small></h3><div class="seg" id="gW">${[[3,"3 мин"],[5,"5 мин"],[10,"10 мин"],[15,"15 мин"]].map(([a,l])=>`<button data-c="brk" data-a="${a}">${t(l)}</button>`).join("")}</div><button class="btn hot w" id="gWx" data-c="brk" data-a="0" hidden style="margin-top:10px">▶ ${t("Продолжить игру")}</button><p class="hint">${t("Игра и видео встают на паузу, на экране идёт обратный отсчёт.")}</p></div>
  <div class="card"><h3>📺 ${t("На экран")}</h3><div class="tiles">${[["quiz","🧠","Викторина"],["prize","🏆","Приз эфира"],["table","📋","Таблица"],["fx","🎆","Салют"],["round","⚔️","Новый батл"],["reset","🔄","Сброс","счёт и топ"]].map(([c,e,l,s])=>`<button class="tile" data-c="${c}"${c==="reset"?' data-sure="1"':c==="fx"?' data-a="rnd"':""}><em>${e}</em><span>${t(l)}</span>${s?`<small>${t(s)}</small>`:""}</button>`).join("")}</div>
   <div class="fld"><input id="msg" maxlength="90" placeholder="${t("Сообщение на экран")}" aria-label="${t("Сообщение на экран")}" enterkeyhint="send"><button class="btn hot" id="msgB">${t("Показать")}</button></div><div class="chips" style="margin-top:10px">${PHR.map(p=>`<button class="chip" data-say="${E(t(p))}">${E(t(p))}</button>`).join("")}</div></div>
  <div class="card" id="gS" hidden><h3>⏱ ${t("Сабатон")}<small id="gSt"></small></h3><div class="seg"><button data-c="sub-" data-a="300">−5</button><button data-c="subpause">${t("Пауза")}</button><button data-c="sub+" data-a="300">+5</button><button data-c="sub+" data-a="1800">+30</button></div></div>
  <div class="card"><h3>🎯 ${t("Задание, если чат победит")}</h3><div class="chips" id="kC"></div><div class="list" id="kL"></div><div class="fld"><input id="own" maxlength="90" placeholder="${t("Своё задание")}" aria-label="${t("Своё задание")}" enterkeyhint="send"><button class="btn hot" id="ownB">${t("Задать")}</button></div></div>
 </section>
 <section class="tab" id="t-f" role="tabpanel"><div class="card"><div class="row"><button class="btn hot" id="fR">🎲 ${t("Случайный")}</button><button class="btn" id="fC">🧹 ${t("Убрать всё")}</button></div><div class="vol" style="margin-top:14px"><b style="width:auto;text-align:left;color:#fff">${t("Сила")}</b><input type="range" id="fI" min="20" max="200" step="10" aria-label="${t("Сила эффектов")}"><b id="fIn"></b></div><button class="btn w" id="fO" style="margin-top:8px"></button></div>
  <div class="card"><div class="chips" id="fT"></div><div class="fxg" id="fG"></div></div></section>
 <section class="tab" id="t-s" role="tabpanel"><div class="card"><h3>📊 ${t("Этот эфир")}<small id="sT"></small></h3><div class="nums" id="sN"></div></div><div class="card" id="sGc" hidden><h3>🎯 <span id="sGn"></span><small id="sGv"></small></h3><div class="goal"><i id="sGb"></i></div></div><div class="card"><h3>👑 ${t("Топ зрителей")}</h3><ol class="tops" id="sP"></ol></div><div class="card"><h3>🔔 ${t("Лента")}</h3><ul class="feed" id="sF"></ul></div></section>
</main></div>
<div class="mini" id="mini" hidden><button class="tx" id="mO" style="display:flex;align-items:center;gap:11px"><img class="im" id="mI" alt=""><span style="min-width:0;flex:1"><b id="mT"></b><span id="mS"></span></span></button><button class="r" id="mP" aria-label="${t("Пауза")}"></button><button class="r" data-v="next" aria-label="${t("Следующее видео")}">${ic(I.next,24)}</button><u id="mB"></u></div>
<nav class="bar" role="tablist"><div>${TABS.map(([k,l,i])=>`<button role="tab" data-t="${k}" aria-controls="t-${k}">${ic(I[i],24)}${t(l)}</button>`).join("")}</div></nav>`;

// ---------- шторка снизу ----------
let shut=null;
function sheet(title,body,foot){ shut&&shut(); const d=document.createElement("div"); d.className="shd"; d.innerHTML=`<div class="sh" role="dialog" aria-modal="true" aria-label="${E(title)}"><header><h2>${E(title)}</h2><button class="ib" data-x aria-label="${t("Закрыть")}">${ic(I.x,20)}</button></header><div class="bd">${body}</div>${foot?`<footer>${foot}</footer>`:""}</div>`; document.body.appendChild(d); document.body.style.overflow="hidden";
  const esc=e=>{ if(e.key==="Escape") close(); }, close=shut=()=>{ d.remove(); document.body.style.overflow=""; removeEventListener("keydown",esc); shut=null; }; addEventListener("keydown",esc); d.addEventListener("click",e=>{ if(e.target===d||e.target.closest("[data-x]")) close(); }); $("[data-x]",d).focus({preventScroll:true}); return {d,close}; }
// опасные кнопки ждут второго нажатия
function sure(b,fn){ if(b.classList.contains("sure")){ b.classList.remove("sure"); clearTimeout(b._t); b.lastChild.textContent!==b._s&&(b.innerHTML=b._h); fn(); return; } b._h=b.innerHTML; b.classList.add("sure"); b.innerHTML=b.classList.contains("tile")?`<em>❗</em><span>${t("Точно?")}</span>`:t("Точно? Нажми ещё раз"); buzz(20); b._t=setTimeout(()=>{ if(b.classList.contains("sure")){ b.classList.remove("sure"); b.innerHTML=b._h; } },3000); }

// ---------- вкладки ----------
function go(k,keep){ tab=TABS.some(x=>x[0]===k)?k:"v"; LS.set("tab",tab); $$(".tab").forEach(s=>s.hidden=s.id!=="t-"+tab); $$(".bar [data-t]").forEach(b=>b.setAttribute("aria-selected",b.dataset.t===tab)); if(!keep) scrollTo(0,0); if(tab==="f") fxLoad(); paint(); }
$$(".bar [data-t]").forEach(b=>b.onclick=()=>{ buzz(6); go(b.dataset.t); }); $("#mO").onclick=()=>go("v");

// ---------- видео ----------
let vert=!!LS.get("vert"); const DR=V.core(); { const l=LS.get("list"); if(l) DR.load(l.items,l.set); }   // DR = список, пока видео в эфире выключено
const vid=()=>{ const s=S(); return s&&s.vid; }, list=()=>vid()?cur().L:DR;
const pos=(s,w)=>{ const v=s.vid; if(!v) return 0; const p=v.t+(v.st==="play"?(Date.now()-w.at)/1000*(v.rate||1):0); return v.d?Math.min(v.d,p):p; };
function vact(c,a){ const v=vid();
  if(c==="go"){ if(!v){ toast("Сначала включи видео в эфире"); return ""; } v.i=a; v.st="load"; v.t=0; v.title=""; v.id=(list().items[a]||{}).id||""; cur().at=Date.now(); cmd("v.go",a); return ""; }
  const L=list(), r=L.op(c,a); if(r&&r.why) return r.why==="full"?"Плейлист заполнен":"Не понял ссылку. Нужна ссылка на видео YouTube"; if(v) v.i=L.i;
  if(v) owe(c,a); else { LS.set("list",{items:L.items,set:L.set}); if(lOn()) owe(c,a,"l"); } setTimeout(paint,0); return ""; }
const ed=SSVList.mount($("#vList"),{get:()=>{ const v=vid(), L=list(); return {items:L.items,i:v?v.i:-1,st:v?v.st:""}; },act:vact,slots:1,say:m=>toast(m,1)});
function vset(k,a){ const w=cur(), v=vid(); if(!v) return; v[k]=a; w.L.set[k]=a; owe("set",{[k]:a}); paint(); }
$$("[data-v]").forEach(b=>b.onclick=()=>{ const v=vid(); if(!v) return; const w=cur(), c=b.dataset.v, a=b.dataset.a==null?undefined:+b.dataset.a; if(c==="rel"){ v.t=Math.max(0,pos(w.s,w)+a); w.at=Date.now(); } else { v.st="load"; w.at=Date.now(); } cmd("v."+c,a,{el:b}); });
const pp=()=>{ const w=cur(), v=vid(); if(!v) return; const on=v.st!=="pause"; v.t=pos(w.s,w); w.at=Date.now(); v.st=on?"pause":"play"; cmd(on?"v.pause":"v.play",undefined,{quiet:1}); paint(); }; $("#vPP").onclick=pp; $("#mP").onclick=pp;
const fill=x=>x.style.setProperty("--p",(x.value-x.min)/(x.max-x.min)*100+"%"); let hold=null, volT=0, volAt=0;
$("#vSeek").oninput=e=>{ hold="seek"; fill(e.target); const v=vid(); if(v&&v.d) $("#vA").textContent=clock(e.target.value/1000*v.d); }; $("#vSeek").onchange=e=>{ hold=null; const w=cur(), v=vid(); if(!v||!v.d) return; v.t=e.target.value/1000*v.d; w.at=Date.now(); cmd("v.seek",Math.round(v.t)); };
function vol(n,last){ const w=cur(), v=vid(); if(!v) return; v.vol=n; if(n) v.snd=1; w.L.set.vol=n; clearTimeout(volT); const send=()=>{ volAt=Date.now(); cmd("v.vol",n,{quiet:1}); }; if(last||Date.now()-volAt>300) send(); else volT=setTimeout(send,300); }
$("#vVol").oninput=e=>{ hold="vol"; fill(e.target); $("#vVn").textContent=e.target.value+"%"; vol(+e.target.value); }; $("#vVol").onchange=e=>{ hold=null; vol(+e.target.value,true); paint(); };
$("#vMute").onclick=()=>{ const v=vid(); if(!v) return; v.snd=v.snd?0:1; cmd("v.snd",v.snd,{quiet:1}); paint(); };
$("#gShf").onclick=()=>vset("shf",vid()&&vid().shf?0:1); $("#gRep").onclick=()=>{ const v=vid(); v&&vset("rep",v.rep==="all"?"one":v.rep==="one"?"off":"all"); }; $("#gFit").onclick=()=>{ const v=vid(); v&&vset("fit",v.fit==="whole"?"fill":"whole"); };
$("#gSpd").onclick=()=>{ const v=vid(); if(!v) return; const h=sheet(t("Скорость видео"),`<div class="tiles">${[.5,.75,1,1.25,1.5,2].map(r=>`<button class="tile" data-r="${r}"${r===v.rate?' style="background:var(--grad)"':""}><b style="font-size:19px">${String(r).replace(".",EN?".":",")}×</b></button>`).join("")}</div>`); $$("[data-r]",h.d).forEach(b=>b.onclick=()=>{ const n=+b.dataset.r, x=vid(); if(x) x.rate=n; cmd("v.rate",n,{quiet:1}); h.close(); paint(); }); };
// включить окно с видео, убрать его или переставить: игра перезапускается в другом виде
function videoOn(){ const L=list(); if(!L.items.length){ toast("Сначала добавь хотя бы одно видео",1); $("#vList .vl-add").click(); return; } const s=S(); if(s&&!s.vk){ toast("Видео в эфире открывается с ключом. Впиши ключ в лаунчере",1); return; }
  const p=Object.fromEntries(V.params(L.items,L.set)); if(vert) p.bgo="v"; if(cmd("video",{on:1,p,items:L.items,set:L.set})) wait(t("Включаю окно с видео…"),p=>!!p.vid); }
$("#vOn").onclick=videoOn; $("#vOffB").onclick=e=>sure(e.currentTarget,()=>{ LS.set("list",{items:list().items,set:list().set}); DR.load(list().items,list().set); if(cmd("video",{on:0})) wait(t("Убираю окно с видео…"),p=>!p.vid); });
$$("[data-vert]").forEach(b=>b.onclick=()=>{ const n=b.dataset.vert==="1", v=vid(); if(v?!!v.vert===n:vert===n) return; vert=n; LS.set("vert",n?1:0); if(v) videoOn(); else { if(lOn()) cmd("v.vert",n?1:0,{to:"l",quiet:1}); paint(); } });
$("#vNote button").onclick=()=>cmd("v.next",undefined,{el:$("#vNote button")});
let artId=""; function pic(el,src){ if(el._s===src) return; el._s=src; if(src){ el.src=src; el.hidden=false; } else { el.removeAttribute("src"); el.hidden=true; } } $$("#art img,#mI").forEach(x=>x.onerror=()=>{ x.hidden=true; });
function paintV(s,w){ const v=s&&s.vid; $("#vP").hidden=!v; $("#vOff").hidden=!s||!!v; $("#vW").hidden=!v; $("#vL").hidden=!s&&!lOn(); const n=list().items.length; $("#vLn").textContent=n?(v?(v.i+1)+" "+t("из")+" "+n:n+" "+t("видео")):"";
  $$("[data-vert]").forEach(b=>b.setAttribute("aria-pressed",(b.dataset.vert==="1")===(v?!!v.vert:vert)));
  if(s&&!v){ $("#vOffT").textContent=t(s.yt?"Под видео оставлена рамка: ты ставишь его сам в OBS. Здесь можно включить ролики YouTube.":"Добавь ролики в плейлист и включи: сверху над игрой встанет окно с видео."); }
  ed.draw(); if(!v) return;
  const x=w.L.items[v.i], src=v.id?V.thumb({k:"y",id:v.id}):"", vv=x&&x.v; if(artId!==v.id+vv){ artId=v.id+vv; $("#art").classList.toggle("v",!!vv); pic($("#art .im"),src); pic($("#art .bl"),vv?src:""); $("#amb").style.backgroundImage=src?`url(${src})`:""; }
  const st=v.st, ti=x&&V.nameOf(x,v.i)||v.title||t("Видео")+" "+(v.i+1); $("#vT").textContent=ti; $("#vN").textContent=(v.i+1)+" "+t("из")+" "+v.n; $("#vLv").hidden=!v.live;
  if(x&&x.k==="y"&&!x.a&&!x.ask){ x.ask=1; V.info(x.id).then(m=>{ if(m&&m.a){ x.a=m.a; paint(); } }); } $("#vS").textContent=x&&x.k==="f"?t("Свой ролик"):x&&x.a||"YouTube";
  const late=st==="load"&&(v.wait||0)+(Date.now()-w.at)/1000>4, mid=st==="pause"?`<div><div style="display:grid;place-items:center;margin-bottom:6px">${ic(I.pause,38)}</div>${t("Пауза")}<span>${t("В эфире стоит наша заставка")}</span></div>`:st==="load"?`<div><div class="spin"></div>${t(late?"Загружается или идёт реклама YouTube":"Загружается…")}</div>`:st==="err"?`<div>⚠️ ${E(t(v.err||"Видео не открылось"))}</div>`:st==="empty"?`<div>${t("Плейлист пуст")}</div>`:"";
  const m=$("#vMid"); if(m._h!==mid){ m._h=mid; m.innerHTML=mid; m.hidden=!mid; }
  const note=$("#vNote"), nb=note.children[1], tx=late?"YouTube сам решает, когда показать рекламу. Не хочешь ждать, включай следующее видео.":v.block&&v.snd?"Браузер ждёт нажатия на страницу игры, чтобы включить звук. В OBS звук идёт сразу.":s.demo&&v.snd?"Это превью в лаунчере, звук там выключен. В OBS он будет.":""; note.hidden=!tx; note.children[0].textContent=t(tx); nb.hidden=!late; nb.textContent=t("Следующее");
  const pb=$("#vPP"), on=st!=="pause"; if(pb._o!==on){ pb._o=on; pb.innerHTML=ic(on?I.pause:I.play,36); pb.setAttribute("aria-label",t(on?"Пауза":"Играть")); }
  $("#vMute").innerHTML=ic(v.snd&&v.vol?I.vol:I.mute); if(hold!=="vol"){ const r=$("#vVol"); r.value=v.snd?v.vol:0; fill(r); $("#vVn").textContent=(v.snd?v.vol:0)+"%"; }
  $("#gShf").setAttribute("aria-pressed",!!v.shf); $("#gRep").setAttribute("aria-pressed",v.rep!=="off"); $("#gRep span").textContent=t(v.rep==="one"?"Одно по кругу":v.rep==="off"?"Без повтора":"Все по кругу"); $("#gFit").setAttribute("aria-pressed",v.fit==="whole"); $("#gSpd").setAttribute("aria-pressed",v.rate!==1); $("#gSpd span").textContent=v.rate===1?t("Скорость"):String(v.rate).replace(".",EN?".":",")+"×"; tick(); }
function tickV(s,w){ const v=s.vid, p=pos(s,w), k=v.d&&!v.live?p/v.d:0; if(hold!=="seek"){ const r=$("#vSeek"); r.disabled=!v.d||!!v.live; r.value=k*1000; fill(r); $("#vA").textContent=clock(p); } $("#vB").textContent=v.live?t("прямой эфир"):v.d?"−"+clock(v.d-p):""; $("#mB").style.width=k*100+"%"; $("#mS").textContent=v.st==="pause"?t("Пауза"):v.st==="load"?t("Загружается…"):v.st==="err"?t("Не открылось"):clock(p)+(v.d?" / "+clock(v.d):""); }

// ---------- игра ----------
const PH=s=>{ const p=s.rnd&&s.rnd.ph||""; return s.brk?"перерыв":s.paused?"пауза":/^lobby/.test(p)?"сбор игроков":/^(end|pause|roundEnd|matchEnd|over|win|result)$/.test(p)?"итоги раунда":"идёт раунд"; };
function paintG(s){ if(!s) return; pic($("#gBg"),cover(s.game)); $("#gN").textContent=gname(s.game); $("#gR").textContent=(s.rnd.n?t("Раунд")+" "+s.rnd.n+" · ":"")+t(PH(s));
  const tm=s.tm||[], mx=Math.max(1,...tm.map(x=>+x[2]||0)), h=tm.map(x=>[...x]).sort((a,b)=>b[2]-a[2]).slice(0,6).map(x=>`<div><i style="width:${Math.max(4,(+x[2]||0)/mx*100)}%;background:${/^[#\w(),.% ]+$/.test(x[1])?x[1]:"#8b5cf6"}"></i><span>${E(x[0])}</span><b>${E(num(x[2]))}</b></div>`).join(""), T=$("#gT"); if(T._h!==h){ T._h=h; T.innerHTML=h; } T.hidden=!h;
  const p=$("#gP"), on=!!(s.paused||s.brk); if(p._o!==on){ p._o=on; p.innerHTML=ic(on?I.play:I.pause,20)+t(on?"Продолжить":"Пауза"); p.classList.toggle("hot",on); }
  $("#gX").hidden=!s.pl; $("#gWx").hidden=!s.brk; $("#gS").hidden=!s.sub; $('[data-c="round"]').hidden=!(s.bat||s.goal&&s.goal.type==="svc"); const tk=$("#kL"); $$("button",tk).forEach(b=>b.classList.toggle("on",!!s.goal&&s.goal.type==="svc"&&s.goal.title===b.textContent)); }
function tickG(s,w){ const d=(Date.now()-w.at)/1000, r=s.rnd||{}, l=r.t?Math.max(0,r.t-(s.paused?0:d)):0, h=l?`<small>${t("осталось")}</small>${clock(l)}`:"", k=$("#gK"); if(k._h!==h){ k._h=h; k.innerHTML=h; }
  const b=s.boost?Math.max(0,s.boost-d):0; $("#gBt").textContent=b?t("идёт ещё")+" "+clock(b):""; const z=s.brk?Math.max(0,s.brk-d):0; $("#gKt").textContent=z?clock(z):""; if(s.sub) $("#gSt").textContent=clock(s.sub.left-(s.sub.paused?0:d)); }
$("#gP").onclick=()=>{ const s=S(); if(!s) return cmd("pause"); const on=!!(s.paused||s.brk); s.paused=on?0:1; s.brk=0; cmd("pause",!on); paint(); }; $("#gE").onclick=e=>sure(e.currentTarget,()=>cmd("end",undefined,{el:$("#gE")})); $("#gX").onclick=()=>cmd("next",undefined,{el:$("#gX")});
document.addEventListener("click",e=>{ const b=e.target.closest("[data-c]"); if(!b) return; const a=b.dataset.a==null?undefined:isNaN(+b.dataset.a)?b.dataset.a:+b.dataset.a, run=()=>cmd(b.dataset.c,a,{el:b}); b.dataset.sure?sure(b,run):run(); });
const say=x=>{ x=x.trim(); if(x&&cmd("say",x,{el:$("#msgB")})) toast("Показываю на экране"); }; $("#msgB").onclick=()=>{ say($("#msg").value); $("#msg").value=""; }; $("#msg").onkeydown=e=>{ if(e.key==="Enter"){ $("#msgB").click(); e.target.blur(); } }; $$("[data-say]").forEach(b=>b.onclick=()=>say(b.dataset.say));
const TS=(EN&&window.SS_TASKS_EN)||window.SS_TASKS||[]; let kc=TS[0]&&TS[0].id; const task=x=>{ x=x.trim(); if(x&&cmd("task",x,{el:$("#ownB")})) toast("Задание на экране"); };
function tasks(){ $("#kC").innerHTML=TS.map(c=>`<button class="chip" data-k="${c.id}" aria-pressed="${c.id===kc}">${E(c.name)}</button>`).join("")+`<button class="chip" data-k="?">🎲</button>`; const c=TS.find(x=>x.id===kc); $("#kL").innerHTML=(c?c.list:[]).map(x=>`<button>${E(x)}</button>`).join(""); $$("#kC [data-k]").forEach(b=>b.onclick=()=>{ if(b.dataset.k==="?"){ const all=TS.flatMap(x=>x.list); task(all[Math.floor(Math.random()*all.length)]); return; } kc=b.dataset.k; const sx=$("#kC").scrollLeft; tasks(); $("#kC").scrollLeft=sx; }); $$("#kL button").forEach(b=>b.onclick=()=>task(b.textContent)); paint(); }
$("#ownB").onclick=()=>{ task($("#own").value); $("#own").value=""; }; $("#own").onkeydown=e=>{ if(e.key==="Enter"){ $("#ownB").click(); e.target.blur(); } };
// все 30 игр: нажатие выбирает, запуск отдельной кнопкой, чтобы не сменить игру случайно
$("#gG").onclick=()=>{ const s=S(), now=s?s.game:LA&&LA.game, one=s&&s.sc&&s.sc!=="all"?s.sc:""; let sel=""; const h=sheet(t("Сменить игру"),`<div class="fld" style="margin:0"><input id="gQ" type="search" placeholder="${t("Найти игру")}" aria-label="${t("Найти игру")}" autocomplete="off"></div><div class="gms"></div>`,`<button class="btn hot w" id="gGo" disabled>${t("Выбери игру")}</button>`), box=$(".gms",h.d), b=$("#gGo");
  const draw=()=>{ const f=$("#gQ").value.trim().toLowerCase(); box.innerHTML=Object.keys(NAMES).filter(id=>gname(id).toLowerCase().includes(f)).map(id=>`<button data-g="${id}" class="${id===sel?"sel ":""}${id===now?"on":""}"${one&&one!==id?" disabled":""}><img src="${cover(id)}" alt="" loading="lazy">${id===now?`<u>${t("сейчас")}</u>`:""}<span>${one&&one!==id?"🔒 ":""}${E(gname(id))}</span></button>`).join("")||`<p class="empty">${t("Ничего не нашлось")}</p>`; $$("[data-g]",box).forEach(x=>x.onclick=()=>{ sel=x.dataset.g; buzz(6); $$("[data-g]",box).forEach(y=>y.classList.toggle("sel",y===x)); b.disabled=false; b.textContent=(sel===now?t("Начать заново"):t("Запустить"))+" · "+gname(sel); }); };
  $("#gQ").oninput=draw; draw(); b.onclick=()=>{ if(!sel) return; h.close(); if(cmd("game",sel,S()?{}:{to:"l"})) wait(t("Открываю")+" «"+gname(sel)+"»…",p=>p.game===sel); }; };

// ---------- эффекты ----------
let fxS=0, fcat=LS.get("fcat")||"★"; const fav=new Set(LS.get("fav")||[]);
function fxLoad(){ if(fxS) return; fxS=1; window.__SSFX_NO_AUTO=1; const s=document.createElement("script"); s.src="/games/_tools/fxpack.js"; s.onload=()=>{ fxS=2; if(fcat==="★"&&!fav.size) fcat=SSFX.cats()[0]; fxDraw(); }; s.onerror=()=>{ fxS=0; $("#fG").innerHTML=`<p class="empty">${t("Эффекты не загрузились, зайди на вкладку ещё раз")}</p>`; }; document.head.appendChild(s); }
function fxDraw(){ if(fxS!==2) return; const T=$("#fT"), sx=T.scrollLeft, cats=["★"].concat(SSFX.cats()); T.innerHTML=cats.map(c=>`<button class="chip" data-fc="${E(c)}" aria-pressed="${c===fcat}">${c==="★"?"⭐ "+t("Мои"):E(t(c))}</button>`).join(""); T.scrollLeft=sx;
  const l=SSFX.list.filter(e=>fcat==="★"?fav.has(e.id):e.cat===fcat); $("#fG").innerHTML=l.map(e=>{ const m=/^(\S+)\s+(.*)$/.exec(e.name)||[0,"✨",e.name]; return `<div class="fxw"><button class="fx" data-fx="${e.id}"><em>${E(m[1])}</em><span>${E(t(m[2]))}</span></button><button class="star${fav.has(e.id)?" on":""}" data-st="${e.id}" aria-label="${t("В избранное")}" aria-pressed="${fav.has(e.id)}">${ic(I.star,16)}</button></div>`; }).join("")||`<p class="empty" style="grid-column:1/-1">${t("Нажми на звёздочку у эффекта, и он появится здесь")}</p>`;
  $$("[data-fc]",T).forEach(b=>b.onclick=()=>{ fcat=b.dataset.fc; LS.set("fcat",fcat); fxDraw(); }); $$("[data-fx]").forEach(b=>b.onclick=()=>{ if(cmd("fx",b.dataset.fx)){ b.classList.remove("go"); void b.offsetWidth; b.classList.add("go"); } }); $$("[data-st]").forEach(b=>b.onclick=()=>{ const id=b.dataset.st; fav.has(id)?fav.delete(id):fav.add(id); LS.set("fav",[...fav]); buzz(6); if(fcat==="★") fxDraw(); else { b.classList.toggle("on",fav.has(id)); b.setAttribute("aria-pressed",fav.has(id)); } }); }
$("#fR").onclick=()=>cmd("fx","rnd",{el:$("#fR")}); $("#fC").onclick=()=>cmd("fxclear",undefined,{el:$("#fC")}); $("#fI").oninput=e=>{ hold="fx"; fill(e.target); $("#fIn").textContent=e.target.value+"%"; }; $("#fI").onchange=e=>{ hold=null; const s=S(); if(s&&s.fx) s.fx.int=e.target.value/100; cmd("fxset",{int:e.target.value/100},{quiet:1}); }; $("#fO").onclick=()=>{ const s=S(); if(!s||!s.fx) return; s.fx.on=s.fx.on?0:1; cmd("fxset",{on:s.fx.on},{quiet:1}); paint(); };
function paintF(s){ if(!s||!s.fx) return; if(hold!=="fx"){ const r=$("#fI"); r.value=s.fx.int*100; fill(r); $("#fIn").textContent=Math.round(s.fx.int*100)+"%"; } $("#fO").textContent=t(s.fx.on?"✨ Эффекты на подарки включены":"Эффекты на подарки выключены"); $("#fO").style.color=s.fx.on?"":"var(--mut)"; }

// ---------- эфир ----------
function paintS(s,w){ if(!s) return; const o=s.tot||[0,0,0,0,0,0], h=[["🪙",o[0],"монет"],["🎁",o[1],"подарков"],["❤️",o[2],"лайков"],["👥",o[3],"подписок"],["💬",o[4],"сообщений"],["🎮",s.rnd.n||"—","раунд"]].map(x=>`<div><b>${typeof x[1]==="number"?short(x[1]):x[1]}</b><span>${x[0]} ${t(x[2])}</span></div>`).join(""), N=$("#sN"); if(N._h!==h){ N._h=h; N.innerHTML=h; }
  const g=s.goal; $("#sGc").hidden=!g||!g.n; if(g&&g.n){ $("#sGn").textContent=g.title||t("Цель эфира"); $("#sGv").textContent=short(g.v)+" / "+short(g.n); $("#sGb").style.width=Math.min(100,g.v/g.n*100)+"%"; }
  const p=(s.top||[]).map((x,i)=>`<li><i>${i+1}</i><span>${E(x[0])}</span><b>${short(x[1])} 🪙</b></li>`).join("")||`<p class="empty">${t("Топ появится после первых подарков")}</p>`, P=$("#sP"); if(P._h!==p){ P._h=p; P.innerHTML=p; }
  const f=w.feed.slice(0,20).map(e=>{ const tm=new Date(e[0]).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"}); return e[2]==="g"?`<li><span><b>${E(e[3])}</b> ${E(e[4])}${e[6]>1?" ×"+e[6]:""}</span><em>${short(e[5])} 🪙</em><time>${tm}</time></li>`:`<li><span><b>${E(e[3])}</b> ${t("подписался(лась)")}</span><time>${tm}</time></li>`; }).join("")||`<p class="empty">${t("Здесь появятся подарки и подписки")}</p>`, Fd=$("#sF"); if(Fd._h!==f){ Fd._h=f; Fd.innerHTML=f; } }

// ---------- общая отрисовка ----------
const wname=w=>w.s.demo?t("Превью в лаунчере"):w.s.user?"@"+w.s.user:t("Окно")+" "+(w.s.slot||1);
let pT=0; function paint(){ if(pT) return; pT=requestAnimationFrame(()=>{ pT=0; draw(); }); }
function draw(){ const w=cur(), s=w&&w.s, now=Date.now(); if(busy&&now>busy.end){ toast(busy.text.replace("…","")+": "+t("игра не ответила"),1); busy=null; }
  const h=$("#hSt"), miss=!w&&[...W.values()].some(x=>now-Math.max(x.at,x.bye||0)<20000); $("#hName").textContent=s?gname(s.game):LA&&LA.game&&lOn()?gname(LA.game):t("Пульт StreamStorm"); pic($("#hCov"),s||lOn()&&LA.game?cover(s?s.game:LA.game):"icon-180.png");
  const [c,x]=busy?["wait",busy.text]:!up?["no",now-born<6000?t("Соединяюсь…"):t("Нет интернета, пробую снова")]:s?s.demo?["pv",t("Превью в лаунчере")]:["on",t("В эфире")+(s.user?" · @"+s.user:"")]:miss?["wait",t("Игра перезапускается…")]:lOn()?["wait",t("Лаунчер на связи, жду игру")]:["no",t("Игра не на связи")]; h.className="st "+c; h.textContent=x;
  const ws=[...W.values()].filter(alive), wh=ws.length>1?ws.map(y=>`<button class="chip" data-w="${E(y.id)}" aria-pressed="${y===w}">${y.s.demo?"👀":"📺"} ${E(wname(y))}</button>`).join(""):"", wb=$("#wins"); if(wb._h!==wh){ wb._h=wh; wb.innerHTML=wh; wb.hidden=!wh; $$("[data-w]",wb).forEach(b=>b.onclick=()=>{ pick=b.dataset.w; buzz(6); paint(); }); }
  const off=!s&&!busy&&!miss&&(now-born>2500), O=$("#off"), oh=off?!up?`<div class="ring">${ic(I.wave,44)}</div><h2>${t("Нет интернета")}</h2><p>${t("Проверь связь на телефоне. Пульт подключится сам.")}</p>`:`<div class="ring">${ic(I.wave,44)}</div><h2>${t(lOn()?"Лаунчер на связи, жду игру":"Жду игру")}</h2><p>${t(lOn()?"Открой игру в OBS, и пульт увидит её сам. Плейлист и игру можно выбрать уже сейчас.":"Пульт подключён. Осталось открыть игру на компьютере:")}</p><ol>${(lOn()?["Скопируй в лаунчере ссылку для OBS ещё раз: в неё добавился код пульта","Вставь её в источник «Браузер» и открой сцену"]:["Открой лаунчер StreamStorm на компьютере","Скопируй ссылку для OBS ещё раз: в неё добавился код пульта","Открой сцену с игрой в OBS"]).map(y=>`<li><span>${t(y)}</span></li>`).join("")}</ol>`:""; if(O._h!==oh){ O._h=oh; O.innerHTML=oh; O.hidden=!oh; }
  $("#t-g").style.display=!s&&!lOn()&&tab==="g"?"none":""; $$("#t-g>*").forEach(y=>{ if(y.id==="gS") return; y.style.display=s||y.contains($("#gG"))?"":"none"; }); $$("#t-f,#t-s").forEach(y=>y.style.display=s?"":"none"); $("#t-v").style.display=s||lOn()?"":"none";
  if(tab==="v") paintV(s,w); else if(tab==="g") paintG(s); else if(tab==="f") paintF(s); else paintS(s,w);
  const v=s&&s.vid, mini=!!v&&tab!=="v"; $("#mini").hidden=!mini; document.body.classList.toggle("has-mini",mini); $("#amb").classList.toggle("on",!!v&&tab==="v"); if(mini){ const y=w.L.items[v.i]; pic($("#mI"),v.id?V.thumb({k:"y",id:v.id}):""); $("#mT").textContent=y&&V.nameOf(y,v.i)||v.title||""; const on=v.st!=="pause", m=$("#mP"); if(m._o!==on){ m._o=on; m.innerHTML=ic(on?I.pause:I.play,26); m.setAttribute("aria-label",t(on?"Пауза":"Играть")); } }
  tick(); }
function tick(){ const w=cur(), s=w&&w.s; if(!s) return; if(s.vid) tickV(s,w); if(tab==="g") tickG(s,w); if(tab==="s") $("#sT").textContent=clock(((s.tot||[])[5]||0)+(Date.now()-w.at)/1000); }
setInterval(tick,250); setInterval(paint,1500);

// ---------- меню и блокировка ----------
$("#bMenu").onclick=()=>{ const link=location.origin+location.pathname+"?r="+code+(EN?"&lang=en":""), h=sheet(t("Пульт"),`<p class="hint" style="text-align:center;margin:0">${t("Код пульта")}</p><div class="code">${E(code)}</div><p class="hint" style="text-align:center;margin:0 0 14px">${t("Не показывай его в эфире: с ним можно управлять игрой.")}</p><div class="mn"><button class="btn w" data-m="share">👥 ${t("Дать пульт помощнику")}</button><button class="btn w" data-m="home">📌 ${t("Поставить на экран телефона")}</button><button class="btn w" data-m="lang">🌐 ${EN?"Русский":"English"}</button><button class="btn w red" data-m="out">${t("Отключить этот телефон")}</button></div>`);
  $$("[data-m]",h.d).forEach(b=>b.onclick=async()=>{ const m=b.dataset.m; if(m==="share"){ try{ if(navigator.share) await navigator.share({title:"StreamStorm",url:link}); else { await navigator.clipboard.writeText(link); toast("Ссылка скопирована"); } }catch(e){} } else if(m==="home") sheet(t("На экран телефона"),`<p class="hint" style="margin-top:0">${/iphone|ipad/i.test(navigator.userAgent)?t("В Safari нажми «Поделиться» (квадрат со стрелкой вверх), потом «На экран «Домой»». Пульт откроется как приложение."):t("В меню браузера ⋮ выбери «Добавить на главный экран». Пульт откроется как приложение.")}</p>`); else if(m==="lang"){ LS.set("lang",EN?"ru":"en"); location.href=location.pathname+"?r="+code+(EN?"":"&lang=en"); } else sure(b,()=>{ room.send("bye",{w:"phone"}); room.leave(); try{ localStorage.removeItem("ssr_code"); localStorage.removeItem("ssr_room"); }catch(e){} location.href=location.pathname; }); }); };
$("#bLock").onclick=()=>{ const d=document.createElement("div"); d.className="lk"; d.innerHTML=`<div><button aria-label="${t("Разблокировать")}">${ic(I.lock,46)}</button><h2>${t("Пульт заблокирован")}</h2><p>${t("Держи палец на замке одну секунду")}</p></div>`; document.body.appendChild(d); const b=$("button",d); let at=0, r=0; const step=()=>{ const k=(Date.now()-at)/900; b.style.setProperty("--p",Math.min(100,k*100)+"%"); if(k>=1){ buzz(25); d.remove(); return; } r=requestAnimationFrame(step); }, stop=()=>{ cancelAnimationFrame(r); at=0; b.style.setProperty("--p","0%"); };
  b.onpointerdown=e=>{ e.preventDefault(); at=Date.now(); step(); }; ["pointerup","pointercancel","pointerleave"].forEach(n=>b.addEventListener(n,stop)); d.oncontextmenu=e=>e.preventDefault(); b.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); d.remove(); } }; b.focus(); };
tasks(); go(tab,true); window.SSRemote={W,cur,paint,go};
})();
