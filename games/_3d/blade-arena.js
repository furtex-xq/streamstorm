/* Арена лезвий — 3D-сцена: каменная арена с шипами и жаровнями или орбитальная платформа, стальные пилы, шары-бойцы. Только рисование. */
A3.def(/*META*/{"logo":{"f":"logo.webp","x":-443.5,"y":-65,"w":883,"h":126.5},"bg":{"f":"bg.webp","x":-130,"y":100,"w":1340,"h":1050},"bg2":{"f":"bg2.webp","x":-130,"y":100,"w":1340,"h":1050},"saw":{"f":"saw.webp","x":-58.92,"y":-59.3,"w":117.84,"h":118.61},"bits":{"f":"bits.webp","x":-29.5,"y":-29.5,"w":58,"h":61}}/*END*/);
A3.use("fire","bubble","puff","tcheer_g","tcheer_b");
A3.scene(()=>{
  A3.common({logoK:.76,logoY:152,subY:214}); const sp=()=>theme==="space"; A3.bg([{n:"bg",z:0,on:()=>!sp()},{n:"bg2",z:0,on:sp}]); A3.rayY=640;
  const g=ctx, S=Math.sin, X0=A0.x, X1=A0.x1, Y0=A0.y, Y1=A0.y1, dead=new Map();
  drawBall=function(b){ const r=rad(b), s=r/34, col=LVLC[b.lvl]||LVLC[1];
    A3.shadow(g,b.x+7*s,b.y+10*s,(r+18*s),(r+18*s),.62);
    if(b.lvl>1) A3.glow(g,b.x,b.y,(r+12*s)*1.75,col,.34+.05*b.lvl);
    g.save(); g.translate(b.x,b.y); g.rotate(b.rot); g.globalAlpha=.35; g.rotate(-.22); A3.spr(g,"saw",0,0,(r+13*s)/58); g.globalAlpha=1; g.rotate(.22); A3.spr(g,"saw",0,0,(r+13*s)/58); g.restore();
    if(b.lvl>1){ g.save(); g.globalCompositeOperation="lighter"; g.strokeStyle=col; g.lineWidth=5*s; g.beginPath(); g.arc(b.x,b.y,r+1,0,6.3); g.stroke(); g.lineWidth=2*s; g.strokeStyle="rgba(255,255,255,.8)"; g.stroke(); g.restore(); }
    A3.ball(g,b.x,b.y,r*.80,b.name,b.avatar,{ring:b.hurt>0?"#ff3b4a":b.heal>0?"#7dffa0":b.lvl>1?col:"#dfe6f2",shadow:0});
    if(b.titan>0) A3.glow(g,b.x,b.y,r*2.1,"#ffb84a",.35+.15*S(time*9)); if(b.shield>0) A3.bubble(g,b.x,b.y,r+22,r+22,"#ffd23b"); if(b.hurt>0) A3.glow(g,b.x,b.y,r*1.3,"#ff2a3a",b.hurt*.8);
    const h=Math.max(0,Math.min(1,b.hp/100)), w=64*s, x=b.x-w/2, y=b.y+r+15; g.fillStyle="rgba(8,4,18,.75)"; A3.rr(g,x-3,y-3,w+6,15,7); g.fill(); const q=g.createLinearGradient(0,y,0,y+9), c=b.hp>100?"#38bdf8":h>.5?"#34d36a":h>.25?"#ffb02e":"#ff3b4a"; q.addColorStop(0,A3.mix(c,"#ffffff",.55)); q.addColorStop(1,c); g.fillStyle=q; A3.rr(g,x,y,Math.max(8,w*h),9,4.5); g.fill();
    txt(String(Math.ceil(b.hp)),b.x,y+25,22,b.hp>150?"#8dffb0":b.hp>50?"#fff":"#ffb0a8","center",900); if(balls.length<=24) fit(b.name.slice(0,10),b.x,b.y-r-19,19,124,"#fff"); };
  gameDraw=function(){ g.clearRect(-40,-40,W+80,H+80);
    if(!sp()) for(const [x,y] of [[X0-24,Y0-24],[X1+24,Y0-24],[X0-24,Y1+24],[X1+24,Y1+24]]){ A3.glow(g,x,y,120+8*S(time*13+x),"#ff8a2a",.55); A3.fire(g,x,y+14,.50,time+x*.01); }
    /* четыре большие пилы в стенах */
    g.save(); g.beginPath(); g.rect(X0+2,Y0+2,X1-X0-4,Y1-Y0-4); g.clip(); for(const [x,y,d] of [[X0-10,(Y0+Y1)/2,1],[X1+10,(Y0+Y1)/2,-1],[(X0+X1)/2-260,Y0-14,1],[(X0+X1)/2+260,Y1+14,-1]]){ A3.shadow(g,x+6,y+10,74,74,.7); A3.spr(g,"saw",x,y,1.18,{r:time*7*d}); } g.restore();
    for(const b of balls) if(b.hp<=0){ if(!dead.has(b.id)){ dead.set(b.id,1); for(let i=0;i<5;i++) A3.puff(b.x+(Math.random()-.5)*30,b.y+(Math.random()-.5)*30,.5+Math.random()*.4,{vx:(Math.random()-.5)*60,vy:-30}); } A3.shadow(g,b.x,b.y,30,30,.55); A3.spr(g,"bits",b.x,b.y,1,{a:.85}); } else dead.delete(b.id);
    for(const b of [...balls].sort((a,b)=>a.y-b.y)) if(b.hp>0) drawBall(b);
    g.save(); g.globalCompositeOperation="lighter"; g.lineCap="round"; for(const s of tSpark){ const a=Math.min(1,s.life*3), v=.035, vx=(s.vx||(s.x*7%90-45))*v, vy=(s.vy||(s.y*5%90-45))*v; g.globalAlpha=a; g.strokeStyle="#ffb84a"; g.lineWidth=4; g.beginPath(); g.moveTo(s.x-vx*2.2,s.y-vy*2.2); g.lineTo(s.x,s.y); g.stroke(); g.strokeStyle="#fff6d8"; g.lineWidth=1.8; g.stroke(); } g.restore(); A3.puffs(g);
    if(phase==="lobby"){ A3.plate(g,CX-300,Y0+26,600,116,{c:"#ffcf5a",r:28}); A3.txt(g,`Бой через ${Math.ceil(phaseT)}`,CX,Y0+66,48,"#ffcf3d"); txt("Пиши в чат — и ты на арене!",CX,Y0+114,28,"#fff"); }
  };
  /* таблица лидеров на стекле */
  const oldHud=gameHud; gameHud=function(){ if(phase==="end"){ let W_={}; try{ W_=JSON.parse(localStorage.getItem("blade_wins")||"{}"); }catch(e){} return A3.champ("🏆 ПОСЛЕДНИЙ ВЫЖИВШИЙ",winner,{col:"#ffb84a",none:"Арена пуста",score:winner&&`💀 ${winner.k} выбито · 🪚 ур. ${winner.lvl} · побед: ${W_[winner.name]||1}`,back:(q,x,y,t)=>{ A3.spr(q,"saw",x,y,3.7,{r:t*2.2}); for(let i=0;i<3;i++){ const a=t*3+i*2.1; A3.glow(q,x+Math.cos(a)*212,y+Math.sin(a)*212,44,"#ffcf6a",.9); } },listT:"💀 Больше всех выбили",list:[...balls].sort((a,b)=>(b.k-a.k)||(b.hp-a.hp)).slice(0,3).map(b=>({n:b.name,av:b.avatar,v:`${b.k} 💀`}))}); } const alive=balls.filter(b=>b.hp>0);
    drawHeader("","",phase==="fight"?`⚔️ ${fmt(phaseT)} · в бою ${alive.length} · выбыло ${balls.length-alive.length}`:phase==="lobby"?`Сбор: ${balls.length} бойцов`:" ");
    const top=[...balls].sort((a,b)=>(b.k-a.k)||(b.hp-a.hp)).slice(0,4), bw=(PW-80)/4, y=TOP+121; A3.plate(g,40,y,PW-40,88,{c:sp()?"#4fd0ff":"#ffb84a",r:24,a:.78}); top.forEach((b,i)=>{ const x=52+i*bw; A3.ball(g,x+30,y+44,27,b.name,b.avatar,{ring:["#ffcf3d","#dfe6f2","#e08a4a","#8a94b8"][i],shadow:.4}); fit(b.name.slice(0,9),x+66,y+30,22,bw-74,b.hp>0?"#fff":"#8a94a8","left"); txt(`💀 ${b.k}  🪚 ${b.lvl}`,x+66,y+60,20,"#ffd84d","left",800); });
    kills.forEach((k,i)=>{ g.globalAlpha=Math.min(1,k.t); fit(`💥 ${k.v} выбыт · пила ${k.a}`,CX,Y0+28+i*34,25,PW-140,"#ffc0b8"); }); g.globalAlpha=1; drawFeed(1240); if(phase!=="end") drawBanner(Y0+200); };
});
A3.start();
