/* StreamStorm launcher: карточка «Видео в эфире» — плейлист YouTube над игрой.
 * Список один для всех игр (ml:video = {items,set,vert,at}), у каждой игры своё только «показывать видео или нет» (cfg.bg.mode="youtube").
 * bg.own=1: видео стример ставит сам в OBS, игра оставляет под него рамку.
 * Правки сразу уходят в превью (postMessage ss-video) и в игру в OBS через комнату пульта (plus.js), ссылку для OBS копировать заново не нужно.
 * Чей список новее, решает время последней правки at: телефон мог поменять его в эфире, пока лаунчер был закрыт.
 * Разбор ссылок и правила списка: games/_tools/video.js, строки списка: games/_tools/vlist.js. */
(function(){
"use strict";
const V=window.SSVideo, LS=window.SSVList; if(!V||!LS) return;
const get=k=>{ try{ return JSON.parse(localStorage.getItem("ml:"+k)); }catch(e){ return null; } }, put=(k,v)=>{ try{ localStorage.setItem("ml:"+k,JSON.stringify(v)); }catch(e){} };
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])), $i=id=>document.getElementById(id), say=m=>{ try{ toast(m); }catch(e){} };
const clock=s=>{ s=Math.max(0,Math.round(s||0)); const h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=s%60; return (h?h+":"+String(m).padStart(2,"0"):m)+":"+String(x).padStart(2,"0"); };
const PL=V.core(); let vert=0, eds=[], air=null, airAt=0, listen=false;   // air = что играет сейчас: {s, from:"live"|"pv"}

// ---------- список ----------
(function load(){ const s=get("video"); if(s&&Array.isArray(s.items)){ PL.load(s.items,s.set,s.at); vert=s.vert?1:0; return; }
  // раньше у каждой игры была одна своя ссылка: собираем их в общий список, первой идёт ссылка открытой игры
  try{ const all=GAMES0().map(id=>[id,get("cfg2:"+id)]).filter(x=>x[1]&&x[1].bg&&x[1].bg.mode==="youtube"&&x[1].bg.url), now=get("game"); all.sort((a,b)=>(b[0]===now)-(a[0]===now)); const seen=new Set(), items=[];
    all.forEach(([,c])=>{ const x=V.parse(c.bg.url); if(x&&x.k!=="l"&&!seen.has(V.keyOf(x))){ seen.add(V.keyOf(x)); items.push(x); } }); const b=all[0]&&all[0][1].bg; PL.load(items,b?{snd:b.snd}:null); vert=b&&b.vert?1:0; }catch(e){} save(); })();
function GAMES0(){ const a=[]; for(let i=0;i<localStorage.length;i++){ const m=/^ml:cfg2:(.+)$/.exec(localStorage.key(i)||""); if(m) a.push(m[1]); } return a; }
function save(){ put("video",{items:PL.items,set:PL.set,vert,at:PL.at}); }
const game=()=>{ try{ return GAMES.find(x=>x.id===cur); }catch(e){ return null; } }, bg=()=>{ const g=game(); return g?bgOf(cfg(g)):{}; };
const isOn=b=>b.mode==="youtube", own=b=>!!b.own, okKey=()=>{ try{ return bgOk(); }catch(e){ return false; } };
function setMode(on,mine,gm){ const g=gm||game(); if(!g) return; const c=cfg(g); c.bg=bgOf(c); if(on){ c.bg.mode="youtube"; c.bg.up=0; c.bg.url=""; c.bg.own=mine?1:0; } else if(c.bg.mode==="youtube") c.bg.mode="off"; saveCfg(g,c); }
// хвост ссылки на игру
function params(b){ const p=own(b)?[]:V.params(PL.items,PL.set); if(vert) p.push(["bgo","v"]); const f=!own(b)&&PL.items.find(x=>x.k==="y"); if(f) p.push(["bgu",f.id]); return p; }   // bgu: первое видео для страниц игр, которые ещё лежат в кеше OBS

