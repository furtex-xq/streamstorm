/* StreamStorm launcher: «Мультиэфир» — до 10 TikTok-аккаунтов одновременно, у каждого своя игра и своё окно.
 * Каждый слот = ник + игра + источник событий:
 *   TikFinity (ws://localhost:21213/, один аккаунт на компьютер) или
 *   StreamStorm Мост (ws://localhost:21300/@ник, multi/bridge/, любое число аккаунтов до 10).
 * Окно слота: multi/win.html (заголовок «StreamStorm №N · @ник · Игра», чтобы LIVE Studio / OBS нашли его в «Захвате окна»).
 * Настройки игры (подарки, режим, фон…) берутся из карточки этой игры в лаунчере.
 * Uses the launcher's globals at call time: GAMES, cfg, overlayURL, user, esc, toast, store, HOSTED, PUBLIC_BASE. */
(function(){
"use strict";
const MAX=10, BRIDGE_PORT=21300, BRIDGE="ws://localhost:"+BRIDGE_PORT+"/";
const COLORS=["#22d3ee","#ff2bd6","#f5c542","#a78bfa","#34d399","#fb7185","#60a5fa","#f97316","#e879f9","#a3e635"];
const BRIDGE_ZIP="multi/streamstorm-bridge.zip";
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const say=m=>{try{toast(m)}catch(e){}};
const nick=s=>String(s||"").trim().replace(/^https?:\/\/(www\.)?tiktok\.com\//i,"").replace(/\/live.*$/i,"").replace(/^@/,"").replace(/[^A-Za-z0-9._]/g,"").slice(0,24);

// ---------- state ----------
function load(){
  let st=null; try{st=JSON.parse(localStorage.getItem("ml:multi")||"null")}catch(e){}
  st=st&&typeof st==="object"?st:{};
  const games=(typeof GAMES!=="undefined"?GAMES:[]).map(g=>g.id);
  const slots=Array.isArray(st.slots)?st.slots.slice(0,MAX):[];
  for(let i=slots.length;i<MAX;i++) slots.push({user:i===0?(typeof user==="string"?nick(user):""):"",game:"",src:i===0?"tikfinity":"bridge"});
  slots.forEach((s,i)=>{s.user=nick(s.user);if(!games.includes(s.game))s.game=games[(i*3)%Math.max(1,games.length)]||"";s.src=s.src==="tikfinity"?"tikfinity":"bridge"});
  if(slots.filter(s=>s.src==="tikfinity").length>1) slots.forEach((s,i)=>{if(i&&s.src==="tikfinity")s.src="bridge"});
  return {open:!!st.open,count:Math.min(MAX,Math.max(1,+st.count||2)),slots};
}
let S=null;
const save=()=>{try{localStorage.setItem("ml:multi",JSON.stringify(S))}catch(e){}};

// ---------- urls ----------
function gameOf(s){return (GAMES.find(g=>g.id===s.game))||GAMES[0]}
function slotURL(s,n){
  const g=gameOf(s), nk=nick(s.user), keep=user;
  let url; try{user=nk; url=overlayURL(g,cfg(g))}finally{user=keep}
  if(s.src==="bridge"&&nk) url+="&ws="+encodeURIComponent(BRIDGE+"@"+nk);
  return url+"&slot="+n;
}
function winBase(){return (typeof HOSTED!=="undefined"&&HOSTED)?new URL("multi/win.html",location.href).href:PUBLIC_BASE+"launcher/multi/win.html"}
function winURL(s,n){const g=gameOf(s);return winBase()+"?n="+n+"&t="+encodeURIComponent((nick(s.user)?"@"+nick(s.user)+" · ":"")+g.name)+"&c="+encodeURIComponent(COLORS[n-1])+"&g="+encodeURIComponent(slotURL(s,n))}
const wins={};
function openSlot(n){
  const s=S.slots[n-1];
  if(!nick(s.user)){say("Слот №"+n+": впишите ник аккаунта");const i=document.querySelector(`[data-mu-user="${n}"]`);if(i)i.focus();return false}
  const w=405,h=720,col=(n-1)%5,row=Math.floor((n-1)/5);
  const x=(screen.availLeft||0)+20+col*Math.min(w+12,Math.floor(((screen.availWidth||1600)-40)/5)), y=(screen.availTop||0)+20+row*70;
  const win=window.open(winURL(s,n),"ssmulti"+n,`popup=yes,width=${w},height=${h},left=${x},top=${y}`);
  if(!win) return null;
  wins[n]=win; try{win.focus()}catch(e){}
  return true;
}
function copy(t,msg){
  const fb=()=>{const a=document.createElement("textarea");a.value=t;a.style.cssText="position:fixed;opacity:0";document.body.appendChild(a);a.select();try{document.execCommand("copy");say(msg)}catch(e){say("Не получилось скопировать")}a.remove()};
  try{navigator.clipboard.writeText(t).then(()=>say(msg),fb)}catch(e){fb()}
}

// ---------- bridge status ----------
let bws=null, bstate="idle", bdata=null, btimer=0;
function bridgeConnect(){
  if(bws||!S.open) return;
  if(!S.slots.slice(0,S.count).some(s=>s.src==="bridge")) return;
  try{bws=new WebSocket(BRIDGE+"status")}catch(e){bws=null;bstate="bad";paint();return}
  bstate=bstate==="ok"?"ok":"wait";
  bws.onopen=()=>{bstate="ok";paint()};
  bws.onmessage=e=>{try{bdata=JSON.parse(e.data);bstate="ok";paint()}catch(_){}};
  bws.onclose=()=>{bws=null;bstate="bad";bdata=null;paint();clearTimeout(btimer);btimer=setTimeout(bridgeConnect,5000)};
  bws.onerror=()=>{try{bws.close()}catch(_){}};
}
const ST={live:["🟢","в эфире"],connecting:["🟡","подключаюсь…"],offline:["⚪","не в эфире, жду"],error:["🔴","ошибка"],idle:["🟡","ждёт окно"]};
function slotState(s){
  const nk=nick(s.user).toLowerCase();
  if(!nk) return ["·","впишите ник",""];
  if(s.src==="tikfinity") return ["🎛","через TikFinity",""];
  if(bstate!=="ok") return ["⚫","мост не запущен",""];
  const a=bdata&&bdata.accounts&&bdata.accounts.find(x=>x.user===nk);
  if(!a) return ["◽","окно не открыто",""];
  const t=ST[a.state]||["🟡",a.state];
  return [t[0],(a.state==="error"&&a.err?a.err:t[1])+(a.state==="live"&&a.viewers?" · 👀 "+a.viewers:"")+(a.state==="live"&&a.gifts?" · 🎁 "+a.gifts:""),a.err||""];
}
function paint(){
  const root=document.getElementById("mu"); if(!root) return;
  const b=root.querySelector("#muBridge");
  if(b){const v=bdata&&bdata.v?" v"+bdata.v:"";
    b.className="mu-bridge "+bstate;
    b.innerHTML=bstate==="ok"?`🟢 Мост StreamStorm${E(v)} запущен · аккаунтов: ${bdata&&bdata.accounts?bdata.accounts.length:0}`:bstate==="wait"?"🟡 Ищу мост на этом компьютере…":"⚫ Мост не запущен. Скачайте и запустите его (шаги ниже)";}
  root.querySelectorAll("[data-mu-st]").forEach(el=>{const n=+el.dataset.muSt,[ic,tx,er]=slotState(S.slots[n-1]);el.textContent=ic+" "+tx;el.title=er||tx});
}

// ---------- UI ----------
function css(){
  if(document.getElementById("mu-css")) return;
  const st=document.createElement("style"); st.id="mu-css";
  st.textContent=`
.mu-card .mu-badge{margin-left:8px;font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:999px;background:rgba(255,43,214,.14);color:#ffc2f1;box-shadow:inset 0 0 0 1px rgba(255,43,214,.4)}
.mu-field{flex:none;padding:10px 12px}
.mu-count{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.mu-count .chip{min-width:38px;text-align:center;padding:7px 10px}
.mu-slots{display:flex;flex-direction:column;gap:8px}
.mu-slot{display:grid;grid-template-columns:34px minmax(120px,1.1fr) minmax(140px,1.3fr) minmax(118px,.9fr) auto;gap:8px;align-items:center;padding:9px 10px;border-radius:14px;background:rgba(10,7,24,.55);border:1px solid rgba(167,139,250,.18);border-left:3px solid var(--mu)}
.mu-slot .mu-n{width:30px;height:30px;border-radius:10px;display:grid;place-items:center;font:900 14px Unbounded,system-ui,sans-serif;color:#0a0718;background:var(--mu);box-shadow:0 4px 14px -4px var(--mu)}
.mu-slot input,.mu-slot select{width:100%;min-width:0;box-sizing:border-box;padding:8px 10px;border-radius:10px;border:1px solid rgba(167,139,250,.25);background:rgba(4,2,14,.7);color:#efeaff;font:500 13.5px Manrope,system-ui,sans-serif}
.mu-slot input:focus,.mu-slot select:focus{outline:2px solid #22d3ee;outline-offset:1px}
.mu-act{display:flex;gap:6px;align-items:center}
.mu-act button{padding:8px 11px;border-radius:10px;border:1px solid rgba(167,139,250,.3);background:rgba(140,90,255,.12);color:#efeaff;font:700 13px Manrope,system-ui,sans-serif;cursor:pointer;white-space:nowrap;transition:background .2s,transform .15s}
.mu-act button:hover{background:rgba(140,90,255,.26)}
.mu-act button:active{transform:scale(.95)}
.mu-act button.go{background:linear-gradient(100deg,#8b5cf6,#ff2bd6);border-color:transparent}
.mu-st{grid-column:2/-1;font-size:12px;color:#a99fd0;margin-top:-2px}
.mu-top{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
.mu-bridge{font-size:13px;font-weight:600;padding:9px 12px;border-radius:12px;background:rgba(10,7,24,.55);border:1px solid rgba(167,139,250,.18);color:#e6defc}
.mu-bridge.ok{border-color:rgba(52,211,153,.45)}
.mu-how{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px;font-size:13.5px;color:#d9d0f5}
.mu-how b{color:#fff}
.mu-how code{font-size:12.5px;padding:1px 6px;border-radius:6px;background:rgba(140,90,255,.18)}
.mu-warn{font-size:12.5px;color:#fcd34d}
@media (max-width:760px){.mu-slot{grid-template-columns:34px 1fr 1fr}.mu-slot .mu-src{grid-column:2/3}.mu-act{grid-column:3/4;justify-content:flex-end}}`;
  document.head.appendChild(st);
}
function ui(step){
  css(); if(!S) S=load();
  const n=S.count, used=S.slots.slice(0,n);
  const nicks=used.map(s=>nick(s.user).toLowerCase()).filter(Boolean), dup=nicks.length!==new Set(nicks).size;
  const tf=used.some(s=>s.src==="tikfinity"), br=used.some(s=>s.src==="bridge");
  const gameOpts=sel=>GAMES.map(g=>`<option value="${E(g.id)}" ${g.id===sel?"selected":""}>${E(g.icon||"")} ${E(g.name)}</option>`).join("");
  const rows=used.map((s,i)=>{const k=i+1;return `<div class="mu-slot" style="--mu:${COLORS[i]}">
      <span class="mu-n" title="Окно №${k}">${k}</span>
      <input type="text" data-mu-user="${k}" value="${E(s.user?"@"+s.user:"")}" placeholder="@ник аккаунта ${k}" aria-label="Ник TikTok, слот ${k}" autocomplete="off" spellcheck="false">
      <select data-mu-game="${k}" aria-label="Игра, слот ${k}">${gameOpts(s.game)}</select>
      <select class="mu-src" data-mu-src="${k}" aria-label="Источник событий, слот ${k}"><option value="bridge" ${s.src==="bridge"?"selected":""}>⚡ Мост</option><option value="tikfinity" ${s.src==="tikfinity"?"selected":""}>🎛 TikFinity</option></select>
      <span class="mu-act"><button type="button" class="go" data-mu-open="${k}" title="Открыть окно игры для этого аккаунта">🪟 Окно</button><button type="button" data-mu-copy="${k}" title="Скопировать ссылку для OBS или LIVE Studio">🔗</button></span>
      <span class="mu-st" data-mu-st="${k}"></span>
    </div>`}).join("");
  return `<details class="step adv mu-card" id="mu" ${S.open?"open":""}><summary class="step-h"><span class="n">${step||6}</span><h3>Мультиэфир: до 10 аккаунтов</h3><span class="mu-badge">${n} ${n===1?"окно":n<5?"окна":"окон"}</span><span class="chev" aria-hidden="true"></span></summary>
    <div class="adv-body">
      <p class="hint">Ведите эфиры сразу с нескольких TikTok-аккаунтов. У каждого аккаунта своё окно и своя игра: окно №1 для первого эфира, окно №2 для второго и так далее. Подарки, лайки и чат каждого эфира попадают только в его окно. Подарки и режим игры настраиваются в карточке этой игры выше.</p>
      <div class="field mu-field"><span>Сколько аккаунтов в эфире</span><div class="mu-count chips" role="group" aria-label="Сколько аккаунтов">${Array.from({length:MAX},(_,i)=>`<button type="button" class="chip" data-mu-count="${i+1}" aria-pressed="${i+1===n}">${i+1}</button>`).join("")}</div></div>
      <div class="mu-slots">${rows}</div>
      ${dup?`<p class="mu-warn">Один и тот же ник стоит в двух окнах. Так можно, но подарки придут в оба окна сразу.</p>`:""}
      <div class="mu-top"><span class="mu-bridge" id="muBridge"></span>
        <span class="mu-act"><button type="button" class="go" id="muAll">🪟 Открыть все окна</button><button type="button" id="muCopyAll">🔗 Все ссылки</button></span></div>
      ${br?`<ol class="mu-how">
        <li><b>Скачайте мост</b> один раз: <a href="${E(BRIDGE_ZIP)}" download>streamstorm-bridge.zip</a>. Распакуйте в любую папку.</li>
        <li>Запустите <b>start.bat</b>. В первый раз он попросит <a href="https://nodejs.org/" target="_blank" rel="noopener">Node.js</a>, если его нет, и сам поставит всё нужное. Окно моста держите открытым во время эфиров.</li>
        <li>Впишите ники, выберите игры и нажмите <b>«Открыть все окна»</b>. Мост сам подключится к каждому эфиру, как только аккаунт выйдет в LIVE.</li>
      </ol>`:""}
      <ol class="mu-how">
        <li>Лучше всего нажать 🔗 и вставить ссылку слота в «Браузер» OBS (1080×1920) или в «Ссылку» LIVE Studio со своим разрешением 1080×1920: так картинка чёткая, и TikTok не считает эфир записью экрана. <b>Захват окна</b> (окно называется <code>StreamStorm №N · @ник · Игра</code>) оставьте на крайний случай: маленькое окно растягивается в мыло.</li>
        <li>Если LIVE Studio не даёт запустить второй эфир на этом компьютере, ведите остальные аккаунты через OBS (ключ трансляции у каждого свой) или со второго компьютера. Окна игр всё равно открывайте здесь.</li>
        ${tf?`<li>🎛 <b>TikFinity</b> слушает только один аккаунт, тот, что подключён в самой TikFinity. Его можно выбрать только для одного окна, остальным нужен ⚡ мост.</li>`:""}
        <li>Если браузер открыл только одно окно, разрешите всплывающие окна для этого сайта (значок справа в адресной строке) и нажмите ещё раз.</li>
      </ol>
    </div></details>`;
}
function rerender(){
  if(rerender.busy) return;
  const old=document.getElementById("mu"); if(!old||!old.isConnected) return;
  rerender.busy=true; try{ if(document.activeElement&&old.contains(document.activeElement)) document.activeElement.blur(); }catch(e){}
  const step=(old.querySelector(".step-h .n")||{}).textContent;
  const t=document.createElement("div"); t.innerHTML=ui(step); try{ if(old.isConnected) old.replaceWith(t.firstElementChild); }finally{ rerender.busy=false; } bind();
}
function bind(){
  const root=document.getElementById("mu"); if(!root) return; if(!S) S=load();
  root.ontoggle=()=>{S.open=root.open;save();if(S.open)bridgeConnect()};
  root.querySelectorAll("[data-mu-count]").forEach(b=>b.onclick=()=>{S.count=+b.dataset.muCount;save();rerender();bridgeConnect()});
  root.querySelectorAll("[data-mu-user]").forEach(i=>{
    i.oninput=()=>{S.slots[+i.dataset.muUser-1].user=nick(i.value);save();paint()};
    i.onchange=()=>{const s=S.slots[+i.dataset.muUser-1];i.value=s.user?"@"+s.user:"";rerender()};
  });
  root.querySelectorAll("[data-mu-game]").forEach(sl=>sl.onchange=()=>{S.slots[+sl.dataset.muGame-1].game=sl.value;save()});
  root.querySelectorAll("[data-mu-src]").forEach(sl=>sl.onchange=()=>{const k=+sl.dataset.muSrc;
    if(sl.value==="tikfinity"){S.slots.forEach((s,i)=>{if(i!==k-1&&s.src==="tikfinity"){s.src="bridge";say("TikFinity теперь у окна №"+k+", окно №"+(i+1)+" переключено на мост")}})}
    S.slots[k-1].src=sl.value;save();rerender();bridgeConnect()});
  root.querySelectorAll("[data-mu-open]").forEach(b=>b.onclick=()=>{const r=openSlot(+b.dataset.muOpen);if(r===null)say("Браузер заблокировал окно. Разрешите всплывающие окна для сайта")});
  root.querySelectorAll("[data-mu-copy]").forEach(b=>b.onclick=()=>{const k=+b.dataset.muCopy,s=S.slots[k-1];if(!nick(s.user)){say("Слот №"+k+": впишите ник аккаунта");return}copy(slotURL(s,k),"Ссылка окна №"+k+" скопирована")});
  const all=root.querySelector("#muAll"); if(all) all.onclick=()=>{
    let ok=0,blocked=0,empty=0;
    for(let k=1;k<=S.count;k++){if(!nick(S.slots[k-1].user)){empty++;continue}const r=openSlot(k);if(r)ok++;else if(r===null)blocked++}
    if(blocked) say(`Открыто ${ok}, заблокировано ${blocked}. Разрешите всплывающие окна для сайта и нажмите ещё раз`);
    else if(empty&&!ok) say("Впишите ники аккаунтов");
    else say(`Открыто окон: ${ok}`+(empty?`, без ника: ${empty}`:""));
  };
  const ca=root.querySelector("#muCopyAll"); if(ca) ca.onclick=()=>{
    const lines=[];for(let k=1;k<=S.count;k++){const s=S.slots[k-1];if(nick(s.user))lines.push(`№${k} @${nick(s.user)} · ${gameOf(s).name}\n${slotURL(s,k)}`)}
    if(!lines.length){say("Впишите ники аккаунтов");return} copy(lines.join("\n\n"),"Ссылки всех окон скопированы");
  };
  paint(); if(S.open) bridgeConnect();
}
window.SSMulti={ui,bind,slotURL,winURL,state:()=>S||(S=load()),MAX,BRIDGE};
})();
