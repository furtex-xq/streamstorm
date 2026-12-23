/* Энергошар — 3D-сцена: арена-реактор с катушками, шар-молния, два бойца и болельщики. Только рисование. */
A3.def(/*META*/{"logo":{"f":"logo.webp","x":-443.5,"y":-56.5,"w":888,"h":128},"plasma":{"f":"plasma.webp","x":-150,"y":-150,"w":300,"h":300,"n":16,"cols":4},"bg":{"f":"bg.webp","x":-130,"y":100,"w":1340,"h":1050},"bg_p":{"f":"bg_p.webp","x":-130,"y":100,"w":1340,"h":1050}}/*END*/);
A3.use("tforce_g","tforce_b","tcheer_g","tcheer_b","puff");
A3.scene(()=>{
  const g=ctx, S=Math.sin, col=s=>sides[s]?sides[s].color:COUNTRIES[s?CONFIG.b:CONFIG.a].c;
  A3.common({}); A3.std(); A3.duel(); A3.bg(A3.halves("bg",col(0),col(1),ballX)); A3.rayY=440; let toy=null;
  const man=s=>{ const d=s?-1:1, x=CX-d*CHX, ch=charge[s]>0, c=sides[s].color, k=3.05, f=Math.floor(time*(ch?12:7)+s)%4, push=hit[s]*16;
    A3.shadow(g,x+d*10,FLOOR+20,170,30,.8); if(ch){ A3.glow(g,x+d*20,FLOOR-150,260,c,.7+.2*S(time*14)); A3.glow(g,x+d*20,FLOOR-150,160,"#ffe27a",.5); }
    g.save(); g.translate(x-d*34+d*push,FLOOR+22); g.scale(d,1); A3.spr(g,toy[s],0,0,k,{f}); g.restore(); return [x+d*(118+push),FLOOR+22-62*k+S(time*22)*2]; };
  gameDraw=function(){ g.clearRect(-40,-40,W+80,H+80); toy=toy||[A3.toy("tforce_b",sides[0].code,["#f0c09a","#26305a","#ffffff","#3a2416",sides[0].color,sides[0].color]),A3.toy("tforce_g",sides[1].code,["#dba374","#26305a","#ffffff","#1c1210",sides[1].color,sides[1].color])];
    const bx=ballX(), h=[man(0),man(1)], R=1+.05*S(time*8)+Math.max(hit[0],hit[1])*.10, sd=Math.floor(time*18);
    A3.glow(g,bx,FLOOR+24,260,"#a07bff",.5,60); A3.glow(g,bx,BALLY,330,"#a77bff",.55);
    for(const s of [0,1]){ const w=charge[s]>0?9:5.5, c=sides[s].color; g.save(); g.globalCompositeOperation="lighter"; const gr=g.createLinearGradient(h[s][0],0,bx,0); gr.addColorStop(0,A3.rgba(c,.15)); gr.addColorStop(1,A3.rgba(c,.75)); g.strokeStyle=gr; g.lineCap="round"; g.lineWidth=w*5; g.beginPath(); g.moveTo(h[s][0],h[s][1]); g.quadraticCurveTo((h[s][0]+bx)/2,(h[s][1]+BALLY)/2-26,bx,BALLY); g.stroke(); g.restore(); A3.bolt(g,h[s][0],h[s][1],bx,BALLY,c,w,sd+s*7); if(charge[s]>0) A3.bolt(g,h[s][0],h[s][1],bx,BALLY,"#ffe27a",w*.7,sd*3+s); A3.glow(g,h[s][0],h[s][1],64,c,.9); }
    A3.spr(g,"plasma",bx,BALLY,1.12*R,{f:Math.floor(time*20)%16}); A3.spr(g,"plasma",bx,BALLY,1.12*R,{f:Math.floor(time*20+8)%16,a:.35,r:time*.6,add:1});
    g.save(); g.globalCompositeOperation="lighter"; for(const p of sparks) A3.glow(g,bx+Math.cos(p.a)*p.r*1.3,BALLY+S(p.a)*p.r*1.3,10,"#e0d0ff",p.life*1.8); for(const w of wave){ for(const [q,a] of [[34,.25],[10,.9]]){ g.strokeStyle=A3.rgba(w.c,Math.max(0,w.life)*a); g.lineWidth=q; g.beginPath(); g.arc(w.x,BALLY,w.r,0,6.3); g.stroke(); } } g.restore();
    A3.plate(g,CX-280,FLOOR+42,560,34,{r:17,c:"#c4b5fd",a:.8,lw:2}); g.fillStyle=sides[0].color; A3.rr(g,CX-272,FLOOR+50,Math.max(4,272+ballP*262),18,9); g.fill(); g.fillStyle=sides[1].color; A3.rr(g,CX+ballP*262,FLOOR+50,Math.max(4,272-ballP*262),18,9); g.fill(); A3.spr(g,"plasma",CX+ballP*262,FLOOR+59,.19,{f:Math.floor(time*20)%16});
    if(phase==="play"&&phaseT<=10&&phaseT>0) A3.txt(g,String(Math.ceil(phaseT)),bx,BALLY-190,140,"#ffffff"); };
  gameHud=function(){ drawHeader("","",phase==="play"?`Раунд ${roundN} · ⏱ ${fmt(phaseT)} · дожми шар до соперника`:" "); drawVersus(TOP+134,sides[0].score.toLocaleString("ru-RU")+" В",sides[1].score.toLocaleString("ru-RU")+" В");
    let best=null; for(const f of fans.values()) if(!best||f.pts>best.pts) best=f; A3.plate(g,CX-330,TOP+296,660,54,{r:27,c:"#a78bfa"}); if(best){ A3.ball(g,CX-300,TOP+323,21,best.name,best.avatar,{ring:sides[best.s].color,shadow:0}); fit(`🏆 Больше всех: ${best.name}`,CX-268,TOP+323,26,430,"#fff","left"); txt(`×${Math.round(best.pts)}`,CX+308,TOP+323,30,"#ffd23f","right",900); } else txt("🏆 Первый подарок — и ты на табло!",CX,TOP+323,26,"#d9ccff");
    drawFeed(1240); if(phase==="play") drawBanner(TOP+440); if(phase==="end") drawDuelEnd(koSide>=0?"ШАР ДОЖАТ!":"ПОБЕДИЛА ЭНЕРГИЯ",`${sides[0].score.toLocaleString("ru-RU")} : ${sides[1].score.toLocaleString("ru-RU")} В`); };
});
A3.start();