// ---------- правки ----------
let outT=0;
function changed(quiet){ save(); try{ const g=game(), c=cfg(g), u=$i("url"); if(u) u.textContent=overlayURL(g,c); if(pvLast&&isOn(bgOf(c))) pvLast=previewURL(g,c); }catch(e){}
  if(!quiet){ clearTimeout(outT); outT=setTimeout(out,180); } window.SSPlus&&SSPlus.rt.lv(); paint(); }
const pack=()=>({items:PL.items,set:PL.set,at:PL.at});
function out(){ const b=bg(); if(!isOn(b)||own(b)) return; toPv(pack()); toLive(); }
function toPv(m){ try{ $i("pv").contentWindow.postMessage(Object.assign({type:"ss-video"},m),"*"); }catch(e){} }
function toLive(w){ const R=window.SSPlus&&SSPlus.rt; if(R) R.room("c",{cmd:"v.load",arg:pack(),by:"l",w,id:Math.random().toString(36).slice(2,10)}); }
function edit(c,a){ if(c==="go") return ctl("go",a); const r=PL.op(c,a); if(r&&r.why) return r.why==="full"?"В плейлисте уже "+V.MAX+" видео":"Не понял ссылку. Нужна ссылка на видео YouTube"; changed(); return ""; }
function setVert(n){ n=n?1:0; if(n===vert) return; vert=n; PL.at=Date.now(); save(); const g=game(); if(g&&isOn(bg())) renderAll(); }
// управление тем, что играет: игра в OBS, если она на связи, иначе превью
function ctl(c,a){ const R=window.SSPlus&&SSPlus.rt, L=R&&R.live(); if(L&&L.s.vid) R.room("c",{cmd:"v."+c,arg:a,by:"l",w:L.s.w,id:Math.random().toString(36).slice(2,10)}); else toPv({cmd:c,arg:a}); return ""; }

// ---------- связь с игрой и телефоном ----------
function meet(p,from){ if(!Array.isArray(p.items)||(p.s&&p.s.slot)) return; const same=V.encode(p.items)===V.encode(PL.items)&&JSON.stringify(V.fixSet(p.set||{}))===JSON.stringify(V.fixSet(PL.set));
  if(same){ let n=0; p.items.forEach((x,i)=>{ const y=PL.items[i]; if(x.n&&!y.n){ y.n=x.n; n=1; } if((x.bad||"")!==(y.bad||"")){ if(x.bad) y.bad=x.bad; else delete y.bad; n=1; } }); if((p.at||0)>PL.at){ PL.at=p.at; n=1; } if(n){ save(); paint(); } return; }
  if((p.at||0)>PL.at){ PL.load(p.items,p.set,p.at); changed(true); if(from==="live") toPv(pack()); } else if(PL.at){ if(from==="live") toLive(p.w); else toPv(pack()); } }
let slots={};
function hear(ev,p,from){ if(ev==="s"){ if(p.w) slots[p.w]=p.slot; const R=SSPlus.rt; if(from==="pv"&&R.live()&&R.live().s.vid) return; if(from==="live"&&R.live()&&R.live().s.w!==p.w) return; air=p.vid?{s:p.vid,from,at:Date.now()}:null; airAt=Date.now();
    if(p.vid&&p.vid.at>PL.at&&p.vid.n===PL.items.length&&!p.slot){ const n=V.fixSet(p.vid,PL.set); if(JSON.stringify(n)!==JSON.stringify(PL.set)){ PL.set=n; PL.at=p.vid.at; changed(true); } } paintNow(); }
  else if(ev==="vl"){ if(slots[p.w]) return; const b=bg(); if(from==="pv"&&!isOn(b)) return; meet(p,from); } else if(ev==="bye"){ air=null; paintNow(); } }
