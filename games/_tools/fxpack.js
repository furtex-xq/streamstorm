/* StreamStorm FX Pack v1 — 130+ stream animations for every game (window.SSFX).
 * One transparent canvas over the game (1080×1920 virtual space, scaled like the HUD).
 * Fires on viewer events: gifts by tier (1–9 / 10–99 / 100–999 / 1000+ coins), likes every N, follows, shares, joins,
 * plus an optional calm ambient layer (snow, sakura, bokeh…). Gifts are never blocked: animation is extra decoration.
 * Settings: &ax=<base64url JSON> from the launcher card «✨ Анимации эфира» (see GAME-CONTRACT §10). Without it the
 * safe default is used. &fx=lite or &ax {int} lower the particle count. Launcher preview: SSFX.mount(canvas) + SSFX.play(id).
 * postMessage {source:"magma-launcher", fxplay:"<id>"} plays one effect in a game (gallery «показать в игре»).
 */
(function(){
"use strict";
if(window.SSFX&&window.SSFX.v) return;
const VW=1080, VH=1920, TAU=Math.PI*2;
const R=(a,b)=>a+Math.random()*(b-a), RI=(a,b)=>Math.floor(R(a,b+1)), PICK=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>v<a?a:v>b?b:v, ease=u=>1-Math.pow(1-u,3), easeIO=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
const back=u=>{ const c=1.9; return 1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2); };

// ---------- palettes ----------
const PAL={
  brand:["#22d3ee","#8b5cf6","#ff2bd6","#fbbf24"], gold:["#fff7d6","#fde68a","#fbbf24","#f59e0b"],
  fire:["#fff3b0","#fbbf24","#f97316","#ef4444"], ice:["#ffffff","#e0f2fe","#7dd3fc","#38bdf8"],
  neon:["#ff2bd6","#22d3ee","#a3ff12","#ffffff"], pink:["#ffd1f0","#ff7ad9","#ff2bd6","#f472b6"],
  toxic:["#eaffc2","#a3ff12","#4ade80","#22c55e"], ocean:["#a5f3fc","#22d3ee","#0ea5e9","#6366f1"],
  sakura:["#ffffff","#ffe4f1","#fbcfe8","#f9a8d4"], galaxy:["#f0abfc","#c4b5fd","#8b5cf6","#6366f1"],
  candy:["#f472b6","#facc15","#34d399","#60a5fa","#a78bfa"], silver:["#ffffff","#f1f5f9","#cbd5e1","#a5b4fc"],
  lava:["#ffd000","#ff9a3c","#ff6a00","#ff2d00"], sunset:["#fb7185","#f97316","#facc15","#c026d3"],
  mint:["#e0fffa","#99f6e4","#5eead4","#a7f3d0"], rainbow:["#ef4444","#f97316","#facc15","#22c55e","#3b82f6","#8b5cf6"],
  ruby:["#fff0f3","#ff8fa3","#ff4d6d","#ff1744"], emerald:["#ecfdf5","#6ee7b7","#34d399","#10b981"],
  autumn:["#fbbf24","#f97316","#dc2626","#a16207"], blue:["#ffffff","#93c5fd","#3b82f6","#1d4ed8"]
};

// ---------- sprites (pre-rendered shapes: drawImage is far cheaper than paths per particle) ----------
const SPR=new Map(), SZ=64;
function mk(){ const c=document.createElement("canvas"); c.width=c.height=SZ; return c; }
function heartPath(g,s){ g.beginPath(); g.moveTo(0,s*.35); g.bezierCurveTo(-s*.9,-s*.25,-s*.45,-s*.95,0,-s*.42); g.bezierCurveTo(s*.45,-s*.95,s*.9,-s*.25,0,s*.35); g.closePath(); }
function starPath(g,r,n,inner){ g.beginPath(); for(let i=0;i<n*2;i++){ const a=i*Math.PI/n-Math.PI/2, rr=i%2?r*inner:r; g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr); } g.closePath(); }
function sprite(shape,col){
  const key=shape+col; let c=SPR.get(key); if(c) return c;
  c=mk(); const g=c.getContext("2d"), h=SZ/2; g.translate(h,h);
  switch(shape){
    case "glow": { const gr=g.createRadialGradient(0,0,0,0,0,h); gr.addColorStop(0,"#fff"); gr.addColorStop(.18,col); gr.addColorStop(.45,col+"66"); gr.addColorStop(1,col+"00"); g.fillStyle=gr; g.fillRect(-h,-h,SZ,SZ); break; }
    case "soft": { const gr=g.createRadialGradient(0,0,0,0,0,h); gr.addColorStop(0,col+"cc"); gr.addColorStop(.6,col+"44"); gr.addColorStop(1,col+"00"); g.fillStyle=gr; g.fillRect(-h,-h,SZ,SZ); break; }
    case "dot": g.fillStyle=col; g.beginPath(); g.arc(0,0,h*.8,0,TAU); g.fill(); break;
    case "star": g.shadowColor=col; g.shadowBlur=8; g.fillStyle=col; starPath(g,h*.82,5,.45); g.fill(); g.shadowBlur=0; g.fillStyle="rgba(255,255,255,.55)"; starPath(g,h*.35,5,.45); g.fill(); break;
    case "twinkle": g.fillStyle=col; g.shadowColor=col; g.shadowBlur=10; starPath(g,h*.9,4,.16); g.fill(); break;
    case "heart": { const gr=g.createLinearGradient(0,-h,0,h); gr.addColorStop(0,"#fff"); gr.addColorStop(.35,col); gr.addColorStop(1,col); g.fillStyle=gr; g.scale(1.05,1.05); heartPath(g,h*.95); g.fill(); g.fillStyle="rgba(255,255,255,.5)"; g.beginPath(); g.ellipse(-h*.38,-h*.42,h*.14,h*.09,-.6,0,TAU); g.fill(); break; }
    case "gem": { g.fillStyle=col; g.beginPath(); g.moveTo(0,-h*.9); g.lineTo(h*.7,-h*.2); g.lineTo(0,h*.9); g.lineTo(-h*.7,-h*.2); g.closePath(); g.fill();
      g.fillStyle="rgba(255,255,255,.55)"; g.beginPath(); g.moveTo(0,-h*.9); g.lineTo(h*.7,-h*.2); g.lineTo(0,-h*.05); g.closePath(); g.fill();
      g.fillStyle="rgba(0,0,0,.18)"; g.beginPath(); g.moveTo(0,h*.9); g.lineTo(-h*.7,-h*.2); g.lineTo(0,-h*.05); g.closePath(); g.fill(); break; }
    case "coin": { const gr=g.createRadialGradient(-h*.3,-h*.3,2,0,0,h*.9); gr.addColorStop(0,"#fffbe6"); gr.addColorStop(.5,col); gr.addColorStop(1,"#b45309"); g.fillStyle=gr; g.beginPath(); g.arc(0,0,h*.85,0,TAU); g.fill();
      g.strokeStyle="rgba(120,53,15,.55)"; g.lineWidth=3; g.beginPath(); g.arc(0,0,h*.62,0,TAU); g.stroke(); g.fillStyle="rgba(120,53,15,.6)"; starPath(g,h*.36,5,.45); g.fill(); break; }
    case "petal": { const gr=g.createLinearGradient(-h,0,h,0); gr.addColorStop(0,"#fff"); gr.addColorStop(1,col); g.fillStyle=gr; g.beginPath(); g.moveTo(0,-h*.85); g.bezierCurveTo(h*.75,-h*.4,h*.5,h*.6,0,h*.85); g.bezierCurveTo(-h*.5,h*.6,-h*.75,-h*.4,0,-h*.85); g.fill(); break; }
    case "leaf": { g.fillStyle=col; g.beginPath(); g.moveTo(0,-h*.9); g.quadraticCurveTo(h*.8,0,0,h*.9); g.quadraticCurveTo(-h*.8,0,0,-h*.9); g.fill(); g.strokeStyle="rgba(0,0,0,.25)"; g.lineWidth=2; g.beginPath(); g.moveTo(0,-h*.8); g.lineTo(0,h*.85); g.stroke(); break; }
    case "snow": { g.strokeStyle=col; g.lineWidth=4; g.lineCap="round"; g.shadowColor="#fff"; g.shadowBlur=6; for(let i=0;i<6;i++){ g.rotate(Math.PI/3); g.beginPath(); g.moveTo(0,0); g.lineTo(0,-h*.85); g.moveTo(0,-h*.5); g.lineTo(h*.2,-h*.68); g.moveTo(0,-h*.5); g.lineTo(-h*.2,-h*.68); g.stroke(); } break; }
    case "bubble": { const gr=g.createRadialGradient(0,0,h*.55,0,0,h*.9); gr.addColorStop(0,col+"10"); gr.addColorStop(.85,col+"88"); gr.addColorStop(1,col+"00"); g.fillStyle=gr; g.beginPath(); g.arc(0,0,h*.9,0,TAU); g.fill();
      g.fillStyle="rgba(255,255,255,.8)"; g.beginPath(); g.ellipse(-h*.35,-h*.38,h*.18,h*.1,-.7,0,TAU); g.fill(); break; }
    case "sq": g.fillStyle=col; g.fillRect(-h*.7,-h*.7,h*1.4,h*1.4); g.fillStyle="rgba(255,255,255,.35)"; g.fillRect(-h*.7,-h*.7,h*1.4,h*.4); break;
    case "conf": g.fillStyle=col; g.fillRect(-h*.9,-h*.45,h*1.8,h*.9); g.fillStyle="rgba(255,255,255,.3)"; g.fillRect(-h*.9,-h*.45,h*1.8,h*.25); break;
    case "shard": { g.fillStyle=col; g.beginPath(); g.moveTo(0,-h*.95); g.lineTo(h*.35,h*.6); g.lineTo(-h*.25,h*.85); g.closePath(); g.fill(); g.fillStyle="rgba(255,255,255,.6)"; g.beginPath(); g.moveTo(0,-h*.95); g.lineTo(h*.05,h*.7); g.lineTo(-h*.25,h*.85); g.closePath(); g.fill(); break; }
    case "ring": g.strokeStyle=col; g.lineWidth=5; g.shadowColor=col; g.shadowBlur=10; g.beginPath(); g.arc(0,0,h*.7,0,TAU); g.stroke(); break;
    case "balloon": { const gr=g.createRadialGradient(-h*.25,-h*.35,2,0,-h*.1,h*.8); gr.addColorStop(0,"#fff"); gr.addColorStop(.3,col); gr.addColorStop(1,col); g.fillStyle=gr; g.beginPath(); g.ellipse(0,-h*.15,h*.55,h*.68,0,0,TAU); g.fill();
      g.beginPath(); g.moveTo(-5,h*.52); g.lineTo(5,h*.52); g.lineTo(0,h*.44); g.fill(); g.strokeStyle="rgba(255,255,255,.7)"; g.lineWidth=2; g.beginPath(); g.moveTo(0,h*.55); g.quadraticCurveTo(6,h*.75,0,h*.98); g.stroke(); break; }
    case "bfly": { g.fillStyle=col; g.beginPath(); g.ellipse(-h*.38,-h*.25,h*.4,h*.3,-.5,0,TAU); g.ellipse(h*.38,-h*.25,h*.4,h*.3,.5,0,TAU); g.fill(); g.globalAlpha=.85; g.beginPath(); g.ellipse(-h*.3,h*.3,h*.26,h*.22,.4,0,TAU); g.ellipse(h*.3,h*.3,h*.26,h*.22,-.4,0,TAU); g.fill(); g.globalAlpha=1;
      g.fillStyle="rgba(255,255,255,.5)"; g.beginPath(); g.arc(-h*.42,-h*.3,h*.1,0,TAU); g.arc(h*.42,-h*.3,h*.1,0,TAU); g.fill(); g.fillStyle="#1e1b4b"; g.fillRect(-3,-h*.5,6,h); break; }
    case "note": g.fillStyle=col; g.shadowColor=col; g.shadowBlur=8; g.font="bold 52px Arial,sans-serif"; g.textAlign="center"; g.textBaseline="middle"; g.fillText(col.length%2?"♪":"♫",0,2); break;
    case "crown": { const gr=g.createLinearGradient(0,-h,0,h); gr.addColorStop(0,"#fffbe6"); gr.addColorStop(.5,col); gr.addColorStop(1,"#b45309"); g.fillStyle=gr; g.beginPath(); g.moveTo(-h*.85,h*.5); g.lineTo(-h*.9,-h*.45); g.lineTo(-h*.45,0); g.lineTo(0,-h*.75); g.lineTo(h*.45,0); g.lineTo(h*.9,-h*.45); g.lineTo(h*.85,h*.5); g.closePath(); g.fill();
      g.fillStyle="#ff2bd6"; g.beginPath(); g.arc(0,h*.2,h*.13,0,TAU); g.fill(); g.fillStyle="#22d3ee"; g.beginPath(); g.arc(-h*.5,h*.25,h*.09,0,TAU); g.arc(h*.5,h*.25,h*.09,0,TAU); g.fill(); break; }
    default: g.fillStyle=col; g.beginPath(); g.arc(0,0,h*.8,0,TAU); g.fill();
  }
  SPR.set(key,c); return c;
}
const TXT=new Map();
function textSprite(t){ let c=TXT.get(t); if(c) return c; c=document.createElement("canvas"); c.width=c.height=96; const g=c.getContext("2d"); g.font='72px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign="center"; g.textBaseline="middle"; g.fillText(t,48,54); if(TXT.size>120) TXT.clear(); TXT.set(t,c); return c; }

// ---------- engine ----------
let cv=null, ctx=null, K=1, own=true, P=[], FX=[], EM=[], TM=[], last=0, raf=0, cap=1400, active=true;
const CFG={on:1,int:1,s:"auto",m:"auto",l:"auto",x:"auto",likes:500,like:"auto",follow:"auto",share:"auto",join:"off",amb:"off",off:[],g:{},name:1,pos:"stage",clean:1};
function part(o){ if(P.length>=cap) return null; const p=Object.assign({x:0,y:0,vx:0,vy:0,ax:0,ay:0,drag:0,life:1,t:0,s:20,s1:null,r:0,vr:0,a:1,fade:.3,fin:0,shape:"glow",col:"#fff",add:false,flip:0,fs:0,wob:0,wf:0,sx:1,trail:0,tx:null,swirl:0,cx:0,cy:0},o); p.ph=R(0,TAU); P.push(p); return p; }
function later(ms,fn){ TM.push({t:ms/1000,fn}); }
function emitter(o){ EM.push(Object.assign({t:0,dur:1,rate:30,acc:0},o)); }
function effect(o){ FX.push(Object.assign({t:0,dur:1,add:false,z:0},o)); }
function step(dt){
  for(let i=TM.length-1;i>=0;i--){ const m=TM[i]; m.t-=dt; if(m.t<=0){ TM.splice(i,1); try{ m.fn(); }catch(e){} } }
  for(let i=EM.length-1;i>=0;i--){ const e=EM[i]; e.t+=dt; e.acc+=e.rate*dt*CFG.int; while(e.acc>=1){ e.acc--; try{ e.spawn(e.t/e.dur,e); }catch(_){} } if(e.t>=e.dur) EM.splice(i,1); }
  for(let i=FX.length-1;i>=0;i--){ const f=FX[i]; f.t+=dt; if(f.t>=f.dur) FX.splice(i,1); }
  let n=0;
  for(let i=0;i<P.length;i++){ const p=P[i]; p.t+=dt; if(p.t>=p.life) continue;
    if(p.swirl){ const dx=p.x-p.cx, dy=p.y-p.cy; p.vx+=-dy*p.swirl*dt; p.vy+=dx*p.swirl*dt; }
    p.vx+=p.ax*dt; p.vy+=p.ay*dt; if(p.drag){ const d=Math.pow(1-p.drag,dt*60); p.vx*=d; p.vy*=d; }
    p.x+=p.vx*dt+(p.wob?Math.sin(p.t*p.wf+p.ph)*p.wob*dt:0); p.y+=p.vy*dt; p.r+=p.vr*dt;
    if(p.upd) p.upd(p,dt);
    P[n++]=p; }
  P.length=n;
}
function drawP(p){
  const u=p.t/p.life; let a=p.a; if(u>1-p.fade) a*=(1-u)/p.fade; if(p.fin&&u<p.fin) a*=u/p.fin; if(a<=.01) return;
  const s=p.s1==null?p.s:p.s+(p.s1-p.s)*u;
  ctx.globalAlpha=a>1?1:a; ctx.globalCompositeOperation=p.add?"lighter":"source-over";
  if(p.shape==="spark"){ const k=p.trail||.05; ctx.setTransform(K,0,0,K,0,0); ctx.strokeStyle=p.col; ctx.lineWidth=s; ctx.lineCap="round"; ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(p.x-p.vx*k,p.y-p.vy*k); ctx.stroke(); return; }
  if(p.shape==="line"){ ctx.setTransform(K,0,0,K,0,0); ctx.strokeStyle=p.col; ctx.lineWidth=s; ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(p.x+p.lx,p.y+p.ly); ctx.stroke(); return; }
  if(p.shape==="glyph"){ ctx.setTransform(K,0,0,K,0,0); ctx.fillStyle=p.col; ctx.font=`bold ${s|0}px monospace`; ctx.fillText(p.tx,p.x,p.y); return; }
  const img=p.tx?textSprite(p.tx):sprite(p.shape,p.col);
  let sx=p.sx, sy=1; if(p.flip) sy=Math.cos(p.t*p.flip+p.ph); if(p.fs) sx*=Math.cos(p.t*p.fs+p.ph);
  const c=Math.cos(p.r), si=Math.sin(p.r);
  ctx.setTransform(K*c*sx,K*si*sx,-K*si*sy,K*c*sy,K*p.x,K*p.y); ctx.drawImage(img,-s/2,-s/2,s,s);
}
function frame(now){
  raf=requestAnimationFrame(frame);
  const dt=Math.min(.05,Math.max(0,(now-(last||now))/1000)); last=now;
  if(!P.length&&!FX.length&&!EM.length&&!TM.length&&!ambOn){ if(dirty){ ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,cv.width,cv.height); dirty=false; } return; }
  ambient(dt); step(dt);
  ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=1; ctx.globalCompositeOperation="source-over"; ctx.clearRect(0,0,cv.width,cv.height); dirty=true;
  for(const f of FX) if(f.z<0) drawFx(f);
  for(let i=0;i<P.length;i++) drawP(P[i]);
  for(const f of FX) if(f.z>=0) drawFx(f);
  ctx.globalAlpha=1; ctx.globalCompositeOperation="source-over";
  if(own&&+CFG.clean) cleanField(now);
}
/* clean field: over the game, the score and the call to action the effects are see-through, so viewers on phones always
   see what is going on. Around the field they stay bright. Rare big gifts (100+ / 1000+ coins) get a short brighter moment. */
