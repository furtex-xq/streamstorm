/* StreamStorm Plus — loaded by streamtools.js only when needed.
 * - Phone remote (h.rc = room code): Supabase Realtime broadcast channel "ssremote-<code>".
 *   The phone page /remote/ and the launcher's voice commands send {cmd,arg}; the game answers with its state every 2 s.
 * - Subathon timer (h.sub {m:start minutes, c:sec per coin, l:sec per 100 likes, f:sec per follow, cap:max hours, pos:"top"|"bottom"}).
 * - Viewer achievements (h.ach=1): badges stored in this OBS source, shown in the top and as a toast when earned.
 * - Skins (location.hash sk=<base64url JSON {logo,lp,ls,mas,mp,nm,fc}>): logo, mascot that thanks for gifts, name banner, frame colour.
 *   Skins live in the #hash so big pictures never reach the server.
 */
(function(){
"use strict";
const T=window.SSTools; if(!T||T.plus) return;
const C=T.config, h=C.h, esc=T.escH, fmt=T.fmt;
const P={}; T.plus=P;

// ---------- own layer, scaled like the HUD (1080×1920) ----------
const lay=document.createElement("div"); lay.id="ssp"; lay.setAttribute("aria-hidden","true");
const css=document.createElement("style"); css.id="ssp-css";
css.textContent=`#ssp{position:fixed;left:0;top:0;width:1080px;height:1920px;transform-origin:0 0;pointer-events:none;z-index:2147479000;font-family:Unbounded,Manrope,"Segoe UI",system-ui,sans-serif;color:#fff}
#ssp .sub{position:absolute;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:12px;padding:8px 22px 8px 12px;border-radius:30px;background:linear-gradient(180deg,rgba(26,16,58,.94),rgba(10,7,24,.94));box-shadow:0 8px 24px rgba(0,0,0,.5),inset 0 0 0 2px rgba(34,211,238,.65),0 0 26px rgba(34,211,238,.28);white-space:nowrap}
#ssp .sub.top{top:212px}#ssp .sub.bottom{bottom:300px}
#ssp .sub .ic{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:rgba(34,211,238,.2);font-size:24px}
#ssp .sub .lb{font-size:14px;font-weight:800;letter-spacing:.12em;color:#67e8f9;line-height:1}
#ssp .sub .tm{font-size:38px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1.05;letter-spacing:.02em}
#ssp .sub.low{box-shadow:0 8px 24px rgba(0,0,0,.5),inset 0 0 0 2px #f87171,0 0 30px rgba(248,113,113,.5)}
#ssp .sub.low .tm{color:#fecaca}
#ssp .sub.paused .tm{opacity:.55}
#ssp .sub.over{box-shadow:0 8px 24px rgba(0,0,0,.5),inset 0 0 0 2px #fbbf24,0 0 30px rgba(251,191,36,.5)}
#ssp .plus{position:absolute;left:50%;font-size:30px;font-weight:900;color:#5eead4;text-shadow:0 0 14px rgba(20,184,166,.9),0 3px 0 #134e4a;animation:sspUp 1.3s ease-out forwards;white-space:nowrap}
@keyframes sspUp{0%{transform:translate(-50%,14px) scale(.6);opacity:0}20%{transform:translate(-50%,0) scale(1.1);opacity:1}100%{transform:translate(-50%,-50px);opacity:0}}
#ssp .boost{position:absolute;top:212px;right:130px;padding:8px 16px;border-radius:24px;font-weight:900;font-size:22px;background:linear-gradient(100deg,#f59e0b,#ff2bd6);box-shadow:0 0 30px rgba(255,43,214,.6);animation:sspPulse 1s ease-in-out infinite}
@keyframes sspPulse{50%{transform:scale(1.06)}}
#ssp .logo{position:absolute;object-fit:contain;filter:drop-shadow(0 6px 16px rgba(0,0,0,.55))}
#ssp .mas{position:absolute;width:300px;height:300px;transform-origin:50% 100%}
#ssp .mas img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 10px 22px rgba(0,0,0,.6));animation:sspIdle 3.2s ease-in-out infinite;transform-origin:50% 100%}
#ssp .mas.jump img{animation:sspJump .7s cubic-bezier(.3,1.6,.5,1)}
@keyframes sspIdle{50%{transform:translateY(-10px) rotate(-2deg)}}
@keyframes sspJump{0%{transform:scale(1,1)}25%{transform:scale(1.15,.85)}55%{transform:translateY(-60px) scale(.92,1.1)}100%{transform:none}}
#ssp .mas .bb{position:absolute;bottom:92%;left:50%;transform:translateX(-50%) scale(.6);opacity:0;transition:.25s;max-width:420px;padding:12px 18px;border-radius:20px;background:#fff;color:#1a1033;font-weight:800;font-size:22px;line-height:1.2;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ssp .mas .bb.on{opacity:1;transform:translateX(-50%) scale(1)}
#ssp .nmb{position:absolute;left:50%;transform:translateX(-50%);bottom:86px;padding:10px 28px;border-radius:30px;font-weight:900;font-size:30px;letter-spacing:.04em;background:linear-gradient(100deg,var(--fc,#7c4dff),#ff2bd6);box-shadow:0 8px 26px rgba(0,0,0,.45);white-space:nowrap;max-width:860px;overflow:hidden;text-overflow:ellipsis}
#ssp .frm{position:absolute;inset:0;border:10px solid var(--fc,#8b5cf6);border-radius:28px;box-shadow:inset 0 0 40px var(--fc,#8b5cf6),0 0 40px var(--fc,#8b5cf6);opacity:.9}
#ssp .bdg{font-size:14px;margin-left:2px;flex:none;letter-spacing:-.1em}
#ssp .end{position:absolute;top:620px;left:120px;right:120px;padding:34px 30px;border-radius:32px;text-align:center;background:linear-gradient(170deg,rgba(40,22,92,.97),rgba(12,8,30,.97));box-shadow:0 20px 60px rgba(0,0,0,.6),inset 0 0 0 2px #fbbf24;transition:.4s;opacity:0;transform:scale(.8)}
#ssp .end.on{opacity:1;transform:none}
#ssp .end b{display:block;font-size:46px;font-weight:900;margin:12px 0 8px}
#ssp .end span{font-size:22px;font-weight:700;color:#c4b5fd}
#ssp [hidden]{display:none!important}`;
document.head.appendChild(css);
(document.body||document.documentElement).appendChild(lay);
const fit=()=>{ const sc=Math.min(innerWidth/1080,innerHeight/1920); lay.style.transform=`translate(${(innerWidth-1080*sc)/2}px,${(innerHeight-1920*sc)/2}px) scale(${sc})`; };
addEventListener("resize",fit); fit();
const add=html=>{ const d=document.createElement("div"); d.innerHTML=html; const n=d.firstElementChild; lay.appendChild(n); return n; };
const ls={get(k){ try{ return JSON.parse(localStorage.getItem(k)||"null"); }catch(e){ return null; } },set(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }};
const clock=s=>{ s=Math.max(0,Math.ceil(s)); const hh=Math.floor(s/3600), mm=Math.floor(s%3600/60), ss=s%60; return (hh?hh+":"+String(mm).padStart(2,"0"):String(mm))+":"+String(ss).padStart(2,"0"); };
const game=(location.pathname.match(/games\/([^/]+)/)||[])[1]||"";
const inPlaylist=/[?&]plist=1/.test(location.search);

// ---------- x2 bonus pill ----------
const bo=add(`<div class="boost" hidden></div>`);
setInterval(()=>{ const l=T.boostLeft; bo.hidden=!l; if(l) bo.textContent=`⚡ x2 · ${Math.ceil(l/1000)}`; },250);

// ---------- subathon ----------
const SUB={el:null,st:null};
function subCfg(){ const s=h.sub; return {m:Math.max(1,+s.m||60),c:Math.max(0,+s.c||0),l:Math.max(0,+s.l||0),f:Math.max(0,+s.f||0),cap:Math.max(0,+s.cap||0),pos:s.pos==="bottom"?"bottom":"top"}; }
function subSave(){ ls.set("sst_sub_v1",SUB.st); }
function subReset(){ const c=subCfg(); SUB.st={sig:JSON.stringify(h.sub),start:Date.now(),end:Date.now()+c.m*60e3,paused:0,left:0,added:0,over:0}; subSave(); subDraw(); }
function subLeft(){ const s=SUB.st; return s.paused?s.left:Math.max(0,(s.end-Date.now())/1000); }
function subAdd(sec,silent){
  const s=SUB.st; if(!s||s.over||!(sec>0)) return; const c=subCfg();
  if(c.cap>0){ const room=c.cap*3600-(s.end-s.start)/1000; sec=Math.min(sec,Math.max(0,room)); if(sec<=0) return; }
  if(s.paused) s.left+=sec; s.end+=sec*1000; s.added+=sec; subSave();
  if(!silent&&sec>=1){ const p=add(`<div class="plus" style="${c.pos==="top"?"top:290px":"bottom:390px"}">+${sec>=60?Math.floor(sec/60)+" мин"+(Math.round(sec%60)?" "+Math.round(sec%60)+" с":""):Math.round(sec)+" с"}</div>`); setTimeout(()=>p.remove(),1300); }
  subDraw();
}
function subPause(on){ const s=SUB.st; if(!s||s.over) return; on=on===undefined?!s.paused:!!on; if(on===!!s.paused) return;
  if(on){ s.left=subLeft(); s.paused=1; } else { s.end=Date.now()+s.left*1000; s.paused=0; } subSave(); subDraw(); T.toast(on?"⏸ Таймер сабатона на паузе":"▶ Таймер сабатона снова идёт"); }
function subDraw(){
  const s=SUB.st, el=SUB.el; if(!s||!el) return; const left=subLeft();
  el.classList.toggle("low",!s.over&&left<300); el.classList.toggle("paused",!!s.paused); el.classList.toggle("over",!!s.over);
  el.querySelector(".lb").textContent=s.over?"САБАТОН ОКОНЧЕН":s.paused?"САБАТОН · ПАУЗА":"САБАТОН · ДАРИ = ДОЛЬШЕ";
  el.querySelector(".tm").textContent=s.over?"0:00":clock(left);
}
function subEnd(){ const s=SUB.st; s.over=1; subSave(); subDraw();
  const e=add(`<div class="end"><div style="font-size:60px">⏱</div><b>Сабатон окончен</b><span>Эфир длился ${clock((Date.now()-s.start)/1000)}, чат добавил ${clock(s.added)}. Спасибо</span></div>`);
  requestAnimationFrame(()=>e.classList.add("on")); try{ T.confetti(); }catch(_){} setTimeout(()=>{ e.classList.remove("on"); setTimeout(()=>e.remove(),500); },12000); }
function subInit(){
  const c=subCfg(), old=ls.get("sst_sub_v1");
  SUB.st=old&&old.sig===JSON.stringify(h.sub)&&(!old.over||Date.now()-old.end<3600e3)?old:null; if(!SUB.st) subReset();
  SUB.el=add(`<div class="sub ${c.pos}"><span class="ic">⏱</span><span><div class="lb"></div><div class="tm"></div></span></div>`);
  setInterval(()=>{ if(!SUB.st.over&&!SUB.st.paused&&subLeft()<=0) subEnd(); subDraw(); },500); subDraw();
  T.on(e=>{ const c=subCfg(); if(e.type==="gift") subAdd(e.coins*c.c); else if(e.type==="like") subAdd(e.n/100*c.l,true); else if(e.type==="follow") subAdd(c.f); });
}

// ---------- achievements ----------
const ACH=[ // id, icon, name, test(v)
  ["first","🎁","Первый подарок",v=>v.g>=1],
  ["fan","💎","Меценат: 1000 монет",v=>v.c>=1000],
  ["legend","👑","Легенда: 10 000 монет",v=>v.c>=10000],
  ["row3","🔥","3 эфира подряд",v=>v.row>=3],
  ["row10","🏆","10 эфиров подряд",v=>v.row>=10],
  ["ten","🎖","10 эфиров со стримером",v=>v.days>=10],
  ["chat","💬","Душа чата: 200 сообщений",v=>v.m>=200],
  ["likes","❤","Лайкомёт: 10 000 лайков",v=>v.l>=10000],
  ["early","🌅","Ранняя пташка: первым в эфире",v=>v.early>=1]];
P.ACH=ACH.map(a=>({id:a[0],ic:a[1],name:a[2]}));
const AC={s:null,dirty:0,lastEv:0};
const dayId=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
function achInit(){
  AC.s=ls.get("sst_ach_v1")||{v:{},lastEv:0}; AC.lastEv=AC.s.lastEv||0;
  T.badge=id=>{ const v=AC.s.v[id]; if(!v||!v.b) return ""; const bs=ACH.filter(a=>v.b.includes(a[0])).slice(-3).map(a=>a[1]).join(""); return bs?`<span class="bdg" style="font-size:14px;margin-left:2px;flex:none">${bs}</span>`:""; };
  T.on(achTap);
  setInterval(()=>{ if(AC.dirty){ AC.dirty=0; const ks=Object.keys(AC.s.v); if(ks.length>4000) ks.sort((a,b)=>(AC.s.v[a].at||0)-(AC.s.v[b].at||0)).slice(0,ks.length-3000).forEach(k=>delete AC.s.v[k]); ls.set("sst_ach_v1",AC.s); } },3000);
}
function achTap(e){
  if(!e.u||!e.u.id) return; const now=Date.now(), today=dayId();
  const fresh=now-AC.lastEv>2*3600e3; AC.lastEv=now; AC.s.lastEv=now; // first event after a 2 h break opens a new stream
  const v=AC.s.v[e.u.id]||(AC.s.v[e.u.id]={c:0,g:0,m:0,l:0,days:0,row:0,day:0,early:0,b:""});
  v.n=e.u.name; v.at=now;
  if(v.day!==today){ v.row=v.day===today-1?v.row+1:1; v.day=today; v.days++; }
  if(fresh&&(e.type==="chat"||e.type==="gift")) v.early++;
  if(e.type==="gift"){ v.c+=e.coins; v.g+=e.count||1; } else if(e.type==="chat") v.m++; else if(e.type==="like") v.l+=e.n;
  for(const [id,ic,name,test] of ACH){ if(v.b.split(",").includes(id)) continue; if(test(v)){ v.b=(v.b?v.b+",":"")+id; T.toast(`${ic} ${e.u.name}: значок «${name}»`); } }
  AC.dirty=1;
}

// ---------- skins (from #sk=) ----------
function skinCfg(){ const m=location.hash.match(/[#&]sk=([^&]+)/); if(!m) return null; try{ return T.decode(m[1]); }catch(e){ return null; } }
const okImg=u=>typeof u==="string"&&/^(https:\/\/|data:image\/(png|jpeg|webp|gif);base64,)/i.test(u);
function corner(p,size,mx,my){ const s={tl:`left:${mx}px;top:${my}px`,tr:`right:${mx}px;top:${my}px`,bl:`left:${mx}px;bottom:${my}px`,br:`right:${mx}px;bottom:${my}px`,ml:`left:${mx}px;top:${960-size/2}px`,mr:`right:${mx}px;top:${960-size/2}px`}; return s[p]||s.tl; }
function skinInit(sk){
  if(!sk) return; const fc=/^#[0-9a-f]{3,8}$/i.test(sk.fc||"")?sk.fc:"";
  if(fc) lay.style.setProperty("--fc",fc);
  if(fc&&sk.fr) add(`<div class="frm"></div>`);
  if(okImg(sk.logo)){ const s=Math.max(60,Math.min(420,+sk.ls||160)); const im=add(`<img class="logo" alt="" style="width:${s}px;height:${s}px;${corner(sk.lp||"tr",s,28,sk.lp&&sk.lp[0]==="b"?320:230)};opacity:${Math.max(.2,Math.min(1,+sk.lo||1))}">`); im.src=sk.logo; }
  if(sk.nm) add(`<div class="nmb">${esc(String(sk.nm).slice(0,40))}</div>`);
  if(okImg(sk.mas)){
    const s=Math.max(140,Math.min(460,+sk.ms||280)), m=add(`<div class="mas" style="width:${s}px;height:${s}px;${corner(sk.mp||"bl",s,10,sk.mp&&sk.mp[0]==="t"?240:300)}"><div class="bb"></div><img alt=""></div>`);
    m.querySelector("img").src=sk.mas; const bb=m.querySelector(".bb"); let t=0, busy=0;
    T.on(e=>{ if(e.type!=="gift"&&e.type!=="follow") return; const now=Date.now(); if(now-busy<1500) return; busy=now;
      m.classList.remove("jump"); void m.offsetWidth; m.classList.add("jump");
      bb.textContent=e.type==="gift"?`Спасибо, ${e.u.name}`:`${e.u.name}, привет`; bb.classList.add("on"); clearTimeout(t); t=setTimeout(()=>bb.classList.remove("on"),2600); });
  }
}

// ---------- phone remote (Supabase Realtime broadcast) ----------
const RT_URL="https://bxkdvddbjusbcjnzktry.supabase.co", RT_KEY="sb_publishable_loLJqmab1TolWXLIdIrgHA_AlyghDQF";
const R={ws:null,ref:0,hb:0,topic:"",seen:new Set()};
function rtSend(event,payload){ try{ if(R.ws&&R.ws.readyState===1) R.ws.send(JSON.stringify({topic:R.topic,event,payload,ref:String(++R.ref)})); }catch(e){} }
function bc(ev,payload){ rtSend("broadcast",{type:"broadcast",event:ev,payload}); }
function rtConnect(){
  try{ R.ws=new WebSocket(RT_URL.replace(/^http/,"ws")+"/realtime/v1/websocket?apikey="+encodeURIComponent(RT_KEY)+"&vsn=1.0.0"); }catch(e){ return; }
  R.ws.onopen=()=>{ rtSend("phx_join",{config:{broadcast:{self:false,ack:false},presence:{key:""},private:false}}); clearInterval(R.hb); R.hb=setInterval(()=>{ try{ R.ws.send(JSON.stringify({topic:"phoenix",event:"heartbeat",payload:{},ref:String(++R.ref)})); }catch(e){} },25000); setTimeout(state,300); };
  R.ws.onmessage=e=>{ try{ const m=JSON.parse(e.data); if(m.event!=="broadcast"||!m.payload||m.payload.event!=="c") return; onCmd(m.payload.payload||{}); }catch(_){} };
  R.ws.onclose=()=>{ clearInterval(R.hb); setTimeout(rtConnect,3000); };
  R.ws.onerror=()=>{ try{ R.ws.close(); }catch(_){} };
}
function onCmd(p){
  if(!p.cmd) return; if(p.id){ if(R.seen.has(p.id)) return; R.seen.add(p.id); if(R.seen.size>200) R.seen.clear(); }
  if(p.to&&p.to!==game&&!(p.to==="playlist"&&inPlaylist)) return;
  run(String(p.cmd),p.arg); bc("ack",{id:p.id||"",cmd:p.cmd,game}); setTimeout(state,150);
}
function run(c,arg){
  if(c==="next"){ if(inPlaylist) try{ parent.postMessage({type:"ss-next"},"*"); }catch(_){} else T.toast("Следующая игра работает в плейлисте"); return; }
  if(c==="sub+"){ if(SUB.st){ SUB.st.over=0; subAdd(Math.max(1,+arg||300)); } else T.toast("Сабатон выключен в лаунчере"); return; }
  if(c==="sub-"){ if(SUB.st&&!SUB.st.over){ const s=Math.max(1,+arg||300); if(SUB.st.paused) SUB.st.left=Math.max(1,SUB.st.left-s); SUB.st.end-=s*1000; subSave(); subDraw(); } return; }
  if(c==="subpause"){ subPause(arg); return; }
  if(c==="subreset"){ if(h.sub){ subReset(); T.toast("⏱ Сабатон начат заново"); } return; }
  T.cmd(c,arg);
}
P.run=run;
function state(){
  if(!h.rc) return; const st=T.hud.st||{}, g=h.goal;
  const top=Object.values(st.top||{}).sort((a,b)=>b.c-a.c).slice(0,3).map(r=>[r.n,Math.round(r.c)]);
  bc("s",{game,pl:inPlaylist?1:0,paused:T.hud.paused?1:0,boost:Math.ceil(T.boostLeft/1000),
    sub:SUB.st?{left:Math.round(subLeft()),paused:SUB.st.paused?1:0,over:SUB.st.over?1:0,added:Math.round(SUB.st.added)}:null,
    goal:g?{type:g.type,v:Math.round(st.v||0),lvl:st.lvl||0,title:g.title||"",svc:st.svc||""}:null,top,keys:C.h.keys?1:0,t:Date.now()});
}
function rcInit(){ R.topic="realtime:ssremote-"+String(h.rc).toLowerCase().replace(/[^a-z0-9]/g,""); rtConnect(); setInterval(state,2000);
  addEventListener("message",e=>{ const d=e.data; if(d&&d.type==="ss-cmd"&&d.cmd) run(String(d.cmd),d.arg); }); }

// ---------- boot ----------
try{ if(h.sub) subInit(); }catch(e){}
try{ if(h.ach) achInit(); }catch(e){}
try{ skinInit(skinCfg()); }catch(e){}
try{ if(h.rc) rcInit(); else addEventListener("message",e=>{ const d=e.data; if(d&&d.type==="ss-cmd"&&d.cmd) run(String(d.cmd),d.arg); }); }catch(e){}
try{ T.hudDraw(); }catch(e){}
})();
