/* StreamStorm i18n: shows the launcher and games in another language without touching their code.
 * Language: ?lang=en in the URL (games get it from the launcher's OBS link), or the launcher's choice (localStorage ml:lang).
 * Translates page text, placeholders/titles, document.title and everything games draw on canvas (fillText/strokeText/measureText),
 * using a RU → language dictionary (games/_tools/lang/<lang>.js): whole string first, then known phrases inside it.
 * In games it also adds chat aliases so foreign viewers can type "help", "girls", "red", "leo"… */
(function(){
"use strict";
if(window.SSI18N) return;
let lang="", q=null;
try{ q=new URLSearchParams(location.search); lang=(q.get("lang")||"").toLowerCase(); }catch(e){}
const obs=q&&q.get("obs")==="1";
if(lang&&!obs) try{ localStorage.setItem("ml:lang",JSON.stringify(lang)); }catch(e){}
if(!lang&&!obs) try{ const v=localStorage.getItem("ml:lang"); lang=v?JSON.parse(v):""; }catch(e){}
lang=String(lang||"").replace(/[^a-z]/g,"").slice(0,5);
const API={lang:lang||"ru",tr:s=>s,LANGS:[["ru","Русский"],["en","English"]]};
window.SSI18N=API;
if(!lang||lang==="ru") return;
const me=document.currentScript&&document.currentScript.src;
function start(){
  const D=window.SS_I18N&&window.SS_I18N[lang]; if(!D) return;
  document.documentElement.lang=lang;
  const CY=/[А-Яа-яЁёІіЇїЄєҐґ]/, esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  // emoji are often swapped for <img> icons, which cuts "💾 Сохранить" down to "Сохранить": add the bare forms too
  const PRE=/^[^А-Яа-яЁёІіЇїЄєҐґA-Za-z0-9«“"(]+\s*/u;
  for(const k of Object.keys(D)){ if(k.includes("|")&&D[k].includes("|")){ const ks=k.split("|"), vs=D[k].split("|"); if(ks.length===vs.length) ks.forEach((x,i)=>{ x=x.trim(); if(x&&D[x]===undefined) D[x]=vs[i].trim(); }); } }
  for(const k of Object.keys(D)){ const m=k.match(PRE); if(!m) continue; const bare=k.slice(m[0].length); if(!bare||D[bare]!==undefined) continue; const v=D[k], vm=v.match(PRE); D[bare]=vm?v.slice(vm[0].length):v; }
  const keys=Object.keys(D).sort((a,b)=>b.length-a.length);
  const RX=new RegExp("(?<![А-Яа-яЁёІіЇїЄєҐґ])(?:"+keys.map(esc).join("|")+")(?![А-Яа-яЁёІіЇїЄєҐґ])","g");
  const cache=new Map();
  let UD=null; const U=()=>{ if(!UD){ UD={}; for(const k of keys){ const K=k.toUpperCase(); if(UD[K]===undefined) UD[K]=D[k].toUpperCase(); } } return UD; };
  function tr(s){
    if(typeof s!=="string"||!CY.test(s)) return s;
    let r=cache.get(s); if(r!==undefined) return r;
    const t=s.trim(); let pm;
    if(D[t]!==undefined) r=s.replace(t,D[t]);
    else if((pm=t.match(PRE))&&D[t.slice(pm[0].length)]!==undefined) r=s.replace(t,pm[0]+D[t.slice(pm[0].length)]);
    else if(t.length>1&&t===t.toUpperCase()&&U()[t]!==undefined) r=s.replace(t,U()[t]);
    else if(/[·✦]/.test(t)&&t.length>1) r=s.replace(t,t.split(/(\s*[·✦]\s*)/).map(x=>/^\s*[·✦]\s*$/.test(x)||!x?x:tr(x)).join(""));
    else r=s.replace(RX,m=>D[m]);
    if(/\d/.test(r)) r=r.replace(/(\d)(\s?)(км|м|с|мин|сек|В)(?![А-Яа-яЁё])/g,(m0,d,sp,u)=>d+sp+({"км":"km","м":"m","с":"s","мин":"min","сек":"s","В":"V"})[u]);
    if(window.__i18nMiss&&CY.test(r)) window.__i18nMiss.add(s);
    if(cache.size>6000) cache.clear(); cache.set(s,r); return r;
  }
  API.tr=tr;
  // canvas
  for(const P of [window.CanvasRenderingContext2D&&CanvasRenderingContext2D.prototype,window.OffscreenCanvasRenderingContext2D&&OffscreenCanvasRenderingContext2D.prototype]){
    if(!P) continue;
    for(const fn of ["fillText","strokeText","measureText"]){ const o=P[fn]; if(!o||o.__ss) continue; const w=function(t){ if(typeof t==="string"&&CY.test(t)){ const a=[...arguments]; a[0]=tr(t); return o.apply(this,a); } return o.apply(this,arguments); }; w.__ss=1; P[fn]=w; }
  }
  // page
  const ATTR=["placeholder","title","aria-label","alt"], SKIP=/^(SCRIPT|STYLE|TEXTAREA|CODE|PRE)$/;
  function node(n){
    if(n.nodeType===3){ const p=n.parentNode; if(!p||SKIP.test(p.nodeName)||p.isContentEditable) return; const v=n.data; if(CY.test(v)){ const t=tr(v); if(t!==v) n.data=t; } return; }
    if(n.nodeType!==1||SKIP.test(n.nodeName)) return;
    if(n.hasAttribute&&n.hasAttribute("data-noi18n")) return;
    for(const a of ATTR){ const v=n.getAttribute(a); if(v&&CY.test(v)){ const t=tr(v); if(t!==v) n.setAttribute(a,t); } }
    if(n.nodeName==="INPUT"&&/^(button|submit)$/i.test(n.type)&&CY.test(n.value)) n.value=tr(n.value);
    for(let c=n.firstChild;c;c=c.nextSibling) node(c);
  }
  const run=()=>{ if(document.body) node(document.body); if(CY.test(document.title)) document.title=tr(document.title); };
  run();
  new MutationObserver(ms=>{ for(const m of ms){ if(m.type==="characterData") node(m.target); else if(m.type==="attributes") node(m.target); else m.addedNodes.forEach(node); } if(CY.test(document.title)) document.title=tr(document.title); })
    .observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR});
  // chat aliases in games (English words → the game's Russian commands)
  const AL={en:[["help","помочь"],["hinder","помешать"],["girls","девушки"],["girl","девушки"],["boys","парни"],["boy","парни"],["g","д"],["b","м"],["red","красные"],["blue","синие"],["green","зеленые"],["yellow","желтые"],
    ["fire","огонь"],["water","вода"],["forest","лес"],["lightning","молния"],["aries","овен"],["taurus","телец"],["gemini","близнецы"],["cancer","рак"],["leo","лев"],["virgo","дева"],["libra","весы"],["scorpio","скорпион"],["sagittarius","стрелец"],["capricorn","козерог"],["aquarius","водолей"],["pisces","рыбы"]]};
  const addAl=()=>{ const T=window.SSTools; if(!T||!T.config||/\/launcher\//.test(location.pathname)) return; const a=T.config.a; for(const x of AL[lang]||[]) if(!a.some(y=>y[0]===x[0])) a.push(x); };
  addAl(); setTimeout(addAl,500);
}
if(window.SS_I18N&&window.SS_I18N[lang]) start();
else if(me){ const s=document.createElement("script"); s.src=me.replace(/i18n\.js.*$/,"lang/"+lang+".js"); s.onload=()=>{ if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",start); else start(); }; document.head.appendChild(s); }
})();