let fieldA=.28, boostT=0, boostA=0;
function cleanField(now){
  const want=now<boostT?boostA:.28; fieldA+=(want-fieldA)*.08;
  const q=location.search, y0=/[?&]bg=youtube/.test(q)?100:170, y1=1235, e=34, cut=1-fieldA;
  ctx.setTransform(K,0,0,K,0,0); ctx.globalCompositeOperation="destination-out";
  const gr=ctx.createLinearGradient(0,y0-e,0,y1+e), h=y1-y0+2*e, c="rgba(0,0,0,"+cut.toFixed(3)+")";
  gr.addColorStop(0,"rgba(0,0,0,0)"); gr.addColorStop(2*e/h,c); gr.addColorStop(1-2*e/h,c); gr.addColorStop(1,"rgba(0,0,0,"+(cut*.55).toFixed(3)+")");
  ctx.fillStyle=gr; ctx.fillRect(0,y0-e,VW,h); ctx.fillStyle="rgba(0,0,0,"+(cut*.55).toFixed(3)+")"; ctx.fillRect(0,y1+e,VW,1730-y1-e);
  ctx.globalCompositeOperation="source-over";
}
let dirty=false;
function drawFx(f){ const u=clamp(f.t/f.dur,0,1); ctx.save(); ctx.setTransform(K,0,0,K,0,0); ctx.globalAlpha=1; ctx.globalCompositeOperation=f.add?"lighter":"source-over"; try{ f.draw(ctx,u,f.t); }catch(e){} ctx.restore(); }

// ---------- building blocks ----------
const col=pal=>PICK(PAL[pal]||PAL.brand);
function burst(x,y,o){ o=Object.assign({n:60,spd:[300,900],shape:"glow",pal:"brand",size:[22,42],life:[.8,1.6],grav:300,drag:.04,add:true,spin:0,flip:0,ang:[0,TAU],s1:null},o);
  const n=Math.round(o.n*CFG.int); for(let i=0;i<n;i++){ const a=R(o.ang[0],o.ang[1]), v=R(o.spd[0],o.spd[1]), s=R(o.size[0],o.size[1]);
    part({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,ay:o.grav,drag:o.drag,life:R(o.life[0],o.life[1]),s,s1:o.s1==null?null:s*o.s1,shape:o.shape,col:col(o.pal),add:o.add,vr:o.spin?R(-o.spin,o.spin):0,r:R(0,TAU),flip:o.flip?R(4,10):0,trail:o.trail||0,tx:o.tx?PICK(o.tx):null,wob:o.wob||0,wf:o.wf||0}); } }
function ringWave(x,y,o){ o=Object.assign({pal:"brand",r0:20,r1:700,w:26,dur:.9,n:1,gap:.12,add:true},o);
  for(let k=0;k<o.n;k++){ const c=col(o.pal); later(k*o.gap*1000,()=>effect({dur:o.dur,add:o.add,draw(g,u){ const r=o.r0+(o.r1-o.r0)*ease(u); g.globalAlpha=(1-u)*.9; g.strokeStyle=c; g.lineWidth=o.w*(1-u*.7); g.shadowColor=c; g.shadowBlur=30; g.beginPath(); g.arc(x,y,r,0,TAU); g.stroke(); }})); } }
function flash(pal,dur,a){ const c=pal==="white"?"#ffffff":col(pal); effect({dur:dur||.35,add:true,z:1,draw(g,u){ g.globalAlpha=(a||.45)*(1-u); g.fillStyle=c; g.fillRect(0,0,VW,VH); }}); }
function rain(o){ o=Object.assign({dur:2.5,rate:60,shape:"conf",pal:"rainbow",size:[24,38],vy:[250,450],vx:[-60,60],grav:60,spin:3,flip:1,life:[3,4.5],add:false,wob:0,wf:2,y0:-40,fade:.25},o);
  emitter({dur:o.dur,rate:o.rate,spawn(){ const s=R(o.size[0],o.size[1]); part({x:R(-20,VW+20),y:o.y0,vx:R(o.vx[0],o.vx[1]),vy:R(o.vy[0],o.vy[1]),ay:o.grav,life:R(o.life[0],o.life[1]),s,shape:o.shape,col:col(o.pal),r:R(0,TAU),vr:R(-o.spin,o.spin),flip:o.flip?R(3,8):0,add:o.add,wob:o.wob,wf:o.wf,tx:o.tx?PICK(o.tx):null,fade:o.fade}); }}); }