// команды телефона, когда игра в OBS не открыта (или видео включают и выключают)
function phone(c,a,live){ if(c==="video"){ const on=!!(a&&a.on); if(on){ if(!okKey()&&!live) return "Видео в эфире открывается с ключом"; if(Array.isArray(a.items)) PL.load(a.items,a.set,Date.now()); vert=a.p&&a.p.bgo==="v"?1:0; } setMode(on); save(); try{ if(VIEW==="launch") renderAll(); }catch(e){} return ""; }
  if(c==="v.vert"){ setVert(a); return ""; } if(!c.startsWith("v.")) return "Открой игру в OBS"; return edit(c.slice(2),a); }
const snap=()=>{ const b=bg(); return {items:PL.items,set:PL.set,lat:PL.at,vert,mode:isOn(b)?1:0,own:own(b)?1:0,ok:okKey()?1:0}; };

// ---------- карточка ----------
const ic=LS.ic, F='fill="currentColor" stroke="none"', I={play:`<path d="M8 5v14l11-7z" ${F}/>`,pause:`<path d="M6.5 5h3.8v14H6.5zM13.7 5h3.8v14h-3.8z" ${F}/>`,next:`<path d="M5.5 5.5v13l9-6.5zM16.5 5.5h2.6v13h-2.6z" ${F}/>`,prev:`<path d="M18.5 5.5v13l-9-6.5zM4.9 5.5h2.6v13H4.9z" ${F}/>`,
  vol:`<path d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z" ${F}/><path d="M15.5 9a4.3 4.3 0 0 1 0 6M18 6.4a8 8 0 0 1 0 11.2"/>`,mute:`<path d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z" ${F}/><path d="M16 9.6l4.8 4.8M20.8 9.6L16 14.4"/>`,
  rep:'<path d="M17 3.5L20.5 7 17 10.5M7 13.5L3.5 17 7 20.5"/><path d="M20 7H8a4.5 4.5 0 0 0-4.5 4.5M4 17h12a4.5 4.5 0 0 0 4.5-4.5"/>',shf:'<path d="M3 7h3.6c4.6 0 5.2 10 10 10H21M3 17h3.6c1.7 0 2.8-1.4 3.7-3M13.6 9.4C14.4 8 15.4 7 16.6 7H21"/><path d="M18.4 4.4L21 7l-2.6 2.6M18.4 14.4L21 17l-2.6 2.6"/>',fit:'<rect x="3" y="5" width="18" height="14" rx="2.6"/><path d="M8.5 9v6M15.5 9v6"/>'};
