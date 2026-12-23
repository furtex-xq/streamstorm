/* StreamStorm Scene — detailed painted backdrops and props for the games (window.SCN).
 * Everything is painted by code ONCE into offscreen canvases (SCN.bake) and then copied with drawImage, so detail costs
 * almost nothing per frame; only glows, smoke, waves and other small sprites move. No image files, no network.
 *   SCN.lavaBack / lavaLight / lavaRock      — «Лава поднимается»: volcano, lava rivers, smoke, rocky platforms
 *   SCN.raceBack / raceMarks / car           — «Гонка стран»: stadium, track paint, sports cars
 *   SCN.land / town / clouds                 — «Цветная карта»: forests, hills, ponds, houses
 *   SCN.space / arena / skyline / candy      — backdrops of the space race, fans' duel, trade duel and bubble game
 */
(function(){
"use strict";
if(window.SCN) return;
const TAU=Math.PI*2, store=new Map();
function rng(s){ s=s>>>0; return ()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const mk=(w,h)=>{ const c=document.createElement("canvas"); c.width=Math.max(1,Math.ceil(w)); c.height=Math.max(1,Math.ceil(h)); return c; };
/* ss — запас резкости: спрайт рисуется крупнее и остаётся чётким в 4K */
function bake(key,w,h,fn,ss){ let c=store.get(key); if(c) return c; ss=ss||1; c=mk(w*ss,h*ss); const k=c.getContext("2d"); k.scale(ss,ss); fn(k,w,h); store.set(key,c); if(store.size>220) store.delete(store.keys().next().value); return c; }
const hex=c=>{ const q=/^rgba?\((\d+)\D+(\d+)\D+(\d+)/.exec(String(c||"")); if(q) return [+q[1],+q[2],+q[3]]; const m=/^#?([0-9a-f]{6})/i.exec(String(c||"")); const n=m?parseInt(m[1],16):0x8b5cf6; return [n>>16,n>>8&255,n&255]; };
const mix=(a,b,t)=>{ const x=hex(a), y=hex(b); return `rgb(${x.map((v,i)=>Math.round(v+(y[i]-v)*t)).join(",")})`; };
const rgba=(c,a)=>`rgba(${hex(c).join(",")},${a})`;
const rr=(k,x,y,w,h,r)=>{ r=Math.max(0,Math.min(r,w/2,h/2)); k.beginPath(); k.moveTo(x+r,y); k.arcTo(x+w,y,x+w,y+h,r); k.arcTo(x+w,y+h,x,y+h,r); k.arcTo(x,y+h,x,y,r); k.arcTo(x,y,x+w,y,r); k.closePath(); };
const poly=(k,p)=>{ k.beginPath(); p.forEach((q,i)=>i?k.lineTo(q[0],q[1]):k.moveTo(q[0],q[1])); k.closePath(); };
const tex=(k,n,x,y,w,h,a)=>{ if(window.TEX) try{ TEX.over(k,n,x,y,w,h,a); }catch(e){} };
/* мягкое свечение: один спрайт на цвет */
function glow(ctx,x,y,r,col,a){ const c=bake("glow|"+col,128,128,k=>{ const g=k.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,rgba(col,1)); g.addColorStop(.35,rgba(col,.45)); g.addColorStop(1,rgba(col,0)); k.fillStyle=g; k.fillRect(0,0,128,128); });
  const ga=ctx.globalAlpha; ctx.globalAlpha=ga*Math.max(0,Math.min(1,a==null?1:a)); ctx.drawImage(c,x-r,y-r,r*2,r*2); ctx.globalAlpha=ga; }
const starsOn=(k,r,w,h,n)=>{ for(let i=0;i<n;i++){ const s=r()<.92?.8+r()*1.2:2+r()*1.4; k.fillStyle=`rgba(${r()<.3?"255,220,190":"235,235,255"},${.25+r()*.65})`; k.beginPath(); k.arc(r()*w,r()*h,s,0,TAU); k.fill(); } };
/* гребень гор */
function ridge(k,r,w,y0,amp,rough,bottom,c1,c2){ const p=[]; let y=y0; for(let x=-20;x<=w+20;x+=18){ y+=(r()-.5)*rough; y+=(y0-y)*.08; p.push([x,y-Math.abs(Math.sin(x*.006+y0))*amp]); }
  const g=k.createLinearGradient(0,y0-amp,0,bottom); g.addColorStop(0,c1); g.addColorStop(1,c2); k.fillStyle=g; poly(k,p.concat([[w+20,bottom],[-20,bottom]])); k.fill();
  for(let i=1;i<p.length;i++){ if(p[i][1]<p[i-1][1]) continue; k.strokeStyle="rgba(0,0,0,.22)"; k.lineWidth=2; k.beginPath(); k.moveTo(p[i-1][0],p[i-1][1]); k.lineTo(p[i-1][0]+26+r()*40,p[i-1][1]+50+r()*70); k.stroke(); } }

/* ================= ЛАВА ================= */
const VX=500, VT=452, VB=1200, half=y=>92+Math.pow(Math.max(0,(y-VT)/(VB-VT)),1.55)*640;
const STREAMS=[[-.35,[0,40,30,-10,20,60]],[.12,[0,-20,24,40,10,30]],[.62,[0,30,-10,30,60,40]]];
const streamPts=s=>{ const n=s[1].length, out=[]; for(let i=0;i<=30;i++){ const t=i/30, y=VT+8+t*(VB-VT-40), j=t*(n-1), a=s[1][j|0], b=s[1][Math.min(n-1,(j|0)+1)]; out.push([VX+s[0]*half(y)*.8+(a+(b-a)*(j%1))*.9,y]); } return out; };
function lavaBack(ctx,W,H){ const c=bake("lava",W+60,H+60,k=>{ const r=rng(11), w=W+60, h=H+60;
    const s=k.createLinearGradient(0,0,0,1250); s.addColorStop(0,"#0b0618"); s.addColorStop(.3,"#2a0b2c"); s.addColorStop(.55,"#6b1a24"); s.addColorStop(.8,"#b23a16"); s.addColorStop(1,"#3a0d08"); k.fillStyle=s; k.fillRect(0,0,w,h);
    starsOn(k,r,w,430,150); k.translate(30,30);
    for(let i=0;i<46;i++){ const x=r()*W, y=150+r()*420, R=70+r()*150, g=k.createRadialGradient(x,y,0,x,y,R); g.addColorStop(0,`rgba(${r()<.5?"30,10,22":"120,30,30"},.22)`); g.addColorStop(1,"rgba(0,0,0,0)"); k.fillStyle=g; k.fillRect(x-R,y-R,R*2,R*2); }
    ridge(k,r,W,770,150,46,1300,"#5a1c2a","#7a2418"); ridge(k,r,W,900,120,52,1300,"#3c1220","#541a14");
    /* конус вулкана из граней: свет от кратера и рек лавы */
    const cols=30, rows=15, P=[]; for(let j=0;j<=rows;j++){ const y=VT+(VB-VT)*j/rows, row=[]; for(let i=0;i<=cols;i++){ const u=i/cols*2-1; row.push([VX+u*half(y)+(i&&i<cols?(r()-.5)*half(y)/cols*1.5:(r()-.5)*10),y+(j?(r()-.5)*26:Math.abs(u)*-10+(r()-.5)*12)]); } P.push(row); }
    for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){ const u=i/cols*2-1, near=1-j/rows, a=P[j][i], b=P[j][i+1], d=P[j+1][i+1], e=P[j+1][i], v=.30+.34*(1-u)*.5+r()*.26;
      for(const [t,q] of [[[a,b,e],v],[[b,d,e],v*(.62+r()*.3)]]){ k.fillStyle=`rgb(${(58+80*near)*q+34|0},${(28+18*near)*q+12|0},${(38+6*near)*q+18|0})`; poly(k,t); k.fill(); k.strokeStyle=k.fillStyle; k.lineWidth=1; k.stroke(); } }
    k.save(); poly(k,P.map(q=>q[0]).concat(P.map(q=>q[cols]).reverse())); k.clip(); tex(k,"rock",VX-740,VT-20,1480,VB-VT+20,.85); k.restore();
    /* реки лавы */
    for(const st of STREAMS){ const p=streamPts(st), line=()=>{ k.beginPath(); p.forEach((q,i)=>i?k.lineTo(q[0],q[1]):k.moveTo(q[0],q[1])); }; k.lineCap=k.lineJoin="round";
      for(const [lw,cl] of [[74,"rgba(255,70,10,.10)"],[46,"rgba(255,80,10,.18)"],[26,"rgba(120,16,4,.9)"],[17,"#f0420c"],[8,"#ff9a24"],[3,"#fff0a0"]]){ line(); k.lineWidth=lw; k.strokeStyle=cl; k.stroke(); } }
    /* кратер */
    k.fillStyle="#1a0508"; k.beginPath(); k.ellipse(VX,VT+2,94,22,0,0,TAU); k.fill(); const cg=k.createRadialGradient(VX,VT+8,4,VX,VT+4,88); cg.addColorStop(0,"#fff3b0"); cg.addColorStop(.4,"#ff8a1e"); cg.addColorStop(1,"rgba(200,30,0,.15)"); k.fillStyle=cg; k.beginPath(); k.ellipse(VX,VT+5,82,15,0,0,TAU); k.fill();
    /* скалы по краям кадра */
    for(const sd of [0,1]) for(let i=0;i<9;i++){ const x=sd?W+10-r()*150:r()*150-10, hh=90+r()*240*(1-Math.abs((sd?W-x:x))/170), bw=36+r()*50; const g=k.createLinearGradient(x-bw,0,x+bw,0); g.addColorStop(sd?0:1,"#6a2620"); g.addColorStop(sd?1:0,"#160709"); k.fillStyle=g; poly(k,[[x-bw,1190],[x-bw*.5,1190-hh*.7],[x-4,1190-hh],[x+bw*.35,1190-hh*.62],[x+bw,1190]]); k.fill(); }
    const f=k.createLinearGradient(0,880,0,1200); f.addColorStop(0,"rgba(255,90,20,0)"); f.addColorStop(1,"rgba(255,90,20,.34)"); k.fillStyle=f; k.fillRect(-30,880,W+60,340); });
  ctx.drawImage(c,-30,-30); }
function puff(ctx,x,y,R,a){ const c=bake("puff",200,200,k=>{ const r=rng(5); for(let i=0;i<26;i++){ const an=r()*TAU, d=r()*52, x=100+Math.cos(an)*d, y=100+Math.sin(an)*d, q=26+r()*22, g=k.createRadialGradient(x-6,y-8,2,x,y,q), v=70+r()*40|0; g.addColorStop(0,`rgba(${v+34},${v},${v+8},.5)`); g.addColorStop(1,`rgba(${v*.5|0},${v*.35|0},${v*.5|0},0)`); k.fillStyle=g; k.fillRect(0,0,200,200); }
    k.globalCompositeOperation="source-atop"; const u=k.createLinearGradient(0,90,0,190); u.addColorStop(0,"rgba(255,100,30,0)"); u.addColorStop(1,"rgba(255,110,30,.6)"); k.fillStyle=u; k.fillRect(0,0,200,200); });
  ctx.globalAlpha=a; ctx.drawImage(c,x-R,y-R,R*2,R*2); ctx.globalAlpha=1; }
function lavaLight(ctx,T,frozen){
  for(let i=0;i<11;i++){ const p=(T*.07+i/11)%1; puff(ctx,VX+Math.sin(i*2.3+T*.2)*34*p+p*130,VT-10-p*400,46+p*130,Math.sin(Math.PI*Math.min(1,p*1.15+.04))*.62); }
  ctx.save(); ctx.globalCompositeOperation="lighter"; const q=frozen?.45:1, b=.55+.18*Math.sin(T*2.6)+.08*Math.sin(T*7.1);
  glow(ctx,VX,VT-10,250,"#ff5a14",b*.75*q); glow(ctx,VX,VT+2,110,"#ffc04a",b*q);
  for(const st of STREAMS){ const p=streamPts2(st); for(let i=0;i<5;i++){ const u=((T*.09+i/5+st[0])%1+1)%1*30, j=u|0, f=u-j, a=p[j], z=p[Math.min(30,j+1)]; glow(ctx,a[0]+(z[0]-a[0])*f,a[1]+(z[1]-a[1])*f,34,"#ffb030",.75*q*Math.min(1,u/3)); } }
  for(let i=0;i<16;i++){ const p=(T*.55+i*.381)%1, vx=Math.sin(i*12.9)*150, x=VX+vx*p, y=VT-(240+80*Math.sin(i*3.7))*p+430*p*p; glow(ctx,x,y,5+6*(1-p),i%3?"#ff7a1e":"#ffe08a",(1-p)*q); }
  for(let i=0;i<34;i++){ const s=1+i%4, x=(i*137+T*16*s+Math.sin(T+i)*20)%1080, y=1120-((i*331+T*46*s)%900); glow(ctx,x,y,3+i%3*2,"#ff9a3c",.5+.4*Math.sin(T*3+i)); }
  ctx.restore(); }
const sp=new Map(); function streamPts2(s){ let p=sp.get(s); if(!p) sp.set(s,p=streamPts(s)); return p; }
/* рваный каменный низ платформы */
function lavaRock(ctx,x,y,w,alive){ const W=Math.round(w), c=bake("lrock|"+W+"|"+(alive?1:0),W,84,k=>{ const r=rng(W+3), p=[[0,0]]; const n=9; for(let i=0;i<=n;i++){ const u=i/n; p.push([u*W,10+Math.sin(u*Math.PI)*44+(i%2?18:0)*(.6+r()*.6)]); } p.push([W,0]);
    poly(k,p); const g=k.createLinearGradient(0,0,W,0); g.addColorStop(0,alive?"#7d5a54":"#444"); g.addColorStop(.45,alive?"#54383a":"#333"); g.addColorStop(1,alive?"#2a181c":"#1c1c1c"); k.fillStyle=g; k.fill(); k.save(); k.clip(); tex(k,"rock",0,0,W,84,1);
    for(let i=0;i<7;i++){ const X=r()*W; k.strokeStyle="rgba(0,0,0,.4)"; k.lineWidth=2; k.beginPath(); k.moveTo(X,0); k.lineTo(X+(r()-.5)*26,30); k.lineTo(X+(r()-.5)*40,70); k.stroke(); }
    if(alive){ const u=k.createLinearGradient(0,20,0,80); u.addColorStop(0,"rgba(255,110,30,0)"); u.addColorStop(1,"rgba(255,120,30,.75)"); k.fillStyle=u; k.fillRect(0,0,W,84); } k.restore(); },2); ctx.drawImage(c,x,y,W,84); }

/* ================= ГОНКА ================= */
function crowd(k,r,x0,y0,w,rows,step,cols){ for(let j=0;j<rows;j++){ const y=y0+j*step; k.fillStyle=`rgba(255,255,255,${.03+.02*(j%2)})`; k.fillRect(x0,y+step*.45,w,step*.5);
    for(let x=x0+(j%2?step*.4:0);x<x0+w;x+=step*.8){ if(r()<.1) continue; const c=cols[r()*cols.length|0], X=x+r()*4, Y=y+r()*4, R=step*.24; k.fillStyle=mix(c,"#0a0a1e",.35); rr(k,X-R*1.35,Y+R*.7,R*2.7,step*.62,R); k.fill(); k.fillStyle=["#f2c9a4","#d9a077","#9a6a48","#f7dcc2"][r()*4|0]; k.beginPath(); k.arc(X,Y,R,0,TAU); k.fill(); k.fillStyle=["#2a1a14","#4a2c18","#111","#c89a4a"][r()*4|0]; k.beginPath(); k.arc(X,Y-R*.25,R,Math.PI,TAU); k.fill();
      if(r()<.12){ k.fillStyle=c; k.fillRect(X+R*1.2,Y-R*3,2,R*3); k.fillRect(X+R*1.2,Y-R*3,R*2.2,R*1.5); } } } }
const CC=["#ff3b5c","#22d3ee","#fbbf24","#8b5cf6","#34d399","#f472b6","#ffffff","#3b82f6"];
function raceBack(ctx,W,H,L0,T){ const c=bake("race|"+L0,W+80,H+80,k=>{ const r=rng(21); k.translate(40,40); const s=k.createLinearGradient(0,0,0,L0); s.addColorStop(0,"#0a0a2e"); s.addColorStop(.6,"#2b1466"); s.addColorStop(1,"#5a1c78"); k.fillStyle=s; k.fillRect(-40,-40,W+80,H+80); starsOn(k,r,W,230,90);
    /* крыша и трибуна */
    k.fillStyle="#150c38"; k.fillRect(-40,226,W+80,L0-226); crowd(k,r,-30,252,W+60,8,25,CC);
    const rf=k.createLinearGradient(0,196,0,240); rf.addColorStop(0,"#4c3a9c"); rf.addColorStop(1,"#1c1248"); k.fillStyle=rf; poly(k,[[-40,206],[W/2,182],[W+40,206],[W+40,238],[-40,238]]); k.fill(); k.fillStyle="#22d3ee"; k.fillRect(-40,236,W+80,4);
    for(let x=20;x<W;x+=130){ k.fillStyle="rgba(10,6,30,.75)"; k.fillRect(x,238,9,L0-250); k.fillStyle="rgba(255,255,255,.12)"; k.fillRect(x,238,2,L0-250); }
    for(const x of [70,W-90]){ k.fillStyle="#2a2358"; k.fillRect(x-5,110,10,120); rr(k,x-52,84,104,44,8); k.fillStyle="#1a1440"; k.fill(); for(let i=0;i<8;i++){ k.fillStyle="#fffbe0"; k.beginPath(); k.arc(x-38+(i%4)*25,96+(i>>2)*20,8,0,TAU); k.fill(); } const g=k.createRadialGradient(x,106,8,x,106,330); g.addColorStop(0,"rgba(255,245,200,.55)"); g.addColorStop(1,"rgba(255,245,200,0)"); k.fillStyle=g; k.fillRect(x-330,-40,660,560); } });
  ctx.drawImage(c,-40,-40);
  for(let i=0;i<7;i++){ const p=(T*.9+i*.37)%1, n=Math.floor(T*.9+i*.37), x=((n*197+i*311)%97)/97*W, y=258+((n*53+i*71)%89)/89*180; if(p<.18) glow(ctx,x,y,30,"#ffffff",1-p/.18); } }
/* разметка и следы шин: едут вместе с асфальтом, период 1080 */
function raceMarks(ctx,W,y0,h,n,off){ const c=bake("marks|"+n+"|"+h,1080,h,k=>{ const r=rng(33), lh=h/n; for(let i=0;i<n;i++){ if(i%2){ k.fillStyle="rgba(255,255,255,.035)"; k.fillRect(0,i*lh,1080,lh); }
      for(let j=0;j<3;j++){ const x=r()*760, y=(i+.3+r()*.4)*lh, L=140+r()*180; for(const d of [-9,9]){ const g=k.createLinearGradient(x,0,x+L,0); g.addColorStop(0,"rgba(0,0,0,0)"); g.addColorStop(.5,"rgba(0,0,0,.34)"); g.addColorStop(1,"rgba(0,0,0,0)"); k.fillStyle=g; k.fillRect(x,y+d,L,6); } }
      const ax=(i*173)%900+60; k.fillStyle="rgba(255,255,255,.15)"; for(let q=0;q<3;q++){ const x=ax+q*26, y=(i+.5)*lh; poly(k,[[x,y-13],[x+11,y-13],[x+24,y],[x+11,y+13],[x,y+13],[x+13,y]]); k.fill(); } }
      k.font="900 italic 62px Arial,sans-serif"; k.textBaseline="middle"; k.fillStyle="rgba(196,170,255,.10)"; for(let i=1;i<n;i+=3) k.fillText("STREAMSTORM",(i*140)%420+60,(i+.5)*lh+2); });
  const o=((off%1080)+1080)%1080; for(let x=-o;x<W;x+=1080) ctx.drawImage(c,x,y0); }
function raceBoards(ctx,W,y,h,off){ const c=bake("boards|"+h,720,h,k=>{ [["#7c3aed","⚡ STREAMSTORM"],["#0891b2","ГОНКА СТРАН"],["#db2777","ФИНИШ БЛИЗКО"]].forEach(([q,t],i)=>{ const g=k.createLinearGradient(0,0,0,h); g.addColorStop(0,mix(q,"#ffffff",.25)); g.addColorStop(1,mix(q,"#000000",.45)); k.fillStyle=g; k.fillRect(i*240,0,238,h); k.fillStyle="#fff"; k.font=`900 ${h*.66|0}px Arial,sans-serif`; k.textAlign="center"; k.textBaseline="middle"; k.fillText(t,i*240+119,h/2+1,220); }); },2);
  const o=((off%720)+720)%720; for(let x=-o;x<W;x+=720) ctx.drawImage(c,x,y,720,h); }
function wheel(ctx,x,y,R,a){ const c=bake("wheel",60,60,k=>{ k.translate(30,30); k.fillStyle="#08090d"; k.beginPath(); k.arc(0,0,29,0,TAU); k.fill(); k.strokeStyle="#2c303c"; k.lineWidth=3; k.beginPath(); k.arc(0,0,25,0,TAU); k.stroke(); const g=k.createLinearGradient(-18,-18,18,18); g.addColorStop(0,"#f6f8ff"); g.addColorStop(1,"#6b7488"); k.fillStyle=g; k.beginPath(); k.arc(0,0,19,0,TAU); k.fill(); k.fillStyle="#12141c"; for(let i=0;i<5;i++){ k.save(); k.rotate(i*TAU/5); poly(k,[[-3,-6],[3,-6],[7,-16],[-7,-16]]); k.fill(); k.restore(); } k.fillStyle="#ff2b56"; k.beginPath(); k.arc(0,0,4,0,TAU); k.fill(); },2);
  ctx.save(); ctx.translate(x,y); ctx.rotate(a); ctx.drawImage(c,-R,-R,R*2,R*2); ctx.restore(); }
/* спортивная машина; координаты совпадают со старой: от −66 до 88 по X */
function car(ctx,col,T,sp,turbo){
  ctx.save(); ctx.globalCompositeOperation="lighter"; ctx.save(); ctx.translate(10,27); ctx.scale(1,.2); glow(ctx,0,0,104,col,.85); ctx.restore();
  ctx.drawImage(bake("beam",190,70,k=>{ const g=k.createLinearGradient(0,0,190,0); g.addColorStop(0,"rgba(255,248,205,.62)"); g.addColorStop(1,"rgba(255,248,205,0)"); k.fillStyle=g; poly(k,[[0,30],[190,0],[190,70],[0,40]]); k.fill(); }),84,-32); ctx.restore();
  const c=bake("car|"+col,190,96,k=>{ k.translate(80,52); const body=()=>{ k.beginPath(); k.moveTo(-60,17); k.lineTo(-63,-4); k.quadraticCurveTo(-60,-15,-40,-16); k.quadraticCurveTo(-16,-17,-4,-20); k.quadraticCurveTo(12,-37,34,-35); k.quadraticCurveTo(50,-33,60,-18); k.quadraticCurveTo(88,-14,92,4); k.quadraticCurveTo(93,14,88,18); k.closePath(); };
    k.fillStyle="#0c0e16"; k.fillRect(-60,-34,6,22); rr(k,-72,-39,36,8,3); k.fill(); k.fillStyle=col; k.fillRect(-72,-39,36,3);
    body(); const g=k.createLinearGradient(0,-36,0,18); g.addColorStop(0,mix(col,"#ffffff",.72)); g.addColorStop(.3,mix(col,"#ffffff",.18)); g.addColorStop(.52,col); g.addColorStop(1,mix(col,"#000000",.62)); k.fillStyle=g; k.fill(); k.strokeStyle="rgba(5,6,16,.75)"; k.lineWidth=2.5; k.stroke();
    k.save(); body(); k.clip(); k.fillStyle="rgba(255,255,255,.38)"; k.beginPath(); k.ellipse(66,-14,24,3,.12,0,TAU); k.ellipse(-34,-13,24,2.4,0,0,TAU); k.fill(); k.fillStyle="rgba(8,9,18,.85)"; k.fillRect(-64,11,160,8); k.fillStyle="rgba(255,255,255,.18)"; k.fillRect(-64,9,160,1.6);
    k.fillStyle="#05060c"; for(const x of [-34,62]){ k.beginPath(); k.arc(x,16,19,0,TAU); k.fill(); } k.restore();
    k.beginPath(); k.moveTo(2,-19); k.quadraticCurveTo(16,-32,33,-31); k.quadraticCurveTo(44,-30,53,-18); k.closePath(); const w=k.createLinearGradient(0,-32,0,-17); w.addColorStop(0,"#d9f3ff"); w.addColorStop(1,"#1a3a66"); k.fillStyle=w; k.fill(); k.strokeStyle="#0a0d18"; k.lineWidth=2; k.stroke(); k.fillStyle="#0a0d18"; k.fillRect(26,-32,3,14); k.fillStyle="rgba(255,255,255,.6)"; poly(k,[[12,-20],[21,-29],[25,-29],[17,-20]]); k.fill();
    k.strokeStyle="rgba(0,0,0,.4)"; k.lineWidth=1.6; k.beginPath(); k.moveTo(24,-16); k.lineTo(22,9); k.stroke(); k.fillStyle="#0a0d18"; k.fillRect(4,-9,10,3);
    k.fillStyle="#fffbe0"; k.beginPath(); k.ellipse(83,-3,8,4,.5,0,TAU); k.fill(); k.fillStyle="#ff1f3d"; rr(k,-63,-8,8,8,2); k.fill(); k.fillStyle="#8a93a8"; rr(k,-68,10,12,5,2); k.fill(); },2);
  ctx.drawImage(c,-80,-52,190,96); const a=T*(8+sp*30); wheel(ctx,-34,16,15,a); wheel(ctx,62,16,15,a);
  ctx.save(); ctx.globalCompositeOperation="lighter"; glow(ctx,86,-3,20,"#fff3c0",.8); glow(ctx,-62,-4,15,"#ff2040",.7); if(turbo) for(let i=0;i<5;i++) glow(ctx,-72-i*17,12+Math.sin(T*30+i)*3,24-i*3,i<2?"#fff0a0":"#ff6a14",.95-i*.14); ctx.restore(); }

/* ================= ЦВЕТНАЯ КАРТА ================= */
function tree(k,x,y,s,c){ k.fillStyle="rgba(0,0,0,.28)"; k.beginPath(); k.ellipse(x+3*s,y+1,9*s,3.5*s,0,0,TAU); k.fill(); k.fillStyle="#5b3a1e"; k.fillRect(x-1.5*s,y-6*s,3*s,7*s); for(let i=0;i<3;i++){ const w=(10-i*2.4)*s, Y=y-5*s-i*6.5*s; const g=k.createLinearGradient(x-w,0,x+w,0); g.addColorStop(0,mix(c,"#ffffff",.3)); g.addColorStop(1,mix(c,"#00140a",.5)); k.fillStyle=g; poly(k,[[x-w,Y],[x+w,Y],[x,Y-11*s]]); k.fill(); } }
function house(k,x,y,s,roof){ k.fillStyle="rgba(0,0,0,.3)"; k.beginPath(); k.ellipse(x+3*s,y+1,13*s,4*s,0,0,TAU); k.fill(); k.fillStyle="#fff4dc"; k.fillRect(x-9*s,y-11*s,11*s,11*s); k.fillStyle="#cdb490"; k.fillRect(x+2*s,y-11*s,7*s,11*s); k.fillStyle=mix(roof,"#ffffff",.12); poly(k,[[x-12*s,y-10*s],[x-3*s,y-20*s],[x+6*s,y-20*s],[x+2*s,y-10*s]]); k.fill(); k.fillStyle=mix(roof,"#000000",.45); poly(k,[[x+2*s,y-10*s],[x+6*s,y-20*s],[x+12*s,y-10*s]]); k.fill(); k.fillStyle="#ffc94a"; k.fillRect(x-7*s,y-8*s,3.4*s,4*s); k.fillStyle="#6a4326"; k.fillRect(x-2*s,y-7*s,3.2*s,7*s); }
function slabTile(k,w,h,c1,c2,t){ rr(k,1,5,w-2,h-6,10); k.fillStyle=mix(c2,"#000000",.5); k.fill(); rr(k,1,1,w-2,h-9,10); const g=k.createLinearGradient(0,0,w*.3,h); g.addColorStop(0,c1); g.addColorStop(1,c2); k.fillStyle=g; k.fill(); k.save(); k.clip(); tex(k,t,0,0,w,h,.8); k.restore(); k.strokeStyle="rgba(255,255,255,.3)"; k.lineWidth=1.6; rr(k,2,2,w-4,h-11,9); k.stroke(); }
/* ничья земля: лес, холмы, луг, озеро, камни — вид зависит от места клетки */
function land(ctx,x,y,w,h,seed){ const v=[0,1,2,3,4,5,6,7,8,0,1,4,6,2,5,7,3,8,9,6][seed%20], c=bake("land|"+v+"|"+(w|0)+"|"+(h|0),w,h,k=>{ const r=rng(v*77+5), W=w, H=h; const base=v<4?["#5c8f45","#3c6a33"]:v<6?["#86a852","#567a38"]:v<8?["#7fb35a","#4c8a40"]:v===8?["#6b9c50","#467a3c"]:["#8a8a72","#5e6350"]; slabTile(k,W,H,base[0],base[1],v===9?"rock":"grass");
    if(v<4){ const p=[]; for(let i=0;i<7;i++) p.push([12+r()*(W-24),22+r()*(H-36)]); p.sort((a,b)=>a[1]-b[1]).forEach(q=>tree(k,q[0],q[1]+4,.8+r()*.35,r()<.5?"#2f8f4a":"#3fa35a")); }
    else if(v<6){ for(let i=0;i<4;i++){ const X=14+i*(W-28)/3, Y=H-14-r()*20, R=17+r()*9; const g=k.createLinearGradient(X-R,Y-R,X+R,Y); g.addColorStop(0,"#b6d676"); g.addColorStop(1,"#466a2e"); k.fillStyle=g; k.beginPath(); k.ellipse(X,Y,Math.min(R,X-3,W-X-3),R*.75,0,Math.PI,TAU); k.fill(); } }
    else if(v<8){ for(let i=0;i<16;i++){ const X=8+r()*(W-16), Y=10+r()*(H-26); k.fillStyle=["#fff","#ffd84d","#ff8fc0","#c4b5fd"][r()*4|0]; for(let j=0;j<4;j++){ k.beginPath(); k.arc(X+Math.cos(j*1.57)*2,Y+Math.sin(j*1.57)*2,1.6,0,TAU); k.fill(); } k.fillStyle="#e08a00"; k.beginPath(); k.arc(X,Y,1.2,0,TAU); k.fill(); } tree(k,W*.75,H*.5,.8,"#46a85e"); }
    else if(v===8){ const g=k.createLinearGradient(0,H*.2,0,H*.75); g.addColorStop(0,"#9ae6ff"); g.addColorStop(1,"#1d6fb0"); k.fillStyle="#d9c890"; k.beginPath(); k.ellipse(W/2,H*.47,W*.37,H*.27,0,0,TAU); k.fill(); k.fillStyle=g; k.beginPath(); k.ellipse(W/2,H*.47,W*.33,H*.22,0,0,TAU); k.fill(); k.strokeStyle="rgba(255,255,255,.6)"; k.lineWidth=2; k.beginPath(); k.moveTo(W*.36,H*.42); k.lineTo(W*.5,H*.42); k.moveTo(W*.5,H*.54); k.lineTo(W*.62,H*.54); k.stroke(); tree(k,W*.14,H*.72,.7,"#2f8f4a"); }
    else for(let i=0;i<4;i++){ const X=16+i*(W-32)/3, Y=H*.42+r()*H*.3, R=10+r()*7; k.fillStyle="rgba(0,0,0,.3)"; k.beginPath(); k.ellipse(X+3,Y+2,R,4,0,0,TAU); k.fill(); k.fillStyle="#c9c8bb"; poly(k,[[X-R,Y],[X-R*.4,Y-R*1.3],[X+1,Y]]); k.fill(); k.fillStyle="#77786c"; poly(k,[[X+1,Y],[X-R*.4,Y-R*1.3],[X+R*.5,Y-R],[X+R,Y]]); k.fill(); } },2); ctx.drawImage(c,x,y,w,h); }
/* занятая земля: цвет команды и посёлок, который растёт вместе с силой клетки */
function town(ctx,x,y,w,h,col,s,seed,flat){ const lv=flat?0:s>=5?3:s>=3?2:1, v=seed%3, c=bake("town|"+col+"|"+lv+"|"+v+"|"+(w|0)+"|"+(h|0),w,h,k=>{ const r=rng(v*31+lv*7+1); slabTile(k,w,h,mix(col,"#ffffff",.28),mix(col,"#000000",.16),"paper");
    k.save(); rr(k,1,1,w-2,h-9,10); k.clip(); k.strokeStyle=mix(col,"#fff6d8",.55); k.lineWidth=6; k.globalAlpha=.55; k.beginPath(); k.moveTo(-4,h*(.55+.1*v)); k.quadraticCurveTo(w*.5,h*(.35+.12*v),w+4,h*.6); k.stroke(); k.restore();
    if(!lv) return; tree(k,w*(.86-.1*v),h*.36,.62,mix(col,"#1f7a3a",.6)); if(lv>1) house(k,w*.66,h*.44,.85,mix2(col)); house(k,w*(.24+.04*v),h*.5,lv>2?1:.95,mix2(col)); tree(k,w*.46,h*.37,.55,mix(col,"#1f7a3a",.6));
    if(lv>2){ const X=w*.5, Y=h*.5; k.fillStyle="#efe6d2"; k.fillRect(X-8,Y-28,8,28); k.fillStyle="#b9a98a"; k.fillRect(X,Y-28,8,28); k.fillStyle=mix2(col); poly(k,[[X-11,Y-27],[X,Y-42],[X+11,Y-27]]); k.fill(); k.fillStyle="#ffc94a"; k.fillRect(X-4,Y-20,5,7); } },2); ctx.drawImage(c,x,y,w,h); }
const mix2=c=>{ const m=hex(c); return "#"+m.map(v=>Math.round(v*.62).toString(16).padStart(2,"0")).join(""); };
function clouds(ctx,x,y,w,h,T){ const c=bake("cloud",320,150,k=>{ const r=rng(9); for(let i=0;i<14;i++){ const X=60+r()*200, Y=50+r()*50, R=28+r()*26, g=k.createRadialGradient(X,Y,0,X,Y,R); g.addColorStop(0,"rgba(255,255,255,.5)"); g.addColorStop(1,"rgba(255,255,255,0)"); k.fillStyle=g; k.fillRect(0,0,320,150); } });
  ctx.save(); ctx.beginPath(); ctx.rect(x,y,w,h); ctx.clip(); for(let i=0;i<3;i++){ const X=x-320+((T*(14+i*5)+i*430)%(w+340)), Y=y+h*(.06+i*.31); ctx.globalAlpha=.32; ctx.drawImage(c,X,Y); } ctx.restore(); }

/* ================= ФОНЫ ДУЭЛЕЙ ================= */
function space(ctx,W,H){ const c=bake("space",W+80,H+80,k=>{ const r=rng(41); k.fillStyle="#05031a"; k.fillRect(0,0,W+80,H+80); k.translate(40,40);
    for(let i=0;i<70;i++){ const t=r(), x=-100+t*(W+200), y=300+t*620+(r()-.5)*420, R=90+r()*190, q=["124,58,237","219,39,119","8,145,178","59,30,160"][r()*4|0], g=k.createRadialGradient(x,y,0,x,y,R); g.addColorStop(0,`rgba(${q},.17)`); g.addColorStop(1,`rgba(${q},0)`); k.fillStyle=g; k.fillRect(x-R,y-R,R*2,R*2); }
    starsOn(k,r,W,1300,420); for(let i=0;i<14;i++){ const x=r()*W, y=r()*1100; k.strokeStyle="rgba(220,230,255,.5)"; k.lineWidth=1.5; k.beginPath(); k.moveTo(x-9,y); k.lineTo(x+9,y); k.moveTo(x,y-9); k.lineTo(x,y+9); k.stroke(); }
    /* планета с кольцом */
    const px=140, py=640, R=54, g=k.createRadialGradient(px-20,py-22,6,px,py,R); g.addColorStop(0,"#ffe3b0"); g.addColorStop(.5,"#e08a4a"); g.addColorStop(1,"#4a1c3a"); const ring=(a,b)=>{ k.save(); k.translate(px,py); k.rotate(-.35); k.scale(1,.28); for(const [q,l,cl] of [[88,14,"rgba(255,220,170,.55)"],[106,8,"rgba(200,160,255,.45)"]]){ k.strokeStyle=cl; k.lineWidth=l; k.beginPath(); k.arc(0,0,q,a,b); k.stroke(); } k.restore(); }; ring(Math.PI,TAU); k.fillStyle=g; k.beginPath(); k.arc(px,py,R,0,TAU); k.fill(); k.save(); k.beginPath(); k.arc(px,py,R,0,TAU); k.clip(); k.strokeStyle="rgba(120,50,40,.28)"; for(let i=-3;i<4;i++){ k.lineWidth=4+r()*5; k.beginPath(); k.moveTo(px-R,py+i*15+8); k.lineTo(px+R,py+i*15-14); k.stroke(); } k.restore(); ring(0,Math.PI);
    /* астероиды */
    for(let i=0;i<12;i++){ const x=W-240+r()*220, y=560+r()*230, q=5+r()*13, p=[]; for(let j=0;j<8;j++){ const a=j/8*TAU, d=q*(.75+r()*.4); p.push([x+Math.cos(a)*d,y+Math.sin(a)*d]); } const a=k.createLinearGradient(x-q,y-q,x+q,y+q); a.addColorStop(0,"#b9a9c9"); a.addColorStop(1,"#2a1f3e"); k.fillStyle=a; poly(k,p); k.fill(); } });
  ctx.drawImage(c,-40,-40); }
function moon(ctx,x,y,R){ const c=bake("moon|"+R,R*2+4,R*2+4,k=>{ const r=rng(6), m=R+2; k.beginPath(); k.arc(m,m,R,0,TAU); k.fillStyle="#d6d6e2"; k.fill(); k.save(); k.clip(); for(let i=0;i<9;i++){ const X=m+(r()-.5)*R*1.5, Y=m+(r()-.5)*R*1.5, q=R*(.2+r()*.3), g=k.createRadialGradient(X,Y,0,X,Y,q); g.addColorStop(0,"rgba(110,112,140,.45)"); g.addColorStop(1,"rgba(110,112,140,0)"); k.fillStyle=g; k.fillRect(0,0,m*2,m*2); }
    for(let i=0;i<34;i++){ const a=r()*TAU, d=Math.sqrt(r())*R*.93, q=R*(.03+Math.pow(r(),2.5)*.17), X=m+Math.cos(a)*d, Y=m+Math.sin(a)*d; k.fillStyle="rgba(90,92,120,.55)"; k.beginPath(); k.arc(X,Y,q,0,TAU); k.fill(); k.strokeStyle="rgba(255,255,255,.7)"; k.lineWidth=Math.max(1,q*.2); k.beginPath(); k.arc(X,Y,q,.2,2.2); k.stroke(); k.strokeStyle="rgba(40,42,70,.55)"; k.beginPath(); k.arc(X,Y,q,3.3,5.4); k.stroke(); }
    const g=k.createRadialGradient(m-R*.4,m-R*.4,R*.2,m,m,R*1.05); g.addColorStop(0,"rgba(255,255,255,.35)"); g.addColorStop(.5,"rgba(0,0,0,0)"); g.addColorStop(1,"rgba(10,6,50,.8)"); k.fillStyle=g; k.fillRect(0,0,m*2,m*2); k.restore(); },2); ctx.drawImage(c,x-R-2,y-R-2,R*2+4,R*2+4); }
function arena(ctx,W,H,c1,c2,T){ const c=bake("arena|"+c1+c2,W+80,H+80,k=>{ const r=rng(51); k.translate(40,40); const s=k.createLinearGradient(0,0,0,1150); s.addColorStop(0,"#0b0a2a"); s.addColorStop(.5,"#1d1250"); s.addColorStop(1,"#0a0620"); k.fillStyle=s; k.fillRect(-40,-40,W+80,H+80);
    k.fillStyle="#120b34"; k.fillRect(-40,470,W+80,420); crowd(k,r,-30,500,W/2-6,13,31,[c1,mix2(c1),"#ffffff",c1]); crowd(k,r,W/2-20,500,W/2+50,13,31,[c2,mix2(c2),"#ffffff",c2]);
    const v=k.createLinearGradient(0,470,0,910); v.addColorStop(0,"rgba(8,5,30,.72)"); v.addColorStop(1,"rgba(8,5,30,.38)"); k.fillStyle=v; k.fillRect(-40,470,W+80,440);
    const f=k.createLinearGradient(0,905,0,1130); f.addColorStop(0,"#3a2a86"); f.addColorStop(1,"#0c0828"); k.fillStyle=f; k.fillRect(-40,905,W+80,300); k.strokeStyle="rgba(196,170,255,.22)"; k.lineWidth=2; for(let i=-9;i<=9;i++){ k.beginPath(); k.moveTo(W/2-30+i*62,905); k.lineTo(W/2-30+i*150,1180); k.stroke(); } for(const y of [930,965,1012,1074]){ k.beginPath(); k.moveTo(-40,y); k.lineTo(W+40,y); k.stroke(); }
    k.fillStyle="#0c0828"; k.fillRect(-40,896,W+80,12); for(let x=-30;x<W+40;x+=34){ k.fillStyle=x<W/2-30?c1:c2; k.fillRect(x,899,24,5); }
    k.strokeStyle="#4a3c9a"; k.lineWidth=5; k.beginPath(); k.moveTo(-40,452); k.lineTo(W+40,452); k.moveTo(-40,474); k.lineTo(W+40,474); k.stroke(); k.lineWidth=2; for(let x=-40;x<W+40;x+=24){ k.beginPath(); k.moveTo(x,452); k.lineTo(x+12,474); k.lineTo(x+24,452); k.stroke(); } });
  ctx.drawImage(c,-40,-40); for(let i=0;i<8;i++){ const q=T*.8+i*.41, p=q%1, n=Math.floor(q), x=((n*197+i*311)%97)/97*W, y=510+((n*53+i*71)%89)/89*360; if(p<.16) glow(ctx,x,y,28,"#ffffff",1-p/.16); } }
function skyline(ctx,W,H,T){ const c=bake("sky",W+80,H+80,k=>{ const r=rng(61); k.translate(40,40); const s=k.createLinearGradient(0,0,0,1130); s.addColorStop(0,"#04101c"); s.addColorStop(.55,"#0b2a3e"); s.addColorStop(.85,"#1d5a5e"); s.addColorStop(1,"#06202a"); k.fillStyle=s; k.fillRect(-40,-40,W+80,H+80); starsOn(k,r,W,560,130);
    for(const [y0,mn,mx,cl,al] of [[1020,190,430,"#0f3344",.35],[1040,120,340,"#0a2230",.75]]) for(let x=-30;x<W+30;){ const w=38+r()*58, h=mn+r()*(mx-mn); const g=k.createLinearGradient(x,0,x+w,0); g.addColorStop(0,mix(cl,"#4ad0d8",.16)); g.addColorStop(1,cl); k.fillStyle=g; k.fillRect(x,y0-h,w,h); if(r()<.35){ k.fillRect(x+w/2-2,y0-h-34,4,34); k.fillStyle="#ff5a6a"; k.beginPath(); k.arc(x+w/2,y0-h-34,3,0,TAU); k.fill(); }
        for(let yy=y0-h+12;yy<y0-10;yy+=15) for(let xx=x+7;xx<x+w-8;xx+=12) if(r()<.42){ k.fillStyle=`rgba(${r()<.7?"255,214,120":"140,240,255"},${al*(.4+r()*.6)})`; k.fillRect(xx,yy,6,8); } x+=w+3; }
    const q=k.createLinearGradient(0,1025,0,1150); q.addColorStop(0,"#0e4452"); q.addColorStop(1,"#03141c"); k.fillStyle=q; k.fillRect(-40,1025,W+80,140); for(let i=0;i<70;i++){ k.fillStyle=`rgba(${r()<.6?"255,214,120":"120,240,255"},${.1+r()*.25})`; k.fillRect(r()*W,1030+r()*90,14+r()*46,2); } });
  ctx.drawImage(c,-40,-40); }
/* сладкая страна: рисуется поверх готового фона, один раз */
function candy(k,W,col){ const r=rng(71); for(let i=0;i<7;i++){ const x=r()*W, y=430+r()*330, R=60+r()*90; for(let j=0;j<5;j++){ const X=x+(j-2)*R*.5, g=k.createRadialGradient(X,y,0,X,y,R*.6); g.addColorStop(0,"rgba(255,200,240,.14)"); g.addColorStop(1,"rgba(255,200,240,0)"); k.fillStyle=g; k.fillRect(X-R,y-R,R*2,R*2); } }
  for(const [y,a,c1,c2] of [[900,60,"#7a2c96","#3a1464"],[985,44,"#c0408e","#5c1a6e"]]){ const p=[]; for(let x=-20;x<=W+20;x+=16) p.push([x,y-Math.sin(x*.007+y)*a]); const g=k.createLinearGradient(0,y-a,0,1120); g.addColorStop(0,c1); g.addColorStop(1,c2); k.fillStyle=g; poly(k,p.concat([[W+20,1200],[-20,1200]])); k.fill(); k.strokeStyle="rgba(255,230,250,.55)"; k.lineWidth=7; k.beginPath(); p.forEach((q,i)=>i?k.lineTo(q[0],q[1]):k.moveTo(q[0],q[1])); k.stroke(); for(let i=0;i<60;i++){ const x=r()*W; k.save(); k.translate(x,y+50+r()*120); k.rotate(r()*3); k.fillStyle=CC[r()*CC.length|0]; rr(k,-8,-2.5,16,5,2.5); k.fill(); k.restore(); } }
  for(const [x,y,R,c1] of [[92,840,58,"#ff4d8d"],[196,930,38,"#22d3ee"],[W-128,850,62,col],[W-236,945,36,"#fbbf24"],[W-52,955,40,"#8b5cf6"]]){ k.fillStyle="#fff"; k.fillRect(x-5,y,10,1100-y); k.fillStyle="rgba(0,0,0,.18)"; k.fillRect(x+1,y,4,1100-y); k.save(); k.beginPath(); k.arc(x,y,R,0,TAU); k.fillStyle=c1; k.fill(); k.clip(); k.fillStyle="rgba(255,255,255,.75)"; for(let i=0;i<6;i++){ k.beginPath(); k.moveTo(x,y); const a=i*TAU/6; k.quadraticCurveTo(x+Math.cos(a+.7)*R*.6,y+Math.sin(a+.7)*R*.6,x+Math.cos(a)*R,y+Math.sin(a)*R); k.arc(x,y,R,a,a+TAU/12); k.quadraticCurveTo(x+Math.cos(a+1.2)*R*.6,y+Math.sin(a+1.2)*R*.6,x,y); k.fill(); }
      const g=k.createRadialGradient(x-R*.4,y-R*.45,2,x,y,R); g.addColorStop(0,"rgba(255,255,255,.65)"); g.addColorStop(.4,"rgba(255,255,255,0)"); g.addColorStop(1,"rgba(40,0,60,.5)"); k.fillStyle=g; k.fillRect(x-R,y-R,R*2,R*2); k.restore(); } }
window.SCN={bake,glow,lavaBack,lavaLight,lavaRock,raceBack,raceMarks,raceBoards,car,land,town,clouds,space,moon,arena,skyline,candy};
})();
