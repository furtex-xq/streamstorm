/* StreamStorm Plus — loaded by streamtools.js only when needed.
 * - Phone remote (h.rc = room code): room.js, Supabase Realtime broadcast channel "ssremote-<code>".
 *   The phone page /remote/ and the launcher send «c» {cmd,arg,id,w}; the game answers «ack» and, while somebody listens, its state «s» and the video list «vl».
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
const ME=(document.currentScript&&document.currentScript.src)||"../_tools/ssplus.js";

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
#ssp .brk{position:absolute;left:110px;right:110px;top:560px;padding:44px 30px 40px;border-radius:44px;display:flex;flex-direction:column;align-items:center;text-align:center;background:linear-gradient(170deg,rgba(46,22,110,.97),rgba(12,8,30,.97));box-shadow:0 24px 70px rgba(0,0,0,.6),inset 0 0 0 3px #a855f7,0 0 60px rgba(168,85,247,.5);opacity:0;transform:scale(.86);transition:.4s cubic-bezier(.2,.9,.3,1.2)}
#ssp .brk.on{opacity:1;transform:none}#ssp .brk span{font-size:84px;line-height:1}#ssp .brk b{font-size:48px;font-weight:900;margin-top:10px}#ssp .brk i{font-style:normal;font-size:132px;font-weight:900;line-height:1.1;font-variant-numeric:tabular-nums;background:linear-gradient(90deg,#22d3ee,#a855f7 50%,#ff2bd6);-webkit-background-clip:text;background-clip:text;color:transparent}#ssp .brk em{font-style:normal;font-size:28px;font-weight:700;color:#d8ccff}
#ssp .brk.yh{top:818px;left:22px;right:22px;padding:26px 30px;border-radius:26px}#ssp .brk.yv{left:60px;right:262px}
#ssp .boost.yh{top:838px;right:44px}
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
const bo=add(`<div class="boost${T.hud.yt==="h"?" yh":""}" hidden></div>`);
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

// ---------- break card: «Перерыв 5:00», the game stands still and goes on by itself ----------
const BRK={el:null,end:0,iv:0,was:false};
function brk(min){ min=Math.max(0,Math.min(60,+min||0)); clearInterval(BRK.iv);
  if(!min){ if(!BRK.end) return; BRK.end=0; if(BRK.el){ const e=BRK.el; BRK.el=null; e.classList.remove("on"); setTimeout(()=>e.remove(),500); } if(!BRK.was) T.setPause(false); return; }
  if(!BRK.end) BRK.was=!!T.hud.paused; BRK.end=Date.now()+min*60e3; if(T.hud.raf) T.setPause(true);
  if(!BRK.el){ BRK.el=add(`<div class="brk${T.hud.yt==="h"?" yh":T.hud.yt==="v"?" yv":""}"><span>☕</span><b>Перерыв</b><i></i><em>Скоро продолжим</em></div>`); lay.classList.add("brkon"); requestAnimationFrame(()=>BRK.el&&BRK.el.classList.add("on")); }
  const tick=()=>{ const l=Math.ceil((BRK.end-Date.now())/1000); if(l<=0){ brk(0); T.toast("▶ Продолжаем"); tell(); return; } if(BRK.el) BRK.el.querySelector("i").textContent=clock(l); }; BRK.iv=setInterval(tick,500); tick(); }

// ---------- phone remote: room «ssremote-<code>» (room.js), the page /remote/ and the launcher ----------
// Our window answers only while somebody listens (fresh «hi»): state «s» on change, at most every 1.5 s, and every 8 s when nothing moves.
const Q=new URLSearchParams(location.search), DEMO=(Q.get("src")||"demo").toLowerCase()==="demo", PV=DEMO&&window.parent!==window; // PV: preview inside the launcher, the launcher passes the words both ways
const R={room:null,w:"",ears:{p:0,l:0},seen:new Set(),ev:[],evN:0,evOut:0,top:{},tot:{c:0,g:0,l:0,f:0,m:0,t:Date.now()},last:"",at:0,rev:-1,busy:0};
const G=n=>{ try{ return (0,eval)(n); }catch(e){ return undefined; } }; // games keep their round in top-level variables
const tx=(ev,p)=>{ if(PV){ try{ window.parent.postMessage({type:"ss-rt",ev,p},"*"); }catch(e){} return true; } return !!(R.room&&R.room.send(ev,p)); };
function rx(ev,p){ if(ev==="hi"){ const k=p.f==="p"?"p":"l", fresh=Date.now()-R.ears[k]>25000; R.ears[k]=Date.now(); if(fresh||p.need){ R.last=""; R.rev=-1; R.evOut=Math.max(0,R.evN-12); tell(); } }
  else if(ev==="c") onCmd(p);
  else if(ev==="s"&&p.w===R.w&&!PV){ R.w=wid(true); R.last=""; } } // two windows got one name (a copied tab): take another
function wid(anew){ const slot=Q.get("slot")||""; let id=""; try{ id=!anew&&!DEMO&&sessionStorage.getItem("ssr_w")||""; }catch(e){} if(!id){ id=(slot?"n"+slot+"-":"")+Math.random().toString(36).slice(2,8); if(!DEMO) try{ sessionStorage.setItem("ssr_w",id); }catch(e){} } return id; }
const video=()=>window.SSVideo&&SSVideo.state&&SSVideo.active?SSVideo:null;
function round(){ const n=[G("roundN"),G("round"),G("gameN"),G("matchN"),G("raceN"),G("flightN"),G("runN")].find(v=>typeof v==="number"&&v>0), t=G("phaseT"), ph=G("phase"), b=G("banner");
  return {n:n||0,t:typeof t==="number"&&t>0&&t<3600?Math.ceil(t):0,ph:typeof ph==="string"?ph.slice(0,10):"",b:b&&b.title?String(b.title).slice(0,40):""}; }
const VAL=["floors","score","pts","points","power","dist","progress","coins","army","cells","total","size","len","hp","h","v"];
function teams(){ const t=[G("teams"),G("sides")].find(x=>Array.isArray(x)&&x.length>1&&x.length<9&&x[0]&&typeof x[0]==="object"&&(x[0].name||x[0].n)); if(!t) return [];
  return t.map(o=>{ const k=VAL.find(f=>typeof o[f]==="number"&&isFinite(o[f])); return [String(o.name||o.n||"").slice(0,16),String(o.color||o.c||"#a78bfa").slice(0,24),k?Math.round(o[k]*10)/10:0]; }); }
function snap(){ const st=T.hud.st||{}, g=h.goal, F=window.SSFX, v=video();
  return {v:2,w:R.w,game,demo:DEMO?1:0,pl:inPlaylist?1:0,slot:+Q.get("slot")||0,user:String(Q.get("user")||"").slice(0,30),yt:T.hud.yt||"",paused:T.hud.paused?1:0,boost:Math.ceil(T.boostLeft/1000),brk:BRK.end?Math.max(0,Math.ceil((BRK.end-Date.now())/1000)):0,
    sub:SUB.st?{left:Math.round(subLeft()),paused:SUB.st.paused?1:0,over:SUB.st.over?1:0,added:Math.round(SUB.st.added)}:null,
    goal:g?{type:g.type,v:Math.round(st.v||0),n:Math.round(+g.n||0),lvl:st.lvl||0,title:String(g.title||"").slice(0,90),svc:st.svc||""}:null,bat:h.battle&&h.battle.room?1:0,
    top:Object.values(DEMO?R.top:st.top||{}).sort((a,b)=>b.c-a.c).slice(0,5).map(r=>[String(r.n||"").slice(0,24),Math.round(r.c)]),rnd:round(),tm:teams(),tot:[R.tot.c,R.tot.g,R.tot.l,R.tot.f,R.tot.m,Math.round((Date.now()-R.tot.t)/1000)],
    fx:F?{on:+F.cfg.on?1:0,int:+F.cfg.int||1}:null,vid:v?v.state():null,vk:window.SS_BG&&SS_BG.licensed&&SS_BG.licensed()?1:0,sc:String((window.SS_LICENSE||{}).scope||"").slice(0,30),keys:h.keys?1:0,t:Date.now()}; }
// what counts as a change: clocks and the video position run on the phone by themselves
function sign(s){ const v=s.vid; return JSON.stringify([s.paused,s.boost>0,s.brk>0,s.goal,s.top,s.tot.slice(0,5),s.rnd.n,s.rnd.ph,s.rnd.b,s.tm,s.fx,v&&[v.st,v.i,v.n,v.id,v.title,v.d>0,v.rate,v.snd,v.vol,v.rep,v.shf,v.fit,v.err,v.block],s.sub&&[s.sub.paused,s.sub.over]]); }
const heard=ms=>Date.now()-R.ears.p<ms||Date.now()-R.ears.l<ms*1.8;
function tell(quick){ if(!h.rc||!heard(25000)) return; const now=Date.now(), s=snap(), k=sign(s), phone=now-R.ears.p<25000;
  if(!quick&&k===R.last&&now-R.at<(phone?8000:20000)) return; if(!quick&&k!==R.last&&now-R.at<(phone?1500:6000)) return;
  s.ev=R.ev.filter(e=>e[0]>R.evOut).slice(-8); if(!tx("s",s)) return; R.evOut=R.evN; R.last=k; R.at=now;
  const v=video(); if(v&&v.rev!==R.rev){ R.rev=v.rev; tx("vl",{w:R.w,rev:v.rev,items:v.list(),set:{snd:s.vid.snd,vol:s.vid.vol,rep:s.vid.rep,shf:s.vid.shf,fit:s.vid.fit,prem:s.vid.prem},at:s.vid.at,by:R.by||""}); R.by=""; } }
function onCmd(p){
  if(!p.cmd) return; if(p.id){ if(R.seen.has(p.id)) return; R.seen.add(p.id); if(R.seen.size>300) R.seen=new Set([...R.seen].slice(-100)); }
  if(p.w&&p.w!==R.w) return; if(p.to&&p.to!==game&&!(p.to==="playlist"&&inPlaylist)) return;
  let msg=""; R.by=p.by||"p"; try{ msg=run(String(p.cmd),p.arg)||""; }catch(e){ msg="Не получилось"; } tx("ack",{id:p.id||"",cmd:p.cmd,w:R.w,game,msg}); setTimeout(()=>tell(true),120); }
// finish the round now: most games by their own clock, some by their own rule
const LEAD="finishDuel(sides[0].score===sides[1].score?-1:sides[0].score>sides[1].score?0:1)";
const FIN={"lava-rising":"endRound()","throne":"endRound()","duel-summit":LEAD,"help-or-hinder":"dist=CONFIG.distance-1","bubble-pop":"pop(topList(round,1)[0]||{id:'chat',name:'Чат'})",
  "gift-car":"fuel=0;bankF=0;V=0;backQ=0;rocket=0;stopT=2",
  "hot-bomb":"flying=null;for(let i=0;i<20&&phase==='play';i++){teams[holder].lives=1;explode()}",
  "boarding":"if(phase==='board'){if(!onboard()&&queue[0])place(queue[0],'eco');for(const p of walkers){p.x=p.seat.x;p.y=p.seat.y;p.wp=[]}}phaseT=.1"};
function finish(){ const ph=String(G("phase")||""), play=!/^(lobby|end|pause|roundEnd|matchEnd)$/.test(ph); if(T.hud.paused) T.setPause(false); if(play&&FIN[game]) (0,eval)(FIN[game]); else if(typeof G("phaseT")==="number") (0,eval)("phaseT=.1"); else return "В этой игре раунд кончается сам"; return ""; }
// another game in the same OBS source: exact link from the launcher when it is open, otherwise only the common settings
const KEEP=["src","user","key","ws","q","obs","slot","st","ax"], VID=["bg","yl","ylv","ylr","yls","ylf","ylp","bgs","bgo","bgu"]; let gt=0;
function go(id,url,vid,look){ if(!/^[a-z0-9-]{3,30}$/.test(id)) return "Нет такой игры"; const to=new URL("../"+id+"/",location.href); let n=null; if(url){ try{ const u=new URL(url,location.href); if(u.pathname.replace(/index\.html$/,"")===to.pathname) n=u.searchParams; }catch(e){} }
  const had=n; n=n||new URLSearchParams(); KEEP.forEach(k=>{ if(Q.has(k)&&(!had||!/^(q|st|ax)$/.test(k)||!n.has(k))) n.set(k,Q.get(k)); });
  const v=vid||(Q.get("bg")==="youtube"?Object.fromEntries(VID.filter(k=>Q.has(k)).map(k=>[k,Q.get(k)])):null); if(v||n.get("bg")==="youtube") VID.forEach(k=>n.delete(k)); if(v) for(const k in v) n.set(k,v[k]);
  to.search=n.toString(); to.hash=location.hash; jump(id,n,to,look,!!had); return ""; }
// inside the playlist of games the page around us changes the game, look=1: same game, only the video window is switched on or off
function jump(id,n,to,look,full){ if(inPlaylist){ try{ window.parent.postMessage({type:"ss-goto",id,q:n.toString(),look:look?1:0,full:full?1:0},"*"); }catch(e){} } else location.replace(to.href); }
function run(c,arg){
  if(c==="next"){ if(inPlaylist) try{ parent.postMessage({type:"ss-next"},"*"); }catch(_){} else return "Следующая игра работает в плейлисте игр"; return; }
  if(c==="game"){ const id=String(arg||""); if(!/^[a-z0-9-]{3,30}$/.test(id)) return "Нет такой игры"; clearTimeout(gt); gt=setTimeout(()=>go(id),PV?60:1400); return; } // the launcher answers with «goto» and the full link
  if(c==="goto"){ clearTimeout(gt); return arg&&arg.id?go(String(arg.id),arg.url,arg.vid):""; }
  if(c==="video"){ // switch the stream layout: with the video window or without it
    if(arg&&arg.on){ const M=arg.p&&typeof arg.p==="object"?arg.p:{}, v={bg:"youtube"}; VID.forEach(k=>{ if(k!=="bg"&&M[k]!=null) v[k]=String(M[k]).slice(0,4000); }); return go(game,location.href,v,1); }
    const n=new URLSearchParams(Q); VID.forEach(k=>n.delete(k)); const u=new URL(location.href); u.search=n.toString(); jump(game,n,u,1); return; }
  if(c.startsWith("v.")){ const v=video(); return v?v.cmd(c.slice(2),arg):"Окно с видео выключено"; }
  if(c==="end") return finish();
  if(c==="round"&&!(h.battle&&h.battle.room)&&!(h.goal&&h.goal.type==="svc")) return "Батл и «Стример против чата» выключены в лаунчере";
  if(c==="brk"){ brk(arg); return; }
  if(c==="fx"){ const F=window.SSFX; if(!F) return "Эффекты не загрузились"; if(!document.getElementById("ssfx")) F.mount(); let id=String(arg||""); if(id==="rnd"){ const l=F.list.filter(e=>e.tier!=="s"); id=l[Math.floor(Math.random()*l.length)].id; } F.play(id,{name:""}); return; }
  if(c==="fxset"){ const F=window.SSFX; if(!F||!arg) return ""; F.setConfig({on:arg.on===undefined?F.cfg.on:arg.on?1:0,int:arg.int===undefined?F.cfg.int:+arg.int}); if(+F.cfg.on&&!document.getElementById("ssfx")) F.mount(); return; }
  if(c==="fxclear"){ window.SSFX&&SSFX.clear(); return; }
  if(c==="pause"&&BRK.end){ brk(0); return; }
  if(c==="sub+"){ if(SUB.st){ SUB.st.over=0; subAdd(Math.max(1,+arg||300)); } else T.toast("Сабатон выключен в лаунчере"); return; }
  if(c==="sub-"){ if(SUB.st&&!SUB.st.over){ const s=Math.max(1,+arg||300); if(SUB.st.paused) SUB.st.left=Math.max(1,SUB.st.left-s); SUB.st.end-=s*1000; subSave(); subDraw(); } return; }
  if(c==="subpause"){ subPause(arg); return; }
  if(c==="subreset"){ if(h.sub){ subReset(); T.toast("⏱ Сабатон начат заново"); } return; }
  T.cmd(c,arg);
}
P.run=run; P.snap=snap;
// the playlist takes this page away: the next game keeps our name in the room, so go quiet and do not say «bye»
P.leave=()=>{ R.off=1; try{ window.SSVideo&&SSVideo.leave&&SSVideo.leave(); }catch(e){} try{ R.room&&R.room.leave(); }catch(e){} R.room=null; };
// counters and the feed of the phone; in a demo the bots call the game's own onGift / onLike, so listen there
function feed(e){ const t=R.tot, u=e.u||{}, nm=String(u.name||"").slice(0,24); if(e.type==="gift"){ const c=Math.round(e.coins||0), n=e.count||1; t.c+=c; t.g+=n; R.ev.push([++R.evN,"g",nm,String(e.gift||"").slice(0,24),c,n]); if(nm){ const r=R.top[u.id||nm]||(R.top[u.id||nm]={n:nm,c:0}); r.c+=c; } }
  else if(e.type==="like") t.l+=e.n||1; else if(e.type==="follow"){ t.f++; R.ev.push([++R.evN,"f",nm]); } else if(e.type==="chat") t.m++; if(R.ev.length>20) R.ev.shift(); }
function rcInit(){ R.w=wid(); T.on(e=>{ if(!DEMO||!/^(gift|like)$/.test(e.type)) feed(e); });
  if(DEMO) setTimeout(()=>{ const g=window.onGift, l=window.onLike; if(typeof g==="function") window.onGift=function(u,unit,count,name){ try{ if(!window.__giftReplay) feed({type:"gift",u,coins:(+unit||1)*Math.max(1,+count||1),count:Math.max(1,+count||1),gift:name}); }catch(e){} return g.apply(this,arguments); }; if(typeof l==="function") window.onLike=function(u,n){ try{ feed({type:"like",u,n:+n||1}); }catch(e){} return l.apply(this,arguments); }; },300);
  if(PV){ addEventListener("message",e=>{ const d=e.data; if(d&&d.type==="ss-rt"&&e.source===window.parent) rx(String(d.ev),d.p||{}); }); tx("hi",{f:"g",w:R.w}); }
  else { const start=()=>{ R.room=SSRoom.join(h.rc,{on:rx,state:ok=>{ if(ok){ R.last=""; tx("hi",{f:"g",w:R.w}); } }}); };
    if(window.SSRoom) start(); else { const s=document.createElement("script"); s.src=ME.replace(/ssplus\.js.*$/,"room.js?v=1"); s.onload=start; document.head.appendChild(s); } addEventListener("pagehide",()=>{ if(!R.off) tx("bye",{w:R.w}); }); }
  setInterval(()=>tell(),500); const hook=setInterval(()=>{ if(window.SSVideo&&SSVideo.onChange){ clearInterval(hook); SSVideo.onChange(()=>tell(true)); } },1000);
}

// ---------- boot ----------
try{ if(h.sub) subInit(); }catch(e){}
try{ if(h.ach) achInit(); }catch(e){}
try{ skinInit(skinCfg()); }catch(e){}
try{ if(h.rc) rcInit(); }catch(e){}
addEventListener("message",e=>{ const d=e.data; if(d&&d.type==="ss-cmd"&&d.cmd) try{ run(String(d.cmd),d.arg); }catch(_){} });
try{ T.hudDraw(); }catch(e){}
})();
