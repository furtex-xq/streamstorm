/* Сумо-шары — 3D-сцена: зал с татами и гостями, глиняный ринг с соломенным канатом. Только рисование. */
A3.def(/*META*/{"logo":{"f":"logo.webp","x":-442.5,"y":-53.5,"w":882.5,"h":122.5},"bg":{"f":"bg.webp","x":-130,"y":100,"w":1340,"h":1050},"ring":{"f":"ring.webp","x":-396.3,"y":-397.04,"w":793.33,"h":793.33}}/*END*/);
A3.use("bubble","puff","tcheer_g","tcheer_b");
A3.scene(()=>{
  A3.common({logoK:.78,logoY:146,subY:212}); A3.bg([{n:"bg",z:0}]); A3.rayY=630;
  const g=ctx, S=Math.sin; A3.std();
  drawBall=function(b){ const f=b.fall||0, r=rad(b)*(f?Math.max(0,1-f*1.3):1); if(r<=1) return; if(f&&!b.pf){ b.pf=1; for(let i=0;i<5;i++) A3.puff(b.x,b.y,.6,{vx:(Math.random()-.5)*90,vy:(Math.random()-.5)*70}); } if(!f) b.pf=0;
    g.save(); g.globalAlpha=f?Math.max(0,1-f*1.2):1; if(!f) A3.shadow(g,b.x+r*.22,b.y+r*.34,r*1.25,r*1.1,.6);
    if(b.giant>0) A3.glow(g,b.x,b.y,r*2.1,"#ffb81f",.75); if(b.dash>0) A3.glow(g,b.x,b.y,r*2,"#22d3ee",.8);
    const ring=b.giant>0?"#ffc02a":b.dash>0?"#22d3ee":b.m>=2?"#ff5fb0":b.m>1.3?"#a07bff":"#f4ead8", sq=(b.squash||0)*.1; g.translate(b.x,b.y); g.scale(1+sq,1-sq); A3.ball(g,0,0,r,b.u.name,b.u.avatar,{ring,shadow:0,rot:f?f*5:0}); g.restore();
    if(b.shield>0) A3.bubble(g,b.x,b.y,r+11,r+11,"#b79bff"); if(!f&&balls.length<=26) fit(b.u.name.slice(0,9),b.x,b.y-r-13,18,112,"#fff"); if(!f&&b.m>1.05) txt(`×${b.m.toFixed(1)}`,b.x,b.y+r+13,17,"#ffe27a","center",800); };
  gameDraw=function(){ g.clearRect(-40,-40,W+80,H+80); const s=R/CONFIG.ringStart;
    A3.shadow(g,RX+14,RY+22,430*s,430*s,.8); A3.spr(g,"ring",RX,RY,s);
    if(phase==="fight"&&R<CONFIG.ringStart-4){ g.save(); g.globalCompositeOperation="lighter"; const a=.35+.3*S(time*6); for(const [w,q] of [[16,.25],[5,.9]]){ g.strokeStyle=`rgba(255,70,50,${a*q})`; g.lineWidth=w; g.beginPath(); g.arc(RX,RY,R+16*s,0,6.3); g.stroke(); } g.restore(); }
    g.save(); g.globalCompositeOperation="lighter"; for(const w of waves){ const a=Math.max(0,w.life/.7); for(const [q,l] of [[26,.22],[9,.8]]){ g.strokeStyle=`rgba(255,200,80,${a*l})`; g.lineWidth=q; g.beginPath(); g.arc(w.x,w.y,w.r,0,6.3); g.stroke(); } } g.restore();
    const o=[...balls].sort((a,b)=>(b.fall?1:0)-(a.fall?1:0)||a.y-b.y); for(const b of o) if(b.alive) drawBall(b);
    for(const p of sparks) A3.glow(g,p.x,p.y,11,"#ffcf6a",Math.min(1,p.life*3)); A3.puffs(g);
    if(phase==="lobby"){ A3.plate(g,CX-300,RY-66,600,118,{c:"#ffcf5a",r:28}); A3.txt(g,`Бой через ${Math.ceil(phaseT)}`,CX,RY-24,48,"#ffcf3d"); txt(`На ринге: ${balls.length} · пиши в чат!`,CX,RY+24,28,"#fff"); }
  };
  const hud0=gameHud; gameHud=function(){ if(phase!=="end") return hud0(); A3.champ("🏆 ЁКОДЗУНА РАУНДА",winner&&{name:winner.u.name,avatar:winner.u.avatar},{col:"#ffc23a",none:"Ринг пуст",score:winner&&`💥 вытолкнул ${winner.k} · вес ×${winner.m.toFixed(1)} · побед: ${winner.wins||1}`,back:(q,x,y,t)=>{ A3.spr(q,"ring",x,y,.60,{r:t*.25}); },listT:"💥 Больше всех вытолкнули",list:[...balls].sort((a,b)=>(b.k-a.k)||(mass(b)-mass(a))).slice(0,3).map(b=>({n:b.u.name,av:b.u.avatar,v:`${b.k} 💥`}))}); };
  A3.top4("🏆 ВЫТОЛКНУЛ БОЛЬШЕ ВСЕХ",()=>[...balls].sort((a,b)=>(b.k-a.k)||(mass(b)-mass(a))).slice(0,4).map(b=>({n:b.u.name,av:b.u.avatar,dead:!b.alive,s:`💥 ${b.k}  ×${b.m.toFixed(1)}`})));
});
A3.start();