const CSS=`.vcard{--g:linear-gradient(100deg,#7c3aed,#db2777)}.vcard .step-h{align-items:center;flex-wrap:wrap}.vcard .step-h h3{flex:1}.vc-rc{appearance:none;border:0;min-height:38px;padding:0 14px;border-radius:999px;background:linear-gradient(97deg,#0891b2,#7c3aed);color:#fff;font:800 13px Manrope,system-ui,sans-serif;cursor:pointer}
.vnow{display:flex;align-items:center;gap:12px;padding:10px 10px 12px;border-radius:18px;background:linear-gradient(100deg,rgba(76,29,149,.85),rgba(131,24,67,.6));box-shadow:inset 0 0 0 1.5px rgba(232,121,249,.5);position:relative;overflow:hidden}.vnow[hidden],.vc-own[hidden],.vcard [hidden]{display:none!important}.vnow img{width:88px;height:50px;border-radius:11px;object-fit:cover;background:var(--g);flex:none}.vnow div{flex:1;min-width:0}.vnow b{display:block;font:800 14px/1.3 Manrope,system-ui,sans-serif;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vnow span{font:600 12.5px Manrope,system-ui,sans-serif;color:#e4d4ff}.vnow button{appearance:none;border:0;background:none;color:#fff;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;cursor:pointer;flex:none}.vnow button:hover{background:rgba(255,255,255,.14)}.vnow .pp{background:var(--g);width:46px;height:46px}.vnow u{position:absolute;left:0;bottom:0;height:3px;background:linear-gradient(90deg,#22d3ee,#8b5cf6,#ff2bd6)}
.vo{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.vo button{appearance:none;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 15px;border-radius:14px;border:0;background:rgba(18,8,48,.72);box-shadow:inset 0 0 0 1.5px rgba(167,139,250,.3);color:#d9ccff;font:700 14px Manrope,system-ui,sans-serif;cursor:pointer}.vo button[aria-pressed=true]{background:rgba(139,92,246,.36);box-shadow:inset 0 0 0 1.5px #c084fc;color:#fff}.vo button:focus-visible,.vnow button:focus-visible,.vc-rc:focus-visible{outline:2px solid #22d3ee;outline-offset:2px}.vo .v{display:flex;align-items:center;gap:10px;min-height:44px;flex:1 1 210px;max-width:320px}.vo .v b{min-width:40px;font:700 13px Manrope,system-ui,sans-serif;color:#cbb7ff}.vo input[type=range]{flex:1;min-width:0;accent-color:#d946ef}
.vad{border-radius:15px;background:rgba(18,8,48,.6);box-shadow:inset 0 0 0 1.5px rgba(167,139,250,.24)}.vad summary{cursor:pointer;padding:13px 15px;font:800 14px Manrope,system-ui,sans-serif;color:#fff}.vad>div{padding:0 15px 13px;font:500 13.5px/1.5 Manrope,system-ui,sans-serif;color:#d5c9f5}.vad p{margin:0 0 9px}.vad label{display:flex;gap:9px;align-items:flex-start;cursor:pointer}.vad input{accent-color:#d946ef;margin-top:3px}
.vc-own{margin:0;padding:12px 14px;border-radius:14px;background:rgba(34,211,238,.1);box-shadow:inset 0 0 0 1.5px rgba(34,211,238,.4);color:#cffafe;font:500 14px/1.45 Manrope,system-ui,sans-serif}.pick-card.has-vl{max-height:calc(100dvh - 24px);overflow-y:auto;width:min(560px,100%)}.pick-yt[hidden]{display:none}.pick-card.has-vl .pick-go{position:sticky;bottom:-8px;min-height:52px;z-index:2;box-shadow:0 0 0 8px #100730,0 -18px 22px 4px #100730}
@media (max-width:520px){.vnow{flex-wrap:wrap;gap:10px}.vnow img{width:72px;height:42px}.vnow div{flex:1 1 calc(100% - 92px)}.vnow .sp{flex:1}.vo button{padding:0 12px;font-size:13.5px}}`;
function css(){ if($i("vcard-css")) return; const s=document.createElement("style"); s.id="vcard-css"; s.textContent=CSS; document.head.appendChild(s); }
const XY=()=>vert?"<b>X 830, Y 300, ширина 232, высота 540</b>":"<b>X 22, Y 116, ширина 1036, высота 432</b>";
const REP={all:"Все по кругу",one:"Одно по кругу",off:"Без повтора"};
function card(){ const b=bg(); if(!isOn(b)) return ""; css(); const ok=okKey(), mine=own(b);
  return `<section class="step vcard" id="vcard" aria-labelledby="vch"><div class="step-h"><span class="n">▶</span><h3 id="vch">Видео в эфире</h3><button type="button" class="vc-rc" id="vc_rc">📱 С телефона</button></div>
    ${ok?"":`<p class="vc-own" data-lock>🔒 Видео над игрой открывается с ключом. Введите ключ в шаге 1, плейлист можно собрать уже сейчас.</p>`}
    <div id="vc_main" ${mine?"hidden":""} style="display:flex;flex-direction:column;gap:14px"><div class="vnow" id="vnow" hidden></div><div id="vc_list"></div>
      <div class="vo" role="group" aria-label="Как играть видео"><button type="button" id="vc_snd"></button><span class="v" id="vc_volw"><input type="range" id="vc_vol" min="5" max="100" step="5" aria-label="Громкость видео"><b></b></span><button type="button" id="vc_rep"></button><button type="button" id="vc_shf">${ic(I.shf,19)}Вперемешку</button><button type="button" id="vc_fit">${ic(I.fit,19)}Кадр целиком</button></div></div>
    <div class="vo" role="group" aria-label="Где окно с видео"><button type="button" data-vw="0">🖥 Окно сверху</button><button type="button" data-vw="1">📱 Окно справа, для Shorts</button><button type="button" id="vc_own" aria-pressed="${mine}">🎬 Поставлю видео сам в OBS</button></div>
    <p class="vc-own" id="vc_ownt" ${mine?"":"hidden"}>Игра оставит рамку под видео. В OBS поставь своё видео или камеру в кадре 1080×1920: ${XY()}, поверх игры.</p>
    <details class="vad"><summary>🚫 Как сделано, чтобы не было рекламы</summary><div><p>Рекламу ставит сам YouTube, и только в видео, которое запустили нажатием. Здесь каждое видео включает программа, поэтому реклама обычно не появляется. Закрывать или вырезать её правила YouTube запрещают: за это блокируют показ.</p><p><b>Нужна полная гарантия?</b> Вставь в плейлист свой ролик: прямую ссылку на MP4 или файл из Dropbox. В нём рекламы не бывает.</p><p>🛡️ Чужие ролики TikTok часто считает «неоригинальным контентом» и режет охват. Надёжнее свои видео или своя камера.</p><label><input type="checkbox" id="vc_prem"><span>Открываю игру в обычном браузере, где включён мой YouTube Premium</span></label></div></details></section>`; }
