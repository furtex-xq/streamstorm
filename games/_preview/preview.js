/* StreamStorm: предпросмотр режима до запуска.
   Ролик одного раунда из пяти моментов (чат, три подарка, финал) и рядом правила: строка правил перематывает ролик к своему моменту.
   В лаунчере это лента всех режимов, на странице игры сайта только её режим. Данные: data.js, стили: preview.css.
   SSPreview.mount(el, {
     paths:[…], path,           режимы в ленте и какой открыть первым
     head, dock,                заголовок режима рядом с роликом; нижняя панель с кнопкой на телефоне
     live:path=>url,            адрес игры с ботами («Поиграть с ботами»)
     start:path=>{} | href:path=>url,   кнопка «Запустить»
     change:path=>{}, nick:()=>имя
   }) → {go(path), show(), hide(), path} */
(function(){
"use strict";
const D=window.SS_PREVIEW; if(!D) return;
const ROOT=new URL(".",document.currentScript.src).href, V="?v="+D.v, AVA=ROOT+"../_avatars/", UI=AVA+"ui/";
const T=D.t, STEPS=T.length-1;
const GIFT={rose:[5655,"Роза",1],donut:[5879,"Пончик",30],tophat:[6064,"Шляпа и усы",99],corgi:[6267,"Корги",299],galaxy:[5765,"Галактика",1000]};
const CALM=matchMedia("(prefers-reduced-motion: reduce)").matches, THRIFTY=!!(navigator.connection&&navigator.connection.saveData);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const plural=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>1&&n%10<5&&(n%100<12||n%100>14)?b:c;
const make=(tag,cls,html)=>{const e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e};
const icon=n=>`<img src="${UI+n}.webp" alt="" width="44" height="44" decoding="async">`;

/* пять моментов раунда: что показать в ролике и какое событие отправить в игру с ботами */
function stepsOf(g){
  const gift=(k,x,count)=>{const [id,name,coins]=GIFT[k]; return {i:k,t:name,p:coins+" "+plural(coins,"монета","монеты","монет"),x,ev:{type:"gift",gift:{id,name,coins,count}}}};
  return [
    g.like?{i:"heart",t:"Лайки",x:g.s[0],ev:{type:"like",likes:g.like}}:{i:"chat",t:"Чат",x:g.s[0],ev:{type:"comment",text:g.say}},
    gift("rose",g.s[1],5), gift("donut",g.s[2],1), gift(g.b||"galaxy",g.s[3],1),
    {i:"trophy",t:"Финал",x:g.s[4]}];
}

function mount(host,o){
  const paths=o.paths.filter(p=>D.games[p]), many=paths.length>1;
  let i=Math.max(0,paths.indexOf(o.path)), shown=false, seen=true, held=CALM||THRIFTY, live=null, at=-1, step=-1, raf=0, want=null, glow=0;
  const G=()=>D.games[paths[i]];

  host.classList.add("spv"); if(many) host.classList.add("spv-many"); if(o.dock) host.classList.add("spv-docked");
  host.innerHTML=`<div class="spv-amb" aria-hidden="true"><i></i><i></i></div>
    <div class="spv-col"><div class="spv-rail"${many?` role="group" aria-roledescription="лента" aria-label="Режимы"`:""}>${paths.map((p,n)=>`<div class="spv-card" data-n="${n}"${many?` role="group" aria-label="${esc(D.games[p].n)}, ${n+1} из ${paths.length}"`:""}><img class="spv-lq" src="${D.games[p].lq}" alt=""><img class="spv-po" data-src="${ROOT+p}.webp${V}" alt="" decoding="async"></div>`).join("")}</div></div>
    <div class="spv-info"></div>`;
  const rail=host.querySelector(".spv-rail"), cards=[...rail.children], info=host.querySelector(".spv-info"), amb=host.querySelectorAll(".spv-amb i");

  /* одно видео на всю ленту: переезжает в активную карточку вместе с полосками моментов и подписью */
  const v=make("video","spv-v"); v.muted=v.defaultMuted=true; v.loop=true; v.playsInline=true; v.preload="auto";
  ["muted","playsinline","loop","disableremoteplayback"].forEach(a=>v.setAttribute(a,"")); v.setAttribute("aria-hidden","true"); v.tabIndex=-1;
  const ov=make("div","spv-ov",`<div class="spv-seg" aria-hidden="true">${"<i><b></b></i>".repeat(STEPS)}</div>
    <button type="button" class="spv-tap l" aria-label="Предыдущий момент"></button><button type="button" class="spv-tap c" aria-label="Пауза"></button><button type="button" class="spv-tap r" aria-label="Следующий момент"></button>
    <span class="spv-play" aria-hidden="true"><svg viewBox="0 0 24 24" width="34" height="34"><path d="M7 4.6v14.8a1 1 0 0 0 1.5.86l12.3-7.4a1 1 0 0 0 0-1.72L8.5 3.74A1 1 0 0 0 7 4.6z" fill="currentColor"/></svg></span>
    <div class="spv-cap" aria-hidden="true"></div>`);
  const fills=ov.querySelectorAll(".spv-seg b"), cap=ov.querySelector(".spv-cap"), mid=ov.querySelector(".spv-tap.c");
  const dock=o.dock?make("div","spv-dock"):null; if(dock) host.appendChild(dock);
  let rows=[], line=null, stops=[];

  /* ---------- правила ---------- */
  function startBtn(text){return o.href?`<a class="spv-go" href="${esc(o.href(paths[i]))}">${text}</a>`:`<button type="button" class="spv-go" data-go>${text}</button>`}
  /* при смене режима правила рисуются заново: фокус с клавиатуры остаётся на той же кнопке */
  function focused(){
    const a=document.activeElement, box=info.contains(a)?info:dock&&dock.contains(a)?dock:null;
    return box&&{box,q:a.dataset.d?`[data-d="${a.dataset.d}"]`:a.dataset.s?`[data-s="${a.dataset.s}"]`:a.matches("[data-live]")?"[data-live]":".spv-go"};
  }
  function drawInfo(){
    const g=G(), st=stepsOf(g), f=focused();
    info.innerHTML=(o.head?`<div class="spv-h"><div class="spv-k"><span>${esc(g.g)}</span>${many?`<span class="spv-nav"><button type="button" data-d="-1" aria-label="Предыдущий режим"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><em>${i+1} из ${paths.length}</em><button type="button" data-d="1" aria-label="Следующий режим"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></span>`:""}</div><h2>${esc(g.n)}</h2><p class="spv-hook">${esc(g.h)}</p></div>`:"")
      +`<ul class="spv-f" aria-label="Коротко о режиме">${g.f.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>
      <div class="spv-r"><h3>Как идёт раунд</h3><p class="spv-tip"></p><div class="spv-s"><i class="spv-line" aria-hidden="true"><b></b></i>${st.map((s,n)=>`<button type="button" class="spv-row" data-s="${n}" style="--n:${n}"><span class="spv-ic">${icon(s.i)}</span><span class="spv-tx"><small>${s.t}${s.p?`<i>${s.p}</i>`:""}</small><b>${esc(s.x)}</b></span></button>`).join("")}</div></div>
      <div class="spv-act">${startBtn("🚀 Запустить этот режим")}${o.live?`<button type="button" class="spv-try" data-live></button>`:""}</div>${g.m?`<p class="spv-note">${esc(g.m)}</p>`:""}`;
    rows=[...info.querySelectorAll(".spv-row")]; line=info.querySelector(".spv-line"); step=-1;
    if(dock) dock.innerHTML=`<img src="${AVA+paths[i]}.webp" alt="" width="46" height="46" decoding="async"><span><b>${esc(g.n)}</b><small>${esc(g.g)}${many?` · ${i+1} из ${paths.length}`:""}</small></span>${startBtn("🚀 Запустить")}`;
    drawMode(); measure();
    const b=f&&f.box.querySelector(f.q); if(b) b.focus({preventScroll:true});
  }
  function drawMode(){
    host.classList.toggle("is-live",!!live);
    const tip=info.querySelector(".spv-tip"), b=info.querySelector("[data-live]");
    if(tip) tip.textContent=live?"Каждая строка сразу отправляет событие в игру":"Каждая строка перематывает ролик к своему моменту";
    if(b){b.textContent=live?"🎬 Вернуться к ролику":"🎮 Поиграть с ботами"; b.setAttribute("aria-pressed",String(!!live))}
    rows.forEach((r,n)=>{r.disabled=!!live&&n===STEPS-1; if(live) r.removeAttribute("aria-current")});
  }
  /* линия слева от правил заполняется вместе с роликом: нужны центры значков */
  function measure(){
    if(!line||!rows.length||!rows[0].offsetHeight){stops=[];return}
    stops=rows.map(r=>r.offsetTop+r.offsetHeight/2); line.style.top=stops[0]+"px"; line.style.height=stops[STEPS-1]-stops[0]+"px";
  }

  /* ---------- ролик ---------- */
  function paint(){
    const t=want!=null?T[want]:v.currentTime; let k=0; while(k<STEPS-1&&t>=T[k+1]-.02) k++;
    const f=clamp((t-T[k])/(T[k+1]-T[k]),0,1);
    fills.forEach((b,n)=>{b.style.transform=`scaleX(${n<k?1:n>k?0:f})`});
    if(stops.length&&line) line.firstElementChild.style.transform=`scaleY(${clamp((stops[k]-stops[0]+(k<STEPS-1?(stops[k+1]-stops[k])*f:0))/(stops[STEPS-1]-stops[0]||1),0,1)})`;
    if(k!==step){step=k; const s=stepsOf(G())[k];
      rows.forEach((r,n)=>{r.toggleAttribute("aria-current",false); if(n===k) r.setAttribute("aria-current","step"); r.classList.toggle("was",n<k)});
      cap.innerHTML=`${icon(s.i)}<span><small>${s.t}${s.p?" · "+s.p:""}</small><b>${esc(s.x)}</b></span>`; cap.classList.remove("pop"); void cap.offsetWidth; cap.classList.add("pop")}
  }
  function tick(){raf=0; if(!shown||live) return; paint(); if(!v.paused) raf=requestAnimationFrame(tick)}
  const run=()=>{if(!raf) raf=requestAnimationFrame(tick)};
  function sync(){
    const on=shown&&seen&&!held&&!live&&!document.hidden&&at===i;
    ov.classList.toggle("held",shown&&held&&!live); mid.setAttribute("aria-label",held?"Смотреть":"Пауза");
    if(!on){if(!v.paused) v.pause(); return}
    if(v.paused){const p=v.play(); if(p) p.then(run,e=>{if(e&&e.name!=="AbortError"){held=true; ov.classList.add("held"); mid.setAttribute("aria-label","Смотреть")}})}
    run();
  }
  function seek(k){
    if(live) return; want=k; held=false; step=-1;
    if(v.readyState>0){v.currentTime=T[k]+.02}
    paint(); sync();
  }
  v.addEventListener("loadedmetadata",()=>{if(want!=null) v.currentTime=T[want]+.02});
  v.addEventListener("seeked",()=>{want=null; run()});
  v.addEventListener("playing",()=>{v.classList.add("on"); ov.classList.remove("wait"); if(!v.seeking) want=null; run()});
  v.addEventListener("waiting",()=>ov.classList.add("wait"));
  v.addEventListener("error",()=>ov.classList.add("dead"));
  function attach(){ /* ролик ставится в карточку, когда лента остановилась */
    if(at===i) return sync();
    at=i; v.pause(); v.classList.remove("on"); ov.classList.remove("dead"); ov.classList.add("wait"); want=null; step=-1;
    cards[i].append(v,ov); v.src=ROOT+paths[i]+".mp4"+V; v.load(); paint(); sync();
  }

  /* ---------- игра с ботами ---------- */
  function liveOn(){
    if(live||!o.live) return;
    const f=make("iframe","spv-live"); f.title="Игра с ботами: "+G().n; f.allow="autoplay"; f.setAttribute("scrolling","no");
    f.onload=()=>setTimeout(()=>f.classList.add("on"),300); f.src=o.live(paths[i]); live=f;
    const pad=make("div","spv-pad",stepsOf(G()).slice(0,4).map((s,n)=>`<button type="button" data-s="${n}">${icon(s.i)}<small>${s.t}</small></button>`).join("")), x=make("button","spv-back","🎬 К ролику"); x.type="button"; x.onclick=liveOff;
    cards[i].append(make("span","spv-load"),f,pad,x); drawMode(); sync();
  }
  function liveOff(){
    if(!live) return; const c=live.parentNode, inside=c.contains(document.activeElement); c.querySelectorAll(".spv-live,.spv-pad,.spv-back,.spv-load").forEach(e=>e.remove()); live=null; step=-1; drawMode(); paint(); sync();
    if(inside) info.querySelector("[data-live]").focus({preventScroll:true});
  }
  function send(n,from){
    const s=stepsOf(G())[n]; if(!live||!s||!s.ev) return; const name=(o.nick&&o.nick())||"Ты";
    try{live.contentWindow.postMessage({source:"magma-launcher",event:Object.assign({user:{id:name,name}},s.ev)},"*")}catch(e){}
    if(CALM||!from.animate) return;
    const a=from.querySelector("img").getBoundingClientRect(), b=live.getBoundingClientRect(), e=make("img","spv-fly"); e.src=UI+s.i+".webp"; e.alt="";
    e.style.cssText=`left:${a.left}px;top:${a.top}px;width:${a.width}px`; document.body.appendChild(e);
    e.animate([{transform:"none",opacity:1},{transform:`translate(${b.left+b.width/2-a.left-a.width/2}px,${b.top+b.height*.3-a.top}px) scale(1.7) rotate(-14deg)`,opacity:1,offset:.75},{transform:`translate(${b.left+b.width/2-a.left-a.width/2}px,${b.top+b.height*.3-a.top}px) scale(2.3)`,opacity:0}],{duration:620,easing:"cubic-bezier(.22,1,.36,1)"}).onfinish=()=>e.remove();
  }

  /* ---------- лента ---------- */
  const xOf=n=>cards[n].offsetLeft-(rail.clientWidth-cards[n].offsetWidth)/2;
  function posters(){for(let n=i-2;n<=i+2;n++){const p=cards[n]&&cards[n].querySelector("[data-src]"); if(p){p.onload=()=>p.classList.add("on"); p.src=p.dataset.src; p.removeAttribute("data-src")}}}
  function select(n,quiet){
    if(n===i&&at>=0) return; if(live) liveOff();
    i=n; cards.forEach((c,m)=>c.toggleAttribute("data-on",m===i)); posters(); drawInfo();
    glow^=1; amb[glow].style.backgroundImage=`url(${G().lq})`; amb[glow].classList.add("on"); amb[glow^1].classList.remove("on");
    info.classList.remove("in"); void info.offsetWidth; info.classList.add("in");
    if(!quiet&&o.change) o.change(paths[i]);
  }
  function go(n,quiet){
    n=clamp(n,0,paths.length-1); const near=Math.abs(n-i)===1&&shown&&!CALM; select(n,quiet);
    if(!many||!rail.clientWidth) return shown&&attach();
    if(near){rail.scrollTo({left:xOf(n),behavior:"smooth"}); settle()} else {rail.scrollTo({left:xOf(n),behavior:"instant"}); attach()}
  }
  let quietT=0;
  function settle(){clearTimeout(quietT); quietT=setTimeout(()=>{if(!shown) return; if(Math.abs(rail.scrollLeft-clamp(xOf(i),0,rail.scrollWidth-rail.clientWidth))<cards[i].offsetWidth*.4) attach()},150)}
  if(many){
    let byHand=false, rq=0; const hand=()=>{byHand=true};
    ["pointerdown","touchstart","wheel"].forEach(e=>rail.addEventListener(e,hand,{passive:true}));
    rail.addEventListener("scroll",()=>{settle(); if(!byHand||rq) return; rq=requestAnimationFrame(()=>{rq=0; if(!shown) return;
      const mid=rail.scrollLeft+rail.clientWidth/2; let best=i, d=1e9; cards.forEach((c,n)=>{const e=Math.abs(c.offsetLeft+c.offsetWidth/2-mid); if(e<d){d=e;best=n}}); if(best!==i) select(best)})},{passive:true});
    host.addEventListener("click",()=>{byHand=false},true);
    document.addEventListener("keydown",e=>{if(!shown||e.altKey||e.ctrlKey||e.metaKey||(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")) return;
      const a=document.activeElement; if((a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))||document.querySelector("[aria-modal=true]")) return; byHand=false; e.preventDefault(); go(i+(e.key==="ArrowRight"?1:-1))});
  }

  /* ---------- нажатия ---------- */
  function toCard(){const r=cards[i].getBoundingClientRect(); if(r.top<-20||r.bottom>innerHeight+20) cards[i].scrollIntoView({behavior:CALM?"auto":"smooth",block:"center"})}
  host.addEventListener("click",e=>{
    const b=e.target.closest("button,.spv-card"); if(!b||!host.contains(b)) return;
    if(b.dataset.go!=null) return o.start(paths[i]);
    if(b.dataset.live!=null){if(live) return liveOff(); liveOn(); return toCard()}
    if(b.dataset.d) return go(i+ +b.dataset.d);
    if(b.dataset.s!=null){const n=+b.dataset.s; if(live) send(n,b); else seek(n); return toCard()}
    if(b.classList.contains("spv-tap")){
      if(b===mid||held){held=!held; return sync()}
      const n=step+(b.classList.contains("r")?1:-1); if(n>=STEPS&&many&&i<paths.length-1) return go(i+1); return seek(n<0?0:n%STEPS)}
    if(b.classList.contains("spv-card")&&+b.dataset.n!==i) go(+b.dataset.n);
  });

  if("IntersectionObserver" in window) new IntersectionObserver(es=>{seen=es[es.length-1].isIntersecting; sync()},{threshold:.25}).observe(host.querySelector(".spv-col"));
  document.addEventListener("visibilitychange",sync);
  let rs=0; const refit=()=>{rs=0; if(!shown) return; measure(); if(many) rail.scrollTo({left:xOf(i),behavior:"instant"}); paint()};
  if("ResizeObserver" in window){let w=0; new ResizeObserver(es=>{const n=Math.round(es[0].contentRect.width); if(n===w) return; w=n; if(!rs) rs=requestAnimationFrame(refit)}).observe(host)}
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>{measure()});

  { const n=i; i=-1; select(n,true) }
  return {
    get path(){return paths[i]},
    go(p,quiet){const n=paths.indexOf(p); if(n>=0&&n!==i) go(n,quiet)},
    show(){if(shown) return; shown=true; measure(); if(many) rail.scrollTo({left:xOf(i),behavior:"instant"}); attach()},
    hide(){if(!shown) return; liveOff(); shown=false; sync()}
  };
}
window.SSPreview={mount};
})();
