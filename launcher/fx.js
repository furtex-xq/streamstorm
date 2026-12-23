/* StreamStorm launcher: «✨ Анимации эфира» — gallery + settings of the stream FX pack (games/_tools/fxpack.js).
 * One card for all games. Settings → games via &ax=<base64url JSON> (GAME-CONTRACT §10), only keys that differ from the default.
 * Gallery plays effects on its own small 9:16 canvas; «▶ в превью игры» sends {source:"magma-launcher",fxplay:id} to #pv.
 */
(function(){
"use strict";
const F=window.SSFX; if(!F) return;
const KEY="ml:fxpack1", OPEN="ml:fxOpen";
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const DEF=Object.assign({},F.DEF);
let C=load(), onChange=null, cat="all", mini=null;
function load(){ let s=null; try{ s=JSON.parse(localStorage.getItem(KEY)||"null"); }catch(e){} return Object.assign({},DEF,s||{}); }
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(C)); }catch(e){} F.setConfig(C); if(onChange) onChange(); }
function param(){ const d={}; for(const k in C){ if(JSON.stringify(C[k])!==JSON.stringify(DEF[k])) d[k]=C[k]; } return Object.keys(d).length?F.encode(d):""; }
const TIERS=[["s","💗 Маленькие подарки","1–9 монет"],["m","🎁 Средние","10–99 монет"],["l","🚀 Большие","100–999 монет"],["x","👑 Огромные","1000+ монет"]];
const TNAME={s:"мал.",m:"сред.",l:"больш.",x:"огромн."};
function sel(v,withOff,extra){ const cats=F.cats();
  return `<option value="auto" ${v==="auto"?"selected":""}>🎲 Авто (случайная подходящая)</option>${withOff?`<option value="off" ${v==="off"?"selected":""}>Выключено</option>`:""}${extra||""}
  <optgroup label="Случайная из группы">${cats.map(c=>`<option value="cat:${E(c)}" ${v==="cat:"+c?"selected":""}>${E(c)}</option>`).join("")}</optgroup>
  ${cats.map(c=>`<optgroup label="${E(c)}">${F.list.filter(e=>e.cat===c).map(e=>`<option value="${e.id}" ${v===e.id?"selected":""}>${E(e.name)}</option>`).join("")}</optgroup>`).join("")}`; }