function rise(o){ o=Object.assign({dur:2.5,rate:30,shape:"heart",pal:"pink",size:[34,60],vy:[-420,-240],life:[2.5,3.5],wob:120,wf:3,add:false,x:[80,1000],y:VH+40,spin:.5},o);
  emitter({dur:o.dur,rate:o.rate,spawn(){ const s=R(o.size[0],o.size[1]); part({x:R(o.x[0],o.x[1]),y:o.y,vy:R(o.vy[0],o.vy[1]),vx:R(-30,30),life:R(o.life[0],o.life[1]),s,s1:o.grow?s*o.grow:null,shape:o.shape,col:col(o.pal),wob:o.wob,wf:o.wf,add:o.add,r:R(-o.spin,o.spin)*.4,vr:R(-o.spin,o.spin),tx:o.tx?PICK(o.tx):null,fin:.08,ay:o.ay||0}); }}); }
function spot(){ const s=CFG.pos==="center"?null:null; return {x:R(220,860),y:R(520,1100)}; }

// firework shell: rises from the bottom, explodes into a pattern
function shell(x,ty,pal,pat,sz){ sz=sz||1; const c0=col(pal);
  const p=part({x,y:VH+20,vy:-(Math.sqrt(2*2200*(VH-ty))),ay:2200,life:(Math.sqrt(2*2200*(VH-ty)))/2200,s:10,shape:"glow",col:"#fff7d6",add:true});
  if(!p) return;
  emitter({dur:p.life,rate:70,spawn(){ part({x:p.x+R(-3,3),y:p.y+8,vy:R(20,80),vx:R(-20,20),ay:200,life:R(.3,.6),s:R(6,12),shape:"glow",col:"#fbbf24",add:true}); }});
  later(p.life*1000,()=>explode(p.x,p.y,pal,pat,sz));
}
function explode(x,y,pal,pat,sz){ sz=sz||1; const n=Math.round(90*sz*CFG.int), sp=520*sz;
  flashAt(x,y,col(pal),260*sz);
  const add=(vx,vy,o)=>part(Object.assign({x,y,vx,vy,ay:180,drag:.035,life:R(1.2,1.9),s:R(22,36),shape:"glow",col:col(pal),add:true,fade:.5},o));
  if(pat==="ring"){ for(let i=0;i<n;i++){ const a=i/n*TAU; add(Math.cos(a)*sp,Math.sin(a)*sp*.55); } }
  else if(pat==="heart"){ for(let i=0;i<n;i++){ const t=i/n*TAU, hx=16*Math.pow(Math.sin(t),3), hy=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)); add(hx*sp/17,hy*sp/17,{ay:60,col:col("pink")}); } }
  else if(pat==="star"){ for(let i=0;i<n;i++){ const a=i/n*TAU, k=.55+.45*Math.abs(Math.cos(a*2.5)); add(Math.cos(a)*sp*k,Math.sin(a)*sp*k); } }
  else if(pat==="willow"){ for(let i=0;i<n;i++){ const a=R(0,TAU), v=R(.3,1)*sp*.8; add(Math.cos(a)*v,Math.sin(a)*v,{ay:260,drag:.05,life:R(2.2,3),shape:"spark",trail:.09,s:R(3,5),col:col("gold")}); } }
  else if(pat==="palm"){ for(let i=0;i<10;i++){ const a=i/10*TAU-Math.PI/2; for(let j=0;j<9;j++){ const v=sp*(.5+j*.07); add(Math.cos(a)*v+R(-20,20),Math.sin(a)*v+R(-20,20),{shape:"spark",trail:.07,s:6,ay:320}); } } }
  else if(pat==="cross"){ for(let i=0;i<Math.round(n*.5);i++){ const a=R(0,TAU), v=R(.6,1)*sp; const q=add(Math.cos(a)*v,Math.sin(a)*v,{life:.7}); if(q&&i%3===0) later(650,()=>{ for(let k=0;k<4;k++){ const b=k*Math.PI/2+R(-.2,.2); part({x:q.x,y:q.y,vx:Math.cos(b)*260,vy:Math.sin(b)*260,ay:200,drag:.04,life:.8,s:10,shape:"glow",col:col(pal),add:true}); } }); } }
  else { for(let i=0;i<n;i++){ const a=R(0,TAU), v=Math.cbrt(R(.1,1))*sp; add(Math.cos(a)*v,Math.sin(a)*v); }
    if(pat==="double") later(220,()=>{ for(let i=0;i<n*.6;i++){ const a=R(0,TAU), v=Math.cbrt(R(.1,1))*sp*.55; add(Math.cos(a)*v,Math.sin(a)*v,{col:"#ffffff",s:R(8,14)}); } }); }
  for(let i=0;i<Math.round(20*sz);i++){ const a=R(0,TAU); part({x,y,vx:Math.cos(a)*R(40,160),vy:Math.sin(a)*R(40,160),ay:60,life:R(1.4,2.4),s:R(4,7),shape:"twinkle",col:"#fff",add:true,fin:.3}); }
}
function flashAt(x,y,c,r){ effect({dur:.35,add:true,draw(g,u){ const gr=g.createRadialGradient(x,y,0,x,y,r*(1+u)); gr.addColorStop(0,"rgba(255,255,255,"+(.85*(1-u))+")"); gr.addColorStop(.3,c+"88"); gr.addColorStop(1,c+"00"); g.globalAlpha=1-u; g.fillStyle=gr; g.fillRect(x-r*2,y-r*2,r*4,r*4); }}); }
function cannons(pal,shape){ shape=shape||"conf"; for(const side of [0,1]){ const x=side?VW+10:-10, y=1500;
  emitter({dur:.55,rate:160,spawn(){ const a=side?R(-2.05,-1.75)-.35:R(-1.4,-1.1)+.35; const v=R(1100,1900); part({x,y,vx:Math.cos(a)*v*(side?1:1),vy:Math.sin(a)*v,ay:900,drag:.045,life:R(2.6,3.6),s:R(18,30),shape,col:col(pal),r:R(0,TAU),vr:R(-6,6),flip:R(4,10),wob:60,wf:3}); }}); } }
function bolt(x0,y0,x1,y1,c,w,dur){ const pts=[[x0,y0]]; const n=14; for(let i=1;i<n;i++){ const u=i/n; pts.push([x0+(x1-x0)*u+R(-70,70),y0+(y1-y0)*u+R(-20,20)]); } pts.push([x1,y1]);
  const br=[]; for(let i=3;i<n-2;i+=RI(3,5)){ const [bx,by]=pts[i]; const b=[[bx,by]]; let px=bx,py=by; for(let j=0;j<4;j++){ px+=R(-80,80); py+=R(40,90); b.push([px,py]); } br.push(b); }
  effect({dur:dur||.55,add:true,z:1,draw(g,u){ const fl=u<.15||(u>.25&&u<.4)?1:.45; g.globalAlpha=(1-u)*fl; g.strokeStyle=c; g.shadowColor=c; g.shadowBlur=40; g.lineJoin="round"; g.lineCap="round";
    for(const [lw,cc] of [[w*2.2,c],[w,"#ffffff"]]){ g.lineWidth=lw; g.strokeStyle=cc; g.beginPath(); pts.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b)); g.stroke(); g.lineWidth=lw*.45; for(const b of br){ g.beginPath(); b.forEach(([a,bb],i)=>i?g.lineTo(a,bb):g.moveTo(a,bb)); g.stroke(); } } }});
  burst(x1,y1,{n:40,spd:[200,700],pal:"ice",shape:"spark",trail:.04,size:[3,5],life:[.4,.9],grav:600}); }
function bigText(word,o){ o=Object.assign({pal:"brand",y:760,size:190,style:"bounce",dur:1.8,sub:""},o); const cs=PAL[o.pal]||PAL.brand;
  effect({dur:o.dur,z:2,draw(g,u,t){ let sc=1,rot=0,al=1,dx=0;
    if(o.style==="bounce") sc=u<.25?back(u/.25):1; else if(o.style==="slam") sc=u<.12?3-2*ease(u/.12):1+Math.max(0,.06-(u-.12))*2; else if(o.style==="zoom") sc=.6+u*.6; else if(o.style==="spin"){ sc=u<.3?ease(u/.3):1; rot=u<.3?(1-ease(u/.3))*-TAU:0; } else if(o.style==="glitch"){ sc=1; dx=(u<.6&&Math.random()<.3)?R(-24,24):0; }
    al=u>.8?(1-u)/.2:1; g.globalAlpha=al; g.translate(VW/2+dx,o.y); g.rotate(rot); g.scale(sc,sc);
    g.font=`900 ${o.size}px Unbounded,"Segoe UI Black","Arial Black",sans-serif`; g.textAlign="center"; g.textBaseline="middle";
    const w=Math.max(200,g.measureText(word).width); if(w>980){ const f=980/w; g.scale(f,f); }
    const gr=g.createLinearGradient(-w/2,0,w/2,0); cs.forEach((c,i)=>gr.addColorStop(i/(cs.length-1),c)); const sh=(t*.6)%1;
    g.lineJoin="round"; g.lineWidth=26; g.strokeStyle="rgba(10,7,24,.85)"; g.strokeText(word,0,0);
    g.shadowColor=cs[cs.length>2?2:0]; g.shadowBlur=40; g.fillStyle=gr; g.fillText(word,0,0); g.shadowBlur=0;
    g.globalCompositeOperation="lighter"; g.globalAlpha=al*.55; const sx=-w/2+(w+300)*sh-150; const gl=g.createLinearGradient(sx-90,0,sx+90,0); gl.addColorStop(0,"rgba(255,255,255,0)"); gl.addColorStop(.5,"rgba(255,255,255,.9)"); gl.addColorStop(1,"rgba(255,255,255,0)"); g.fillStyle=gl; g.fillText(word,0,0);
    if(o.style==="glitch"&&u<.6){ g.globalAlpha=al*.6; g.fillStyle="#22d3ee"; g.fillText(word,-8,0); g.fillStyle="#ff2bd6"; g.fillText(word,8,0); }
    if(o.sub){ g.globalCompositeOperation="source-over"; g.globalAlpha=al; g.font=`800 58px Manrope,"Segoe UI",sans-serif`; g.lineWidth=10; g.strokeText(o.sub,0,o.size*.75); g.fillStyle="#fff"; g.fillText(o.sub,0,o.size*.75); }
  }}); burst(VW/2,o.y,{n:50,spd:[300,800],pal:o.pal,size:[10,22],life:[.6,1.2],grav:200}); }

