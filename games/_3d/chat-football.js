/* Чат-футбол — 3D-сцена: вечерний стадион с полными трибунами, футболисты в цветах стран, вратари, мяч. Только рисование. */
A3.def(/*META*/{"logo":{"f":"logo.webp","x":-441.5,"y":-55.5,"w":881.5,"h":126},"goal":{"f":"goal.webp","x":-161,"y":-141,"w":322,"h":219},"bg":{"f":"bg.webp","x":-130,"y":100,"w":1340,"h":1050},"bg_p":{"f":"bg_p.webp","x":-130,"y":100,"w":1340,"h":1050},"ball":{"f":"ball.webp","x":-31.38,"y":-30.99,"w":62.37,"h":62.37,"n":16,"cols":8}}/*END*/);
A3.use("trun_up","trun_dn","tkeep_up","tkeep_dn","tcheer_g","tcheer_b","puff");
A3.scene(()=>{
  const g=ctx, S=Math.sin, col=s=>sides[s]?sides[s].color:COUNTRIES[s?CONFIG.b:CONFIG.a].c, G=1082, L=1130, EY=-520, DI=1800, X0=505;
  /* точка на поле: q от 0 (ближние ворота) до 1 (дальние), x — вбок в единицах поля */
  const P=(q,x)=>{ const k=DI/(DI+L*q); return [X0+x*k,EY+(G-EY)*k,k]; };
  A3.common({}); A3.std(); A3.duel(); A3.bg(A3.halves("bg",col(0),col(1),()=>X0,90)); A3.rayY=440; let T=null, roll=0, lb=0, pose=[0,0], bp={x:0,q:.5};
  const kit=s=>["#f0c09a","#26305a","#ffffff",s?"#3a2416":"#1c1210",sides[s].color,sides[s].color,"#ffe03d"];
  const form=[[0,0],[-150,-.10],[175,-.15],[20,-.24]];
  const spot=(q,x,c)=>{ const p=P(q,x); A3.glow(g,p[0],p[1],64*p[2],c,.55,26*p[2]); };
  const run=(s,i,q,x,mv)=>{ q=Math.max(.02,Math.min(.98,q)); const p=P(q,x), k=p[2]*(i?1.05:1.18), n=T["r"+(s?"dn":"up")+s], f=Math.floor(time*(8+mv*7)+i*1.7+s)%6; A3.shadow(g,p[0]+8*k,p[1]+2,40*k,13*k,.75); if(!i) A3.glow(g,p[0],p[1],60*k,sides[s].color,.6,24*k); A3.spr(g,n,p[0],p[1],k,{f}); return [p[0],p[1]-128*k,k]; };
  A3.under((g2)=>{});
  gameDraw=function(){ g.clearRect(-40,-40,W+80,H+80); if(!T){ const a=kit(0), b=kit(1); T={rup0:A3.toy("trun_up",sides[0].code,a),rdn1:A3.toy("trun_dn",sides[1].code,b),k0:A3.toy("tkeep_up","",["#f0c09a","#2b2f45","#ffffff","#1c1210","#ffe03d","#ffe03d","#ffffff"]),k1:A3.toy("tkeep_dn","",["#dba374","#2b2f45","#ffffff","#3a2416","#7dff5a","#7dff5a","#ffffff"])}; }
    const q=(ball+1)/2, x=S(ball*6)*150, mv=Math.min(1,Math.abs(vel)*3); roll+=(ball-lb)*52; lb=ball; const draw=[];
    for(let i=0;i<3;i++){ const ph=(time*1.4+i/3)%1; for(const s of [0,1]){ const c=sides[s].color, a=S(ph*Math.PI), qq=s?.90-ph*.16:.10+ph*.16, w=P(qq,-HWX+40), z=P(qq+(s?-.03:.03),-HWX+75), y=P(qq,-HWX+110); g.save(); g.globalAlpha=a; g.lineCap="round"; g.lineJoin="round"; g.strokeStyle=c; g.lineWidth=11*w[2]; g.shadowColor=c; g.beginPath(); g.moveTo(w[0],w[1]); g.lineTo(z[0],z[1]); g.lineTo(y[0],y[1]); g.stroke(); g.restore(); } }
    const kx=s=>Math.max(-92,Math.min(92,x*.5+S(time*2+s)*36)), near=[q<.32,q>.68];
    { const p=P(.985,kx(1)), k=p[2]*1.16; draw.push([.985,()=>{ A3.shadow(g,p[0]+6,p[1]+2,44*k,13*k,.7); A3.spr(g,T.k1,p[0],p[1],k,{f:Math.floor(time*(near[1]?9:4))%4}); }]); }
    { const p=P(.02,kx(0)), k=p[2]*1.16; draw.push([.02,()=>{ A3.shadow(g,p[0]+6,p[1]+2,44*k,13*k,.7); A3.spr(g,T.k0,p[0],p[1],k,{f:Math.floor(time*(near[0]?9:4))%4}); }]); }
    const names=[]; form.forEach((o,i)=>{ const sw=S(time*1.3+i*2)*26; const qa=q-.035+o[1]*(i?1:0)+(i?S(time*.9+i)*.02:0), qb=q+.035-o[1]*(i?1:0)+(i?S(time*.8+i*2)*.02:0); draw.push([Math.max(.03,qa),()=>{ const t=run(0,i,qa,(i?x*.55+o[0]+sw:x+34),mv); if(!i) names.push([lastKick[0],t,sides[0].color]); }]); draw.push([Math.min(.97,qb),()=>{ const t=run(1,i,qb,(i?x*.55-o[0]-sw:x-34),mv); if(!i) names.push([lastKick[1],t,sides[1].color]); }]); });
    const b=P(Math.max(.012,Math.min(1.02,q)),x), hop=kickoff>0?0:Math.abs(S(time*9))*mv*26, br=.86*b[2]; if(mv>.15&&Math.random()<.4) A3.puff(b[0],b[1]-4,.22*b[2],{vy:-14,a:.5});
    draw.push([q-.004,()=>{ A3.shadow(g,b[0]+6,b[1]+2,34*br,13*br,.8); if(spin>0) A3.glow(g,b[0],b[1]-28*br,90*br,"#ffe27a",spin); A3.spr(g,"ball",b[0],b[1]-27*br-hop,br,{f:((Math.floor(roll)%16)+16)%16}); }]);
    draw.sort((a,b)=>b[0]-a[0]).forEach(d=>d[1]()); A3.puffs(g); { const p=P(0,0); A3.spr(g,"goal",p[0],p[1],1); }
    for(const [n,t,c] of names) if(n) A3.tag(g,String(n).slice(0,12),t[0],t[1]-6,24,A3.mix(c,"#ffffff",.55),170);
    for(const [s,qq,xx,d] of [[1,1,215,1],[0,0,250,1]]){ const p=P(qq,xx), k=p[2]; A3.shadow(g,p[0],p[1],26*k,8*k,.6); A3.pole(g,sides[s].code,p[0],p[1],118*k,92*k,time,d); }
    if(kickoff>0&&phase==="play"){ const p=P(.5,0); A3.txt(g,String(Math.ceil(kickoff)),p[0],p[1]-150,120,"#ffffff"); } };
  const HWX=440;
  gameHud=function(){ drawHeader("","",phase==="play"?`⏱ ${fmt(phaseT)}${kickoff>0?" · ⏸ разводка":""}`:" "); drawVersus(TOP+134,String(sides[0].score),String(sides[1].score)); drawFeed(1270); if(phase==="play") drawBanner(790); if(phase==="end") drawDuelEnd("ПОБЕДА В МАТЧЕ",`счёт ${sides[0].score} : ${sides[1].score}`); };
});
A3.start();