function bind(){ eds=eds.filter(e=>e.el.isConnected); const box=$i("vc_list"); if(!box) return; mount(box,innerWidth>700?10:4);
  const on=(id,f)=>{ const e=$i(id); if(e) e.onclick=f; }; on("vc_rc",()=>window.SSPlus&&SSPlus.openQR()); on("vc_snd",()=>edit("set",{snd:PL.set.snd?0:1})); on("vc_rep",()=>edit("set",{rep:PL.set.rep==="all"?"one":PL.set.rep==="one"?"off":"all"})); on("vc_shf",()=>edit("set",{shf:PL.set.shf?0:1})); on("vc_fit",()=>edit("set",{fit:PL.set.fit==="whole"?"fill":"whole"}));
  const v=$i("vc_vol"); let t=0; v.oninput=()=>{ v.nextElementSibling.textContent=v.value+"%"; clearTimeout(t); t=setTimeout(()=>edit("set",{vol:+v.value}),200); }; $i("vc_prem").onchange=e=>edit("set",{prem:e.target.checked?1:0});
  document.querySelectorAll("#vcard [data-vw]").forEach(b=>b.onclick=()=>setVert(+b.dataset.vw)); on("vc_own",()=>{ setMode(true,!own(bg())); renderAll(); }); paint(); }
function mount(box,slotsN){ const e=LS.mount(box,{get:()=>({items:PL.items,i:air?air.s.i:-1,st:air&&Date.now()-airAt<45000?air.s.st:""}),act:edit,slots:slotsN,say,name:()=>{ save(); }}); eds.push(e); return e; }
function paint(){ eds=eds.filter(e=>e.el.isConnected); eds.forEach(e=>e.draw()); if(!$i("vcard")) { hero(); return; } const s=PL.set, pr=(id,on)=>{ const e=$i(id); if(e) e.setAttribute("aria-pressed",!!on); };
  $i("vc_snd").innerHTML=ic(s.snd?I.vol:I.mute,19)+(s.snd?"Со звуком":"Без звука"); pr("vc_snd",s.snd); $i("vc_volw").hidden=!s.snd; const v=$i("vc_vol"); if(document.activeElement!==v){ v.value=s.vol; v.nextElementSibling.textContent=s.vol+"%"; }
  $i("vc_rep").innerHTML=ic(I.rep,19)+REP[s.rep]; pr("vc_rep",s.rep!=="off"); pr("vc_shf",s.shf); pr("vc_fit",s.fit==="whole"); $i("vc_prem").checked=!!s.prem; document.querySelectorAll("#vcard [data-vw]").forEach(b=>b.setAttribute("aria-pressed",(+b.dataset.vw)===vert)); hero(); paintNow(); }