function tiles(){ const off=new Set(C.off||[]); return F.list.filter(e=>cat==="all"||e.cat===cat).map(e=>`<button type="button" class="fxt ${off.has(e.id)?"off":""}" data-fx="${e.id}" title="${E(e.name)} · ${TNAME[e.tier]} подарки"><b>${E(e.name)}</b><i>${TNAME[e.tier]}</i><span class="fxk" data-fxk="${e.id}" role="checkbox" aria-checked="${!off.has(e.id)}" title="Участвует в «Авто»">${off.has(e.id)?"○":"✓"}</span></button>`).join(""); }
function ui(){
  css(); const open=(()=>{ try{ return localStorage.getItem(OPEN)==="1"; }catch(e){ return false; } })();
  const on=+C.on?(F.count-(C.off||[]).length)+" вкл.":"выключено";
  return `<details class="step adv fx-card" id="fxc" ${open?"open":""}><summary class="step-h"><span class="n">✨</span><h3>Анимации эфира</h3><span class="sst-badge">${F.count} эффектов</span><span class="adv-n ${+C.on?"on":""}">${on}</span><span class="chev" aria-hidden="true"></span></summary>
  <div class="adv-body">
    <p class="hint">Салюты, конфетти, молнии, порталы, надписи и ещё ${F.count-6} эффектов поверх игры. Срабатывают на подарки (чем дороже подарок, тем мощнее), лайки, подписки и репосты. Подарок всегда засчитывается, анимация только украшает.</p>
    <div class="fx-top">
      <label class="fx-sw"><input type="checkbox" id="fx_on" ${+C.on?"checked":""}> <span>Анимации включены</span></label>
      <label class="field"><span>Сила: <b id="fx_intv">${Math.round(C.int*100)}%</b></span><input type="range" id="fx_int" min="0.4" max="1.8" step="0.1" value="${C.int}"></label>
      <label class="fx-sw"><input type="checkbox" id="fx_name" ${+C.name?"checked":""}> <span>Ник дарителя в надписях</span></label>
      <label class="fx-sw"><input type="checkbox" id="fx_clean" ${+C.clean?"checked":""}> <span>Чистое поле: над игрой и счётом эффекты полупрозрачные</span></label>
    </div>
    <div class="fx-grid2">
      ${TIERS.map(([k,t,d])=>`<label class="field"><span>${t} <em>${d}</em></span><select data-fxs="${k}">${sel(C[k],true)}</select></label>`).join("")}
      <label class="field"><span>❤️ Лайки: каждые <input type="number" id="fx_likes" min="0" max="100000" step="50" value="${+C.likes}" style="width:90px"> (0 = выкл.)</span><select data-fxs="like">${sel(C.like,false)}</select></label>
      <label class="field"><span>➕ Подписка</span><select data-fxs="follow">${sel(C.follow,true)}</select></label>
      <label class="field"><span>🔗 Репост эфира</span><select data-fxs="share">${sel(C.share,true)}</select></label>
      <label class="field"><span>👋 Зритель зашёл</span><select data-fxs="join">${sel(C.join,true)}</select></label>
      <label class="field"><span>🌙 Фон всё время (спокойный слой)</span><select id="fx_amb">${Object.entries(F.ambient).map(([k,a])=>`<option value="${k}" ${C.amb===k?"selected":""}>${E(a.name)}</option>`).join("")}</select></label>
    </div>
    <div class="fx-gal">
      <div class="fx-mini"><canvas id="fx_cv" width="360" height="640"></canvas><span id="fx_now">Нажмите на эффект</span><button type="button" class="btn ghost" id="fx_pv">▶ в превью игры</button></div>
      <div class="fx-side">
        <div class="chips fx-cats" role="group" aria-label="Группы">${["all",...F.cats()].map(c=>`<button type="button" class="chip" data-fxc="${E(c)}" aria-pressed="${cat===c}">${c==="all"?"Все "+F.count:E(c)}</button>`).join("")}</div>
        <div class="fx-tiles" id="fx_tiles">${tiles()}</div>
        <p class="hint">Клик по плитке показывает эффект. Галочка ✓ значит, что эффект участвует в «Авто». Снимите её, если эффект не нравится.</p>
      </div>
    </div>
  </div></details>`;
}
let last="";
function play(id){ last=id; const e=F.list.find(x=>x.id===id); if(!mini){ const cv=document.getElementById("fx_cv"); if(!cv) return; F.mount(cv); mini=cv; } F.preview(id); const n=document.getElementById("fx_now"); if(n&&e) n.textContent=e.name; }
function bind(cb){ onChange=cb; const d=document.getElementById("fxc"); if(!d) return; mini=null;
  d.addEventListener("toggle",()=>{ try{ localStorage.setItem(OPEN,d.open?"1":"0"); }catch(e){} });
  const q=s=>d.querySelector(s);
  q("#fx_on").onchange=e=>{ C.on=e.target.checked?1:0; save(); };
  q("#fx_name").onchange=e=>{ C.name=e.target.checked?1:0; save(); };
  q("#fx_clean").onchange=e=>{ C.clean=e.target.checked?1:0; save(); };
  q("#fx_int").oninput=e=>{ C.int=+e.target.value; q("#fx_intv").textContent=Math.round(C.int*100)+"%"; }; q("#fx_int").onchange=()=>save();
  q("#fx_likes").onchange=e=>{ C.likes=Math.max(0,+e.target.value||0); save(); };
  q("#fx_amb").onchange=e=>{ C.amb=e.target.value; save(); };
  d.querySelectorAll("[data-fxs]").forEach(s=>s.onchange=()=>{ C[s.dataset.fxs]=s.value; save(); if(s.value!=="auto"&&s.value!=="off"&&s.value.indexOf("cat:")) play(s.value); });
  d.querySelectorAll("[data-fxc]").forEach(b=>b.onclick=()=>{ cat=b.dataset.fxc; d.querySelectorAll("[data-fxc]").forEach(x=>x.setAttribute("aria-pressed",x===b)); q("#fx_tiles").innerHTML=tiles(); bindTiles(d); });
  bindTiles(d);
  q("#fx_pv").onclick=()=>{ const f=document.getElementById("pv"); if(f&&f.contentWindow&&last) f.contentWindow.postMessage({source:"magma-launcher",fxplay:last},"*"); else if(!last&&window.toast) toast("Сначала выберите эффект в галерее"); };
}
function bindTiles(d){ d.querySelectorAll("[data-fx]").forEach(b=>b.onclick=ev=>{ const k=ev.target.closest("[data-fxk]");
  if(k){ ev.preventDefault(); const id=k.dataset.fxk, off=new Set(C.off||[]); if(off.has(id)) off.delete(id); else off.add(id); C.off=[...off]; save(); b.classList.toggle("off",off.has(id)); k.textContent=off.has(id)?"○":"✓"; k.setAttribute("aria-checked",!off.has(id)); return; }
  d.querySelectorAll(".fxt.on").forEach(x=>x.classList.remove("on")); b.classList.add("on"); play(b.dataset.fx); }); }
