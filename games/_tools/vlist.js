/* StreamStorm: правка плейлиста видео (window.SSVList). Один и тот же список в лаунчере и на пульте в телефоне.
   SSVList.mount(где,{get(),act(команда,данные),slots,say(текст),busy}) → {draw(),focus()}
   get() отдаёт {items,i,st}: список, номер текущего видео и что с ним. act() выполняет правку и возвращает "" или текст ошибки.
   slots = сколько строк с номерами видно сразу, дальше строки прибавляет кнопка «Добавить ещё» (до SSVideo.MAX). */
(function(){
"use strict";
const V=window.SSVideo; if(window.SSVList||!V) return;
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const EN=/^en/.test(document.documentElement.lang), D={"Добавить ещё":"Add more","Вставить":"Paste","Ссылка YouTube":"YouTube link","Ещё одно видео":"One more video","Включить":"Play","Удалить":"Delete","Изменить ссылку":"Edit the link","Переставить":"Move","Не понял ссылку. Нужна ссылка на видео YouTube":"I can't read this link. Paste a YouTube video link","Это видео из плейлиста YouTube.":"This video is from a YouTube playlist.","Добавить весь плейлист":"Add the whole playlist","Не надо":"No, thanks","Читаю плейлист YouTube…":"Reading the YouTube playlist…","Плейлист не открылся. Он должен быть открытым или доступным по ссылке":"The playlist did not open. It must be public or unlisted","В буфере пусто. Скопируй ссылку на видео":"The clipboard is empty. Copy a video link","Нажми и вставь ссылку":"Tap and paste the link","со старта":"from","Свой ролик":"Own file","Плейлист заполнен":"The playlist is full","Автор запретил показ на других сайтах":"The author does not allow it on other sites","Такого видео нет":"There is no such video","Закрыто для этой страны или по возрасту":"Not available in this country or for this age","Видео удалено или закрыто":"The video is deleted or private","Видео не открылось":"The video did not open"};
const t=s=>EN&&D[s]||s, MANY=(n,a,b,c)=>EN?(n===1?"video":"videos"):n%10===1&&n%100!==11?a:n%10>1&&n%10<5&&(n%100<10||n%100>20)?b:c;
const ic=(d,w)=>`<svg viewBox="0 0 24 24" width="${w||20}" height="${w||20}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC={play:'<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',ed:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',grip:'<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3"/>',plus:'<path d="M12 5v14M5 12h14"/>',paste:'<path d="M9 5h6v3H9z"/><path d="M15 6h3v14H6V6h3"/>'};
const CSS=`.vl-box{container-type:inline-size}.vl{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;font:600 14px/1.3 Manrope,system-ui,sans-serif;color:#fff}
.vl li{position:relative;display:flex;align-items:center;gap:10px;height:60px;padding:0 6px 0 4px;border-radius:16px;background:rgba(46,18,100,.5);box-shadow:inset 0 0 0 1.5px rgba(167,139,250,.26);box-sizing:border-box}
.vl li.now{background:linear-gradient(100deg,rgba(124,58,237,.62),rgba(219,39,119,.42));box-shadow:inset 0 0 0 2px #e879f9,0 0 18px rgba(232,121,249,.28)}
.vl li.bad{box-shadow:inset 0 0 0 1.5px rgba(248,113,113,.65)}.vl li.free{height:50px;background:rgba(18,8,48,.72);box-shadow:inset 0 0 0 1.5px rgba(167,139,250,.3)}.vl li.free:focus-within{box-shadow:inset 0 0 0 2px #22d3ee}
.vl li.drag{z-index:3;transition:none;box-shadow:inset 0 0 0 2px #22d3ee,0 14px 34px rgba(0,0,0,.55);background:#331a6e}.vl.sort li:not(.drag){transition:transform .16s}
.vl button{appearance:none;border:0;background:none;color:inherit;font:inherit;padding:0;margin:0;min-height:0;min-width:0;cursor:pointer;display:grid;place-items:center;border-radius:12px;box-shadow:none;flex:none}
.vl button:focus-visible,.vl-add:focus-visible{outline:2px solid #22d3ee;outline-offset:1px}
.vl .g{width:40px;height:100%;touch-action:none;cursor:grab;font:800 15px Unbounded,Manrope,sans-serif;grid-auto-flow:column;gap:1px;color:#e9ddff}.vl .g svg{color:#9d86d6;margin-left:-3px}.vl .n{width:40px;text-align:center;font:800 15px Unbounded,Manrope,sans-serif;color:#9d86d6;flex:none}
.vl .th{position:relative;width:72px;height:42px;border-radius:9px;overflow:hidden;background:linear-gradient(135deg,#6d28d9,#db2777)}.vl .th img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.vl .th svg{position:relative;filter:drop-shadow(0 1px 4px rgba(0,0,0,.8));opacity:.92}.vl .th .eq{position:relative;display:flex;gap:3px;align-items:flex-end;height:18px;padding:3px 6px;border-radius:7px;background:rgba(10,7,24,.66)}
.vl .eq i{width:3px;height:100%;border-radius:2px;background:linear-gradient(#22d3ee,#ff2bd6);transform-origin:50% 100%;animation:vlEq .9s ease-in-out infinite alternate}.vl .eq i:nth-child(2){animation-duration:.65s}.vl .eq i:nth-child(3){animation-duration:1.1s}.vl .eq.off i{animation:none;transform:scaleY(.35)}
@keyframes vlEq{from{transform:scaleY(.25)}to{transform:scaleY(1)}}
.vl .tx{flex:1;min-width:0}.vl .tx b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-weight:700;overflow-wrap:break-word}.vl .tx i{display:block;font-style:normal;font-size:12px;color:#c9b8f5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vl li.bad .tx i{color:#fecaca;white-space:normal;line-height:1.2}.vl .sub1 b{-webkit-line-clamp:1}
.vl .b{width:36px;height:42px;color:#cdbdf7}.vl .b:hover{background:rgba(255,255,255,.1);color:#fff}
.vl input{flex:1;min-width:0;width:100%;height:42px;background:none!important;border:0!important;box-shadow:none!important;outline:0;color:#fff;font:600 16px Manrope,system-ui,sans-serif;padding:0;border-radius:0}.vl input::placeholder{color:#a48fd8;opacity:1}
.vl .ps{height:38px;padding:0 12px;border-radius:12px;background:rgba(139,92,246,.4);font-weight:800;font-size:13px;grid-auto-flow:column;gap:6px;margin-right:3px}
.vl-row{display:flex;align-items:center;gap:12px;margin-top:10px;flex-wrap:wrap}
.vl-add{appearance:none;border:0;min-height:48px;padding:0 20px 0 16px;border-radius:16px;display:inline-flex;align-items:center;justify-content:center;gap:9px;background:linear-gradient(100deg,#7c3aed,#db2777);box-shadow:0 6px 22px rgba(219,39,119,.32);color:#fff;font:800 15px Manrope,system-ui,sans-serif;cursor:pointer;flex:none}.vl-add[disabled]{opacity:.5;cursor:default}
.vl-n{font:700 13px Manrope,system-ui,sans-serif;color:#c9b8f5}
.vl-ask{display:flex;gap:10px 12px;align-items:center;flex-wrap:wrap;margin-top:10px;padding:12px 14px;border-radius:16px;background:rgba(34,211,238,.12);box-shadow:inset 0 0 0 1.5px rgba(34,211,238,.45);color:#d9fbff;font:600 14px/1.35 Manrope,system-ui,sans-serif}.vl-ask span{flex:1 1 180px}.vl-ask button{appearance:none;border:0;min-height:40px;border-radius:12px;padding:0 14px;font:800 13px Manrope,system-ui,sans-serif;color:#fff;background:rgba(139,92,246,.45);cursor:pointer}.vl-ask button.hot{background:linear-gradient(100deg,#0891b2,#7c3aed)}
.vl-yt{width:220px;height:200px;border-radius:12px;overflow:hidden;background:#000;flex:none}.vl-yt iframe{width:100%;height:100%;border:0;display:block}
@container (max-width:430px){.vl .b.ed{display:none}.vl .th{width:66px}.vl li{gap:9px}.vl .g{width:38px}}
@media (prefers-reduced-motion:reduce){.vl .eq i{animation:none;transform:scaleY(.6)}}`;
function mount(el,o){
  if(!document.getElementById("vl-css")){ const s=document.createElement("style"); s.id="vl-css"; s.textContent=CSS; document.head.appendChild(s); }
  el.classList.add("vl-box"); el.innerHTML=`<ol class="vl"></ol><div class="vl-ask" hidden></div><div class="vl-row"><button type="button" class="vl-add">${ic(IC.plus)}<span>${t("Добавить ещё")}</span></button><span class="vl-n"></span></div>`;
  const ul=el.querySelector(".vl"), ask=el.querySelector(".vl-ask"), addB=el.querySelector(".vl-add"), cnt=el.querySelector(".vl-n"), warn={}, asked={};
  let extra=0, edit=-1, last="", moving=false, drafts={};
  const say=m=>{ if(m) (o.say||alert)(t(m)); return m; }, act=(c,a)=>{ const m=o.act(c,a)||""; say(m); return !m; };
  const get=()=>{ const g=o.get()||{}; return {items:g.items||[],i:g.i==null?-1:g.i,st:g.st||""}; };
  // имя и автор по ссылке; список приходит от игры заново без имён, поэтому ответ помним по id
  const meta=x=>{ if(x.k!=="y"||x.n) return; const got=asked[x.id]; if(got){ if(got.n){ x.n=got.n; x.a=got.a; } return; } asked[x.id]={}; V.info(x.id).then(m=>{ if(!m) return; if(m.bad) warn[x.id]=m.bad; else if(m.n){ asked[x.id]=m; get().items.forEach(meta); o.name&&o.name(x.id,m.n); } last=""; draw(); }); };
  const sub=x=>{ const w=x.bad||(x.k==="y"&&warn[x.id]); if(w) return "⚠ "+t(w); const a=[x.k==="f"?t("Свой ролик"):x.v?"YouTube Shorts":"YouTube"]; if(x.t){ const m=Math.floor(x.t/60); a.push(t("со старта")+" "+m+":"+String(x.t%60).padStart(2,"0")); } return a.join(" · "); };
  function draw(){ if(moving) return; const g=get(); g.items.forEach(meta); const n=g.items.length, free=Math.min(V.MAX-n,Math.max(0,(o.slots||0)-n)+extra);
    const key=JSON.stringify([g.items.map(x=>[V.keyOf(x),x.n,x.bad,x.t]),g.i,g.st,free,edit,Object.keys(warn).length]); if(key===last) return; last=key;
    const f=document.activeElement, foc=ul.contains(f)&&f.tagName==="INPUT"?[f.dataset.free!=null?"free":"put",f.dataset.free||f.dataset.put,f.selectionStart,f.selectionEnd]:null;
    ul.querySelectorAll("input[data-free]").forEach(x=>{ drafts[x.dataset.free]=x.value; });
    ul.innerHTML=g.items.map((x,i)=>{ const on=i===g.i&&/^(play|load|pause)$/.test(g.st), bad=x.bad||(x.k==="y"&&warn[x.id]), th=V.thumb(x);
      if(i===edit) return `<li class="free" data-i="${i}"><span class="n">${i+1}</span><input data-put="${i}" value="${E(V.urlOf(x))}" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="${t("Изменить ссылку")}"><button type="button" class="b" data-un aria-label="${EN?"Cancel":"Отмена"}">${ic(IC.x)}</button></li>`;
      return `<li data-i="${i}" class="${on?"now ":""}${bad?"bad":""}"><button type="button" class="g" data-grip aria-label="${t("Переставить")}: ${i+1}" title="${t("Переставить")}">${ic(IC.grip,16)}${i+1}</button>
        <button type="button" class="th" data-go="${i}" aria-label="${t("Включить")}: ${E(V.nameOf(x,i))}">${th?`<img src="${th}" alt="" loading="lazy" onerror="this.remove()">`:""}${on?`<span class="eq${g.st==="play"?"":" off"}"><i></i><i></i><i></i></span>`:ic(IC.play)}</button>
        <div class="tx${bad?" sub1":""}"><b>${E(V.nameOf(x,i))}</b><i>${E(sub(x))}</i></div>
        <button type="button" class="b ed" data-ed="${i}" aria-label="${t("Изменить ссылку")}" title="${t("Изменить ссылку")}">${ic(IC.ed,18)}</button><button type="button" class="b" data-del="${i}" aria-label="${t("Удалить")}" title="${t("Удалить")}">${ic(IC.x)}</button></li>`; }).join("")+
      Array.from({length:free},(_,k)=>`<li class="free"><span class="n">${n+k+1}</span><input data-free="${k}" value="${E(drafts[k]||"")}" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="${n+k?t("Ещё одно видео"):t("Ссылка YouTube")}" aria-label="${(EN?"Video ":"Видео ")+(n+k+1)}"><button type="button" class="ps" data-ps="${k}">${ic(IC.paste,17)}<span>${t("Вставить")}</span></button></li>`).join("");
    if(foc){ const x=ul.querySelector(`input[data-${foc[0]}="${foc[1]}"]`)||ul.querySelector("input[data-free]"); if(x){ x.focus({preventScroll:true}); try{ x.setSelectionRange(foc[2],foc[3]); }catch(e){} } }
    cnt.textContent=n?n+" "+MANY(n,"видео","видео","видео")+(n>=V.MAX?" · "+t("Плейлист заполнен"):""):""; addB.disabled=n+free>=V.MAX; }
  // одна или сразу много ссылок; ссылка на целый плейлист разбирается отдельно
  function add(text){ text=String(text||"").trim(); if(!text) return false; const l=V.parseAll(text); if(!l.length){ say("Не понял ссылку. Нужна ссылка на видео YouTube"); return false; }
    const vids=l.filter(x=>x.k!=="l"), whole=l.find(x=>x.k==="l"), was=get().items.length; if(vids.length){ if(!act("add",{items:vids})) return false; const over=was+vids.length-Math.max(was,o.slots||0); if(over>0) extra=Math.max(0,extra-over); }
    if(whole) readList(whole.l); else if(vids.length===1&&vids[0].l) offer(vids[0].l); last=""; draw(); return true; }
  function offer(l){ ask.hidden=false; ask.innerHTML=`<span>${t("Это видео из плейлиста YouTube.")}</span><button type="button" class="hot">${t("Добавить весь плейлист")}</button><button type="button">${t("Не надо")}</button>`; const [y,n]=ask.querySelectorAll("button"); y.onclick=()=>readList(l); n.onclick=()=>{ ask.hidden=true; }; }
  function readList(l){ ask.hidden=false; ask.innerHTML=`<span>${t("Читаю плейлист YouTube…")}</span><div class="vl-yt"></div>`;
    V.fromList(l,ask.querySelector(".vl-yt")).then(a=>{ ask.hidden=true; ask.textContent=""; const have=new Set(get().items.map(V.keyOf)), b=a.filter(x=>!have.has(x.id)); if(b.length) act("add",{items:b}); last=""; draw(); },()=>{ ask.hidden=true; ask.textContent=""; say("Плейлист не открылся. Он должен быть открытым или доступным по ссылке"); }); }
  const take=(inp,quiet)=>{ const v=inp.value.trim(); if(!v) return false; if(quiet&&!V.parseAll(v).length) return false; const k=inp.dataset.free; if(add(v)){ drafts={}; ul.querySelectorAll("input[data-free]").forEach(x=>{ if(x.dataset.free!==k&&x.value) drafts[Math.max(0,x.dataset.free-(+x.dataset.free>+k?1:0))]=x.value; x.value=""; }); last=""; draw(); return true; } return false; };
  let ty=0;
  ul.addEventListener("input",e=>{ const x=e.target; if(x.dataset.free==null) return; const k=x.dataset.free; clearTimeout(ty); ty=setTimeout(()=>{ const y=ul.querySelector(`input[data-free="${k}"]`); if(y) take(y,true); },500); });   // список мог перерисоваться, ищем поле заново
  ul.addEventListener("paste",e=>{ const x=e.target, v=(e.clipboardData||{getData(){}}).getData("text")||""; if(x.dataset.free==null||x.value.trim()||!V.parseAll(v).length) return; e.preventDefault(); x.value=v; take(x); });
  ul.addEventListener("keydown",e=>{ const x=e.target; if(e.key==="Enter"&&x.tagName==="INPUT"){ e.preventDefault(); if(x.dataset.put!=null) put(x); else take(x); } else if(e.key==="Escape"&&x.dataset.put!=null){ e.stopPropagation(); edit=-1; draw(); }
    else if(x.dataset&&x.dataset.grip!=null&&/^Arrow(Up|Down)$/.test(e.key)){ e.preventDefault(); const i=+x.closest("li").dataset.i, to=i+(e.key==="ArrowUp"?-1:1); if(to<0||to>=get().items.length) return; act("move",[i,to]); last=""; draw(); const b=ul.children[to]&&ul.children[to].querySelector("[data-grip]"); b&&b.focus(); } });
  function put(x){ if(act("put",[+x.dataset.put,x.value.trim()])){ edit=-1; last=""; draw(); } }
  ul.addEventListener("focusout",e=>{ const x=e.target; if(x.dataset&&x.dataset.put!=null&&!(e.relatedTarget&&e.relatedTarget.closest&&e.relatedTarget.closest("[data-un]"))){ const i=+x.dataset.put, it=get().items[i]; if(edit!==i||!it) return; if(x.value.trim()!==V.urlOf(it)&&V.parse(x.value)) put(x); else { edit=-1; setTimeout(draw,0); } } });
  ul.addEventListener("click",async e=>{ const b=e.target.closest("button"); if(!b) return; const d=b.dataset;
    if(d.go!=null) act("go",+d.go); else if(d.del!=null){ act("del",+d.del); } else if(d.ed!=null){ edit=+d.ed; draw(); const x=ul.querySelector("input[data-put]"); x&&(x.focus(),x.select()); return; } else if(d.un!=null) edit=-1;
    else if(d.ps!=null){ const x=ul.querySelector(`input[data-free="${d.ps}"]`); let v=x.value; if(!v.trim()) try{ v=await navigator.clipboard.readText(); }catch(_){ x.focus(); x.placeholder=t("Нажми и вставь ссылку"); return; } if(!v.trim()){ say("В буфере пусто. Скопируй ссылку на видео"); x.focus(); return; } x.value=v; if(!take(x)) x.select(); return; }
    last=""; draw(); });
  addB.onclick=()=>{ extra++; draw(); focus(); };
  function focus(){ const x=[...ul.querySelectorAll("input[data-free]")].find(x=>!x.value); x&&x.focus(); }
  // переставить: потянуть за номер пальцем или мышкой
  ul.addEventListener("pointerdown",e=>{ const g=e.target.closest("[data-grip]"); if(!g||e.button) return; const li=g.closest("li"), all=[...ul.querySelectorAll("li[data-i]")], from=+li.dataset.i, h=li.offsetHeight+8; if(all.length<2) return; e.preventDefault(); g.focus({preventScroll:true});
    let to=from, y=e.clientY, raf=0; const y0=e.clientY, s0=scrollY; try{ g.setPointerCapture(e.pointerId); }catch(_){} moving=true; li.classList.add("drag"); ul.classList.add("sort");
    const paint=()=>{ const dy=y-y0+(scrollY-s0); li.style.transform=`translateY(${dy}px)`; to=Math.max(0,Math.min(all.length-1,Math.round(from+dy/h))); all.forEach((x,k)=>{ if(x!==li) x.style.transform=k>from&&k<=to?`translateY(${-h}px)`:k<from&&k>=to?`translateY(${h}px)`:""; }); };
    const edge=()=>{ raf=requestAnimationFrame(edge); const v=y<90?-(90-y)/6:y>innerHeight-110?(y-innerHeight+110)/6:0; if(v){ scrollBy(0,v); paint(); } }; raf=requestAnimationFrame(edge);
    const mv=ev=>{ y=ev.clientY; paint(); }, up=ev=>{ cancelAnimationFrame(raf); g.removeEventListener("pointermove",mv); g.removeEventListener("pointerup",up); g.removeEventListener("pointercancel",up); moving=false; li.classList.remove("drag"); ul.classList.remove("sort"); all.forEach(x=>{ x.style.transform=""; }); if(ev.type==="pointerup"&&to!==from) act("move",[from,to]); last=""; draw(); };
    g.addEventListener("pointermove",mv); g.addEventListener("pointerup",up); g.addEventListener("pointercancel",up); });
  draw(); return {draw,focus,add,el}; }
window.SSVList={mount,ic,IC};
})();
