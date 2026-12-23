/* Плинко звёзд — 3D-сцена: игровой автомат с лампами, хромированные гвоздики, глянцевые лунки. Только рисование. */
A3.def(/*META*/{"logo":{"f":"logo.webp","x":-438.5,"y":-65.5,"w":879.5,"h":137.5},"bg":{"f":"bg.webp","x":-130,"y":100,"w":1340,"h":1050},"peg":{"f":"peg.webp","x":-9.55,"y":-9.55,"w":19.11,"h":19.11},"post":{"f":"post.webp","x":-10.39,"y":-17.29,"w":20.77,"h":149.03},"cup":{"f":"cup.webp","x":-53,"y":-69.5,"w":106,"h":139},"cup_p":{"f":"cup_p.webp","x":-53,"y":-69.5,"w":106,"h":139}}/*END*/);
A3.use("puff","tcheer_g","tcheer_b");
A3.scene(()=>{
  A3.common({logoK:.80,logoY:145,subY:212}); A3.bg([{n:"bg",z:0}]); A3.rayY=620;
  const g=ctx, S=Math.sin; A3.std(); const mc=m=>m>=5?"#ffb81f":m>=3?"#ff6a3a":m>=2?"#1fc4ff":"#8a4bff";
  gameDraw=function(){ g.clearRect(-40,-40,W+80,H+80); const bw=BW(), n=NB();
    /* бегущие огни по раме */
    for(let i=0;i<4;i++){ const L=2*(906+696), q=((time*.16+i/4)%1)*L; let x,y; if(q<906){ x=58+q; y=368; } else if(q<1602){ x=988; y=392+q-906; } else if(q<2508){ x=964-(q-1602); y=1112; } else { x=34; y=1088-(q-2508); } A3.glow(g,x,y,60,"#ffe28a",.85); }
    for(let i=0;i<n;i++){ const m=CONFIG.mults[i], x=FX0+bw*(i+.5), y=(BIN_Y+FY1)/2+2, c=mc(m); A3.spr(g,A3.tint("cup",c),x,y,1,{sx:(bw-8)/104,sy:(FY1-BIN_Y-6)/136}); const f=binFx.find(q=>q.i===i); if(f){ A3.glow(g,x,y,bw*1.25,f.gold?"#ffd23b":"#ff9af0",Math.max(0,f.t)); } A3.txt(g,"×"+m,x,y+18+(f?-S(f.t*8)*8:0),m>=5?46:40,m>=5?"#ffe27a":"#ffffff"); }
    for(let i=0;i<n;i++) txt(String(i+1),FX0+bw*(i+.5),FY0+17,22,"rgba(235,225,255,.8)","center",800,false);
    for(const p of pegs) if(!p.post){ A3.shadow(g,p.x+5,p.y+8,13,13,.55); if(p.lit>0) A3.glow(g,p.x,p.y,34,"#7fe8ff",p.lit); A3.spr(g,"peg",p.x,p.y,1); if(p.lit>0) A3.glow(g,p.x,p.y,14,"#ffffff",p.lit*.8); }
    for(const p of pegs) if(p.post) A3.spr(g,"post",p.x,p.y,1);
    for(const b of balls){ const a=b.done?Math.max(0,1-Math.max(0,b.t-.6)*2):1; g.save(); g.globalAlpha=a; if(b.gold&&b.trail.length>2) for(let i=0;i<b.trail.length;i+=2) A3.glow(g,b.trail[i],b.trail[i+1],BR*(.6+1.2*i/b.trail.length),"#ffb81f",i/b.trail.length*.7); if(b.gold) A3.glow(g,b.x,b.y,BR*2.4,"#ffc21f",.85); A3.ball(g,b.x,b.y,BR,b.u.name,b.u.avatar,{ring:b.gold?"#ffc21f":"#eaf0ff",shadow:.55,sy:.45}); g.restore(); }
    if(tremor>0){ g.save(); g.globalCompositeOperation="lighter"; g.strokeStyle=`rgba(255,200,60,${.35+.3*S(time*30)})`; g.lineWidth=14; A3.rr(g,FX0-22,FY0-22,FX1-FX0+44,FY1-FY0+44,40); g.stroke(); g.restore(); }
    A3.puffs(g); };
  const hud0=gameHud; gameHud=function(){ if(phase!=="end") return hud0(); A3.champ("🏆 ЧЕМПИОН ПЛИНКО",winner,{col:"#ff7ae0",none:"Никто не бросил шарик",score:winner&&`${winner.pts} очков · побед за эфир: ${winner.wins||1}`,back:(q,x,y,t)=>{ for(let i=0;i<20;i++){ const a=i/20*6.283, on=(Math.floor(t*8)+i)%4; A3.glow(q,x+Math.cos(a)*196,y+Math.sin(a)*196,on?26:58,on?"#ffb84a":"#fff0b0",on?.55:1); A3.spr(q,"peg",x+Math.cos(a)*196,y+Math.sin(a)*196,1.5); } },listT:"⭐ Больше всех очков",list:top3.map(c=>({n:c.name,av:c.avatar,v:`${c.pts} ⭐`}))}); };
});
A3.start();