// ---------- effect kinds ----------
const K_={
  firework:(o,c)=>{ const pats=o.pat==="mix"?["sphere","ring","star","double","willow"]:[o.pat]; const n=o.vol||1; for(let i=0;i<n;i++) later(i*R(220,380),()=>shell(n>1?R(200,880):c.x,n>1?R(380,900):Math.min(c.y,900),o.pal,PICK(pats),o.sz||1)); },
  cannon:o=>cannons(o.pal,o.shape),
  confetti:o=>rain({pal:o.pal,shape:o.shape||"conf",rate:o.rate||70,dur:o.dur||2.6,tx:o.tx,size:o.size||[18,30],add:!!o.add,spin:o.shape==="star"?3:4,flip:o.shape!=="star"}),
  serpentine:o=>{ for(let i=0;i<Math.round(14*CFG.int);i++){ const x0=R(40,1040), c=col(o.pal), ph=R(0,TAU), sp=R(240,380), amp=R(20,50), len=R(140,240); effect({dur:3.6,draw(g,u,t){ const y=-len+t*sp; g.globalAlpha=u>.8?(1-u)/.2:1; g.strokeStyle=c; g.lineWidth=9; g.lineCap="round"; g.beginPath(); for(let k=0;k<=24;k++){ const yy=y+k/24*len, xx=x0+Math.sin(yy/38+ph+t*3)*amp; k?g.lineTo(xx,yy):g.moveTo(xx,yy); } g.stroke(); }}); } },
  burst:(o,c)=>{ burst(c.x,c.y,{n:o.n||70,shape:o.shape||"glow",pal:o.pal,size:o.size||[22,42],spd:o.spd||[300,900],add:o.add!==false,spin:o.spin||0,trail:o.trail||0,grav:o.grav==null?300:o.grav,tx:o.tx,flip:o.flip}); flashAt(c.x,c.y,col(o.pal),200); if(o.wave) ringWave(c.x,c.y,{pal:o.pal,r1:420,dur:.6}); },
  shock:(o,c)=>{ ringWave(c.x,c.y,{pal:o.pal,n:o.n||1,r1:o.r1||760,w:o.w||28}); flashAt(c.x,c.y,col(o.pal),220); burst(c.x,c.y,{n:30,pal:o.pal,size:[8,16],spd:[500,1000],life:[.4,.8],grav:0}); },
  rise:o=>rise({pal:o.pal,shape:o.shape||"heart",tx:o.tx,rate:o.rate||16,dur:o.dur||2.4,size:o.size||[36,64],add:!!o.add,wob:o.wob==null?120:o.wob,grow:o.grow}),
  stars:o=>{ emitter({dur:o.dur||2.2,rate:(o.rate||7),spawn(){ const x=R(-100,900), y=R(-100,500), v=R(1100,1700), a=R(.45,.75); const c=col(o.pal);
      const p=part({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:R(.8,1.3),s:R(16,26),shape:"glow",col:c,add:true});
      if(p) for(let k=1;k<=10;k++) part({x:x-Math.cos(a)*k*16,y:y-Math.sin(a)*k*16,vx:p.vx,vy:p.vy,life:p.life,s:R(16,24)*(1-k/12),shape:"glow",col:c,add:true,a:1-k/11}); }}); },
  coins:o=>rain({shape:o.shape||"coin",pal:o.pal||"gold",rate:o.rate||40,dur:o.dur||2.4,size:o.size||[40,62],vy:[350,600],grav:500,spin:1,flip:0,life:[2.6,3.4],add:false,fs:1}),
  gems:o=>{ rain({shape:"gem",pal:o.pal,rate:o.rate||34,dur:2.4,size:[30,54],vy:[300,520],grav:420,spin:2,flip:0,life:[2.6,3.4]}); rain({shape:"twinkle",pal:"silver",rate:30,dur:2.4,size:[14,26],vy:[200,400],grav:200,spin:2,flip:0,add:true}); },
  fall:o=>rain({shape:o.shape,pal:o.pal,rate:o.rate||36,dur:o.dur||3.2,size:o.size||[30,52],vy:[160,300],vx:[-40,80],grav:15,spin:1.5,flip:o.shape==="snow"?0:1,life:[5,7],wob:o.wob||90,wf:1.5,add:o.shape==="snow"}),
  bubbles:o=>rise({shape:"bubble",pal:o.pal,rate:o.rate||22,dur:2.6,size:[40,110],vy:[-320,-160],wob:80,wf:2,life:[3,4.4]}),
  lightning:(o,c)=>{ const n=o.n||1; for(let i=0;i<n;i++) later(i*R(160,320),()=>{ const x=n>1?R(150,930):c.x; bolt(x+R(-200,200),-20,x,n>1?R(800,1300):c.y,col(o.pal),10,.6); flash(o.pal==="gold"?"gold":"white",.25,.35); }); },
  vortex:(o,c)=>{ const cx=c.x, cy=c.y; emitter({dur:o.dur||1.8,rate:o.rate||140,spawn(u){ const a=R(0,TAU), r=R(340,520); part({x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r*(o.flat||1),vx:-Math.sin(a)*380,vy:Math.cos(a)*380*(o.flat||1),cx,cy,swirl:0,life:R(.9,1.4),s:R(20,38),s1:4,shape:o.shape||"glow",col:col(o.pal),add:true,upd(p,dt){ p.x+=(cx-p.x)*dt*2.2; p.y+=(cy-p.y)*dt*2.2; }}); }});
    later((o.dur||1.8)*1000,()=>{ burst(cx,cy,{n:80,pal:o.pal,size:[12,26],spd:[400,1100],grav:0}); ringWave(cx,cy,{pal:o.pal,r1:600}); }); },
  aurora:o=>{ const cs=PAL[o.pal]; effect({dur:3.2,add:true,z:-1,draw(g,u,t){ g.globalAlpha=Math.sin(u*Math.PI)*.75; for(let b=0;b<3;b++){ const gr=g.createLinearGradient(0,0,VW,0); cs.forEach((c,i)=>gr.addColorStop(i/(cs.length-1),c+"aa")); g.fillStyle=gr; g.beginPath(); const y0=260+b*130;
      g.moveTo(0,y0); for(let x=0;x<=VW;x+=40){ g.lineTo(x,y0+Math.sin(x/170+t*1.4+b)*70+Math.sin(x/90-t*2)*24); } for(let x=VW;x>=0;x-=40){ g.lineTo(x,y0+260+Math.sin(x/150+t*1.1+b*2)*50); } g.closePath(); g.filter="none"; g.globalAlpha=Math.sin(u*Math.PI)*.28; g.fill(); } }}); rain({shape:"twinkle",pal:"silver",rate:20,dur:2.5,size:[10,20],vy:[30,80],grav:0,spin:0,flip:0,add:true,life:[1.6,2.4]}); },
  lasers:o=>{ const cs=PAL[o.pal]; const beams=[]; for(let i=0;i<(o.n||6);i++) beams.push({x:i%2?VW+40:-40,y:R(1500,1900),c:cs[i%cs.length],sp:R(.9,1.6),ph:R(0,TAU)});
    effect({dur:2.6,add:true,draw(g,u,t){ g.globalAlpha=Math.sin(u*Math.PI); g.lineCap="round"; for(const b of beams){ const a=(b.x<0?-1:-Math.PI)+(b.x<0?1:-1)*(.35+Math.sin(t*b.sp*2+b.ph)*.4); const ex=b.x+Math.cos(a)*2400, ey=b.y+Math.sin(a)*2400*(b.x<0?1:1);
      g.strokeStyle=b.c; g.shadowColor=b.c; g.shadowBlur=30; g.lineWidth=14; g.globalAlpha=Math.sin(u*Math.PI)*.35; g.beginPath(); g.moveTo(b.x,b.y); g.lineTo(ex,ey); g.stroke(); g.lineWidth=4; g.globalAlpha=Math.sin(u*Math.PI); g.strokeStyle="#fff"; g.stroke(); } }}); },
  spotlights:o=>{ const cs=PAL[o.pal]; effect({dur:2.8,add:true,z:-1,draw(g,u,t){ g.globalAlpha=Math.sin(u*Math.PI)*.5; for(let i=0;i<4;i++){ const bx=150+i*260, a=Math.sin(t*1.6+i*1.3)*.45; const gr=g.createLinearGradient(bx,VH,bx,0); gr.addColorStop(0,cs[i%cs.length]+"cc"); gr.addColorStop(1,cs[i%cs.length]+"00"); g.fillStyle=gr; g.save(); g.translate(bx,VH); g.rotate(a); g.beginPath(); g.moveTo(-18,0); g.lineTo(-170,-1900); g.lineTo(170,-1900); g.lineTo(18,0); g.fill(); g.restore(); } }}); },
  meteor:(o,c)=>{ const x0=c.x+420, y0=-80, tx=c.x, ty=c.y; const cc=col(o.pal); effect({dur:.6,add:true,draw(g,u){ const x=x0+(tx-x0)*u, y=y0+(ty-y0)*u; const gr=g.createLinearGradient(x,y,x+240,y-300); gr.addColorStop(0,"#ffffff"); gr.addColorStop(.2,cc); gr.addColorStop(1,cc+"00"); g.strokeStyle=gr; g.lineWidth=46; g.lineCap="round"; g.beginPath(); g.moveTo(x,y); g.lineTo(x+240,y-300); g.stroke(); g.fillStyle="#fff"; g.beginPath(); g.arc(x,y,30,0,TAU); g.fill(); }});
    emitter({dur:.6,rate:120,spawn(u){ part({x:x0+(tx-x0)*u+R(-14,14),y:y0+(ty-y0)*u+R(-14,14),vx:R(-60,60),vy:R(-60,60),life:R(.4,.8),s:R(12,26),shape:"glow",col:col(o.pal),add:true}); }});
    later(600,()=>{ flash(o.pal,.3,.5); ringWave(tx,ty,{pal:o.pal,r1:640,w:36}); burst(tx,ty,{n:90,pal:o.pal,size:[12,30],spd:[400,1300],grav:900,life:[.8,1.5]}); burst(tx,ty,{n:24,pal:o.pal==="ice"?"ice":"autumn",shape:o.pal==="ice"?"shard":"sq",add:false,size:[18,34],spd:[400,900],grav:1400,spin:8,life:[1,1.6]}); shake(18,.45); }); },
  rainbow:o=>{ const cs=PAL.rainbow; effect({dur:3,add:false,z:-1,draw(g,u){ const p=Math.min(1,u/.35), al=u>.75?(1-u)/.25:1; g.globalAlpha=al*.8; g.lineCap="round"; for(let k=0;k<(o.double?2:1);k++){ const R0=k?560:440; cs.forEach((c,i)=>{ g.strokeStyle=c; g.lineWidth=26; g.globalAlpha=al*(k?.45:.8); g.beginPath(); g.arc(VW/2,1180,R0+i*26,Math.PI,Math.PI+Math.PI*p); g.stroke(); }); } }});
    later(900,()=>{ burst(VW/2-600+26*3+440,1180,{n:30,pal:"silver",shape:"twinkle",grav:-40,spd:[60,240],size:[16,30],life:[1,1.6]}); }); },
  text:o=>bigText(o.word,{pal:o.pal,style:o.style,size:o.size||190,sub:o.subName&&curEv&&curEv.name&&CFG.name?curEv.name:""}),
  emoji:o=>{ const mode=o.mode||"rain"; if(mode==="rise") rise({tx:o.tx,shape:"txt",rate:o.rate||9,dur:2.2,size:[54,84],wob:90}); else if(mode==="burst"){ const c=spot(); burst(c.x,c.y,{n:16,tx:o.tx,shape:"txt",add:false,size:[54,84],spd:[400,1000],grav:900,spin:4,life:[1.2,1.8]}); } else rain({tx:o.tx,shape:"txt",rate:o.rate||9,dur:2.4,size:[54,84],vy:[300,520],grav:300,spin:2,flip:0,life:[3,4]}); },
  glitter:o=>{ emitter({dur:2.2,rate:90,spawn(){ part({x:R(40,1040),y:R(200,1500),life:R(.6,1.3),s:R(24,50),shape:"twinkle",col:col(o.pal),add:true,fin:.4,fade:.6,vr:R(-2,2)}); }}); },
  portal:(o,c)=>{ const cx=c.x, cy=c.y; const cs=PAL[o.pal]; effect({dur:2.4,add:true,draw(g,u,t){ const op=u<.2?ease(u/.2):u>.8?(1-u)/.2:1; const r=200*op;
      for(let i=0;i<5;i++){ g.globalAlpha=.75*op; g.strokeStyle=cs[i%cs.length]; g.shadowColor=cs[i%cs.length]; g.shadowBlur=30; g.lineWidth=12-i*1.6; g.beginPath(); g.ellipse(cx,cy,r+i*16,(r+i*16)*1.12,0,t*(2+i)%TAU,t*(2+i)%TAU+Math.PI*1.5); g.stroke(); }
      const gr=g.createRadialGradient(cx,cy,0,cx,cy,r); gr.addColorStop(0,"rgba(255,255,255,.9)"); gr.addColorStop(.4,cs[1]+"88"); gr.addColorStop(1,cs[3%cs.length]+"00"); g.fillStyle=gr; g.globalAlpha=op*.8; g.beginPath(); g.ellipse(cx,cy,r,r*1.12,0,0,TAU); g.fill(); }});
    emitter({dur:2,rate:60,spawn(){ const a=R(0,TAU); part({x:cx+Math.cos(a)*260,y:cy+Math.sin(a)*290,vx:-Math.cos(a)*200,vy:-Math.sin(a)*220,life:1.1,s:R(10,20),s1:2,shape:"glow",col:col(o.pal),add:true}); }}); },
  flames:o=>{ emitter({dur:o.dur||2.4,rate:o.rate||120,spawn(u){ const x=R(-20,VW+20); part({x,y:VH+30,vy:R(-900,-500),vx:R(-50,50),drag:.02,life:R(.6,1.2),s:R(60,130),s1:10,shape:"glow",col:col(o.pal),add:true,wob:80,wf:6}); }}); effect({dur:o.dur||2.4,add:true,z:-1,draw(g,u){ const gr=g.createLinearGradient(0,VH,0,VH-600); gr.addColorStop(0,col(o.pal)+"aa"); gr.addColorStop(1,"#00000000"); g.globalAlpha=Math.sin(u*Math.PI); g.fillStyle=gr; g.fillRect(0,VH-600,VW,600); }}); },
  frame:o=>{ const cs=PAL[o.pal]; effect({dur:2.4,add:true,z:1,draw(g,u,t){ const al=Math.sin(u*Math.PI); const gr=g.createLinearGradient(0,0,VW,VH); const sh=(t*.5)%1; cs.forEach((c,i)=>gr.addColorStop(((i/cs.length)+sh)%1,c)); g.globalAlpha=al; g.strokeStyle=o.run?gr:cs[1]; g.shadowColor=cs[1]; g.shadowBlur=50; g.lineWidth=22+Math.sin(t*12)*6; g.strokeRect(14,14,VW-28,VH-28); g.lineWidth=6; g.strokeStyle="#fff"; g.globalAlpha=al*.7; g.strokeRect(14,14,VW-28,VH-28); }}); },
  balloons:o=>rise({shape:"balloon",pal:o.pal,rate:o.rate||12,dur:2.4,size:[90,140],vy:[-380,-260],wob:60,wf:1.6,life:[5,6.5],spin:.3}),
  matrix:o=>{ const ch="01アイウエオカキクケコサシスセソ★♦"; for(let i=0;i<Math.round(26*CFG.int);i++){ const x=R(20,1060), sp=R(500,900); emitter({dur:R(1.4,2.2),rate:14,spawn(u,e){ e.y=(e.y||R(-200,300))+40; part({x,y:e.y,life:R(.6,1.2),s:36,shape:"glyph",tx:ch[RI(0,ch.length-1)],col:Math.random()<.2?"#ffffff":col(o.pal),fade:.9}); }}); } },
  rays:o=>{ const cs=PAL[o.pal]; effect({dur:2.8,add:true,z:-1,draw(g,u,t){ g.globalAlpha=Math.sin(u*Math.PI)*.4; g.translate(VW/2,820); g.rotate(t*.35); for(let i=0;i<16;i++){ g.rotate(TAU/16); const gr=g.createLinearGradient(0,0,0,-1300); gr.addColorStop(0,cs[i%cs.length]); gr.addColorStop(1,cs[i%cs.length]+"00"); g.fillStyle=gr; g.beginPath(); g.moveTo(0,0); g.lineTo(-70,-1300); g.lineTo(70,-1300); g.fill(); } }}); },
  crown:(o,c)=>{ const p=part({x:VW/2,y:-120,vy:0,life:2.6,s:260,shape:"crown",col:"#fbbf24",fade:.25,upd(p,dt){ const u=p.t/p.life; p.y=u<.3?-120+(700+120)*back(u/.3):700+Math.sin(p.t*3)*12; }});
    effect({dur:2.6,add:true,z:-1,draw(g,u,t){ const gr=g.createRadialGradient(VW/2,700,0,VW/2,700,420); gr.addColorStop(0,"rgba(251,191,36,.55)"); gr.addColorStop(1,"rgba(251,191,36,0)"); g.globalAlpha=Math.sin(u*Math.PI); g.fillStyle=gr; g.fillRect(0,250,VW,900); }});
    later(800,()=>burst(VW/2,720,{n:60,pal:"gold",shape:"twinkle",size:[16,32],spd:[200,700],grav:100})); if(o.royal){ later(500,()=>rain({shape:"coin",pal:"gold",rate:30,dur:2,size:[40,60],vy:[300,500],grav:500,flip:0,spin:1})); bigText("КОРОЛЬ",{pal:"gold",y:1040,size:150,style:"slam",sub:curEv&&CFG.name?curEv.name:""}); } },
  bokeh:o=>{ emitter({dur:2.6,rate:24,spawn(){ part({x:R(0,VW),y:R(150,1700),vx:R(-30,30),vy:R(-40,-10),life:R(1.8,2.8),s:R(60,160),shape:"soft",col:col(o.pal),add:true,fin:.4,fade:.5,a:.7}); }}); },
  bfly:o=>rise({shape:"bfly",pal:o.pal,rate:10,dur:2.6,size:[60,90],vy:[-260,-140],wob:220,wf:2.2,life:[4,5],add:!!o.add,spin:.4}),
  notes:o=>{ rise({shape:"note",pal:o.pal,rate:20,dur:2.4,size:[50,80],vy:[-300,-180],wob:140,wf:3,life:[3,4],add:true}); },
  disco:()=>{ effect({dur:3,z:-1,draw(g,u,t){ const al=Math.sin(u*Math.PI); const y=u<.2?-200+400*ease(u/.2):200; g.globalAlpha=al; g.strokeStyle="#cbd5e1"; g.lineWidth=4; g.beginPath(); g.moveTo(VW/2,0); g.lineTo(VW/2,y-80); g.stroke();
      const gr=g.createRadialGradient(VW/2-25,y-25,5,VW/2,y,90); gr.addColorStop(0,"#fff"); gr.addColorStop(.5,"#94a3b8"); gr.addColorStop(1,"#334155"); g.fillStyle=gr; g.beginPath(); g.arc(VW/2,y,85,0,TAU); g.fill(); g.strokeStyle="rgba(15,23,42,.5)"; g.lineWidth=2; for(let i=-3;i<=3;i++){ g.beginPath(); g.ellipse(VW/2,y,85,Math.abs(i)*14+2,0,0,TAU); g.stroke(); g.beginPath(); g.moveTo(VW/2+i*24,y-82); g.lineTo(VW/2+i*24,y+82); g.stroke(); }
      g.globalCompositeOperation="lighter"; for(let i=0;i<14;i++){ const a=i/14*TAU+t*1.2, d=300+((i*137)%5)*150; const x=VW/2+Math.cos(a)*d, yy=y+500+Math.sin(a)*d*1.3; const c=PAL.candy[i%5]; const gg=g.createRadialGradient(x,yy,0,x,yy,70); gg.addColorStop(0,c+"cc"); gg.addColorStop(1,c+"00"); g.fillStyle=gg; g.fillRect(x-70,yy-70,140,140); } }}); },
  tornado:o=>{ const cx=VW/2; emitter({dur:2.4,rate:160,spawn(u){ const h=R(0,1); part({x:cx,y:1700-h*1300,life:R(1,1.6),s:R(16,26),shape:"conf",col:col(o.pal),r:R(0,TAU),vr:6,flip:6,ph0:R(0,TAU),rad:40+h*340,upd(p,dt){ p.ph0+=dt*6; p.x=cx+Math.cos(p.ph0)*p.rad; p.y-=dt*120; p.sx=Math.sin(p.ph0)>0?1:.6; }}); }}); },
  orbits:(o,c)=>{ const cx=c.x, cy=c.y; const cs=PAL[o.pal]; effect({dur:2.6,add:true,draw(g,u,t){ const al=u<.15?u/.15:u>.8?(1-u)/.2:1; g.globalAlpha=al; for(let i=0;i<3;i++){ g.save(); g.translate(cx,cy); g.rotate(i*1.05+t*.3); g.strokeStyle=cs[i%cs.length]; g.lineWidth=4; g.shadowColor=cs[i]; g.shadowBlur=20; g.beginPath(); g.ellipse(0,0,300,90,0,0,TAU); g.stroke(); const a=t*(2+i); g.fillStyle="#fff"; g.beginPath(); g.arc(Math.cos(a)*300,Math.sin(a)*90,14,0,TAU); g.fill(); g.restore(); }
      const gr=g.createRadialGradient(cx,cy,0,cx,cy,110); gr.addColorStop(0,"#fff"); gr.addColorStop(.4,cs[0]); gr.addColorStop(1,cs[0]+"00"); g.fillStyle=gr; g.beginPath(); g.arc(cx,cy,110,0,TAU); g.fill(); }}); },
  warp:o=>{ const cx=VW/2, cy=820; emitter({dur:1.8,rate:220,spawn(){ const a=R(0,TAU), v=R(200,500); part({x:cx+Math.cos(a)*30,y:cy+Math.sin(a)*30,vx:Math.cos(a)*v,vy:Math.sin(a)*v,ax:Math.cos(a)*2600,ay:Math.sin(a)*2600,life:1,s:R(3,6),shape:"spark",trail:.06,col:col(o.pal),add:true,fin:.2}); }});
    later(1700,()=>{ flash("white",.4,.7); burst(cx,cy,{n:100,pal:o.pal,spd:[600,1400],grav:0,size:[12,24]}); }); },
  flash:o=>{ flash(o.pal,.5,.6); burst(VW/2,800,{n:40,pal:o.pal,spd:[400,1200],grav:0,size:[10,20]}); },
  fireflies:o=>{ emitter({dur:2.8,rate:22,spawn(){ part({x:R(40,1040),y:R(400,1700),vx:R(-40,40),vy:R(-60,-10),life:R(2,3),s:R(18,30),shape:"glow",col:col(o.pal),add:true,wob:70,wf:2,fin:.3,fade:.5,upd(p){ p.a=.5+.5*Math.sin(p.t*8+p.ph); }}); }}); },
  rocket:(o,c)=>{ const x=c.x; const p=part({x,y:VH+60,vy:-1400,ay:-300,life:1,s:90,tx:"🚀",shape:"txt",r:-Math.PI/4,fade:.05});
    emitter({dur:1,rate:120,spawn(){ if(!p) return; part({x:p.x+R(-12,12),y:p.y+50,vx:R(-80,80),vy:R(100,300),life:R(.4,.8),s:R(20,46),s1:4,shape:"glow",col:col("fire"),add:true}); }});
    later(950,()=>{ if(o.boom) explode(x,p?p.y:500,o.pal,"double",1.3); else { burst(x,Math.max(200,p?p.y:300),{n:50,pal:"fire",size:[12,24]}); } }); },
  comet:o=>{ const cs=PAL[o.pal]; const pts=[]; const y0=R(500,900), dir=Math.random()<.5?1:-1; effect({dur:2,add:true,draw(g,u,t){ const x=dir>0?-100+u*1300:VW+100-u*1300, y=y0+Math.sin(u*TAU)*160; pts.push([x,y]); if(pts.length>40) pts.shift();
      g.lineCap="round"; for(let i=1;i<pts.length;i++){ g.strokeStyle=cs[i%cs.length]; g.globalAlpha=i/pts.length; g.lineWidth=36*i/pts.length; g.beginPath(); g.moveTo(pts[i-1][0],pts[i-1][1]); g.lineTo(pts[i][0],pts[i][1]); g.stroke(); }
      g.fillStyle="#fff"; g.globalAlpha=1; g.beginPath(); g.arc(x,y,20,0,TAU); g.fill(); if(Math.random()<.7) part({x,y,vx:R(-80,80),vy:R(-80,80),life:.8,s:R(6,12),shape:"twinkle",col:PICK(cs),add:true}); }}); },
  heartRing:(o,c)=>{ for(let i=0;i<Math.round(24*CFG.int);i++){ const a=i/24*TAU; part({x:c.x,y:c.y,vx:Math.cos(a)*520,vy:Math.sin(a)*520,drag:.05,life:1.6,s:50,shape:"heart",col:col(o.pal),fade:.4}); } flashAt(c.x,c.y,"#ff2bd6",240); part({x:c.x,y:c.y,life:1.2,s:60,s1:260,shape:"heart",col:"#ff2bd6",fade:.6}); },
  grid:o=>{ const cs=PAL[o.pal]; effect({dur:2.8,add:true,z:-1,draw(g,u,t){ g.globalAlpha=Math.sin(u*Math.PI)*.8; const hz=1150; g.strokeStyle=cs[0]; g.shadowColor=cs[0]; g.shadowBlur=14; g.lineWidth=3;
      for(let i=-12;i<=12;i++){ g.beginPath(); g.moveTo(VW/2+i*30,hz); g.lineTo(VW/2+i*260,VH); g.stroke(); }
      g.strokeStyle=cs[2%cs.length]; for(let k=0;k<12;k++){ const z=((k/12)+t*.5)%1, y=hz+Math.pow(z,2.2)*(VH-hz); g.globalAlpha=Math.sin(u*Math.PI)*z; g.beginPath(); g.moveTo(0,y); g.lineTo(VW,y); g.stroke(); }
      const sg=g.createLinearGradient(0,hz-380,0,hz); sg.addColorStop(0,cs[3%cs.length]); sg.addColorStop(1,cs[2%cs.length]); g.globalAlpha=Math.sin(u*Math.PI)*.85; g.fillStyle=sg; g.beginPath(); g.arc(VW/2,hz,300,Math.PI,0); g.fill(); }}); },
  frost:()=>{ effect({dur:2.8,add:true,z:1,draw(g,u){ const al=u<.3?u/.3:u>.75?(1-u)/.25:1; g.globalAlpha=al*.85; for(const [cx,cy] of [[0,0],[VW,0],[0,VH],[VW,VH]]){ const gr=g.createRadialGradient(cx,cy,0,cx,cy,520*Math.min(1,u*3)); gr.addColorStop(0,"rgba(224,242,254,.85)"); gr.addColorStop(.5,"rgba(125,211,252,.35)"); gr.addColorStop(1,"rgba(125,211,252,0)"); g.fillStyle=gr; g.fillRect(cx?VW-560:0,cy?VH-560:0,560,560); } }});
    rain({shape:"snow",pal:"ice",rate:40,dur:2.4,size:[18,34],vy:[120,240],grav:10,spin:1,flip:0,add:true,life:[3,4]}); },
  fountains:o=>{ for(const x of [140,940]) emitter({dur:2.4,rate:110,spawn(){ part({x:x+R(-10,10),y:VH-40,vx:R(-160,160)+(x<500?120:-120),vy:R(-1500,-1100),ay:1300,drag:.01,life:R(1.2,1.8),s:R(3,6),shape:"spark",trail:.035,col:col(o.pal),add:true}); }}); },
  shards:(o,c)=>{ burst(c.x,c.y,{n:46,shape:"shard",pal:o.pal,add:false,size:[24,52],spd:[400,1100],grav:1200,spin:10,life:[1,1.6]}); flashAt(c.x,c.y,"#e0f2fe",260); ringWave(c.x,c.y,{pal:"ice",r1:520,w:16,dur:.5}); },
  combo:(o,c)=>{ for(const [id,d] of o.list) later(d,()=>playId(id,c,true)); }
};
function shake(){} // the game canvas is not ours to move; impact is shown by flash + wave

