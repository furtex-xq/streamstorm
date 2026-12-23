/* Обжорики — 3D-сцена: блюдо из светящихся сот в море конфет, желейные обжорики с глазами. Только рисование. */
A3.def(/*META*/{"logo":{"f":"logo.webp","x":-443.5,"y":-59.5,"w":884,"h":134.5},"bg":{"f":"bg.webp","x":-130,"y":100,"w":1340,"h":1050},"jelly":{"f":"jelly.webp","x":-67,"y":-67,"w":134.01,"h":133.1,"n":8,"cols":4},"jelly_p":{"f":"jelly_p.webp","x":-67,"y":-67,"w":134.01,"h":133.1,"n":8,"cols":4},"eyes":{"f":"eyes.webp","x":-40.42,"y":-33.75,"w":81.25,"h":57.08},"eyes_p":{"f":"eyes_p.webp","x":-40.42,"y":-33.75,"w":81.25,"h":57.08},"candy":{"f":"candy.webp","x":-14.67,"y":-15.67,"w":29.67,"h":28.33,"n":3,"cols":3},"candy_p":{"f":"candy_p.webp","x":-14.67,"y":-15.67,"w":29.67,"h":28.33,"n":3,"cols":3}}/*END*/);
A3.use("bubble","puff","tcheer_g","tcheer_b");
A3.scene(()=>{
  A3.common({logoK:.86,logoY:144,subY:212}); A3.bg([{n:"bg",z:0}]); A3.rayY=620;
  const g=ctx, S=Math.sin; A3.std(); const CC=["#ff5fae","#25c8ff","#ffc21f","#9a6bff","#2fd98a","#ff5a6a","#4f8dff"], cs=CC.map(c=>A3.tint("candy",c));
  const hue=b=>b.hx||(b.hx=A3.mix(`hsl(${b.h},85%,56%)`,"#000000",0));
  gameDraw=function(){ g.clearRect(-40,-40,W+80,H+80);
    for(const f of food){ const s=1+.10*S(time*4+f.p), i=f.c%7; A3.glow(g,f.x,f.y,19,CC[i],.42); A3.spr(g,cs[i],f.x,f.y,.62*s,{f:Math.floor(f.p*10)%3,r:time*.8+f.p}); }
    g.save(); g.globalCompositeOperation="lighter"; for(const r of rings){ const a=Math.max(0,r.life*2); for(const [w,q] of [[20,.25],[6,.9]]){ g.strokeStyle=`rgba(255,220,255,${a*q})`; g.lineWidth=w; g.beginPath(); g.arc(r.x,r.y,r.r,0,6.3); g.stroke(); } } g.restore();
    const L=[...pl.values()].filter(b=>b.alive).sort((a,b)=>a.m-b.m);
    for(const b of L){ const r=rad(b), col=hue(b), v=Math.hypot(b.vx||0,b.vy||0)||1, dx=(b.vx||0)/v, dy=(b.vy||0)/v, k=r/50, wob=S(time*5+b.h)*.03;
      if(b.magnet>0){ g.save(); g.globalCompositeOperation="lighter"; for(let i=0;i<3;i++){ const q=((time*.9+i/3)%1), R=260*(1-q)+r*q; g.strokeStyle=`rgba(255,200,70,${.5*q})`; g.lineWidth=5; g.beginPath(); g.arc(b.x,b.y,R,0,6.3); g.stroke(); } g.restore(); }
      A3.shadow(g,b.x+r*.24,b.y+r*.36,r*1.5,r*1.35,.62); if(r>30||b.magnet>0) A3.glow(g,b.x,b.y,r*1.8,b.magnet>0?"#ffc21f":col,.42);
      const far=["ey",Math.round(b.h/12)], ec=A3.tint("eyes",`hsl(${Math.round(b.h/12)*12},85%,56%)`), jc=A3.tint("jelly",`hsl(${Math.round(b.h/12)*12},85%,56%)`);
      A3.ball(g,b.x,b.y,r*.80,b.u.name,b.u.avatar,{color:col,shadow:0}); g.save(); g.translate(b.x,b.y); g.scale(1+wob,1-wob); A3.spr(g,jc,0,0,k*.86,{f:Math.floor(time*9+b.h)%8}); g.restore();
      if(r>=15){ const ex=k*.72, ey=b.y-r*.88; A3.spr(g,ec,b.x,ey,ex); for(const s of[-1,1]){ const px=b.x+s*22*ex+dx*6*ex, py=ey-15*ex+dy*6*ex; g.fillStyle="#120824"; g.beginPath(); g.arc(px,py,8.6*ex,0,6.3); g.fill(); g.fillStyle="#fff"; g.beginPath(); g.arc(px-2.6*ex,py-3*ex,2.7*ex,0,6.3); g.fill(); if(S(time*1.3+b.h)>.985){ g.fillStyle=col; g.beginPath(); g.arc(b.x+s*22*ex,ey-15*ex,17.5*ex,0,6.3); g.fill(); } } }
      if(b.shield>0) A3.bubble(g,b.x,b.y,r+12,r+12,"#c79bff"); if(r>=26||L.length<=18) fit(b.u.name.slice(0,10),b.x,b.y-r*(r>=15?1.5:1)-15,Math.max(19,Math.min(27,13+r*.25)),Math.max(90,r*2.6),"#fff"); if(r>=34) txt(String(Math.round(b.m)),b.x,b.y+r*.60,Math.min(32,r*.44),"#fff"); }
    A3.puffs(g); };
  const hud0=gameHud; gameHud=function(){ if(phase!=="end") return hud0(); const L=[...pl.values()].sort((a,b)=>b.m-a.m).slice(0,3); A3.champ("🏆 ГЛАВНЫЙ ОБЖОРИК",winner&&{name:winner.u.name,avatar:winner.u.avatar},{r:120,col:"#ff8ad8",none:"Поле пустое",score:winner&&`размер ${Math.round(winner.m)} · съел ${winner.ate} · побед: ${winner.wins||1}`,back:(q,x,y,t)=>{ for(let i=0;i<14;i++){ const a=i/14*6.283+t*.6, R=230+16*S(t*3+i); A3.glow(q,x+Math.cos(a)*R,y+Math.sin(a)*R*.86,40,CC[i%7],.6); A3.spr(q,cs[i%7],x+Math.cos(a)*R,y+Math.sin(a)*R*.86,1.5,{f:i%3,r:t+i}); } },front:(q,x,y,t)=>{ const h=Math.round(winner.h/12)*12; A3.spr(q,A3.tint("jelly",`hsl(${h},85%,56%)`),x,y,2.62,{f:Math.floor(t*9)%8}); },listT:"🍽 Самые большие",list:(top3&&top3.length?top3:L).map(b=>({n:b.u.name,av:b.u.avatar,v:`${Math.round(b.m)} ⚪`}))}); };
  A3.top4("🏆 САМЫЕ БОЛЬШИЕ",()=>[...pl.values()].sort((a,b)=>b.m-a.m).slice(0,4).map(b=>({n:b.u.name,av:b.u.avatar,dead:!b.alive,s:`⚪ ${Math.round(b.m)}  🍽 ${b.ate}`})));
});
A3.start();
