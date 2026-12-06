/* StreamStorm Vol3D — makes flat 2D characters look like lit 3D figures.
 * A character is drawn flat once into an offscreen canvas, then "inflated":
 * a height map is built from the silhouette (whole body) and from colour edges (separate parts:
 * belly, horns, eyes…), normals are taken from it and every pixel is lit
 * (key light from top-left, soft ambient, glossy highlight, cool rim light from below/back,
 * contact occlusion at the edges). The result is cached, so it costs nothing per frame.
 *
 *   V3D.sprite(key, w, h, draw, opt) -> canvas   // draw(ctx) paints the flat figure in a w×h box
 *   V3D.draw(ctx, key, x, y, w, h, draw, opt)    // same, drawn centred at x,y
 *   V3D.inflate(canvas, opt) -> canvas           // light an existing canvas
 * opt: { depth:1, part:.55, gloss:.55, shine:28, rim:.5, rimColor:[120,170,255], amb:.42,
 *        light:[-.55,-.7,.62], round:R (px, default ~min(w,h)/4), partR:px, scale:1, outline:.35 }
 * Pose animation: put the quantised pose into the key (e.g. "hero:"+(t*8|0)%8).
 */
(function(){
  if(window.V3D) return;
  const cache=new Map(); let order=[];
  const MAX=420;
  function mk(w,h){ const c=document.createElement("canvas"); c.width=Math.max(1,w|0); c.height=Math.max(1,h|0); return c; }
  // two-pass chamfer distance to the nearest "boundary" pixel (b[i]=1 means boundary)
  function dist(b,w,h){ const D=new Float32Array(w*h), INF=1e9, A=1, B=1.4142;
    for(let i=0;i<w*h;i++) D[i]=b[i]?0:INF;
    for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const i=y*w+x; let d=D[i]; if(!d) continue;
      if(x>0) d=Math.min(d,D[i-1]+A); if(y>0){ d=Math.min(d,D[i-w]+A); if(x>0) d=Math.min(d,D[i-w-1]+B); if(x<w-1) d=Math.min(d,D[i-w+1]+B); } D[i]=d; }
    for(let y=h-1;y>=0;y--) for(let x=w-1;x>=0;x--){ const i=y*w+x; let d=D[i]; if(!d) continue;
      if(x<w-1) d=Math.min(d,D[i+1]+A); if(y<h-1){ d=Math.min(d,D[i+w]+A); if(x<w-1) d=Math.min(d,D[i+w+1]+B); if(x>0) d=Math.min(d,D[i+w-1]+B); } D[i]=d; }
    return D; }
  function blur(H,w,h,r){ if(r<1) return H; const T=new Float32Array(w*h), O=new Float32Array(w*h), n=2*r+1;
    for(let y=0;y<h;y++){ let s=0; const o=y*w; for(let x=-r;x<=r;x++) s+=H[o+Math.min(w-1,Math.max(0,x))];
      for(let x=0;x<w;x++){ T[o+x]=s/n; s+=H[o+Math.min(w-1,x+r+1)]-H[o+Math.max(0,x-r)]; } }
    for(let x=0;x<w;x++){ let s=0; for(let y=-r;y<=r;y++) s+=T[Math.min(h-1,Math.max(0,y))*w+x];
      for(let y=0;y<h;y++){ O[y*w+x]=s/n; s+=T[Math.min(h-1,y+r+1)*w+x]-T[Math.max(0,y-r)*w+x]; } }
    return O; }
  const dome=(d,R)=>{ const t=Math.min(d,R)/R; return Math.sqrt(1-(1-t)*(1-t))*R; };
  function inflate(src,o){ o=o||{}; const w=src.width, h=src.height, k=src.getContext("2d",{willReadFrequently:true});
    let img; try{ img=k.getImageData(0,0,w,h); }catch(e){ return src; }
    const p=img.data, N=w*h, bA=new Uint8Array(N), bC=new Uint8Array(N);
    for(let i=0;i<N;i++) bA[i]=p[i*4+3]<110?1:0;
    // colour edges: neighbour differs noticeably -> separate part
    const ct=o.partEdge||46;
    for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const i=y*w+x; if(bA[i]){ bC[i]=1; continue; }
      const j=i*4; let e=0;
      if(x<w-1){ const q=j+4; e=Math.max(e,Math.abs(p[j]-p[q])+Math.abs(p[j+1]-p[q+1])+Math.abs(p[j+2]-p[q+2])); }
      if(y<h-1){ const q=j+w*4; e=Math.max(e,Math.abs(p[j]-p[q])+Math.abs(p[j+1]-p[q+1])+Math.abs(p[j+2]-p[q+2])); }
      bC[i]=e>ct?1:0; }
    const DA=dist(bA,w,h), DC=dist(bC,w,h);
    const R=o.round||Math.max(6,Math.min(w,h)*.22), PR=o.partR||Math.max(3,R*.32), depth=o.depth==null?1:o.depth, part=o.part==null?.55:o.part;
    let Hm=new Float32Array(N); for(let i=0;i<N;i++) Hm[i]=bA[i]?0:depth*dome(DA[i],R)+part*dome(DC[i],PR);
    Hm=blur(blur(Hm,w,h,1),w,h,Math.max(1,Math.round(R/40)));
    const L=o.light||[-.55,-.7,.62], ll=Math.hypot(L[0],L[1],L[2]), lx=L[0]/ll, ly=L[1]/ll, lz=L[2]/ll;
    const hx=lx, hy=ly, hz=lz+1, hl=Math.hypot(hx,hy,hz), Hx=hx/hl, Hy=hy/hl, Hz=hz/hl;
    const amb=o.amb==null?.42:o.amb, gloss=o.gloss==null?.55:o.gloss, shine=o.shine||28, rim=o.rim==null?.5:o.rim, rc=o.rimColor||[120,170,255], ol=o.outline==null?.35:o.outline, sc=o.scale||1.6;
    const out=new ImageData(w,h), q=out.data;
    for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const i=y*w+x, j=i*4; const a=p[j+3]; if(!a){ continue; }
      const xl=x>0?Hm[i-1]:Hm[i], xr=x<w-1?Hm[i+1]:Hm[i], yu=y>0?Hm[i-w]:Hm[i], yd=y<h-1?Hm[i+w]:Hm[i];
      let nx=-(xr-xl)*.5*sc, ny=-(yd-yu)*.5*sc, nz=1; const nl=Math.hypot(nx,ny,nz); nx/=nl; ny/=nl; nz/=nl;
      const dif=Math.max(0,nx*lx+ny*ly+nz*lz), sp=Math.pow(Math.max(0,nx*Hx+ny*Hy+nz*Hz),shine)*gloss;
      const rimF=Math.pow(1-nz,2.2)*Math.max(0,(nx*.5+ny*.8))*rim*1.6; // cool light from bottom-right/back
      const ao=1-ol*Math.max(0,1-DA[i]/(R*.18))-ol*.45*Math.max(0,1-DC[i]/(PR*.6))*(bA[i]?0:1);
      const lit=(amb+dif*(1.12-amb*.6))*ao;
      q[j]=Math.min(255,p[j]*lit+255*sp+rc[0]*rimF);
      q[j+1]=Math.min(255,p[j+1]*lit+250*sp+rc[1]*rimF);
      q[j+2]=Math.min(255,p[j+2]*lit+235*sp+rc[2]*rimF);
      q[j+3]=a; }
    const c=mk(w,h); c.getContext("2d").putImageData(out,0,0); return c; }
  function sprite(key,w,h,draw,o){ let c=cache.get(key); if(c) return c;
    const pad=(o&&o.pad)||0, ss=(o&&o.ss)||1; const f=mk((w+pad*2)*ss,(h+pad*2)*ss), k=f.getContext("2d",{willReadFrequently:true});
    k.scale(ss,ss); k.translate(pad,pad); try{ draw(k,w,h); }catch(e){}
    c=inflate(f,o); cache.set(key,c); order.push(key);
    if(order.length>MAX){ const old=order.shift(); cache.delete(old); }
    return c; }
  function draw(ctx,key,x,y,w,h,fn,o){ const pad=(o&&o.pad)||0, c=sprite(key,w,h,fn,o); ctx.drawImage(c,x-w/2-pad,y-h/2-pad,w+pad*2,h+pad*2); return c; }
  // soft contact shadow (cached radial gradient sprite)
  let shC=null; function shadow(ctx,x,y,rx,ry,a){ if(!shC){ shC=mk(128,64); const k=shC.getContext("2d"), g=k.createRadialGradient(64,32,2,64,32,64); g.addColorStop(0,"rgba(0,0,0,.75)"); g.addColorStop(.55,"rgba(0,0,0,.35)"); g.addColorStop(1,"rgba(0,0,0,0)"); k.fillStyle=g; k.save(); k.scale(1,.5); k.fillRect(0,0,128,128); k.restore(); }
    const pa=ctx.globalAlpha; ctx.globalAlpha=pa*(a==null?.6:a); ctx.drawImage(shC,x-rx,y-ry,rx*2,ry*2); ctx.globalAlpha=pa; }
  // glossy 3D sphere (eyes, balls, bombs) — cached per colour/size
  function ball(ctx,x,y,r,col,o){ const key="ball:"+col+":"+Math.round(r)+":"+((o&&o.gloss)||""); let c=cache.get(key);
    if(!c){ const s=Math.ceil(r*2+4); c=mk(s,s); const k=c.getContext("2d"), m=s/2;
      const g=k.createRadialGradient(m-r*.38,m-r*.42,r*.05,m,m,r); g.addColorStop(0,"#fff"); g.addColorStop(.12,col); g.addColorStop(.7,col); g.addColorStop(1,"rgba(0,0,0,.85)");
      k.fillStyle=g; k.beginPath(); k.arc(m,m,r,0,Math.PI*2); k.fill();
      k.globalCompositeOperation="source-atop"; const sh=k.createRadialGradient(m+r*.2,m+r*.35,r*.2,m,m,r*1.05); sh.addColorStop(0,"rgba(0,0,0,0)"); sh.addColorStop(.8,"rgba(0,0,0,.18)"); sh.addColorStop(1,"rgba(0,0,0,.55)"); k.fillStyle=sh; k.fillRect(0,0,s,s);
      const rg=k.createLinearGradient(0,m+r*.4,0,m+r); rg.addColorStop(0,"rgba(140,180,255,0)"); rg.addColorStop(1,"rgba(140,180,255,.35)"); k.fillStyle=rg; k.fillRect(0,0,s,s);
      k.globalCompositeOperation="source-over"; k.fillStyle="rgba(255,255,255,.85)"; k.beginPath(); k.ellipse(m-r*.35,m-r*.42,r*.22,r*.13,-.6,0,Math.PI*2); k.fill();
      cache.set(key,c); order.push(key); }
    ctx.drawImage(c,x-c.width/2,y-c.height/2); }
  // объёмная «трубка» для рук и ног: тень снизу, основной цвет, блик сверху (дёшево, каждый кадр)
  function path(ctx,pts,dx,dy){ ctx.beginPath(); ctx.moveTo(pts[0]+dx,pts[1]+dy); for(let i=2;i<pts.length;i+=2) ctx.lineTo(pts[i]+dx,pts[i+1]+dy); }
  function tube(ctx,pts,w,col,o){ const lc=ctx.lineCap, lj=ctx.lineJoin; ctx.lineCap="round"; ctx.lineJoin="round";
    ctx.strokeStyle=col; ctx.lineWidth=w; path(ctx,pts,0,0); ctx.stroke();
    ctx.strokeStyle="rgba(0,0,0,.30)"; ctx.stroke();
    ctx.strokeStyle=col; ctx.lineWidth=w*.64; path(ctx,pts,0,-w*.13); ctx.stroke();
    ctx.strokeStyle=`rgba(255,255,255,${(o&&o.hi)||.30})`; ctx.lineWidth=Math.max(1.5,w*.2); path(ctx,pts,0,-w*.27); ctx.stroke();
    ctx.lineCap=lc; ctx.lineJoin=lj; }
  // объём для круглой формы (голова, кисть, ботинок): блик сверху-слева, тень снизу-справа
  function shade(ctx,x,y,rx,ry,a){ ry=ry||rx; const g=ctx.createRadialGradient(x-rx*.35,y-ry*.4,Math.min(rx,ry)*.05,x,y,Math.max(rx,ry)*1.02);
    const k=a==null?1:a; g.addColorStop(0,`rgba(255,255,255,${.38*k})`); g.addColorStop(.45,"rgba(255,255,255,0)"); g.addColorStop(.8,`rgba(0,0,0,${.12*k})`); g.addColorStop(1,`rgba(0,0,0,${.38*k})`);
    ctx.fillStyle=g; ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2); ctx.fill(); }
  // цилиндрический объём для прямоугольного торса
  function cyl(ctx,x,y,w,h,a){ const g=ctx.createLinearGradient(x,0,x+w,0), k=a==null?1:a; g.addColorStop(0,`rgba(0,0,0,${.32*k})`); g.addColorStop(.3,`rgba(255,255,255,${.16*k})`); g.addColorStop(.55,"rgba(255,255,255,0)"); g.addColorStop(1,`rgba(0,0,0,${.4*k})`); return g; }
  window.V3D={inflate,sprite,draw,shadow,ball,tube,shade,cyl,cache};
})();