// ---------- catalogue (id, name, kind, tier s|m|l|x, options) ----------
const L=[];
function add(id,name,kind,tier,o,cat){ L.push({id,name,kind,tier,o:o||{},cat:cat||kind}); }
// Салюты
add("fw-gold","🎆 Золотой салют","firework","m",{pat:"sphere",pal:"gold"},"Салюты");
add("fw-neon-ring","💫 Неоновое кольцо","firework","m",{pat:"ring",pal:"neon"},"Салюты");
add("fw-heart","💗 Салют-сердце","firework","m",{pat:"heart",pal:"pink"},"Салюты");
add("fw-willow","🌟 Плакучая ива","firework","l",{pat:"willow",pal:"gold",sz:1.2},"Салюты");
add("fw-palm","🌴 Огненная пальма","firework","m",{pat:"palm",pal:"fire"},"Салюты");
add("fw-cross","✳️ Звёздный крест","firework","m",{pat:"cross",pal:"brand"},"Салюты");
add("fw-double","🌌 Двойной космос","firework","l",{pat:"double",pal:"galaxy",sz:1.2},"Салюты");
add("fw-star","⭐ Салют-звезда","firework","m",{pat:"star",pal:"rainbow"},"Салюты");
add("fw-sakura","🌸 Сакура-салют","firework","m",{pat:"sphere",pal:"sakura"},"Салюты");
add("fw-ice","❄️ Ледяной салют","firework","m",{pat:"sphere",pal:"ice"},"Салюты");
add("fw-toxic","🧪 Кислотный салют","firework","m",{pat:"ring",pal:"toxic"},"Салюты");
add("fw-final","🎇 Финальный залп","firework","x",{pat:"mix",pal:"rainbow",vol:6,sz:1.1},"Салюты");
add("fw-brand","⚡ Салют StreamStorm","firework","l",{pat:"mix",pal:"brand",vol:3},"Салюты");
// Конфетти
add("cf-cannons","🎉 Конфетти-пушки","cannon","m",{pal:"brand"},"Конфетти");
add("cf-candy","🍬 Карамельные пушки","cannon","m",{pal:"candy"},"Конфетти");
add("cf-gold-cannons","🥇 Золотые пушки","cannon","l",{pal:"gold"},"Конфетти");
add("cf-star-cannons","✨ Пушки звёзд","cannon","l",{pal:"silver",shape:"star"},"Конфетти");
add("cf-rain","🎊 Конфетти-ливень","confetti","m",{pal:"rainbow"},"Конфетти");
add("cf-gold","💛 Золотое конфетти","confetti","m",{pal:"gold"},"Конфетти");
add("cf-pink","💖 Розовое конфетти","confetti","m",{pal:"pink"},"Конфетти");
add("cf-stars","🌠 Звездопад","confetti","m",{pal:"gold",shape:"star",size:[24,40]},"Конфетти");
add("cf-hearts","💕 Дождь сердечек","confetti","m",{pal:"pink",shape:"heart",size:[30,48],rate:40},"Конфетти");
add("cf-serpentine","🎏 Серпантин","serpentine","m",{pal:"rainbow"},"Конфетти");
add("cf-pixels","🟪 Пиксель-дождь","confetti","m",{pal:"neon",shape:"sq",size:[14,24]},"Конфетти");
add("cf-tornado","🌪 Смерч конфетти","tornado","l",{pal:"rainbow"},"Конфетти");
// Взрывы и вспышки
add("bs-spark","✨ Искра","burst","s",{pal:"brand",n:50,size:[18,34]},"Взрывы");
add("bs-star","🌟 Звёздный взрыв","burst","s",{pal:"gold",shape:"star",add:false,n:30,size:[24,44],spin:6},"Взрывы");
add("bs-hearts","💘 Взрыв сердец","burst","s",{pal:"pink",shape:"heart",add:false,n:26,size:[30,54],spin:3},"Взрывы");
add("bs-gems","💎 Брызги кристаллов","burst","m",{pal:"ocean",shape:"gem",add:false,n:34,size:[26,46],spin:6},"Взрывы");
add("bs-pixel","👾 Пиксельный взрыв","burst","s",{pal:"neon",shape:"sq",add:false,n:50,size:[12,22],spin:5},"Взрывы");
add("bs-ice","🧊 Ледяные осколки","shards","m",{pal:"ice"},"Взрывы");
add("bs-fire","🔥 Огненный взрыв","burst","m",{pal:"fire",n:90,wave:1},"Взрывы");
add("bs-toxic","☢️ Кислотный взрыв","burst","m",{pal:"toxic",n:80,wave:1},"Взрывы");
add("bs-sparks","🎇 Сноп искр","burst","s",{pal:"gold",shape:"spark",trail:.05,size:[3,6],n:70,grav:900},"Взрывы");
add("bs-twinkle","💠 Мерцание","burst","s",{pal:"silver",shape:"twinkle",n:30,size:[18,36],spd:[100,400],grav:-50},"Взрывы");
add("bs-confetti","🎈 Хлопушка","burst","s",{pal:"candy",shape:"conf",add:false,n:60,size:[14,24],spin:8,flip:1,grav:900},"Взрывы");
add("bs-heart-ring","💞 Кольцо сердец","heartRing","m",{pal:"pink"},"Взрывы");
add("fl-white","⚪ Вспышка","flash","s",{pal:"white"},"Взрывы");
add("fl-rainbow","🌈 Радужная вспышка","flash","m",{pal:"rainbow"},"Взрывы");
// Волны и энергия
add("sw-wave","🔵 Ударная волна","shock","s",{pal:"brand"},"Энергия");
add("sw-gold","🟡 Золотая волна","shock","s",{pal:"gold"},"Энергия");
add("sw-frost","🩵 Морозная волна","shock","m",{pal:"ice",n:2},"Энергия");
add("sw-triple","🟣 Тройной импульс","shock","m",{pal:"neon",n:3},"Энергия");
add("lt-bolt","⚡ Молния","lightning","m",{pal:"ice"},"Энергия");
add("lt-neon","💜 Неоновая молния","lightning","m",{pal:"neon"},"Энергия");
add("lt-gold","🌩 Золотой разряд","lightning","m",{pal:"gold"},"Энергия");
add("lt-storm","⛈ Грозовой шторм","lightning","l",{pal:"ice",n:5},"Энергия");
add("vx-galaxy","🌀 Галактика","vortex","l",{pal:"galaxy"},"Энергия");
add("vx-brand","🌪 Воронка StreamStorm","vortex","l",{pal:"brand"},"Энергия");
add("vx-fire","🔥 Огненный смерч","vortex","l",{pal:"fire"},"Энергия");
add("vx-hearts","💗 Сердечный вихрь","vortex","m",{pal:"pink",shape:"heart"},"Энергия");
add("pt-portal","🔮 Портал","portal","l",{pal:"galaxy"},"Энергия");
add("pt-fire","🌋 Огненный портал","portal","l",{pal:"lava"},"Энергия");
add("pt-ocean","🌊 Водоворот","portal","l",{pal:"ocean"},"Энергия");
add("ob-orbits","🪐 Орбиты","orbits","m",{pal:"galaxy"},"Энергия");
add("ob-saturn","💫 Сатурн","orbits","m",{pal:"gold"},"Энергия");
add("wp-hyper","🚀 Гиперпрыжок","warp","l",{pal:"silver"},"Энергия");
add("wp-neon","🛸 Неоновый варп","warp","l",{pal:"neon"},"Энергия");
// Небо
add("sk-shooting","🌠 Падающие звёзды","stars","s",{pal:"silver"},"Небо");
add("sk-comets","☄️ Золотые кометы","stars","m",{pal:"gold",rate:10},"Небо");
add("sk-neon-comets","💫 Неоновые кометы","stars","m",{pal:"neon",rate:10},"Небо");
add("sk-meteor","☄️ Метеорит","meteor","l",{pal:"fire"},"Небо");
add("sk-ice-comet","🧊 Ледяная комета","meteor","l",{pal:"ice"},"Небо");
add("sk-aurora","🌌 Северное сияние","aurora","m",{pal:"mint"},"Небо");
add("sk-sunset","🌅 Закатное сияние","aurora","m",{pal:"sunset"},"Небо");
add("sk-galaxy-aurora","🔮 Космическое сияние","aurora","m",{pal:"galaxy"},"Небо");
add("sk-rainbow","🌈 Радуга","rainbow","m",{},"Небо");
add("sk-double-rainbow","🌈 Двойная радуга","rainbow","l",{double:1},"Небо");
add("sk-rays","☀️ Солнечные лучи","rays","m",{pal:"gold"},"Небо");
add("sk-cosmic-rays","✴️ Космические лучи","rays","m",{pal:"galaxy"},"Небо");
add("sk-comet-trail","🌠 Комета StreamStorm","comet","m",{pal:"brand"},"Небо");
add("sk-rainbow-trail","🦄 Радужный шлейф","comet","m",{pal:"rainbow"},"Небо");
add("sk-rocket","🚀 Ракета","rocket","s",{pal:"fire"},"Небо");
add("sk-rocket-boom","🎆 Ракета-салют","rocket","m",{pal:"brand",boom:1},"Небо");
// Природа
add("nt-snow","❄️ Снегопад","fall","m",{shape:"snow",pal:"ice"},"Природа");
add("nt-sakura","🌸 Лепестки сакуры","fall","m",{shape:"petal",pal:"sakura"},"Природа");
add("nt-leaves","🍁 Листопад","fall","m",{shape:"leaf",pal:"autumn"},"Природа");
add("nt-roses","🌹 Лепестки роз","fall","m",{shape:"petal",pal:"ruby"},"Природа");
add("nt-bubbles","🫧 Пузыри","bubbles","s",{pal:"ocean"},"Природа");
add("nt-soap","🌈 Мыльные пузыри","bubbles","s",{pal:"candy"},"Природа");
add("nt-butterflies","🦋 Бабочки","bfly","m",{pal:"candy"},"Природа");
add("nt-neon-bfly","🦋 Неоновые бабочки","bfly","m",{pal:"neon",add:1},"Природа");
add("nt-fireflies","🪲 Светлячки","fireflies","s",{pal:"toxic"},"Природа");
add("nt-lights","🏮 Тёплые огоньки","fireflies","s",{pal:"gold"},"Природа");
add("nt-frost","🥶 Иней","frost","m",{},"Природа");
add("nt-flames","🔥 Огненная стена","flames","l",{pal:"fire"},"Природа");
add("nt-blue-fire","💙 Синее пламя","flames","l",{pal:"blue"},"Природа");
add("nt-green-fire","💚 Зелёное пламя","flames","l",{pal:"toxic"},"Природа");
add("nt-mint-leaves","🍃 Мятный ветер","fall","s",{shape:"leaf",pal:"emerald",rate:28},"Природа");
// Любовь и сердца
add("lv-hearts-up","💗 Сердечки вверх","rise","s",{pal:"pink"},"Сердца");
add("lv-ruby","❤️ Алые сердца","rise","s",{pal:"ruby"},"Сердца");
add("lv-rainbow","🩷 Радужные сердца","rise","s",{pal:"candy"},"Сердца");
add("lv-gold","💛 Золотые сердечки","rise","m",{pal:"gold",rate:34},"Сердца");
add("lv-galaxy","💜 Фиолетовые сердца","rise","s",{pal:"galaxy"},"Сердца");
add("lv-big","💝 Большое сердце","rise","m",{pal:"pink",rate:3,size:[160,220],wob:30,grow:1.3},"Сердца");
add("lv-balloons","🎈 Воздушные шары","balloons","m",{pal:"candy"},"Сердца");
add("lv-pink-balloons","🎀 Розовые шары","balloons","m",{pal:"pink"},"Сердца");
add("lv-gold-balloons","🟡 Золотые шары","balloons","l",{pal:"gold",rate:18},"Сердца");
// Богатство
add("rc-coins","🪙 Монетопад","coins","m",{},"Богатство");
add("rc-coin-fall","💰 Золотой водопад","coins","l",{rate:80},"Богатство");
add("rc-diamonds","💎 Алмазный дождь","gems","l",{pal:"ocean"},"Богатство");
add("rc-rubies","♦️ Рубиновый дождь","gems","l",{pal:"ruby"},"Богатство");
add("rc-emeralds","💚 Изумрудный дождь","gems","l",{pal:"emerald"},"Богатство");
add("rc-glitter","✨ Блёстки","glitter","s",{pal:"gold"},"Богатство");
add("rc-silver-dust","🤍 Серебряная пыль","glitter","s",{pal:"silver"},"Богатство");
add("rc-pink-glitter","💗 Розовый блеск","glitter","s",{pal:"pink"},"Богатство");
add("rc-crown","👑 Корона","crown","l",{},"Богатство");
add("rc-royal","🏰 Королевский выход","crown","x",{royal:1},"Богатство");
// Шоу
add("sh-lasers","🔦 Лазер-шоу","lasers","l",{pal:"neon"},"Шоу");
add("sh-brand-lasers","🟣 Лазеры StreamStorm","lasers","l",{pal:"brand",n:8},"Шоу");
add("sh-spotlights","🎭 Прожекторы","spotlights","m",{pal:"brand"},"Шоу");
add("sh-gold-spots","🎬 Золотые прожекторы","spotlights","m",{pal:"gold"},"Шоу");
add("sh-disco","🪩 Диско-шар","disco","l",{},"Шоу");
add("sh-frame","🟪 Неоновая рамка","frame","s",{pal:"brand"},"Шоу");
add("sh-gold-frame","🟨 Золотая рамка","frame","m",{pal:"gold"},"Шоу");
add("sh-run-frame","🌈 Бегущая радужная рамка","frame","m",{pal:"rainbow",run:1},"Шоу");
add("sh-grid","🌆 Неоновая сетка","grid","l",{pal:"neon"},"Шоу");
add("sh-sunset-grid","🌇 Ретро-закат","grid","l",{pal:"sunset"},"Шоу");
add("sh-matrix","💻 Цифровой дождь","matrix","m",{pal:"toxic"},"Шоу");
add("sh-neon-code","🔷 Неоновый код","matrix","m",{pal:"ocean"},"Шоу");
add("sh-music","🎵 Музыка","notes","s",{pal:"brand"},"Шоу");
add("sh-gold-notes","🎶 Золотые ноты","notes","s",{pal:"gold"},"Шоу");
add("sh-fountains","⛲ Фонтаны искр","fountains","m",{pal:"gold"},"Шоу");
add("sh-neon-fountains","🎇 Неоновые фонтаны","fountains","m",{pal:"neon"},"Шоу");
add("sh-bokeh","🔆 Боке","bokeh","s",{pal:"brand"},"Шоу");
add("sh-warm-bokeh","🕯 Тёплое боке","bokeh","s",{pal:"gold"},"Шоу");
// Надписи
add("tx-wow","😮 WOW","text","m",{word:"WOW",pal:"brand",style:"bounce"},"Надписи");
add("tx-top","🔝 ТОП!","text","m",{word:"ТОП!",pal:"gold",style:"slam"},"Надписи");
add("tx-mega","💥 МЕГА","text","l",{word:"МЕГА",pal:"fire",style:"zoom",subName:1},"Надписи");
add("tx-fire","🔥 ОГОНЬ","text","m",{word:"ОГОНЬ",pal:"lava",style:"slam"},"Надписи");
add("tx-thanks","🙏 СПАСИБО","text","m",{word:"СПАСИБО",pal:"pink",style:"bounce",subName:1,size:150},"Надписи");
add("tx-legend","🏆 ЛЕГЕНДА","text","x",{word:"ЛЕГЕНДА",pal:"gold",style:"spin",subName:1,size:160},"Надписи");
add("tx-boom","💣 BOOM","text","m",{word:"BOOM",pal:"neon",style:"glitch"},"Надписи");
add("tx-gg","🎮 GG","text","s",{word:"GG",pal:"toxic",style:"bounce",size:230},"Надписи");
add("tx-love","💘 LOVE","text","m",{word:"LOVE",pal:"pink",style:"zoom"},"Надписи");
add("tx-hype","📈 HYPE","text","m",{word:"HYPE",pal:"brand",style:"glitch"},"Надписи");
add("tx-king","👑 КОРОЛЬ ЭФИРА","text","x",{word:"КОРОЛЬ ЭФИРА",pal:"gold",style:"slam",subName:1,size:120},"Надписи");
// Эмодзи
add("em-fire","🔥 Огненные эмодзи","emoji","s",{tx:["🔥"],mode:"rise"},"Эмодзи");
add("em-love","😍 Влюблённые","emoji","s",{tx:["😍","🥰","😘"],mode:"rise"},"Эмодзи");
add("em-party","🥳 Вечеринка","emoji","m",{tx:["🎉","🥳","🎊","🎈"]},"Эмодзи");
add("em-diamonds","💎 Бриллианты","emoji","m",{tx:["💎"]},"Эмодзи");
add("em-rockets","🚀 Ракеты вверх","emoji","m",{tx:["🚀"],mode:"rise"},"Эмодзи");
add("em-crowns","👑 Короны","emoji","l",{tx:["👑"]},"Эмодзи");
add("em-stars","⭐ Звёзды","emoji","s",{tx:["⭐","🌟","✨"],mode:"burst"},"Эмодзи");
add("em-clover","🍀 Клевер","emoji","s",{tx:["🍀"]},"Эмодзи");
add("em-unicorn","🦄 Единороги","emoji","m",{tx:["🦄","🌈"],mode:"rise"},"Эмодзи");
add("em-purple","💜 Фиолетовые сердца","emoji","s",{tx:["💜"],mode:"rise"},"Эмодзи");
add("em-laugh","😂 Смех","emoji","s",{tx:["😂","🤣"],mode:"burst"},"Эмодзи");
add("em-cool","😎 Круто","emoji","s",{tx:["😎","🆒"],mode:"burst"},"Эмодзи");
add("em-roses","🌹 Розы","emoji","m",{tx:["🌹"]},"Эмодзи");
add("em-money","💸 Деньги летят","emoji","l",{tx:["💸","💵"]},"Эмодзи");
add("em-gg","🏆 Кубки","emoji","l",{tx:["🏆","🥇"],mode:"rise"},"Эмодзи");
// Комбо (большие подарки)
add("cb-galaxy-show","🌌 Космическое шоу","combo","x",{list:[["wp-hyper",0],["fw-double",1500],["sk-galaxy-aurora",1700],["tx-legend",2200]]},"Комбо");
add("cb-party","🎉 Мега-вечеринка","combo","x",{list:[["cf-cannons",0],["sh-disco",200],["fw-final",900],["tx-hype",600]]},"Комбо");
add("cb-love","💞 Любовь эфира","combo","l",{list:[["lv-big",0],["bs-heart-ring",300],["cf-hearts",600],["tx-love",900]]},"Комбо");
add("cb-storm","⛈ Шторм StreamStorm","combo","x",{list:[["lt-storm",0],["vx-brand",400],["sh-brand-lasers",1600],["tx-boom",2200]]},"Комбо");
add("cb-gold","🏆 Золотая лихорадка","combo","x",{list:[["rc-coin-fall",0],["sh-gold-spots",0],["fw-willow",700],["tx-top",1200]]},"Комбо");
add("cb-winter","☃️ Зимняя сказка","combo","l",{list:[["nt-frost",0],["fw-ice",500],["sw-frost",900]]},"Комбо");
add("cb-spring","🌸 Весна","combo","l",{list:[["nt-sakura",0],["nt-butterflies",300],["sk-rainbow",600]]},"Комбо");
add("cb-inferno","🌋 Инферно","combo","x",{list:[["nt-flames",0],["sk-meteor",500],["vx-fire",900],["tx-fire",1400]]},"Комбо");

