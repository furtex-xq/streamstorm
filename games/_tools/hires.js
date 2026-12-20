/* StreamStorm HiRes v1 — 4K-чёткость для всех игр.
 * Игры рисуют в логических координатах 1080×1920. Этот модуль (первый скрипт в <head>) делает
 * «задник» главных холстов (#game, #stage, #stagebg) в Q раз больше, а координаты оставляет прежними:
 * игра ничего не замечает, но текст, линии и края рисуются с вдвое большим числом пикселей.
 *   ?q=auto (по умолчанию) — Q=2, если окно/источник больше 1080×1920 (например 2160×3840 = 4K)
 *                            или экран с высоким DPI; иначе Q=1 (ничего не меняется, ноль нагрузки).
 *   ?q=4k  — всегда Q=2 (источник в OBS 2160×3840, OBS сам сжимает в 1080×1920 = суперсэмплинг).
 *   ?q=1   — выключено.
 * Что учтено: setTransform/resetTransform/getTransform, shadowBlur/shadowOffset и filter: blur()
 * (они в пикселях устройства, поэтому масштабируются), drawImage этих холстов в другие холсты,
 * сброс состояния при изменении width/height. Читая canvas.width, игра видит логический размер.
 */
(function(){
"use strict";
if(window.SSHiRes) return;
const qs=new URLSearchParams(location.search), qp=String(qs.get("q")||"auto").toLowerCase();
function pick(){
  if(qp==="1"||qp==="1080"||qp==="off"||qp==="0") return 1;
  if(qp==="4k"||qp==="2"||qp==="2160") return 2;
  const dpr=window.devicePixelRatio||1, s=Math.min((window.innerWidth||1080)/1080,(window.innerHeight||1920)/1920)*dpr;
  return s>1.15?2:1;
}
const Q=pick();
window.SSHiRes={v:1,q:Q};
if(Q===1) return;

const IDS={game:1,stage:1,stagebg:1};
const CP=HTMLCanvasElement.prototype, XP=CanvasRenderingContext2D.prototype;
const dW=Object.getOwnPropertyDescriptor(CP,"width"), dH=Object.getOwnPropertyDescriptor(CP,"height");
const gc=CP.getContext, sT=XP.setTransform, gT=XP.getTransform, dI=XP.drawImage;
const dSB=Object.getOwnPropertyDescriptor(XP,"shadowBlur"), dSX=Object.getOwnPropertyDescriptor(XP,"shadowOffsetX"),
      dSY=Object.getOwnPropertyDescriptor(XP,"shadowOffsetY"), dF=Object.getOwnPropertyDescriptor(XP,"filter");
const HI=new WeakMap(); // canvas -> {w,h,ctx}

function base(ctx){ sT.call(ctx,Q,0,0,Q,0,0); }
function upgrade(cv){
  const st={w:dW.get.call(cv), h:dH.get.call(cv), ctx:null};
  HI.set(cv,st);
  dW.set.call(cv,st.w*Q); dH.set.call(cv,st.h*Q);
  if(!cv.style.width){ cv.style.width=st.w+"px"; cv.style.height=st.h+"px"; cv.dataset.ssq="1"; }
  Object.defineProperty(cv,"width",{configurable:true,get(){return st.w},set(v){ st.w=Math.max(0,v|0); dW.set.call(cv,st.w*Q); if(cv.dataset.ssq) cv.style.width=st.w+"px"; if(st.ctx) base(st.ctx); }});
  Object.defineProperty(cv,"height",{configurable:true,get(){return st.h},set(v){ st.h=Math.max(0,v|0); dH.set.call(cv,st.h*Q); if(cv.dataset.ssq) cv.style.height=st.h+"px"; if(st.ctx) base(st.ctx); }});
  return st;
}
function wrapCtx(ctx){
  ctx.setTransform=function(a,b,c,d,e,f){
    if(a&&typeof a==="object"){ const m=a; return sT.call(this,(m.a??m.m11??1)*Q,(m.b??m.m12??0)*Q,(m.c??m.m21??0)*Q,(m.d??m.m22??1)*Q,(m.e??m.m41??0)*Q,(m.f??m.m42??0)*Q); }
    if(a===undefined) return base(this);
    return sT.call(this,a*Q,b*Q,c*Q,d*Q,e*Q,f*Q);
  };
  ctx.resetTransform=function(){ base(this); };
  ctx.getTransform=function(){ return new DOMMatrix([Q,0,0,Q,0,0]).inverse().multiply(gT.call(this)); };
  const px=(get,set)=>({configurable:true,get(){ return get.call(this)/Q; },set(v){ set.call(this,(+v||0)*Q); }});
  if(dSB) Object.defineProperty(ctx,"shadowBlur",px(dSB.get,dSB.set));
  if(dSX) Object.defineProperty(ctx,"shadowOffsetX",px(dSX.get,dSX.set));
  if(dSY) Object.defineProperty(ctx,"shadowOffsetY",px(dSY.get,dSY.set));
  if(dF) Object.defineProperty(ctx,"filter",{configurable:true,get(){ return String(dF.get.call(this)).replace(/(-?[\d.]+)px/g,(m,n)=>(+n/Q)+"px"); },
    set(v){ dF.set.call(this,String(v).replace(/(-?[\d.]+)px/g,(m,n)=>(+n*Q)+"px")); }});
  base(ctx);
}
CP.getContext=function(type,opts){
  if(type==="2d"&&this.id&&IDS[this.id]){
    let st=HI.get(this);
    if(!st) st=upgrade(this);
    const ctx=gc.call(this,type,opts);
    if(ctx&&st.ctx!==ctx){ st.ctx=ctx; wrapCtx(ctx); }
    return ctx;
  }
  return gc.apply(this,arguments);
};
// рисуем такой холст в другой холст: исходник в логических координатах -> в пиксели задника
XP.drawImage=function(img){
  const st=img&&HI.get(img);
  if(st){
    const n=arguments.length;
    if(n===3) return dI.call(this,img,0,0,st.w*Q,st.h*Q,arguments[1],arguments[2],st.w,st.h);
    if(n===9) return dI.call(this,img,arguments[1]*Q,arguments[2]*Q,arguments[3]*Q,arguments[4]*Q,arguments[5],arguments[6],arguments[7],arguments[8]);
  }
  return dI.apply(this,arguments);
};
})();
