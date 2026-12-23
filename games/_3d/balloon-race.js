/* Шары стран — 3D-сцена: долина с деревней, шары с флагами на ткани купола, гроза, стратосфера. Только рисование. */
A3.def(/*META*/{"logo":{"f":"logo.webp","x":-439.5,"y":-52,"w":879.5,"h":119.5},"ball":{"f":"ball.webp","x":-77.76,"y":-289.61,"w":155.9,"h":291.78},"ball_p":{"f":"ball_p.webp","x":-77.76,"y":-289.61,"w":155.9,"h":291.78},"ball_u":{"f":"ball_u.webp","x":-77.76,"y":-289.61,"w":155.9,"h":291.78},"bg":{"f":"bg.webp","x":-130,"y":100,"w":1340,"h":1050}}/*END*/);
A3.use("cloud1","cloud2","cloud3","storm","fire","bubble","bird","tcheer_g","tcheer_b");
A3.scene(()=>{
  A3.common({}); A3.bg([{n:"bg",z:.35}]); A3.rayY=670;
  const g=ctx, S=Math.sin;
  /* рисунок ткани купола: дольки цвета страны и белые, посередине флаг */
  const skin=b=>A3.wrap("ball",b.code+b.color,(k,w,h)=>{ const n=8, s=w/n; for(let i=0;i<n;i++){ k.fillStyle=i%2?"#fffaf0":b.color; k.fillRect(i*s-.5,0,s+1,h); } k.fillStyle=b.color; k.fillRect(0,0,w,h*.10); k.fillRect(0,h*.80,w,h*.2); k.fillStyle="#ffd23b"; k.fillRect(0,h*.10,w,h*.022); k.fillRect(0,h*.79,w,h*.022);
    const fw=w*.36, fh=fw*.625, x=(w-fw)/2, y=h*.375-fh/2; k.fillStyle="rgba(20,8,40,.28)"; A3.rr(k,x-7,y-3,fw+14,fh+16,12); k.fill(); k.fillStyle="#ffffff"; A3.rr(k,x-7,y-7,fw+14,fh+14,12); k.fill(); k.drawImage(A3.flagFlat(b.code),x,y,fw,fh); },400,330);
  drawBalloon=function(b){
    const n=balls.length, x=colX(b.i)+S(time*.9+b.i)*8, y=altY(b.va)+S(time*1.3+b.i*2)*2.5, w=Math.min(152,(PW-60)/n-10), k=w/152*(1+b.pulse*.05), up=(GROUND-y)/480;
    A3.shadow(g,x+18*k+up*70,1006,(58-up*18)*k,11*k,Math.max(0,.55-up*.5));
    if(b.burn>0) A3.glow(g,x,y-150*k,150*k,"#ff9a3a",.30+.08*S(time*30+b.i));
    g.save(); g.translate(x,y); g.rotate(S(time*.8+b.i*1.7)*.022); A3.fire(g,0,-62*k,k*(b.burn>0?.42+.05*S(time*22):.17),time+b.i*.13,0,.95); A3.spr(g,skin(b),0,-3,k); if(b.burn>0){ g.globalCompositeOperation="lighter"; A3.fire(g,0,-60*k,k*.46,time+.3,0,.5); g.globalCompositeOperation="source-over"; } g.restore();
    if(b.shield>0) A3.bubble(g,x,y-150*k,100*k,165*k,"#7fe0ff",Math.min(1,b.shield*2));
    const cw=(PW-60)/n-8; A3.plate(g,x-cw/2,y+4,cw,66,{c:b.color,r:18,a:.84}); fit(b.name,x,y+23,28,cw-14,"#fff"); fit(`${Math.floor(b.va)} м`,x,y+51,28,cw-14,"#ffd84d");
    const cnt=[...members.values()].filter(v=>v===b.code).length; txt(`👥${cnt}${b.burn>0?` 🔥${Math.ceil(b.burn)}`:""}${b.shield>0?` 🛡${Math.ceil(b.shield)}`:""}`,x,y+88,24,"#fff");
  };
  A3.under(g=>{ const fy=TOPY-80;
    for(let i=0;i<34;i++){ const x=(i*173+37)%1300-110, y=110+(i*97)%250; A3.glow(g,x,y,5+(i%3)*2,"#dfeaff",(.4+.4*S(time*2+i))*(1-(y-110)/330)); }
    for(let i=0;i<5;i++){ const s=1500+i*260, x=((i*390+time*(9+i*4))%s)-340, y=500+i*84; A3.spr(g,"cloud"+(1+i%3),x,y,.42+(i%3)*.12,{a:.9}); }
    g.save(); g.globalCompositeOperation="lighter"; g.setLineDash([26,18]); g.lineDashOffset=-time*30; for(const [w,a] of [[16,.10],[7,.28],[2.5,.95]]){ g.lineWidth=w; g.strokeStyle=`rgba(255,220,110,${a})`; g.beginPath(); g.moveTo(-90,fy+18); g.quadraticCurveTo(540,fy-24,1170,fy+18); g.stroke(); } g.restore();
    for(let m=500;m<CONFIG.height;m+=500){ const y=altY(m); g.strokeStyle="rgba(255,255,255,.75)"; g.lineWidth=4; g.beginPath(); g.moveTo(1126,y); g.lineTo(1160,y); g.stroke(); g.font="800 23px "+FONT; g.textAlign="right"; g.textBaseline="middle"; g.lineWidth=5; g.lineJoin="round"; g.strokeStyle="rgba(8,20,60,.75)"; g.strokeText(m+" м",1118,y); g.fillStyle="#fff"; g.fillText(m+" м",1118,y); }
    for(let i=0;i<5;i++){ const x=((i*310+time*(52+i*7))%1500)-200, y=640+i*46+S(time*.8+i)*18; A3.spr(g,"bird",x,y,.42+(i%2)*.14,{f:Math.floor(time*9+i*3)%8}); } });
  const hud0=gameHud; gameHud=function(){ if(phase!=="end"||!winner) return hud0(); A3.dimNow=performance.now(); g.save(); g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,W*4,H*4); g.restore(); const w=winner, b=balls.find(x=>x.code===w.code)||w;
    A3.win("🎈 ВЫШЕ ВСЕХ ВЗЛЕТЕЛ",w.name,w.color,q=>{ const y=706-Math.abs(S(time*1.7))*22; A3.glow(q,CX,500,380,w.color,.75); for(let i=0;i<4;i++) A3.spr(q,"cloud"+(1+i%3),CX+((i*230+time*26)%920)-460,640+(i%2)*46,.46,{a:.9}); A3.glow(q,CX,y-120,120,"#ffb03a",.7); q.save(); q.translate(CX,y); q.rotate(S(time*1.1)*.04); A3.fire(q,0,-92,.42+.05*S(time*22),time,0,.95); A3.spr(q,skin(b),0,0,1.34); q.restore(); },`высота ${Math.floor(w.a)} м`,w.code);
    const top=[...fans.values()].filter(f=>f.code===w.code).sort((a,b)=>b.pts-a.pts).slice(0,3); if(top.length) A3.heroes("⭐ Герои полёта",top.map(f=>({n:f.name,av:f.avatar,v:Math.round(f.pts)+" м"})),930,w.color); A3.pill(g,`Новый полёт через ${Math.ceil(phaseT)}…`,CX,1262,36); };
  gameDraw=function(){
    g.clearRect(-40,-40,W+80,H+80); A3.pill(g,"🏁 СТРАТОСФЕРА",540,TOPY-84,24,"#ffcf5a");
    const o=[...balls].sort((a,b)=>b.va-a.va); for(const b of o) drawBalloon(b);
    if(storm>0&&stormOn){ const x=colX(stormOn.i), y=altY(stormOn.va)-345, a=Math.min(1,storm); g.save(); g.globalAlpha=a; const fl=(time*6)%1<.45; A3.spr(g,"storm",x+S(time)*6,y,.62); if(fl){ A3.glow(g,x,y+10,230,"#a9b8ff",.75); A3.bolt(g,x+10,y+46,x-14,y+190,"#bcd0ff",6,Math.floor(time*6)); } for(let i=0;i<26;i++){ const rx=x-150+(i*53)%300, ry=y+50+((i*71+time*620)%260); g.strokeStyle="rgba(190,215,255,.55)"; g.lineWidth=2; g.beginPath(); g.moveTo(rx,ry); g.lineTo(rx-5,ry+20); g.stroke(); } g.restore(); }
  };
});
A3.start();