// ambient (calm continuous background layer, own list)
const AMB={
  off:{name:"Выключено"}, snow:{name:"❄️ Снег",shape:"snow",pal:"ice",rate:3,vy:[60,140],size:[14,28],add:true},
  sakura:{name:"🌸 Сакура",shape:"petal",pal:"sakura",rate:2.2,vy:[60,120],size:[18,30]}, leaves:{name:"🍁 Листья",shape:"leaf",pal:"autumn",rate:1.6,vy:[70,130],size:[20,34]},
  bokeh:{name:"🔆 Боке",shape:"soft",pal:"brand",rate:1.2,vy:[-30,-10],size:[60,150],add:true,float:1}, stars:{name:"✨ Звёзды",shape:"twinkle",pal:"silver",rate:3,vy:[0,0],size:[8,18],add:true,float:1},
  fireflies:{name:"🪲 Светлячки",shape:"glow",pal:"toxic",rate:1.6,vy:[-40,-10],size:[14,24],add:true,float:1}, embers:{name:"🔥 Искры",shape:"glow",pal:"fire",rate:3,vy:[-180,-90],size:[6,14],add:true,up:1},
  hearts:{name:"💗 Сердечки",shape:"heart",pal:"pink",rate:.8,vy:[-110,-60],size:[22,36],up:1}, bubbles:{name:"🫧 Пузыри",shape:"bubble",pal:"ocean",rate:.9,vy:[-120,-60],size:[30,70],up:1},
  confetti:{name:"🎊 Конфетти",shape:"conf",pal:"rainbow",rate:2,vy:[80,150],size:[12,20]}, coins:{name:"🪙 Монетки",shape:"coin",pal:"gold",rate:.7,vy:[90,160],size:[26,40]}
};
let ambOn=false, ambAcc=0;
function ambient(dt){ const a=AMB[CFG.amb]; if(!a||!a.shape) return; ambAcc+=a.rate*dt*CFG.int; while(ambAcc>=1){ ambAcc--; const s=R(a.size[0],a.size[1]);
  const y=a.float?R(200,1750):a.up?VH+30:-30; part({x:R(0,VW),y,vx:R(-20,30),vy:R(a.vy[0],a.vy[1]),life:a.float?R(3,5):R(12,18),s,shape:a.shape,col:col(a.pal),add:!!a.add,r:R(0,TAU),vr:R(-1,1),flip:a.shape==="conf"||a.shape==="petal"||a.shape==="leaf"?R(2,5):0,wob:40,wf:1.2,fin:.2,fade:a.float?.5:.15,a:a.float?.8:.9}); } }