function hero(){ const e=$i("vc_cnt"); if(e) e.textContent=PL.items.length&&!own(bg())?" · "+PL.items.length:""; }
// что играет прямо сейчас
function paintNow(){ eds.forEach(e=>e.draw()); const n=$i("vnow"); if(!n) return; const s=air&&Date.now()-airAt<45000?air.s:null; n.hidden=!s||!s.n; if(n.hidden){ n._k=""; return; } const live=air.from==="live", it=PL.items[s.i], k=[s.id,s.i,s.n,s.st,s.title,live,listen,s.snd].join("|");
  if(n._k!==k){ n._k=k; const th=s.id?V.thumb({k:"y",id:s.id}):""; n.innerHTML=`${th?`<img src="${th}" alt="">`:""}<div><b>${E(it&&V.nameOf(it,s.i)||s.title)}</b><span id="vn_t"></span></div><i class="sp"></i>${!live&&s.snd?`<button type="button" data-n="listen" aria-pressed="${listen}" title="Послушать в превью" aria-label="Послушать в превью">${ic(listen?I.vol:I.mute,21)}</button>`:""}<button type="button" data-n="prev" aria-label="Предыдущее видео">${ic(I.prev,22)}</button><button type="button" class="pp" data-n="toggle" aria-label="${s.st==="pause"?"Играть":"Пауза"}">${ic(s.st==="pause"?I.play:I.pause,23)}</button><button type="button" data-n="next" aria-label="Следующее видео">${ic(I.next,22)}</button><u></u>`;
    n.querySelectorAll("[data-n]").forEach(b=>b.onclick=()=>{ const c=b.dataset.n; if(c==="listen"){ listen=!listen; toPv({cmd:"listen",arg:listen}); paintNow(); } else ctl(c); }); }
  tick(); }
function tick(){ const e=$i("vn_t"); if(!e||!air) return; const s=air.s, t=s.t+(s.st==="play"?(Date.now()-air.at)/1000*(s.rate||1):0); e.textContent=(s.i+1)+" из "+s.n+" · "+(s.st==="load"?(s.wait>4?"загружается или идёт реклама":"загружается…"):s.st==="err"?s.err:clock(s.d?Math.min(s.d,t):t)+(s.d?" / "+clock(s.d):""))+(air.from==="live"?" · в эфире":" · в превью"); const u=$i("vnow").querySelector("u"); if(u) u.style.width=s.d?Math.min(100,t/s.d*100)+"%":"0"; }
setInterval(tick,500);
setTimeout(()=>{ if(window.SSPlus) SSPlus.rt.on(hear); },0);
document.addEventListener("ss-lic",()=>{ const c=$i("vcard"); if(c&&!!c.querySelector("[data-lock]")===okKey()){ c.outerHTML=card(); bind(); } window.SSPlus&&SSPlus.rt.open(); });

window.SSPlaylist={params,card,bind,mount,phone,snap,edit,setMode,setVert,css,get list(){ return PL; },get vert(){ return vert; },onAir(){ try{ const b=bg(); return isOn(b)&&okKey(); }catch(e){ return false; } },XY,
  // «С видео YouTube» над настройками игры
  turnOn(){ const b=bg(); if(!isOn(b)||own(b)||!$i("vcard")){ setMode(true); renderAll(); } const c=$i("vcard"); if(!c) return; c.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth",block:"center"}); if(!PL.items.length&&eds[0]) eds[0].focus(); }};
})();