let cssDone=false;
function css(){ if(cssDone) return; cssDone=true; const s=document.createElement("style"); s.id="fx-ui"; s.textContent=`
.fx-card .fx-top{display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin:10px 0}
.fx-card .fx-top .field{flex:1 1 200px}
.fx-card .fx-sw{display:flex;align-items:center;gap:8px;font-weight:700;font-size:13px;cursor:pointer;padding:6px 12px;border-radius:999px;background:rgba(148,163,184,.07)}
.fx-card .fx-sw input{width:18px;height:18px;accent-color:#ff2bd6;margin:0}
.fx-card .fx-grid2{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;margin-bottom:14px}
.fx-card .fx-grid2 em{font-style:normal;opacity:.6;font-size:.9em}
.fx-card .fx-gal{display:grid;grid-template-columns:200px 1fr;gap:14px;align-items:start}
.fx-card .fx-mini{position:sticky;top:12px;display:grid;gap:8px;justify-items:center}
.fx-card .fx-mini canvas{width:200px;height:356px;border-radius:16px;background:radial-gradient(ellipse at 50% 40%,#2a1f5a,#0a0718 75%);box-shadow:inset 0 0 0 1.5px rgba(167,139,250,.45),0 10px 30px rgba(0,0,0,.45)}
.fx-card #fx_now{font-weight:800;font-size:13px;text-align:center;min-height:18px}
.fx-card .fx-cats{margin-bottom:10px}
.fx-card .fx-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;max-height:460px;overflow:auto;padding-right:4px}
.fx-card .fxt{position:relative;text-align:left;border:0;border-radius:12px;padding:9px 30px 9px 10px;background:rgba(255,255,255,.05);color:inherit;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(167,139,250,.22);transition:background .15s,box-shadow .15s,transform .15s}
.fx-card .fxt b{display:block;font-size:12.5px;line-height:1.25}
.fx-card .fxt i{font-style:normal;font-size:11px;opacity:.55}
.fx-card .fxt:hover{background:rgba(139,92,246,.18);transform:translateY(-1px)}
.fx-card .fxt.on{box-shadow:inset 0 0 0 2px #ff2bd6,0 0 16px rgba(255,43,214,.35)}
.fx-card .fxt.off{opacity:.45}
.fx-card .fxk{position:absolute;right:6px;top:6px;width:20px;height:20px;border-radius:6px;display:grid;place-items:center;font-size:12px;background:rgba(34,211,238,.2)}
.fx-card .fxt.off .fxk{background:rgba(255,255,255,.08)}
@media (max-width:760px){.fx-card .fx-gal{grid-template-columns:1fr}.fx-card .fx-mini{position:static}}`; document.head.appendChild(s); }
F.setConfig(C);
window.SSFXUI={ui,bind,param,get cfg(){ return C; }};
})();