// ---------- play ----------
const BY={}; L.forEach(e=>BY[e.id]=e);
let curEv=null, lastBig=0, lastSmall=0, queue=0;
function playId(id,at,inner){ const e=BY[id]; if(!e) return false; const c=at||spot(); try{ K_[e.kind](e.o,c); }catch(err){ return false; } return true; }
function pool(tier){ const off=new Set(CFG.off||[]); const ok=L.filter(e=>!off.has(e.id)); const order=["s","m","l","x"], ti=order.indexOf(tier);
  let p=ok.filter(e=>e.tier===tier); if(!p.length) p=ok.filter(e=>Math.abs(order.indexOf(e.tier)-ti)<=1); return p.length?p:ok; }
let lastPick="";
function pick(sel,tier){ if(!sel||sel==="off") return null; if(sel==="auto"){ const p=pool(tier); let e=PICK(p); if(e&&e.id===lastPick&&p.length>1) e=PICK(p); return e&&e.id; }
  if(sel.indexOf("cat:")===0){ const cat=sel.slice(4); const p=L.filter(e=>e.cat===cat&&!(CFG.off||[]).includes(e.id)); return p.length?PICK(p).id:null; }
  if(sel.indexOf(",")>0){ return PICK(sel.split(",")); } return sel; }
function tierOf(c){ return c>=1000?"x":c>=100?"l":c>=10?"m":"s"; }
function fire(id,ev){ if(!id||!cv) return; const e=BY[id]; if(!e) return; const now=performance.now(), big=e.tier==="l"||e.tier==="x";
  // flood guard: small effects skip if the screen is busy, big ones queue behind each other
  const load=P.length/cap; if(e.tier==="s"&&(load>.45||FX.length>6||EM.length>3)) return; if(load>.8) return;
  // pace: a stream of roses must not bury the game; small/medium effects wait their turn, the rest are skipped (the gift still counts)
  const gap={s:1400,m:1100,l:0,x:0}[e.tier]; if(gap&&now-lastSmall<gap) return; if(!big) lastSmall=now;
  if(big&&now-lastBig<900){ if(queue>2) return; queue++; setTimeout(()=>{ queue--; fire(id,ev); },900); return; } if(big) lastBig=now;
  if(big){ boostT=now+(e.tier==="x"?2600:1500); boostA=e.tier==="x"?.85:.55; }
  curEv=ev||null; lastPick=id; playId(id); curEv=null; }
