/* Девушки vs Парни — 3D-сцена: спортзал с трибунами, кирпичная стена, два силача и их помощники. Только рисование. */
A3.def(/*META*/{"logo":{"f":"logo.webp","x":-440.5,"y":-37.5,"w":879,"h":96.5},"wall":{"f":"wall.webp","x":-55.5,"y":-461,"w":111,"h":467.5},"bg":{"f":"bg.webp","x":-130,"y":100,"w":1340,"h":1050},"bg_p":{"f":"bg_p.webp","x":-130,"y":100,"w":1340,"h":1050}}/*END*/);
A3.use("tpush_g","tpush_b","tpush_n","tcheer_g","tcheer_b","puff");
A3.scene(()=>{
  const g=ctx, C=["#ff4f9a","#2f7dff"], wx=()=>wallX()+(jolt>0?Math.sin(time*80)*jolt*14:0);
  A3.common({}); A3.std(); A3.duel(); A3.bg(A3.halves("bg",C[0],C[1],wx)); A3.rayY=440;
  let S1=null; const hero=(g,s)=>{ const d=s?-1:1, x=wx()-d*47, rg=rage[s]>0, st=strain[s], f=Math.floor(time*(rg?13:6+st*5))%4, k=3.35, sh=Math.sin(time*(rg?46:26))*(1+st*2.6);
    A3.shadow(g,x-d*170,FLOOR+8,190,26,.75); if(rg) A3.glow(g,x-d*150,FLOOR-170,250,C[s],.55+.2*Math.sin(time*12)); g.save(); g.translate(x-d*REACH*k+sh,FLOOR+6); g.scale(d,1); A3.spr(g,S1[s],0,0,k,{f}); g.restore();
    if(rg||st>.4) for(let i=0;i<3;i++){ const q=(time*2.2+i/3)%1; A3.glow(g,x-d*(210+i*30),FLOOR-330-q*60,9,"#bfe9ff",1-q); } };
  A3.under(g=>{ if(!S1) S1=[A3.toy("tpush_g",sides[0].code,["#f6c7a1","#4c2a6e","#ffffff","#5a2a1a","#ffd23b","#ff4f9a"]),A3.toy("tpush_b",sides[1].code,["#e0ac7e","#26324e","#ffffff","#3a2416","#ffffff","#2f7dff"])];
    const w=wx(); g.save(); g.globalCompositeOperation="lighter"; const gl=g.createLinearGradient(w-70,0,w+70,0); gl.addColorStop(0,"rgba(255,255,255,0)"); gl.addColorStop(.5,"rgba(255,255,255,.30)"); gl.addColorStop(1,"rgba(255,255,255,0)"); g.fillStyle=gl; g.fillRect(w-70,440,140,FLOOR-440); g.restore();
    for(const p of dustP) if(!p.pf){ p.pf=1; A3.puff(p.x,p.y-6,.34+p.r*.022,{vx:p.vx,vy:-26,a:.7}); } A3.puffs(g);
    lab.length=0; for(let s=0;s<2;s++){ const d=s?-1:1; recent[s].forEach((h,i)=>{ const x=w-d*(400+i*118), y=FLOOR+4; if(x<-170||x>1250) return; const z=A3.toy("tpush_n","",[A3.skins[A3.hash(h.id)%6],"#33405e","#ffffff","#000000",C[s],C[s]]), f=Math.floor(time*7+i*1.3)%4, m=A3.S.tpush_n.hd[f], k=1.3; A3.shadow(g,x+d*10,y+3,62,12,.7); g.save(); g.translate(x,y); g.scale(d,1); A3.spr(g,z,0,0,k,{f}); g.restore(); A3.ball(g,x+d*m[0]*k,y+m[1]*k,28,h.name,h.avatar,{ring:C[s],shadow:0}); A3.tag(g,h.name.slice(0,10),x+d*m[0]*k,y+m[1]*k-44,20); }); }
    A3.shadow(g,w,FLOOR+8,96,20,.8); A3.spr(g,"wall",w,FLOOR+6,1); hero(g,0); hero(g,1); if(jolt>0) A3.glow(g,w,FLOOR-230,300*jolt+120,"#ffe9b0",jolt*1.4); });
  const lab=[], REACH=53;
  gameDraw=function(){ g.clearRect(-40,-40,W+80,H0+80); if(phase==="play"&&phaseT<=10&&phaseT>0) A3.txt(g,String(Math.ceil(phaseT)),wx(),ARENA0+110,150,"#ffffff"); };
  const H0=1920;
  topPanel=function(s,x,y,w){ const c=C[s]; A3.plate(g,x,y,w,300,{c,r:26,a:.80}); A3.txt(g,"ТОП ТОЛКАЮЩИХ",x+w/2,y+30,26,A3.mix(c,"#ffffff",.35)); const top=[...fans.values()].filter(f=>f.s===s).sort((a,b)=>b.pts-a.pts).slice(0,5);
    if(!top.length) fit(s===0?"Пиши «девушки»":"Пиши «парни»",x+w/2,y+160,26,w-30,"#e6e9ff");
    top.forEach((f,i)=>{ const yy=y+78+i*47; A3.ball(g,x+36,yy,20,f.name,f.avatar,{ring:["#ffcf3d","#dfe6f2","#e08a4a"][i]||c,shadow:.35}); fit(f.name.slice(0,14),x+68,yy,25,w-170,"#fff","left"); txt(Math.round(f.pts).toLocaleString("ru-RU"),x+w-18,yy,25,A3.mix(c,"#ffffff",.6),"right",900); }); };
  gameHud=function(){ const A=sides[0].score,B=sides[1].score; A3.common.head(); A3.txt(g,A.toLocaleString("ru-RU"),CX-250,TOP+104,68,"#ff9fc8","center",900,280); A3.txt(g,B.toLocaleString("ru-RU"),CX+250,TOP+104,68,"#9fd0ff","center",900,280); if(phase==="play") A3.pill(g,`⏱ ${fmt(phaseT)}`,CX,TOP+104,34,"#ffcf3d");
    topPanel(0,40,TOP+146,(PW-60)/2-6); topPanel(1,40+(PW-60)/2+6,TOP+146,(PW-60)/2-6); drawFeed(1240); if(phase==="play") drawBanner(ARENA0+60); if(phase==="end") drawDuelEnd(koSide>=0?"СТЕНА ДОЖАТА!":"ПОБЕДИЛИ",`${A.toLocaleString("ru-RU")} : ${B.toLocaleString("ru-RU")} силы`); };
});
A3.start();
