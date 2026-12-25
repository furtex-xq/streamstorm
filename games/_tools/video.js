/* StreamStorm: окно с видео в эфире и его плейлист (window.SSVideo).
   Файл общий: игра показывает видео (режим bg=youtube), лаунчер и пульт /remote/ берут отсюда разбор ссылок и работу со списком.
   Ссылка игры: yl=<список> ylv=громкость ylr=one|off ylf=whole yls=1 ylp=1, плюс прежние bgs=1 (звук), bgo=v (вертикальное окно), bgu (первое видео).
   Список yl: видео через точку. Видео YouTube = его ID, свой файл = "*" + base64url(ссылка). После "~": секунда старта и "v" для вертикального.
   Реклама. Её ставит сам YouTube, и только в плеер, который запустили нажатием. Поэтому каждое видео здесь запускает программа
   (cueVideoById и playVideo), нажать на плеер нельзя. Ничего поверх плеера не рисуем и рекламу не режем: это запрещено правилами YouTube.
   Команды: SSVideo.cmd("next"), см. function cmd. Состояние для пульта: SSVideo.state(), список: SSVideo.list(). */
(function(){
"use strict";
if(window.SSVideo) return;
const MAX=50, YT_ID=/^[\w-]{11}$/;

// ---------- ссылки ----------
const b64e=s=>btoa(unescape(encodeURIComponent(s))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const b64d=s=>decodeURIComponent(escape(atob(s.replace(/-/g,"+").replace(/_/g,"/"))));
function secs(s){ const m=/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i.exec(s||""); return m?(+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0):0; }
// свой ролик: прямая ссылка на MP4/WebM или файл из Dropbox (страницу просмотра меняем на сам файл)
function fileUrl(u){ u=String(u||"").trim(); if(!/^https:\/\/[^\s"'<>]+$/i.test(u)||u.length>1500) return "";
  if(/^https:\/\/(www\.)?dropbox\.com\//i.test(u)){ u=u.replace(/([?&])(?:dl|raw)=\d/g,"$1raw=1"); return /[?&]raw=1/.test(u)?u:u+(u.includes("?")?"&":"?")+"raw=1"; }
  return /\.(mp4|m4v|webm|mov|ogv)(?:[?#]|$)/i.test(u)?u:""; }
// одна ссылка → {k:"y",id,t,v,l?} видео YouTube | {k:"f",url} файл | {k:"l",l} плейлист YouTube целиком | null
function parse(u){ u=String(u==null?"":u).trim().replace(/^[<("'«]+|[>)"'»,;]+$/g,""); if(!u) return null;
  if(YT_ID.test(u)) return {k:"y",id:u,t:0,v:0};
  if(/(?:^|\/\/|\.)(?:youtu\.be|youtube\.com|youtube-nocookie\.com)\//i.test(u)){
    const l=(/[?&]list=((?:PL|UU|FL|OL|UL)[\w-]{8,})/.exec(u)||[])[1]||"", m=/(?:youtu\.be\/|\/shorts\/|\/embed\/|\/live\/|\/v\/|[?&]v=)([\w-]{11})(?![\w-])/i.exec(u);
    if(m&&m[1]!=="videoseries"){ const x={k:"y",id:m[1],t:secs((/[?&#](?:t|start|time_continue)=([\dhms]+)/i.exec(u)||[])[1]),v:/\/shorts\//i.test(u)?1:0}; if(l) x.l=l; return x; }
    return l?{k:"l",l}:null; }
  const f=fileUrl(u); return f?{k:"f",url:f,t:0,v:0}:null; }
// вставили сразу несколько ссылок (через пробел, запятую или с новой строки)
function parseAll(text){ const w=String(text||"").split(/\s+/).filter(Boolean); if(w.length===1&&!w[0].includes(",")){ const x=parse(w[0]); return x?[x]:[]; }
  return w.flatMap(t=>{ const x=/[/.]/.test(t)?parse(t):null; return x?[x]:t.split(",").filter(p=>/[/.]/.test(p)).map(parse).filter(Boolean); }); }
const keyOf=x=>x.k==="f"?x.url:x.id;
const urlOf=x=>x.k==="f"?x.url:"https://"+(x.v?"www.youtube.com/shorts/"+x.id:"youtu.be/"+x.id)+(x.t?"?t="+x.t:"");
const thumb=x=>x&&x.k==="y"?"https://i.ytimg.com/vi/"+x.id+"/mqdefault.jpg":"";
function nameOf(x,i){ const en=/^en/.test(document.documentElement.lang), own=en?"Own file":"Свой ролик"; if(x.n) return x.n; if(x.k==="f"){ try{ return decodeURIComponent(new URL(x.url).pathname.split("/").pop()).replace(/\.\w+$/,"").replace(/[_+]+/g," ").slice(0,80)||own; }catch(e){ return own; } } return (en?"Video ":"Видео ")+(i==null?x.id:i+1); }
function fixItem(x){ if(!x||typeof x!=="object") return null; const t=Math.max(0,Math.min(864e2,Math.round(+x.t||0))), v=x.v?1:0, o=x.k==="f"?{k:"f",url:fileUrl(x.url),t,v}:{k:"y",id:String(x.id||""),t,v};
  if(o.k==="f"?!o.url:!YT_ID.test(o.id)) return null; const n=String(x.n||"").replace(/[\u0000-\u001f]/g," ").trim().slice(0,90); if(n) o.n=n; if(x.bad) o.bad=String(x.bad).slice(0,60); return o; }
function encode(items){ return (items||[]).slice(0,MAX).map(x=>{ const o=(x.t?Math.round(x.t):"")+(x.v?"v":""); return (x.k==="f"?"*"+b64e(x.url):x.id)+(o?"~"+o:""); }).join("."); }
function decode(s){ return String(s||"").split(".").map(p=>{ const [a,o=""]=p.split("~"), t=parseInt(o,10)||0, v=/v/.test(o); if(a[0]!=="*") return fixItem({k:"y",id:a,t,v}); try{ return fixItem({k:"f",url:b64d(a.slice(1)),t,v}); }catch(e){ return null; } }).filter(Boolean).slice(0,MAX); }

// ---------- настройки проигрывателя ----------
const SET={snd:0,vol:70,rep:"all",shf:0,fit:"fill",prem:0};   // звук, громкость, повтор all|one|off, вперемешку, кадр fill (во всё окно) | whole (целиком), YouTube Premium
function fixSet(s,base){ const o=Object.assign({},SET,base), b=k=>{ if(k in s) o[k]=s[k]&&s[k]!=="0"?1:0; }; s=s||{}; b("snd"); b("shf"); b("prem");
  if("vol" in s&&isFinite(+s.vol)) o.vol=Math.max(0,Math.min(100,Math.round(+s.vol))); if(/^(all|one|off)$/.test(s.rep)) o.rep=s.rep; if(/^(fill|whole)$/.test(s.fit)) o.fit=s.fit; return o; }
const params=(items,set)=>{ const s=fixSet(set||{}), p=[]; if(items.length) p.push(["yl",encode(items)]); if(s.snd) p.push(["bgs",1]); if(s.vol!==SET.vol) p.push(["ylv",s.vol]); if(s.rep!==SET.rep) p.push(["ylr",s.rep]); if(s.shf) p.push(["yls",1]); if(s.fit!==SET.fit) p.push(["ylf",s.fit]); if(s.prem) p.push(["ylp",1]); return p; };

// ---------- список: одни и те же правки в игре, в лаунчере и на телефоне ----------
function core(){
  const L={items:[],set:fixSet({}),rev:1,i:0,at:0,   // at = когда список правили в последний раз: лаунчер и игра так узнают, у кого он новее
    load(items,set,at){ L.items=(items||[]).map(fixItem).filter(Boolean).slice(0,MAX); if(set) L.set=fixSet(set,L.set); if(L.i>=L.items.length) L.i=0; L.at=+at||0; L.rev++; return L; },
    // ответ: null = команда не для списка; {n:сколько добавлено, go:номер, который надо включить, gone:текущее видео убрали}
    op(c,a){ const it=L.items, cur=it[L.i], r=L.edit(c,a,it,cur); if(r&&!r.why) L.at=c==="load"&&a&&+a.at||Date.now(); return r; },
    edit(c,a,it,cur){
      if(c==="add"){ const s=typeof a==="string"?{text:a}:a||{}, src=Array.isArray(s.items)?s.items.map(fixItem):parseAll(s.text).filter(x=>x.k!=="l").map(fixItem), l=src.filter(Boolean);
        if(!l.length) return {n:0,why:"bad"}; if(it.length>=MAX) return {n:0,why:"full"}; l.length=Math.min(l.length,MAX-it.length);
        const first=!it.length, at=!first&&(s.at==="next"||s.at==="now")?L.i+1:it.length; it.splice(at,0,...l); L.rev++; return {n:l.length,at,go:first||s.at==="now"?at:-1}; }
      if(c==="del"){ const n=Math.round(+a); if(!it[n]) return {}; it.splice(n,1); if(n<L.i) L.i--; if(L.i>=it.length) L.i=0; L.rev++; return {gone:cur&&!it.includes(cur)}; }
      if(c==="move"){ const f=Math.round(+(a&&a[0])), t=Math.max(0,Math.min(it.length-1,Math.round(+(a&&a[1])))); if(!it[f]||!(t>=0)||f===t) return {}; it.splice(t,0,it.splice(f,1)[0]); L.i=Math.max(0,it.indexOf(cur)); L.rev++; return {}; }
      if(c==="items"){ const l=(Array.isArray(a)?a:[]).map(fixItem).filter(Boolean).slice(0,MAX), was=cur&&keyOf(cur), n=l.findIndex(x=>keyOf(x)===was); l.forEach(x=>{ const o=it.find(y=>keyOf(y)===keyOf(x)); if(o){ if(!x.n&&o.n) x.n=o.n; if(o.bad) x.bad=o.bad; } });
        L.items=l; L.i=n>=0?n:Math.max(0,Math.min(L.i,l.length-1)); L.rev++; return {gone:n<0}; }
      if(c==="put"){ const n=Math.round(+(a&&a[0])), x=typeof (a&&a[1])==="string"?parse(a[1]):fixItem(a&&a[1]), y=x&&fixItem(x); if(!it[n]||!y) return {why:"bad"}; it[n]=y; L.rev++; return {gone:n===L.i}; }
      if(c==="load"){ const r=L.edit("items",a&&a.items,it,cur); if(a&&a.set) L.set=fixSet(a.set,L.set); r.set=1; return r; }
      if(c==="clear"){ L.items=[]; L.i=0; L.rev++; return {gone:true}; }
      if(c==="set"){ L.set=fixSet(a||{},L.set); return {set:1}; }
      return null; } };
  return L; }

// названия роликов: YouTube отдаёт их по ссылке без ключа; не ответил — название придёт из самого плеера, когда видео включится
const meta={}, metaQ={};
function info(id,fresh){ if(meta[id]&&!fresh) return Promise.resolve(meta[id]); if(metaQ[id]) return metaQ[id];
  if(!fresh) try{ const c=JSON.parse(localStorage.getItem("ml:ytmeta")||"{}")[id]; if(c) return Promise.resolve(meta[id]=c); }catch(e){}
  return metaQ[id]=fetch("https://www.youtube.com/oembed?format=json&url="+encodeURIComponent("https://www.youtube.com/watch?v="+id)).then(r=>r.ok?r.json():Promise.reject(r.status))
    .then(d=>learn(id,{n:String(d.title||"").slice(0,90),a:String(d.author_name||"").slice(0,60)}))
    .catch(e=>e===401||e===403?meta[id]={bad:"Автор запретил показ на других сайтах"}:e===400||e===404?meta[id]={bad:"Такого видео нет"}:null).finally(()=>{ delete metaQ[id]; }); }
function learn(id,m){ if(!id||!m||!m.n) return null; meta[id]=m; try{ const all=JSON.parse(localStorage.getItem("ml:ytmeta")||"{}"); delete all[id]; all[id]=m; const ks=Object.keys(all); ks.slice(0,Math.max(0,ks.length-200)).forEach(k=>delete all[k]); localStorage.setItem("ml:ytmeta",JSON.stringify(all)); }catch(e){} return m; }

// программа YouTube (IFrame API)
let api=null;
function ytApi(){ return api||(api=new Promise((res,rej)=>{ if(window.YT&&YT.Player) return res(); const prev=window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady=()=>{ try{ prev&&prev(); }catch(e){} res(); };
  const s=document.createElement("script"); s.src="https://www.youtube.com/iframe_api"; s.onerror=()=>rej(new Error("api")); document.head.appendChild(s); setTimeout(()=>rej(new Error("late")),10000); })); }
// ссылка на плейлист YouTube → отдельные видео. Пока список читается, плеер виден: скрытых плееров правила YouTube не разрешают
function fromList(l,el){ return ytApi().then(()=>new Promise((res,rej)=>{ const d=document.createElement("div"); el.appendChild(d); let p=null, n=0, iv=0; const end=(f,v)=>{ clearInterval(iv); try{ p.destroy(); }catch(e){} f(v); };
  p=new YT.Player(d,{host:"https://www.youtube-nocookie.com",width:"100%",height:"100%",playerVars:{listType:"playlist",list:l,controls:0,disablekb:1,fs:0,playsinline:1,rel:0,origin:location.origin},events:{onError:()=>{ if(n>6) end(rej,new Error("list")); }}});
  iv=setInterval(()=>{ n++; let a=null; try{ a=p.getPlaylist&&p.getPlaylist(); }catch(e){} if(a&&a.length) return end(res,a.filter(id=>YT_ID.test(id)).slice(0,MAX).map(id=>({k:"y",id}))); if(n===10) try{ p.cuePlaylist({listType:"playlist",list:l}); }catch(e){} if(n>40) end(rej,new Error("list")); },300); })); }

const V=window.SSVideo={MAX,parse,parseAll,encode,decode,params,fixItem,fixSet,keyOf,urlOf,thumb,nameOf,core,info,learn,fromList,SET};

// ==================== проигрыватель в игре ====================
if(!/\/games\//.test(location.pathname)||/\/games\/_/.test(location.pathname)) return;
const Q=new URLSearchParams(location.search), W=1080, H=1920;
const DEMO=(Q.get("src")||"demo").toLowerCase()==="demo", PV=DEMO&&window.parent!==window;   // PV: превью внутри лаунчера, звук там только по кнопке
const VERT=/[?&]bgo=v/.test(location.search)||(()=>{ try{ return /\/shorts\//i.test(decodeURIComponent(location.search)); }catch(e){ return false; } })();   // так же решает разметка сцены
const LS="ss_vid_v1"+(Q.get("slot")?":"+Q.get("slot"):"");
const L=core(), ERR={2:"Ошибка в ссылке",5:"Видео не открылось в плеере",100:"Видео удалено или закрыто",101:"Автор запретил показ на других сайтах",150:"Автор запретил показ на других сайтах",153:"YouTube не видит адрес сайта"};
let on=false, box=null, yp=null, ypHost="", vid=null, plain=null, tok=0;   // yp = плеер YouTube, vid = свой файл, plain = простой плеер, если программа YouTube не загрузилась
let gone=false, st="off", pause=false, blocked=false, listen=false, used=false, over=false, armed=false, kicked=false, rate=1, err="", started=0, lastT=0, lastMove=0, seen=0, hist=[], left=[], sent="";
const hash=s=>{ let h=5381; for(const c of s) h=(h*33^c.charCodeAt(0))>>>0; return h.toString(36); };
const sig=hash(["yl","bgu","bgs","ylv","ylr","yls","ylf","ylp"].map(k=>Q.get(k)||"").join("|"));
const cur=()=>L.items[L.i], sound=()=>!!L.set.snd&&!blocked&&(!PV||listen), ok=x=>x&&!x.bad;

(function first(){ L.load(decode(Q.get("yl")),{snd:Q.get("bgs"),vol:Q.has("ylv")?Q.get("ylv"):SET.vol,rep:Q.get("ylr"),shf:Q.get("yls"),fit:Q.get("ylf"),prem:Q.get("ylp")});
  if(!L.items.length){ const x=parse(Q.get("bgu")); if(x&&x.k!=="l") L.load([x]); }
  // та же ссылка в OBS: список, который правили в эфире, и место в ролике сохраняются после перезапуска и смены игры
  try{ const s=JSON.parse(localStorage.getItem(LS)||"null"); if(s&&s.sig===sig){ L.load(s.items,s.set,s.lat); L.items.forEach(x=>delete x.bad); L.i=Math.max(0,Math.min(L.items.length-1,+s.i||0)); if(Date.now()-s.at<15*6e4){ seen=Math.max(0,+s.t||0); pause=!!s.p; } } }catch(e){} })();
function save(){ if(gone) return; try{ localStorage.setItem(LS,JSON.stringify({sig,items:L.items,set:L.set,lat:L.at,i:L.i,t:Math.floor(time()),p:pause?1:0,at:Date.now()})); }catch(e){} }

// ---------- окно ----------
function css(){ if(document.getElementById("ss-yt-css")) return; const s=document.createElement("style"); s.id="ss-yt-css";
  s.textContent=`#ss-yt{position:fixed;z-index:2147480500;pointer-events:none;overflow:hidden;background:#0d0626;box-shadow:0 0 0 3px rgba(167,139,250,.85),0 0 28px rgba(139,92,246,.55),0 10px 30px rgba(0,0,0,.6);font-family:Unbounded,Manrope,system-ui,sans-serif;color:#fff}
#ss-yt .vb{position:absolute;inset:-8%;background:#160a33 center/cover;filter:blur(.55em) saturate(1.25) brightness(.62)}
#ss-yt .vp,#ss-yt .vp>*{position:absolute;border:0;pointer-events:none}#ss-yt .vp>*{inset:0;width:100%;height:100%}#ss-yt video{object-fit:contain}
#ss-yt .vc{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:.5em;padding:6%;background:radial-gradient(80% 90% at 50% 40%,rgba(124,58,237,.5),rgba(10,7,24,.72))}
#ss-yt[data-card] .vc{display:flex}#ss-yt[data-card] .vp{visibility:hidden}
#ss-yt .eq{display:flex;align-items:flex-end;gap:.16em;height:1.7em}#ss-yt .eq i{width:.26em;height:100%;border-radius:.2em;background:linear-gradient(#22d3ee,#a855f7 55%,#ff2bd6);transform-origin:50% 100%;animation:ssvEq 1.1s ease-in-out infinite alternate}
#ss-yt .eq i:nth-child(2){animation-duration:.8s}#ss-yt .eq i:nth-child(3){animation-duration:1.35s}#ss-yt .eq i:nth-child(4){animation-duration:.95s}#ss-yt .eq i:nth-child(5){animation-duration:1.2s}
#ss-yt .vc b{font-weight:800;line-height:1.15;text-shadow:0 .08em .5em rgba(0,0,0,.6)}#ss-yt .vc span{font:600 .52em/1.3 Manrope,system-ui,sans-serif;color:#e0d4ff;max-width:88%;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
@keyframes ssvEq{from{transform:scaleY(.18)}to{transform:scaleY(1)}}`; document.head.appendChild(s); }
function open(){ if(box) return; css(); box=document.createElement("div"); box.id="ss-yt"; box.innerHTML=`<div class="vb"></div><div class="vp"></div><div class="vc"><div class="eq"><i></i><i></i><i></i><i></i><i></i></div><b></b><span></span></div>`; document.body.appendChild(box); }
function close(){ tok++; kill(); if(box){ box.remove(); box=null; } st="off"; sent=""; }
function kill(){ if(yp){ try{ yp.destroy(); }catch(e){} yp=null; } if(vid){ try{ vid.pause(); vid.removeAttribute("src"); vid.load(); }catch(e){} vid=null; } plain=null; const p=box&&box.querySelector(".vp"); if(p) p.textContent=""; }
function card(title,sub){ if(!box) return; if(!title){ box.removeAttribute("data-card"); return; } box.dataset.card="1"; box.querySelector(".vc b").textContent=title; box.querySelector(".vc span").textContent=sub||""; }
// место в кадре 1080×1920: горизонтальное окно сверху (по шаблону SS_YTR) или вертикальное справа от игры
function place(){ if(!box) return; const el=document.getElementById("stagebg")||document.getElementById("game"); if(!el) return; const r=el.getBoundingClientRect(); if(!r.width) return;
  const k=r.width/W, R=VERT?{x:830,y:300,w:232,h:540}:window.SS_YTR||{x:20,y:96,w:1040,h:432}, s=box.style, px=v=>v*k+"px";
  s.left=r.left+R.x*k+"px"; s.top=r.top+R.y*k+"px"; s.width=px(R.w); s.height=px(R.h); s.borderRadius=px(24); s.fontSize=px(VERT?26:44);
  const x=cur(), ar=vid&&vid.videoWidth?vid.videoWidth/vid.videoHeight:x&&x.v?9/16:16/9, whole=L.set.fit==="whole"||(ar<1&&!VERT);   // вертикальный ролик в широком окне всегда целиком, по бокам размытая картинка
  const f=(whole?Math.min:Math.max)(R.w/ar,R.h), w=f*ar, p=box.querySelector(".vp").style, o=whole?0:1; p.width=w*k+o*2+"px"; p.height=f*k+o*2+"px"; p.left=(R.w-w)/2*k-o+"px"; p.top=(R.h-f)/2*k-o+"px"; }

// ---------- программа YouTube ----------
/* Почему без рекламы. Плеер, запущенный командой playVideo(), сам пишет в запросе к YouTube autoplay+splay («запущен программой»), и YouTube не присылает план рекламы.
   Проверено 2026-12-25 на 12 роликах крупных каналов: после нажатия YouTube планирует 7–20 вставок, после playVideo() ни одной (41 запуск в игре).
   А вот loadVideoById() такой пометки не ставит, и реклама возвращается; autoplay=1 в ссылке срабатывает не всегда. Поэтому здесь только cueVideoById() и playVideo(). */
const host=()=>L.set.prem?"https://www.youtube.com":"https://www.youtube-nocookie.com";
const holder=()=>{ const d=document.createElement("div"); box.querySelector(".vp").appendChild(d); return d; };
function playYt(x,t){ const my=tok; if(yp&&yp.cueVideoById&&ypHost===host()){ try{ if(sound()){ yp.unMute(); yp.setVolume(L.set.vol); } else yp.mute(); yp.cueVideoById({videoId:x.id,startSeconds:t||0}); nudge(); return; }catch(e){} }
  kill(); const pv={autoplay:0,mute:sound()?0:1,controls:0,disablekb:1,fs:0,iv_load_policy:3,playsinline:1,rel:0,origin:location.origin}; if(t) pv.start=Math.floor(t);
  ytApi().then(()=>{ if(my!==tok||!box) return; ypHost=host(); let p=null; const mine=f=>e=>{ if(yp===p) f(e); };
    p=yp=new YT.Player(holder(),{host:ypHost,width:"100%",height:"100%",videoId:x.id,playerVars:pv,events:{
      onReady:mine(()=>{ try{ if(sound()){ p.unMute(); p.setVolume(L.set.vol); } else p.mute(); const c=cur(); if(c&&c.k==="y"&&c.id!==x.id){ p.cueVideoById({videoId:c.id,startSeconds:c.t||0}); nudge(); } else if(!pause) p.playVideo(); }catch(e){} }),
      onStateChange:mine(e=>ytState(e.data)), onError:mine(e=>fail(+e.data||0)), onAutoplayBlocked:mine(()=>muted())}}); })
  .catch(()=>{ if(my!==tok||!box) return; api=null; ypHost=""; const f=document.createElement("iframe"), rest=L.items.filter(y=>y.k==="y"&&ok(y)).map(y=>y.id), i=Math.max(0,rest.indexOf(x.id));   // запасной плеер: список по кругу без управления
    f.src=host()+"/embed/"+x.id+"?autoplay=1&mute="+(sound()?0:1)+"&controls=0&loop=1&playlist="+rest.slice(i).concat(rest.slice(0,i)).join(",")+"&playsinline=1&rel=0&iv_load_policy=3&disablekb=1&fs=0"+(t?"&start="+Math.floor(t):"");
    f.allow="autoplay; encrypted-media; picture-in-picture"; f.referrerPolicy="strict-origin-when-cross-origin"; f.title="Видео"; f.tabIndex=-1; box.querySelector(".vp").appendChild(f); plain=f; st="play"; card(""); push(); }); }
// ролик поставлен (состояние 5), дальше его запускает ytState; если YouTube промолчал, запускаем сами
function nudge(){ const my=tok; setTimeout(()=>{ if(my===tok&&yp&&!pause&&/^(5|-1)$/.test(ytS())) try{ yp.playVideo(); }catch(e){} },1500); }
function ytState(s){ if(!cur()||cur().k!=="y") return;
  if(s===1){ st="play"; lastMove=Date.now(); err=""; if(pause){ yp.pauseVideo(); return; } card(""); try{ if(rate!==1) yp.setPlaybackRate(rate); const d=yp.getVideoData(), x=cur(); if(d&&d.title&&(!d.video_id||d.video_id===x.id)&&x.n!==d.title){ x.n=String(d.title).slice(0,90); L.rev++; learn(x.id,{n:x.n,a:String(d.author||"")}); } }catch(e){} }
  else if(s===2){ if(!pause){ st="load"; const my=tok; setTimeout(()=>{ if(my===tok&&yp&&!pause&&ytS()===2){ if(sound()&&Date.now()-started<8000) muted(); else yp.playVideo(); } },900); } else st="pause"; }   // пауза не наша: браузер не дал звук или YouTube спросил «Вы ещё смотрите?»
  else if(s===3) st="load"; else if(s===5){ if(!pause) yp.playVideo(); } else if(s===0) after(); else st="load"; push(); }
const ytS=()=>{ try{ return yp.getPlayerState(); }catch(e){ return null; } };

// ---------- свой файл ----------
function playFile(x,t){ const my=tok; if(!vid){ kill(); vid=document.createElement("video"); vid.playsInline=true; vid.preload="auto"; vid.disableRemotePlayback=true; box.querySelector(".vp").appendChild(vid);
    vid.onplaying=()=>{ st="play"; lastMove=Date.now(); err=""; card(""); place(); push(); }; vid.onwaiting=()=>{ if(!pause){ st="load"; push(); } }; vid.onended=()=>after(); vid.onloadedmetadata=place; vid.onerror=()=>{ if(vid&&vid.getAttribute("src")) fail(5); }; }
  vid.muted=!sound(); vid.volume=L.set.vol/100; vid.src=x.url+(t?"#t="+Math.floor(t):""); vid.playbackRate=rate; if(!pause) vid.play().catch(e=>{ if(my===tok&&e&&e.name==="NotAllowedError") muted(); }); }

// ---------- ход списка ----------
// браузер без нажатия не даёт включить звук: видео идёт дальше без звука, звук вернётся после первого нажатия на страницу игры
function muted(){ if(sound()) blocked=true; try{ if(yp){ yp.mute(); yp.playVideo(); } else if(vid){ vid.muted=true; vid.play().catch(()=>{}); } }catch(e){} push(); }
function applySound(){ try{ if(yp&&yp.unMute){ if(sound()){ yp.unMute(); yp.setVolume(L.set.vol); } else yp.mute(); } else if(vid){ vid.muted=!sound(); vid.volume=L.set.vol/100; } }catch(e){} }
["pointerdown","keydown"].forEach(n=>addEventListener(n,()=>{ if(blocked){ blocked=false; applySound(); push(); } },true));
function play(i,t,keep){ if(i!=null&&L.items[i]){ if(!keep&&i!==L.i) hist.push(cur()); if(hist.length>60) hist.shift(); L.i=i; } const x=cur(); tok++; err=""; lastT=0; armed=kicked=over=false; started=lastMove=Date.now(); left=left.filter(n=>n!==x);
  if(!on||!box) return; box.querySelector(".vb").style.backgroundImage=x&&thumb(x)?`url(${thumb(x)})`:"";
  if(!x){ kill(); st="empty"; card("Скоро видео","Добавьте ролики в лаунчере или с телефона"); push(); return; }
  if(!ok(x)){ const n=follow(1); if(n>=0&&n!==L.i){ play(n,0,true); return; } kill(); st="err"; err=x.bad; card("Видео не открылось",x.bad); push(); return; }
  st=pause?"pause":"load"; if(pause) card("Видео на паузе",x.n||"Скоро продолжим"); else card(""); place();
  if(x.k==="f"){ if(yp||plain) kill(); playFile(x,t==null?x.t:t); } else { if(vid) kill(); playYt(x,t==null?x.t:t); } save(); push(); }
// какое видео следующее: d=1 дальше, d=-1 назад; ролики, которые YouTube не дал открыть, пропускаем. -1 = список кончился
function follow(d,auto){ const it=L.items, n=it.length; if(!n) return -1;
  if(d<0){ while(hist.length){ const h=it.indexOf(hist.pop()); if(h>=0&&h!==L.i&&ok(it[h])) return h; } for(let k=1;k<=n;k++){ const j=(L.i-k+n*2)%n; if(ok(it[j])) return j; } return -1; }
  if(L.set.shf&&n>2){ left=left.filter(x=>it.includes(x)&&ok(x)&&x!==cur()); if(!left.length){ if(auto&&L.set.rep==="off") return -1; left=it.filter(x=>ok(x)&&x!==cur()); } return left.length?it.indexOf(left[Math.floor(Math.random()*left.length)]):ok(cur())?L.i:-1; }
  for(let k=1;k<=n;k++){ const j=L.i+k; if(j>=n&&auto&&L.set.rep==="off") return -1; if(ok(it[j%n])) return j%n; } return -1; }
function after(){ if(L.set.rep==="one"&&ok(cur())) return again(); const n=follow(1,true); if(n===L.i) return again(); if(n<0){ pause=over=true; st="pause"; hold(); card("Видео закончились","Спасибо, что смотрите"); push(); return; } play(n); }
function again(){ const x=cur(); armed=false; started=lastMove=Date.now(); try{ if(yp){ yp.seekTo(x.t||0,true); yp.playVideo(); } else if(vid){ vid.currentTime=x.t||0; vid.play().catch(()=>{}); } }catch(e){} }
function fail(code){ const x=cur(); if(!x) return; const why=t=>{ x.bad=t; L.rev++; if(cur()===x){ err=t; if(st==="err") card("Видео не открылось",t); } push(); };
  why(ERR[code]||"Видео не открылось"); if(x.k==="y"&&(code===101||code===150)) info(x.id,true).then(m=>{ if(!x.bad) return; const t=m&&m.bad||(m?"Закрыто для этой страны или по возрасту":""); if(t&&t!==x.bad) why(t); });   // на всё закрытое YouTube отвечает одним кодом 150, причину уточняем по ссылке
  const my=++tok; setTimeout(()=>{ if(my!==tok||!on) return; const n=follow(1); if(n>=0) play(n,null,true); else { kill(); st="err"; card("Видео не открылось",err); push(); } },700); }
function hold(){ try{ if(yp&&yp.pauseVideo) yp.pauseVideo(); if(vid) vid.pause(); if(plain) plain.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":[]}',"*"); }catch(e){} }
function setPause(p){ p=!!p; if(p===pause) return; pause=p; const x=cur(); if(p){ st="pause"; hold(); card("Видео на паузе",x&&x.n||"Скоро продолжим"); }
  else if(over){ play(0); return; } else if(!x||!ok(x)||(!yp&&!vid&&!plain)){ play(null); return; } else { st="load"; started=lastMove=Date.now(); card(""); try{ if(yp) yp.playVideo(); if(vid) vid.play().catch(()=>muted()); if(plain) plain.contentWindow.postMessage('{"event":"command","func":"playVideo","args":[]}',"*"); }catch(e){} } save(); push(); }
function time(){ try{ if(yp&&yp.getCurrentTime) return yp.getCurrentTime()||0; if(vid) return vid.currentTime||0; }catch(e){} return 0; }
function dur(){ try{ if(yp&&yp.getDuration) return yp.getDuration()||0; if(vid) return isFinite(vid.duration)?vid.duration:0; }catch(e){} return 0; }
function isLive(){ try{ const d=yp&&yp.getVideoData&&yp.getVideoData(); return !!(d&&d.isLive); }catch(e){ return false; } }
function seek(t){ const d=dur(); t=Math.max(0,d?Math.min(d-1.5,+t||0):+t||0); try{ if(yp&&yp.seekTo) yp.seekTo(t,true); else if(vid) vid.currentTime=t; }catch(e){} lastT=t; lastMove=Date.now(); push(); }
// раз в четверть секунды: дальше чуть раньше конца, чтобы YouTube не успел показать сетку «Ещё видео»; зависший ролик перезапускаем
setInterval(()=>{ if(!on||!box||plain||gone) return; const x=cur(), now=Date.now(); if(!x||pause||st==="err"||st==="empty") return; const t=time(), d=dur(); if(Math.abs(t-lastT)>.05){ lastT=t; lastMove=now; }
  if(st==="play"&&d>4&&now-started>500&&d-t>1.5*rate) armed=true;   // время уже от нового ролика, а не от прошлого
  if(armed&&st==="play"&&!isLive()&&d-t<=.85*rate&&d-t>0){ after(); return; }
  const idle=now-lastMove; if(yp&&st!=="play"&&idle>14000&&!kicked){ kicked=true; try{ yp.playVideo(); }catch(e){} }
  if(idle>(t>0?25000:60000)){ lastMove=now; if(L.items.filter(ok).length>1) after(); else play(null,t); } },250);
setInterval(()=>{ if(on&&box&&!plain&&st==="play"){ seen=time(); save(); } },5000);
addEventListener("pagehide",()=>{ if(on) save(); });

// ---------- команды и состояние ----------
let revSent=0, tellT=0; const hear=[];
function push(){ const s=[st,L.i,L.rev,err,blocked,pause].join("|"); if(s===sent) return; sent=s; clearTimeout(tellT); tellT=setTimeout(()=>{ const lr=L.rev!==revSent; revSent=L.rev; hear.forEach(f=>{ try{ f(lr); }catch(e){} }); },30); }
function cmd(c,a){ const r=L.op(c,a);
  if(r){ if(r.set){ const h=ypHost&&ypHost!==host(); applySound(); place(); if(h&&yp&&!r.gone){ const t=time(); kill(); play(null,t); } }
    if(c==="set"); else if(r.go>=0){ pause=false; play(r.go); } else if(r.gone) play(L.items.length?L.i:null); else if(!L.items.length) play(null); else if(st==="empty"||st==="err") play(null);
    place(); save(); sent=""; push(); return r.why?(r.why==="full"?"В плейлисте уже "+MAX+" видео":"Не понял ссылку"):""; }
  if(c==="play") setPause(false); else if(c==="pause") setPause(true); else if(c==="toggle") setPause(!pause);
  else if(c==="next"||c==="prev"){ const n=follow(c==="next"?1:-1); if(n>=0){ pause=false; if(n===L.i) again(); else play(n,null,c==="prev"); } }
  else if(c==="go"){ const n=Math.round(+a); if(!L.items[n]) return "Такого видео нет"; delete L.items[n].bad; pause=false; if(n===L.i&&st==="play") again(); else play(n); }
  else if(c==="seek") seek(+a); else if(c==="rel") seek(time()+(+a||0));
  else if(c==="vol"){ L.set.vol=Math.max(0,Math.min(100,Math.round(+a||0))); if(L.set.vol&&!L.set.snd) L.set.snd=1; L.at=Date.now(); applySound(); }
  else if(c==="snd"){ L.set.snd=a===undefined?(L.set.snd?0:1):a?1:0; L.at=Date.now(); applySound(); }
  else if(c==="rate"){ rate=Math.max(.25,Math.min(2,+a||1)); try{ if(yp) yp.setPlaybackRate(rate); if(vid) vid.playbackRate=rate; }catch(e){} }
  else if(c==="listen"){ listen=a===undefined?!listen:!!a; blocked=false; applySound(); }
  else return "Не знаю команду";
  save(); sent=""; push(); return ""; }
function state(){ const x=cur(); return {on:on?1:0,st,i:L.i,n:L.items.length,k:x?x.k:"",id:x&&x.k==="y"?x.id:"",title:x?nameOf(x,L.i):"",t:Math.round(time()*10)/10,d:Math.round(dur()),live:isLive()?1:0,rate,
  snd:L.set.snd,vol:L.set.vol,rep:L.set.rep,shf:L.set.shf,fit:L.set.fit,prem:L.set.prem,block:blocked?1:0,listen:listen?1:0,err,wait:st==="load"?Math.round((Date.now()-started)/1000):0,vert:VERT?1:0,rev:L.rev,at:L.at}; }
// страницу сейчас уберут (плейлист игр меняет игру): запоминаем место и отпускаем плеер, чтобы два ролика не звучали вместе
function leave(){ if(!on||!box||gone) return; save(); gone=true; tok++; kill(); card(""); }
// зовёт сцена игры раз в секунду: включить окно (режим «С видео» и ключ в порядке) или убрать
function sync(want,bg){ if(gone) return; if(window.SS_BLOCKED) want=false; if(!want||(!L.items.length&&!used)){ if(on){ on=false; close(); hear.forEach(f=>f(true)); } if(want&&bg&&bg.url&&!L.items.length){ const x=parse(bg.url); if(x&&x.k!=="l"){ L.load([x],{snd:bg.snd}); } } return; }
  used=true; if(!on){ on=true; open(); play(null,seen||null); hear.forEach(f=>f(true)); } place(); }
Object.assign(V,{sync,cmd,state,leave,list:()=>L.items.map(x=>Object.assign({},x)),onChange:f=>hear.push(f),vertical:VERT});
Object.defineProperty(V,"rev",{get:()=>L.rev}); Object.defineProperty(V,"active",{get:()=>on});
// правки из лаунчера в превью
addEventListener("message",e=>{ const d=e.data; if(!d||d.type!=="ss-video"||e.source!==window.parent) return; if(d.set&&JSON.stringify(fixSet(d.set,L.set))!==JSON.stringify(L.set)) cmd("set",d.set); if(Array.isArray(d.items)&&encode(d.items)!==encode(L.items)) cmd("items",d.items); if(+d.at) L.at=+d.at; if(Array.isArray(d.items)) d.items.forEach((x,i)=>{ if(x&&x.n&&L.items[i]&&!L.items[i].n) L.items[i].n=String(x.n).slice(0,90); }); if(d.cmd) cmd(String(d.cmd),d.arg); });
})();