let likeAcc=0; const hooked={gift:false,like:false};
function onTap(e){ if(!CFG.on||!e) return;
  if(e.type==="gift"){ const g=String(e.gift||"").toLowerCase(); const own=CFG.g&&(CFG.g[g]||CFG.g[e.gift]); const t=tierOf(+e.coins||1); fire(own||pick(CFG[t],t),{name:e.u&&e.u.name}); }
  else if(e.type==="like"){ likeAcc+=+e.n||1; if(CFG.likes>0&&likeAcc>=CFG.likes){ likeAcc=0; fire(pick(CFG.like==="auto"?"cat:Сердца":CFG.like,"s"),{name:e.u&&e.u.name}); } }
  else if(e.type==="follow") fire(pick(CFG.follow==="auto"?"lv-hearts-up,bs-twinkle,em-love,sk-shooting,bs-star":CFG.follow,"s"),{name:e.u&&e.u.name});
  else if(e.type==="share") fire(pick(CFG.share==="auto"?"sk-rainbow,sk-rainbow-trail,sk-comet-trail,cf-serpentine":CFG.share,"m"),{name:e.u&&e.u.name});
  else if(e.type==="join") fire(pick(CFG.join==="auto"?"bs-twinkle,bs-spark,sk-shooting":CFG.join,"s"),{name:e.u&&e.u.name});
}

// ---------- mount / config ----------
function decode(s){ try{ s=String(s||"").replace(/-/g,"+").replace(/_/g,"/"); while(s.length%4) s+="="; return JSON.parse(decodeURIComponent(escape(atob(s)))); }catch(e){ return null; } }
function encode(o){ try{ return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""); }catch(e){ return ""; } }
function setConfig(o){ if(!o||typeof o!=="object") return; for(const k in o) if(o[k]!==undefined) CFG[k]=o[k]; CFG.int=clamp(+CFG.int||1,.3,2); ambOn=!!(AMB[CFG.amb]&&AMB[CFG.amb].shape)&&!!CFG.on; }
function fit(){ if(!own||!cv) return; const sc=Math.min(innerWidth/VW,innerHeight/VH); cv.style.transform=`translate(${(innerWidth-VW*sc)/2}px,${(innerHeight-VH*sc)/2}px) scale(${sc})`;
  const q=Math.min(1,sc*(window.devicePixelRatio||1))*(lite?.6:1); const w=Math.max(270,Math.round(VW*q)); if(cv.width!==w){ cv.width=w; cv.height=Math.round(w*VH/VW); } K=cv.width/VW; }
let lite=false;
function mount(canvas){ if(canvas){ own=false; cv=canvas; ctx=cv.getContext("2d"); K=cv.width/VW; } else { own=true; cv=document.createElement("canvas"); cv.id="ssfx"; cv.setAttribute("aria-hidden","true");
    cv.style.cssText="position:fixed;left:0;top:0;width:1080px;height:1920px;transform-origin:0 0;pointer-events:none;z-index:2147479000"; (document.body||document.documentElement).appendChild(cv); ctx=cv.getContext("2d"); addEventListener("resize",fit); fit(); }
  if(!raf){ last=0; raf=requestAnimationFrame(frame); } }
function resize(){ if(!own&&cv){ K=cv.width/VW; } else fit(); }
function clear(){ P.length=0; FX.length=0; EM.length=0; TM.length=0; }
function preview(id){ if(!cv) return; clear(); const e=BY[id]; if(!e) return; curEv={name:"Зритель"}; playId(id,{x:VW/2,y:800}); curEv=null; }

const API={v:1,list:L,ambient:AMB,cfg:CFG,DEF:Object.assign({},CFG),encode,decode,setConfig,mount,resize,play:(id,ev)=>{ curEv=ev||{name:"Зритель"}; playId(id); curEv=null; },preview,fire,onTap,clear,tierOf,
  cats:()=>{ const s=[]; L.forEach(e=>{ if(!s.includes(e.cat)) s.push(e.cat); }); return s; }, get count(){ return L.length; }};
window.SSFX=API;

// game page: read settings, mount the overlay, listen to normalized viewer events from streamtools (ss:tap)
if(!/\/launcher\//.test(location.pathname)&&!window.__SSFX_NO_AUTO){
  try{ const q=new URLSearchParams(location.search); lite=q.get("fx")==="lite"; if(lite) cap=600; setConfig(decode(q.get("ax")||"")||{}); if(q.get("ax")==="off") CFG.on=0; }catch(e){}
  const boot=()=>{ if(!CFG.on) return; mount(); };
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot); else boot();
  // gifts and likes: wrap the game's own onGift/onLike (covers live events and demo bots, like giftfx does); the rest comes from ss:tap
  let wrapped=false;
  const wrap=()=>{ if(wrapped) return; wrapped=true;
    if(typeof window.onGift==="function"){ const og=window.onGift; hooked.gift=true; window.onGift=function(u,unit,count,name){ const r=og.apply(this,arguments); try{ if(cv) onTap({type:"gift",u:u&&{name:u.name||u.nickname},coins:(+unit||1)*Math.max(1,+count||1),gift:String(name||"")}); }catch(e){} return r; }; }
    if(typeof window.onLike==="function"){ const ol=window.onLike; hooked.like=true; window.onLike=function(u,n){ const r=ol.apply(this,arguments); try{ if(cv) onTap({type:"like",u:u&&{name:u.name},n:+n||1}); }catch(e){} return r; }; } };
  addEventListener("load",()=>setTimeout(wrap,0));
  addEventListener("ss:tap",e=>{ const d=e.detail; if(!cv||!d) return; if((d.type==="gift"&&hooked.gift)||(d.type==="like"&&hooked.like)) return; onTap(d); });
  addEventListener("message",e=>{ const d=e.data; if(d&&d.source==="magma-launcher"&&d.fxplay){ if(!cv) mount(); API.play(String(d.fxplay)); } });
  document.addEventListener("visibilitychange",()=>{ if(document.hidden) clear(); });
}
})();
