/* StreamStorm UI FX v1 — 110+ interface animations for the site and the launcher (window.SSUIFX).
 * Categories: background (canvas), element entrance on scroll, hover, click, cursor trail, headings, celebrations.
 * Settings live in localStorage "ss:uifx1" (same key on the site and in the launcher, one origin) and are changed in the
 * floating «✨» panel. prefers-reduced-motion → the calm preset by default; the panel can still turn things on.
 * Perf: one background canvas (DPR 1, ≤140 particles, 30–60 fps, paused in hidden tabs) + one overlay canvas that only
 * runs while particles live. No backdrop-filter, no animated blur on big areas.
 */
(function(){
"use strict";
if(window.SSUIFX) return;
const KEY="ss:uifx1", TAU=Math.PI*2, R=(a,b)=>a+Math.random()*(b-a), PICK=a=>a[Math.floor(Math.random()*a.length)];
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches, TOUCH=matchMedia("(hover:none)").matches;
const PAL={brand:["#22d3ee","#8b5cf6","#ff2bd6","#fbbf24"],gold:["#fff7d6","#fde68a","#fbbf24","#f59e0b"],pink:["#ffd1f0","#ff7ad9","#ff2bd6"],ice:["#ffffff","#bae6fd","#7dd3fc"],
  toxic:["#a3ff12","#4ade80","#eaffc2"],fire:["#fff3b0","#fbbf24","#f97316","#ef4444"],rainbow:["#ef4444","#f97316","#facc15","#22c55e","#3b82f6","#8b5cf6"],galaxy:["#f0abfc","#c4b5fd","#8b5cf6","#6366f1"],sakura:["#ffffff","#ffe4f1","#f9a8d4"]};
const col=p=>PICK(PAL[p]||PAL.brand);

// ---------- catalogue ----------
const BG={off:"Стандартный фон",aurora:"🌌 Северное сияние",stars:"✨ Звёздное небо",fireflies:"🪲 Светлячки",snow:"❄️ Снег",sakura:"🌸 Сакура",bokeh:"🔆 Боке",meteors:"☄️ Метеоры",
  nebula:"🔮 Туманность",waves:"🌊 Неоновые волны",bluefire:"💙 Синие искры",bubbles:"🫧 Пузыри",confetti:"🎊 Конфетти",matrix:"💻 Цифровой дождь",constellation:"🕸 Созвездия",
  rain:"🌧 Неоновый дождь",plasma:"🫠 Плазма",galaxy:"🌀 Галактика",synth:"🌆 Ретро-сетка",hearts:"💗 Сердечки",hex:"⬡ Соты",comets:"🌠 Кометы",dust:"🌫 Звёздная пыль"};
const ENTER={off:"Без анимации",fadeUp:"Всплытие снизу",fadeDown:"Спуск сверху",fadeLeft:"Слева",fadeRight:"Справа",zoomIn:"Приближение",zoomOut:"Отдаление",flipX:"Переворот X",flipY:"Переворот Y",
  blurIn:"Из размытия",rotateIn:"Поворот",bounceIn:"Прыжок",elastic:"Резинка",swing:"Качели",rollIn:"Перекат",drop:"Падение",lightSpeed:"Скорость света",unfold:"Раскрытие",skewIn:"Наклон",
  circle:"Круглое окно",wipe:"Шторка",tiltIn:"3D-наклон",pop:"Хлопок",glitchIn:"Глитч",rise3d:"Подъём 3D",spiral:"Спираль"};
const HOVER={off:"Без эффекта",lift:"Подъём",tilt:"3D-наклон за курсором",glow:"Неоновое свечение",shine:"Блик",rainbow:"Радужная рамка",magnet:"Магнит",pulse:"Пульс",wobble:"Покачивание",
  jelly:"Желе",neon:"Неон мерцает",grad:"Переливы",scale:"Увеличение",ring:"Кольцо",shadow:"Тень-поп",float:"Парение",spotlight:"Прожектор",outline:"Контур",sparkle:"Искорки",shake:"Дрожь",swing:"Маятник"};
const CLICK={off:"Без эффекта",ripple:"Волна",confetti:"Конфетти",sparks:"Искры",hearts:"Сердечки",stars:"Звёзды",shock:"Ударная волна",emoji:"Эмодзи",firework:"Мини-салют",coins:"Монетки",
  bubbles:"Пузыри",glitter:"Блёстки",bolt:"Разряд",rainbow:"Радужное кольцо",pixels:"Пиксели",petals:"Лепестки",snow:"Снежинки"};
const CURSOR={off:"Без следа",sparkle:"Искры за курсором",comet:"Хвост кометы",rainbow:"Радужный след",bubbles:"Пузыри",hearts:"Сердечки",stars:"Звёздочки",glow:"Светящийся шар",ring:"Кольцо-спутник",
  snow:"Снежинки",neon:"Неоновая линия",fire:"Огонь"};
const TEXT={off:"Обычные заголовки",shimmer:"Перелив",rainbow:"Радужный поток",neon:"Неон",wave:"Волна букв",glitch:"Глитч",type:"Печатная машинка",shine:"Блик",bounce:"Прыгающие буквы",
  focus:"Фокус",glowPulse:"Пульс свечения",stroke:"Контурный перелив",float:"Парящие буквы"};
const CELEB={off:"Без праздника",cannons:"🎉 Конфетти-пушки",firework:"🎆 Салют",stars:"🌠 Звездопад",emoji:"🥳 Эмодзи-дождь",hearts:"💗 Сердечный фонтан",coins:"🪙 Монетопад",rainbow:"🌈 Радуга",ring:"💫 Кольцо искр"};
const CATS=[["bg","🌌 Фон",BG],["enter","🪄 Появление блоков",ENTER],["hover","🖱 Наведение",HOVER],["click","👆 Клик",CLICK],["cursor","✨ След курсора",CURSOR],["text","🔤 Заголовки",TEXT],["celeb","🎉 Праздник (копирование, запуск, покупка)",CELEB]];
const count=()=>CATS.reduce((n,[,,o])=>n+Object.keys(o).length-1,0);
const PRESETS={
  storm:{name:"⚡ StreamStorm",bg:"off",enter:"fadeUp",hover:"glow",click:"sparks",cursor:"off",text:"shimmer",celeb:"cannons",int:1},
  neon:{name:"💜 Неон",bg:"waves",enter:"zoomIn",hover:"rainbow",click:"shock",cursor:"neon",text:"neon",celeb:"firework",int:1},
  party:{name:"🎉 Праздник",bg:"confetti",enter:"bounceIn",hover:"jelly",click:"confetti",cursor:"sparkle",text:"bounce",celeb:"cannons",int:1.2},
  space:{name:"🌌 Космос",bg:"galaxy",enter:"blurIn",hover:"tilt",click:"stars",cursor:"comet",text:"glowPulse",celeb:"stars",int:1},
  winter:{name:"❄️ Зима",bg:"snow",enter:"fadeDown",hover:"lift",click:"snow",cursor:"snow",text:"shine",celeb:"ring",int:1},
  love:{name:"💗 Нежно",bg:"sakura",enter:"pop",hover:"float",click:"hearts",cursor:"hearts",text:"rainbow",celeb:"hearts",int:1},
  calm:{name:"🍃 Спокойно",bg:"off",enter:"fadeUp",hover:"lift",click:"ripple",cursor:"off",text:"off",celeb:"ring",int:.8},
  off:{name:"⏸ Выключить всё",bg:"off",enter:"off",hover:"off",click:"off",cursor:"off",text:"off",celeb:"off",int:1}
};
function load(){ let s=null; try{ s=JSON.parse(localStorage.getItem(KEY)||"null"); }catch(e){} const base=Object.assign({preset:RM?"calm":"storm"},PRESETS[RM?"calm":"storm"]); delete base.name; return Object.assign(base,s||{}); }
let C=load();
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(C)); }catch(e){} }

// ---------- CSS ----------
const E=".card,.mg-card,.plan,.step,.game,.mode,.price,.pay-step,.tbl,.hero,.field,.opt,.stage,.specs,[data-uxfx]";
const H=".btn,.mg-btn,.card,.mg-card,.game,.plan,.mode,.chip,.opt,.price,button.sw,[data-uxfx]";
const T="h1,.hero h2,section>h2,.sec-h h2,[data-uxtitle]";
const css=`
.ux-pre{opacity:0}
.ux-in{animation:var(--ux-a) both cubic-bezier(.2,.8,.2,1);animation-duration:var(--ux-d,.7s);animation-delay:var(--ux-dl,0s)}
@keyframes uxfadeUp{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}
@keyframes uxfadeDown{from{opacity:0;transform:translateY(-40px)}to{opacity:1;transform:none}}
@keyframes uxfadeLeft{from{opacity:0;transform:translateX(-60px)}to{opacity:1;transform:none}}
@keyframes uxfadeRight{from{opacity:0;transform:translateX(60px)}to{opacity:1;transform:none}}
@keyframes uxzoomIn{from{opacity:0;transform:scale(.8)}to{opacity:1;transform:none}}
@keyframes uxzoomOut{from{opacity:0;transform:scale(1.2)}to{opacity:1;transform:none}}
@keyframes uxflipX{from{opacity:0;transform:perspective(800px) rotateX(-80deg)}to{opacity:1;transform:none}}
@keyframes uxflipY{from{opacity:0;transform:perspective(800px) rotateY(80deg)}to{opacity:1;transform:none}}
@keyframes uxblurIn{from{opacity:0;filter:blur(14px);transform:scale(1.04)}to{opacity:1;filter:none;transform:none}}
@keyframes uxrotateIn{from{opacity:0;transform:rotate(-12deg) scale(.9)}to{opacity:1;transform:none}}
@keyframes uxbounceIn{0%{opacity:0;transform:scale(.3)}50%{opacity:1;transform:scale(1.06)}70%{transform:scale(.96)}100%{opacity:1;transform:none}}
@keyframes uxelastic{0%{opacity:0;transform:scaleX(.4) scaleY(1.4)}40%{opacity:1;transform:scaleX(1.15) scaleY(.85)}60%{transform:scaleX(.95) scaleY(1.05)}80%{transform:scaleX(1.03) scaleY(.98)}100%{opacity:1;transform:none}}
@keyframes uxswing{0%{opacity:0;transform-origin:top center;transform:rotateZ(-15deg)}40%{opacity:1;transform:rotateZ(8deg)}70%{transform:rotateZ(-4deg)}100%{opacity:1;transform:none}}
@keyframes uxrollIn{from{opacity:0;transform:translateX(-120px) rotate(-30deg)}to{opacity:1;transform:none}}
@keyframes uxdrop{0%{opacity:0;transform:translateY(-120px)}60%{opacity:1;transform:translateY(10px)}80%{transform:translateY(-4px)}100%{opacity:1;transform:none}}
@keyframes uxlightSpeed{0%{opacity:0;transform:translateX(120px) skewX(-30deg)}60%{opacity:1;transform:skewX(15deg)}80%{transform:skewX(-6deg)}100%{opacity:1;transform:none}}
@keyframes uxunfold{from{opacity:0;transform:scaleY(.05)}to{opacity:1;transform:none}}
@keyframes uxskewIn{from{opacity:0;transform:skewY(8deg) translateY(30px)}to{opacity:1;transform:none}}
@keyframes uxcircle{from{clip-path:circle(0% at 50% 50%)}to{clip-path:circle(150% at 50% 50%)}}
@keyframes uxwipe{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
@keyframes uxtiltIn{from{opacity:0;transform:perspective(900px) rotateX(25deg) rotateY(-20deg) translateY(40px)}to{opacity:1;transform:none}}
@keyframes uxpop{0%{opacity:0;transform:scale(.6)}70%{opacity:1;transform:scale(1.04)}100%{opacity:1;transform:none}}
@keyframes uxglitchIn{0%{opacity:0;transform:translateX(-14px);filter:hue-rotate(90deg)}20%{opacity:1;transform:translateX(10px)}40%{transform:translateX(-6px);filter:hue-rotate(-60deg)}60%{transform:translateX(4px)}100%{opacity:1;transform:none;filter:none}}
@keyframes uxrise3d{from{opacity:0;transform:perspective(700px) translateZ(-200px) translateY(60px)}to{opacity:1;transform:none}}
@keyframes uxspiral{from{opacity:0;transform:rotate(-180deg) scale(.2)}to{opacity:1;transform:none}}
/* hover */
:root{--ux-c1:#22d3ee;--ux-c2:#8b5cf6;--ux-c3:#ff2bd6;--ux-c4:#fbbf24}
html.uxh-lift :is(${H}){transition:transform .25s cubic-bezier(.2,.9,.3,1.3),box-shadow .25s}
html.uxh-lift :is(${H}):hover{transform:translateY(-4px);box-shadow:0 14px 30px rgba(0,0,0,.35)}
html.uxh-glow :is(${H}){transition:box-shadow .25s}
html.uxh-glow :is(${H}):hover{box-shadow:0 0 0 1.5px var(--ux-c3),0 0 22px rgba(255,43,214,.55),0 0 46px rgba(139,92,246,.35)}
html.uxh-shine :is(${H}){position:relative;overflow:hidden}
html.uxh-shine :is(${H})::before{content:"";position:absolute;top:0;left:-80%;width:50%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.35),transparent);transform:skewX(-20deg);pointer-events:none;transition:none;z-index:1}
html.uxh-shine :is(${H}):hover::before{left:130%;transition:left .7s ease}
html.uxh-rainbow :is(${H}):hover{outline:2px solid transparent;box-shadow:0 0 0 2px var(--ux-c1),0 0 18px var(--ux-c2);animation:uxrbw 1.2s linear infinite}
@keyframes uxrbw{0%{box-shadow:0 0 0 2px #22d3ee,0 0 18px #22d3ee}33%{box-shadow:0 0 0 2px #8b5cf6,0 0 18px #8b5cf6}66%{box-shadow:0 0 0 2px #ff2bd6,0 0 18px #ff2bd6}100%{box-shadow:0 0 0 2px #22d3ee,0 0 18px #22d3ee}}
html.uxh-pulse :is(${H}):hover{animation:uxpulse .9s ease-in-out infinite}
@keyframes uxpulse{50%{transform:scale(1.04)}}
html.uxh-wobble :is(${H}):hover{animation:uxwob .6s ease}
@keyframes uxwob{20%{transform:rotate(-2.5deg)}40%{transform:rotate(2deg)}60%{transform:rotate(-1.2deg)}80%{transform:rotate(.6deg)}}
html.uxh-jelly :is(${H}):hover{animation:uxjelly .6s ease}
@keyframes uxjelly{30%{transform:scale(1.07,.93)}50%{transform:scale(.95,1.05)}70%{transform:scale(1.03,.97)}}
html.uxh-neon :is(${H}):hover{animation:uxneon 1.4s steps(1) infinite;box-shadow:0 0 16px var(--ux-c1)}
@keyframes uxneon{0%,18%,22%,60%,100%{box-shadow:0 0 0 1.5px var(--ux-c1),0 0 22px var(--ux-c1)}20%,62%{box-shadow:none}}
html.uxh-grad :is(${H}):hover{background-image:linear-gradient(120deg,rgba(34,211,238,.22),rgba(139,92,246,.22),rgba(255,43,214,.22),rgba(34,211,238,.22));background-size:300% 100%;animation:uxgrad 2s linear infinite}
@keyframes uxgrad{to{background-position:300% 0}}
html.uxh-scale :is(${H}){transition:transform .2s}
html.uxh-scale :is(${H}):hover{transform:scale(1.05)}
html.uxh-ring :is(${H}):hover{animation:uxring .9s ease-out infinite}
@keyframes uxring{from{box-shadow:0 0 0 0 rgba(255,43,214,.7)}to{box-shadow:0 0 0 16px rgba(255,43,214,0)}}
html.uxh-shadow :is(${H}){transition:transform .2s,box-shadow .2s}
html.uxh-shadow :is(${H}):hover{transform:translate(-3px,-3px);box-shadow:6px 6px 0 var(--ux-c3),10px 10px 0 var(--ux-c1)}
html.uxh-float :is(${H}):hover{animation:uxfloat 1.6s ease-in-out infinite}
@keyframes uxfloat{50%{transform:translateY(-6px)}}
html.uxh-outline :is(${H}):hover{outline:2px dashed var(--ux-c1);outline-offset:4px;animation:uxoff 1s linear infinite}
@keyframes uxoff{50%{outline-offset:7px}}
html.uxh-shake :is(${H}):hover{animation:uxshake .35s linear}
@keyframes uxshake{25%{transform:translateX(-2px)}50%{transform:translateX(2px)}75%{transform:translateX(-1px)}}
html.uxh-swing :is(${H}):hover{animation:uxswg 1s ease-in-out;transform-origin:top center}
@keyframes uxswg{20%{transform:rotate(3deg)}40%{transform:rotate(-2deg)}60%{transform:rotate(1deg)}80%{transform:rotate(-.5deg)}}
html.uxh-tilt :is(${H}),html.uxh-magnet :is(${H}){transition:transform .15s ease-out}
html.uxh-spotlight :is(${H}){background-image:radial-gradient(240px circle at var(--ux-x,50%) var(--ux-y,50%),rgba(255,255,255,.12),transparent 60%)}
/* text */
html.uxt-shimmer :is(${T}),html.uxt-rainbow :is(${T}),html.uxt-stroke :is(${T}){background-image:linear-gradient(90deg,#fff 0%,#22d3ee 25%,#8b5cf6 45%,#ff2bd6 65%,#fbbf24 85%,#fff 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;-webkit-text-fill-color:transparent;animation:uxtsh 5s linear infinite}
html.uxt-rainbow :is(${T}){background-image:linear-gradient(90deg,#ef4444,#f97316,#facc15,#22c55e,#3b82f6,#8b5cf6,#ef4444);animation-duration:3s}
html.uxt-stroke :is(${T}){-webkit-text-stroke:1.5px rgba(255,255,255,.65);background-image:linear-gradient(90deg,transparent 0 40%,#ff2bd6 50%,transparent 60% 100%)}
html:is(.uxt-shimmer,.uxt-rainbow,.uxt-stroke) .hero h1 .w{animation:none;transform:none}
@keyframes uxtsh{to{background-position:-250% 0}}
html.uxt-neon :is(${T}){animation:uxtneon 3s infinite;text-shadow:0 0 8px #ff2bd6,0 0 22px #8b5cf6}
@keyframes uxtneon{0%,8%,12%,40%,100%{text-shadow:0 0 8px #ff2bd6,0 0 22px #8b5cf6,0 0 44px #22d3ee;opacity:1}10%,42%{text-shadow:none;opacity:.75}}
html.uxt-glitch :is(${T}){animation:uxtgl 3.5s infinite}
@keyframes uxtgl{0%,90%,100%{text-shadow:none;transform:none}91%{text-shadow:-3px 0 #22d3ee,3px 0 #ff2bd6;transform:translateX(2px)}93%{text-shadow:3px 0 #22d3ee,-3px 0 #ff2bd6;transform:translateX(-2px)}95%{text-shadow:-2px 0 #a3ff12,2px 0 #ff2bd6}}
html.uxt-type :is(${T}){animation:uxttype 1.6s steps(24) both}
@keyframes uxttype{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
html.uxt-shine :is(${T}){position:relative}
html.uxt-shine :is(${T})::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.5) 50%,transparent 70%);background-size:300% 100%;mix-blend-mode:overlay;animation:uxtshine 4s ease-in-out infinite;pointer-events:none}
@keyframes uxtshine{0%,60%{background-position:150% 0}100%{background-position:-150% 0}}
html.uxt-focus :is(${T}){animation:uxtfocus 1.4s ease both}
@keyframes uxtfocus{from{filter:blur(12px);letter-spacing:.3em;opacity:0}to{filter:none;letter-spacing:inherit;opacity:1}}
html.uxt-glowPulse :is(${T}){animation:uxtgp 2.6s ease-in-out infinite}
@keyframes uxtgp{50%{text-shadow:0 0 18px rgba(255,43,214,.85),0 0 40px rgba(34,211,238,.55)}}
.ux-l{display:inline-block;white-space:pre}
html.uxt-wave .ux-l{animation:uxlw 2.2s ease-in-out infinite;animation-delay:calc(var(--i)*.06s)}
@keyframes uxlw{0%,60%,100%{transform:none}30%{transform:translateY(-.18em)}}
html.uxt-bounce .ux-l{animation:uxlb 1.1s cubic-bezier(.3,1.6,.5,1) both;animation-delay:calc(var(--i)*.04s)}
@keyframes uxlb{from{transform:translateY(-.8em);opacity:0}to{transform:none;opacity:1}}
html.uxt-float .ux-l{animation:uxlf 3s ease-in-out infinite;animation-delay:calc(var(--i)*-.37s)}
@keyframes uxlf{50%{transform:translateY(-.08em) rotate(2deg)}}
/* canvases + panel */
#uxbg{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0}
#uxfx{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000}
.ux-ripple{position:absolute;border-radius:50%;pointer-events:none;background:radial-gradient(circle,rgba(255,255,255,.55),rgba(255,43,214,.25) 60%,transparent 70%);transform:scale(0);animation:uxrip .6s ease-out forwards;z-index:5}
@keyframes uxrip{to{transform:scale(1);opacity:0}}
#uxbtn{position:fixed;left:16px;bottom:16px;z-index:2147483001;width:46px;height:46px;border-radius:50%;border:0;cursor:pointer;font-size:22px;color:#fff;background:conic-gradient(from 0deg,#22d3ee,#8b5cf6,#ff2bd6,#fbbf24,#22d3ee);box-shadow:0 6px 22px rgba(139,92,246,.55);display:grid;place-items:center}
#uxbtn span{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#140d2e}
#uxbtn:hover{transform:scale(1.08)}
#uxpn{position:fixed;left:16px;bottom:72px;z-index:2147483001;width:min(380px,calc(100vw - 32px));max-height:min(78vh,720px);overflow:auto;border-radius:18px;padding:16px;box-sizing:border-box;
  background:linear-gradient(180deg,#1a1240,#0d0822);color:#ece9ff;font:14px/1.45 Manrope,"Segoe UI",system-ui,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.6),inset 0 0 0 1.5px rgba(167,139,250,.45);animation:uxpop .25s ease}
#uxpn[hidden]{display:none}
#uxpn h4{margin:0 0 4px;font:800 16px Unbounded,Manrope,sans-serif}
#uxpn .sub{opacity:.7;font-size:12px;margin-bottom:10px}
#uxpn .pr{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px}
#uxpn .pr button{border:0;border-radius:999px;padding:6px 10px;font:700 12px Manrope,sans-serif;color:#fff;background:rgba(255,255,255,.08);cursor:pointer}
#uxpn .pr button[aria-pressed=true]{background:linear-gradient(90deg,#8b5cf6,#ff2bd6)}
#uxpn label{display:block;margin:8px 0 2px;font-weight:700;font-size:12px;opacity:.9}
#uxpn .rw{display:flex;gap:6px}
#uxpn select{flex:1;min-width:0;padding:7px 8px;border-radius:10px;border:1px solid rgba(167,139,250,.4);background:#0a0718;color:#fff;font:13px Manrope,sans-serif}
#uxpn .pl{border:0;border-radius:10px;padding:0 10px;background:rgba(34,211,238,.18);color:#fff;cursor:pointer}
#uxpn input[type=range]{width:100%}
#uxpn .x{position:absolute;right:12px;top:10px;border:0;background:none;color:#fff;font-size:18px;cursor:pointer}
#uxpn .dm{margin-top:12px;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
#uxpn .dm span{display:grid;place-items:center;height:42px;border-radius:10px;background:rgba(255,255,255,.06);font-size:11px;text-align:center}
@media (prefers-reduced-motion:reduce){.ux-in{animation-duration:.01s!important}}
@media print{#uxbg,#uxfx,#uxbtn,#uxpn{display:none!important}}
`;

// ---------- engine: overlay particles (click, cursor, celebrations) ----------
let fx=null, g=null, P=[], raf=0, last=0, dpr=1;
function ensureFx(){ if(fx) return; fx=document.createElement("canvas"); fx.id="uxfx"; fx.setAttribute("aria-hidden","true"); document.body.appendChild(fx); g=fx.getContext("2d"); sizeFx(); addEventListener("resize",sizeFx); }
function sizeFx(){ if(!fx) return; dpr=Math.min(2,window.devicePixelRatio||1); fx.width=innerWidth*dpr; fx.height=innerHeight*dpr; }
function p(o){ if(P.length>700) return; P.push(Object.assign({x:0,y:0,vx:0,vy:0,ay:0,drag:0,t:0,life:1,s:6,s1:null,c:"#fff",sh:"dot",r:0,vr:0,a:1,add:true},o)); run(); }
function run(){ if(!raf){ last=0; raf=requestAnimationFrame(loop); } }
function loop(now){ const dt=Math.min(.05,last?(now-last)/1000:.016); last=now; g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,fx.width,fx.height); g.setTransform(dpr,0,0,dpr,0,0);
  let n=0; for(const q of P){ q.t+=dt; if(q.t>=q.life) continue; q.vx+=0; q.vy+=q.ay*dt; if(q.drag){ const d=Math.pow(1-q.drag,dt*60); q.vx*=d; q.vy*=d; } q.x+=q.vx*dt; q.y+=q.vy*dt; q.r+=q.vr*dt; if(q.upd) q.upd(q,dt); P[n++]=q; draw(q); } P.length=n;
  if(P.length) raf=requestAnimationFrame(loop); else { raf=0; g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,fx.width,fx.height); } }
function star(c,r,n,k){ c.beginPath(); for(let i=0;i<n*2;i++){ const a=i*Math.PI/n-Math.PI/2, rr=i%2?r*k:r; c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr); } c.closePath(); }
function heart(c,s){ c.beginPath(); c.moveTo(0,s*.35); c.bezierCurveTo(-s*.9,-s*.25,-s*.45,-s*.95,0,-s*.42); c.bezierCurveTo(s*.45,-s*.95,s*.9,-s*.25,0,s*.35); c.closePath(); }
function draw(q){ const u=q.t/q.life, s=q.s1==null?q.s:q.s+(q.s1-q.s)*u; let a=q.a*(u>.6?(1-u)/.4:1); if(q.fin&&u<q.fin) a*=u/q.fin; g.globalAlpha=Math.max(0,a); g.globalCompositeOperation=q.add?"lighter":"source-over";
  g.save(); g.translate(q.x,q.y); g.rotate(q.r); g.fillStyle=q.c; g.strokeStyle=q.c;
  switch(q.sh){ case "glow": { const gr=g.createRadialGradient(0,0,0,0,0,s); gr.addColorStop(0,"#fff"); gr.addColorStop(.3,q.c); gr.addColorStop(1,q.c+"00"); g.fillStyle=gr; g.fillRect(-s,-s,s*2,s*2); break; }
    case "star": star(g,s,5,.45); g.fill(); break; case "tw": star(g,s,4,.18); g.fill(); break; case "heart": heart(g,s*1.6); g.fill(); break;
    case "conf": g.scale(1,Math.cos(q.t*8+q.r)); g.fillRect(-s,-s*.5,s*2,s); break; case "sq": g.fillRect(-s/2,-s/2,s,s); break;
    case "ring": g.lineWidth=q.lw||3; g.beginPath(); g.arc(0,0,s,0,TAU); g.stroke(); break;
    case "bubble": g.lineWidth=1.5; g.globalAlpha*=.8; g.beginPath(); g.arc(0,0,s,0,TAU); g.stroke(); g.fillStyle="rgba(255,255,255,.6)"; g.beginPath(); g.arc(-s*.35,-s*.35,s*.22,0,TAU); g.fill(); break;
    case "coin": g.scale(Math.cos(q.t*7),1); g.fillStyle="#fbbf24"; g.beginPath(); g.arc(0,0,s,0,TAU); g.fill(); g.strokeStyle="#b45309"; g.lineWidth=1.5; g.beginPath(); g.arc(0,0,s*.65,0,TAU); g.stroke(); break;
    case "petal": g.beginPath(); g.ellipse(0,0,s,s*.55,0,0,TAU); g.fill(); break;
    case "snow": g.lineWidth=1.6; for(let i=0;i<6;i++){ g.rotate(Math.PI/3); g.beginPath(); g.moveTo(0,0); g.lineTo(0,-s); g.stroke(); } break;
    case "txt": g.font=`${s*2|0}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; g.textAlign="center"; g.textBaseline="middle"; g.fillText(q.tx,0,0); break;
    case "line": g.lineWidth=s; g.lineCap="round"; g.beginPath(); g.moveTo(0,0); g.lineTo(-q.vx*.04,-q.vy*.04); g.stroke(); break;
    case "bolt": g.lineWidth=2.5; g.shadowColor=q.c; g.shadowBlur=12; g.beginPath(); q.pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y)); g.stroke(); break;
    default: g.beginPath(); g.arc(0,0,s,0,TAU); g.fill(); }
  g.restore(); }
const I=()=>+C.int||1;
function burst(x,y,o){ const n=Math.round((o.n||24)*I()); for(let i=0;i<n;i++){ const a=o.ang?R(o.ang[0],o.ang[1]):R(0,TAU), v=R(o.v[0],o.v[1]); p({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,ay:o.ay||0,drag:o.drag||.04,life:R(o.l[0],o.l[1]),s:R(o.s[0],o.s[1]),s1:o.s1,c:o.tx?"#fff":col(o.pal),sh:o.sh,add:o.add!==false,vr:o.vr?R(-o.vr,o.vr):0,r:R(0,TAU),tx:o.tx?PICK(o.tx):null}); } }
const CLK={
  ripple:(x,y,el)=>{ const t=el&&el.closest&&el.closest("button,.btn,.mg-btn,.chip,.opt"); if(t){ const r=t.getBoundingClientRect(), d=Math.max(r.width,r.height)*2.2; const s=document.createElement("span"); s.className="ux-ripple"; s.style.cssText=`width:${d}px;height:${d}px;left:${x-r.left-d/2}px;top:${y-r.top-d/2}px`; const cs=getComputedStyle(t); if(cs.position==="static") t.style.position="relative"; if(cs.overflow!=="hidden") t.style.overflow="hidden"; t.appendChild(s); setTimeout(()=>s.remove(),650); } else p({x,y,sh:"ring",s:4,s1:40,life:.5,c:"#c4b5fd"}); },
  confetti:(x,y)=>burst(x,y,{n:26,v:[160,420],l:[.8,1.3],s:[3,6],sh:"conf",pal:"rainbow",ay:700,add:false,ang:[-Math.PI*.95,-Math.PI*.05]}),
  sparks:(x,y)=>burst(x,y,{n:18,v:[150,380],l:[.35,.7],s:[1.5,2.5],sh:"line",pal:"brand",ay:300}),
  hearts:(x,y)=>burst(x,y,{n:9,v:[60,200],l:[.8,1.2],s:[5,9],sh:"heart",pal:"pink",ay:-120,add:false,ang:[-Math.PI*.9,-Math.PI*.1]}),
  stars:(x,y)=>burst(x,y,{n:12,v:[100,300],l:[.6,1],s:[5,9],sh:"star",pal:"gold",ay:200,vr:6,add:false}),
  shock:(x,y)=>{ p({x,y,sh:"ring",s:4,s1:70,life:.55,c:"#22d3ee",lw:4}); p({x,y,sh:"ring",s:2,s1:44,life:.45,c:"#ff2bd6",lw:3}); },
  emoji:(x,y)=>burst(x,y,{n:7,v:[120,300],l:[.8,1.2],s:[10,15],sh:"txt",tx:["🔥","😍","🎉","⚡","💜","✨"],ay:500,add:false,ang:[-Math.PI*.9,-Math.PI*.1]}),
  firework:(x,y)=>{ burst(x,y,{n:36,v:[120,320],l:[.7,1.1],s:[3,5],sh:"glow",pal:"brand",ay:120,drag:.05}); p({x,y,sh:"glow",s:30,life:.25,c:"#ffffff"}); },
  coins:(x,y)=>burst(x,y,{n:10,v:[150,350],l:[.8,1.1],s:[6,8],sh:"coin",ay:900,add:false,ang:[-Math.PI*.85,-Math.PI*.15]}),
  bubbles:(x,y)=>burst(x,y,{n:10,v:[40,140],l:[.9,1.4],s:[4,10],sh:"bubble",pal:"ice",ay:-160,add:false}),
  glitter:(x,y)=>burst(x,y,{n:20,v:[30,160],l:[.5,1],s:[3,7],sh:"tw",pal:"gold",ay:60}),
  bolt:(x,y)=>{ const pts=[[0,-90]]; for(let i=1;i<7;i++) pts.push([R(-14,14),-90+i*15]); pts.push([0,0]); p({x,y,sh:"bolt",pts,life:.35,s:1,c:"#7dd3fc"}); burst(x,y,{n:12,v:[100,260],l:[.3,.6],s:[1.5,2.5],sh:"line",pal:"ice",ay:400}); },
  rainbow:(x,y)=>PAL.rainbow.forEach((c,i)=>p({x,y,sh:"ring",s:2+i*2,s1:30+i*9,life:.6+i*.04,c,lw:2.5})),
  pixels:(x,y)=>burst(x,y,{n:22,v:[100,300],l:[.4,.8],s:[3,6],sh:"sq",pal:"brand",ay:500,add:false}),
  petals:(x,y)=>burst(x,y,{n:14,v:[60,200],l:[.9,1.4],s:[4,7],sh:"petal",pal:"sakura",ay:160,vr:4,add:false}),
  snow:(x,y)=>burst(x,y,{n:12,v:[40,160],l:[.9,1.4],s:[4,7],sh:"snow",pal:"ice",ay:80,vr:2})
};
let lx=0, ly=0, lt=0;
const CUR={
  sparkle:(x,y)=>p({x:x+R(-4,4),y:y+R(-4,4),vx:R(-30,30),vy:R(10,60),life:R(.4,.7),s:R(2,4),sh:"tw",c:col("brand")}),
  comet:(x,y)=>p({x,y,life:.45,s:9,s1:1,sh:"glow",c:col("galaxy")}),
  rainbow:(x,y)=>p({x,y,life:.6,s:6,s1:1,sh:"dot",c:PAL.rainbow[(performance.now()/60|0)%6],add:false}),
  bubbles:(x,y)=>{ if(Math.random()<.35) p({x,y,vy:-40,vx:R(-15,15),life:1,s:R(3,8),sh:"bubble",c:"#bae6fd",add:false}); },
  hearts:(x,y)=>{ if(Math.random()<.3) p({x,y,vy:-50,vx:R(-20,20),life:.9,s:R(4,6),sh:"heart",c:col("pink"),add:false}); },
  stars:(x,y)=>{ if(Math.random()<.4) p({x,y,vy:40,vx:R(-30,30),life:.8,s:R(3,6),sh:"star",c:col("gold"),vr:4,add:false}); },
  glow:(x,y)=>p({x,y,life:.25,s:22,sh:"glow",c:"#8b5cf6",a:.6}),
  ring:(x,y)=>p({x,y,life:.35,s:16,s1:22,sh:"ring",c:"#22d3ee",lw:2,a:.7}),
  snow:(x,y)=>{ if(Math.random()<.35) p({x,y,vy:50,vx:R(-20,20),life:1,s:R(3,5),sh:"snow",c:"#e0f2fe",vr:2}); },
  neon:(x,y)=>{ const dx=x-lx, dy=y-ly; p({x,y,vx:dx*6,vy:dy*6,life:.3,s:3,sh:"line",c:"#ff2bd6"}); },
  fire:(x,y)=>p({x:x+R(-3,3),y,vy:R(-90,-40),vx:R(-15,15),life:R(.3,.6),s:R(6,10),s1:1,sh:"glow",c:col("fire")})
};
const CEL={
  cannons:()=>{ for(const side of [0,1]) for(let i=0;i<Math.round(60*I());i++){ const a=side?R(-2.4,-2):R(-1.15,-.75), v=R(700,1300); p({x:side?innerWidth:0,y:innerHeight*.85,vx:Math.cos(a)*v,vy:Math.sin(a)*v,ay:900,drag:.03,life:R(1.8,2.6),s:R(4,7),sh:"conf",c:col("rainbow"),add:false,r:R(0,TAU)}); } },
  firework:()=>{ for(let k=0;k<4;k++) setTimeout(()=>{ const x=R(innerWidth*.2,innerWidth*.8), y=R(innerHeight*.15,innerHeight*.45); burst(x,y,{n:60,v:[100,380],l:[1,1.6],s:[2,4],sh:"glow",pal:PICK(["brand","gold","pink","ice"]),ay:90,drag:.04}); },k*260); },
  stars:()=>{ for(let i=0;i<Math.round(40*I());i++) p({x:R(0,innerWidth),y:R(-200,-10),vy:R(250,500),vx:R(-40,40),life:R(2,3),s:R(4,8),sh:"star",c:col("gold"),vr:3,add:false}); },
  emoji:()=>{ for(let i=0;i<Math.round(30*I());i++) p({x:R(0,innerWidth),y:R(-200,-10),vy:R(250,520),life:R(2,3),s:R(12,18),sh:"txt",tx:PICK(["🎉","🥳","🔥","💜","⚡","✨"]),add:false,vr:R(-2,2)}); },
  hearts:()=>{ for(let i=0;i<Math.round(36*I());i++){ const a=R(-2.1,-1.05); p({x:innerWidth/2,y:innerHeight,vx:Math.cos(a)*R(300,800),vy:Math.sin(a)*R(600,1100),ay:700,life:R(1.6,2.2),s:R(6,10),sh:"heart",c:col("pink"),add:false}); } },
  coins:()=>{ for(let i=0;i<Math.round(36*I());i++) p({x:R(0,innerWidth),y:R(-300,-10),vy:R(300,600),ay:300,life:R(2,2.8),s:R(7,10),sh:"coin",add:false}); },
  rainbow:()=>{ const x=innerWidth/2, y=innerHeight*.7; PAL.rainbow.forEach((c,i)=>setTimeout(()=>p({x,y,sh:"ring",s:20,s1:Math.max(innerWidth,innerHeight)*.6,life:1,c,lw:8}),i*70)); },
  ring:(x,y)=>{ x=x==null?innerWidth/2:x; y=y==null?innerHeight/2:y; for(let i=0;i<Math.round(40*I());i++){ const a=i/40*TAU; p({x,y,vx:Math.cos(a)*320,vy:Math.sin(a)*320,drag:.06,life:.9,s:R(2,4),sh:"tw",c:col("brand")}); } }
};

// ---------- background canvas ----------
let bg=null, bgx=null, BP=[], bgRaf=0, bgLast=0, bgT=0, W=0, Hh=0;
function bgStart(){ bgStop(); if(!C.bg||C.bg==="off") return; bg=document.createElement("canvas"); bg.id="uxbg"; bg.setAttribute("aria-hidden","true"); document.body.prepend(bg); bgx=bg.getContext("2d"); bgSize(); BP=[]; bgInit(); bgRaf=requestAnimationFrame(bgLoop); }
function bgStop(){ if(bgRaf) cancelAnimationFrame(bgRaf); bgRaf=0; if(bg) bg.remove(); bg=null; }
function bgSize(){ if(!bg) return; W=bg.width=innerWidth; Hh=bg.height=innerHeight; }
addEventListener("resize",()=>{ bgSize(); });
function bgInit(){ const k=C.bg, n={stars:140,fireflies:40,snow:90,sakura:40,bokeh:22,bubbles:30,confetti:60,matrix:40,constellation:60,rain:90,hearts:24,dust:120,bluefire:60,comets:0,meteors:0,galaxy:160,hex:0}[k]||40;
  for(let i=0;i<Math.round(n*Math.min(1.4,I()));i++) BP.push(bgNew(true)); }
function bgNew(first){ const k=C.bg, q={x:R(0,W),y:first?R(0,Hh):0,vx:0,vy:0,s:2,c:"#fff",ph:R(0,TAU),r:R(0,TAU)};
  switch(k){ case "stars": case "dust": q.s=R(.4,k==="dust"?1.2:1.8); q.c=col(k==="dust"?"galaxy":"ice"); q.vy=k==="dust"?R(-6,-2):0; q.vx=k==="dust"?R(-4,4):0; break;
    case "fireflies": q.s=R(1.5,3); q.c=col("toxic"); q.vx=R(-12,12); q.vy=R(-14,6); break;
    case "snow": q.s=R(1,3.2); q.vy=R(20,60); q.vx=R(-10,10); q.y=first?q.y:-10; break;
    case "sakura": q.s=R(4,7); q.c=col("sakura"); q.vy=R(25,55); q.vx=R(5,25); q.y=first?q.y:-10; break;
    case "bokeh": q.s=R(30,90); q.c=col("brand"); q.vy=R(-8,-3); q.vx=R(-5,5); break;
    case "bubbles": q.s=R(5,18); q.vy=R(-40,-15); q.y=first?q.y:Hh+20; q.c="#bae6fd"; break;
    case "confetti": q.s=R(3,6); q.c=col("rainbow"); q.vy=R(30,70); q.vx=R(-10,10); q.y=first?q.y:-10; break;
    case "matrix": q.s=14; q.vy=R(60,160); q.c="#a3ff12"; q.y=first?q.y:-20; q.ch="01アイウエオ★"[Math.floor(R(0,8))]; break;
    case "constellation": q.s=R(1,2.2); q.vx=R(-10,10); q.vy=R(-10,10); q.c=col("galaxy"); break;
    case "rain": q.s=R(10,22); q.vy=R(500,800); q.vx=-60; q.c=col("brand"); q.y=first?q.y:-30; break;
    case "hearts": q.s=R(4,8); q.vy=R(-30,-12); q.c=col("pink"); q.y=first?q.y:Hh+10; break;
    case "bluefire": q.s=R(1,2.6); q.vy=R(-60,-25); q.vx=R(-8,8); q.c=col("ice"); q.y=first?q.y:Hh+5; break;
    case "galaxy": { const a=R(0,TAU), d=Math.pow(R(0,1),.6)*Math.max(W,Hh)*.55; q.a=a; q.d=d; q.s=R(.5,1.8); q.c=col("galaxy"); break; }
  } return q; }
function bgLoop(now){ bgRaf=requestAnimationFrame(bgLoop); if(document.hidden) return; const dt=Math.min(.05,bgLast?(now-bgLast)/1000:.016); if(now-bgLast<28) return; bgLast=now; bgT+=dt;
  const c=bgx, k=C.bg; c.clearRect(0,0,W,Hh); c.globalCompositeOperation="source-over";
  if(k==="aurora"||k==="nebula"||k==="plasma"){ c.globalCompositeOperation="lighter"; const cs=k==="aurora"?["#22d3ee","#4ade80","#8b5cf6"]:k==="nebula"?["#8b5cf6","#ff2bd6","#6366f1"]:["#ff2bd6","#22d3ee","#fbbf24"];
    for(let i=0;i<3;i++){ const x=W*(.5+.38*Math.sin(bgT*.13*(i+1)+i*2)), y=Hh*(.4+.3*Math.cos(bgT*.11*(i+1)+i)), r=Math.max(W,Hh)*(k==="plasma"?.35:.45); const gr=c.createRadialGradient(x,y,0,x,y,r); gr.addColorStop(0,cs[i]+(k==="plasma"?"40":"30")); gr.addColorStop(1,cs[i]+"00"); c.fillStyle=gr; c.fillRect(0,0,W,Hh); }
    if(k==="aurora"){ for(let b=0;b<2;b++){ c.beginPath(); for(let x=0;x<=W;x+=24) c.lineTo(x,Hh*.25+b*60+Math.sin(x/220+bgT*.6+b)*50); c.lineTo(W,0); c.lineTo(0,0); c.closePath(); const gr=c.createLinearGradient(0,0,W,0); gr.addColorStop(0,"#22d3ee22"); gr.addColorStop(.5,"#4ade8033"); gr.addColorStop(1,"#8b5cf622"); c.fillStyle=gr; c.fill(); } }
    return; }
  if(k==="waves"){ c.globalCompositeOperation="lighter"; ["#22d3ee","#8b5cf6","#ff2bd6"].forEach((cc,i)=>{ c.strokeStyle=cc+"55"; c.lineWidth=2; c.beginPath(); for(let x=0;x<=W;x+=12) c.lineTo(x,Hh*(.62+i*.08)+Math.sin(x/(160+i*40)+bgT*(.8+i*.3))*40); c.stroke(); }); return; }
  if(k==="synth"){ const hz=Hh*.62; c.strokeStyle="#ff2bd633"; c.lineWidth=1.5; for(let i=-20;i<=20;i++){ c.beginPath(); c.moveTo(W/2+i*20,hz); c.lineTo(W/2+i*W*.12,Hh); c.stroke(); } c.strokeStyle="#22d3ee44"; for(let i=0;i<10;i++){ const z=((i/10)+bgT*.12)%1, y=hz+z*z*(Hh-hz); c.beginPath(); c.moveTo(0,y); c.lineTo(W,y); c.stroke(); }
    const sg=c.createLinearGradient(0,hz-180,0,hz); sg.addColorStop(0,"#fbbf2433"); sg.addColorStop(1,"#ff2bd633"); c.fillStyle=sg; c.beginPath(); c.arc(W/2,hz,170,Math.PI,0); c.fill(); return; }
  if(k==="hex"){ const s=34, h=s*Math.sqrt(3); c.lineWidth=1; for(let y=-h,row=0;y<Hh+h;y+=h/2,row++) for(let x=(row%2)*s*1.5;x<W+s*3;x+=s*3){ const d=Math.sin(x*.01+y*.008-bgT*1.2); if(d<.6) continue; c.strokeStyle=`rgba(139,92,246,${(d-.6)*.9})`; c.beginPath(); for(let i=0;i<6;i++){ const a=i*Math.PI/3; c.lineTo(x+Math.cos(a)*s*.95,y+Math.sin(a)*s*.95); } c.closePath(); c.stroke(); } return; }
  if(k==="meteors"||k==="comets"){ if(Math.random()<(k==="comets"?.02:.04)) BP.push({x:R(0,W*1.2),y:R(-50,Hh*.3),vx:-R(500,800),vy:R(250,400),life:0,c:col(k==="comets"?"brand":"ice")});
    c.globalCompositeOperation="lighter"; BP=BP.filter(q=>{ q.life+=dt; q.x+=q.vx*dt; q.y+=q.vy*dt; const gr=c.createLinearGradient(q.x,q.y,q.x-q.vx*.25,q.y-q.vy*.25); gr.addColorStop(0,"#fff"); gr.addColorStop(.2,q.c); gr.addColorStop(1,q.c+"00"); c.strokeStyle=gr; c.lineWidth=k==="comets"?4:2; c.lineCap="round"; c.beginPath(); c.moveTo(q.x,q.y); c.lineTo(q.x-q.vx*.25,q.y-q.vy*.25); c.stroke(); return q.life<2.5&&q.y<Hh+50; }); return; }
  if(k==="galaxy"){ c.globalCompositeOperation="lighter"; const cx=W/2, cy=Hh/2; for(const q of BP){ q.a+=dt*(40/(q.d+60)); const x=cx+Math.cos(q.a)*q.d, y=cy+Math.sin(q.a)*q.d*.5; c.fillStyle=q.c; c.globalAlpha=.7; c.fillRect(x,y,q.s*1.6,q.s*1.6); } c.globalAlpha=1; return; }
  for(let i=0;i<BP.length;i++){ const q=BP[i]; q.x+=q.vx*dt+(k==="snow"||k==="sakura"?Math.sin(bgT+q.ph)*.3:0); q.y+=q.vy*dt; q.r+=dt;
    if(q.y>Hh+40||q.y<-60||q.x<-60||q.x>W+60){ if(k==="constellation"||k==="fireflies"||k==="stars"||k==="bokeh"||k==="dust"){ q.x=(q.x+W)%W; q.y=(q.y+Hh)%Hh; } else { BP[i]=bgNew(false); continue; } }
    c.globalAlpha=1;
    switch(k){ case "stars": case "dust": c.globalAlpha=.4+.6*Math.abs(Math.sin(bgT*1.5+q.ph)); c.fillStyle=q.c; c.fillRect(q.x,q.y,q.s*2,q.s*2); break;
      case "fireflies": { c.globalCompositeOperation="lighter"; c.globalAlpha=.4+.6*Math.abs(Math.sin(bgT*2+q.ph)); const gr=c.createRadialGradient(q.x,q.y,0,q.x,q.y,q.s*5); gr.addColorStop(0,q.c); gr.addColorStop(1,q.c+"00"); c.fillStyle=gr; c.fillRect(q.x-q.s*5,q.y-q.s*5,q.s*10,q.s*10); break; }
      case "bluefire": c.globalCompositeOperation="lighter"; c.globalAlpha=Math.min(1,q.y/Hh+.2); c.fillStyle=q.c; c.beginPath(); c.arc(q.x,q.y,q.s,0,TAU); c.fill(); break;
      case "snow": c.fillStyle="rgba(255,255,255,.85)"; c.beginPath(); c.arc(q.x,q.y,q.s,0,TAU); c.fill(); break;
      case "sakura": c.save(); c.translate(q.x,q.y); c.rotate(q.r); c.scale(1,Math.cos(q.r*2)); c.fillStyle=q.c; c.beginPath(); c.ellipse(0,0,q.s,q.s*.55,0,0,TAU); c.fill(); c.restore(); break;
      case "bokeh": { c.globalCompositeOperation="lighter"; const gr=c.createRadialGradient(q.x,q.y,0,q.x,q.y,q.s); gr.addColorStop(0,q.c+"26"); gr.addColorStop(.7,q.c+"14"); gr.addColorStop(1,q.c+"00"); c.fillStyle=gr; c.fillRect(q.x-q.s,q.y-q.s,q.s*2,q.s*2); break; }
      case "bubbles": c.strokeStyle="rgba(186,230,253,.45)"; c.lineWidth=1.2; c.beginPath(); c.arc(q.x+Math.sin(bgT*2+q.ph)*6,q.y,q.s,0,TAU); c.stroke(); break;
      case "confetti": c.save(); c.translate(q.x,q.y); c.rotate(q.r*2); c.scale(1,Math.cos(q.r*4)); c.fillStyle=q.c; c.globalAlpha=.75; c.fillRect(-q.s,-q.s/2,q.s*2,q.s); c.restore(); break;
      case "matrix": c.fillStyle=q.c; c.globalAlpha=.55; c.font="14px monospace"; c.fillText(q.ch,q.x,q.y); if(Math.random()<.05) q.ch="01アイウエオ★"[Math.floor(R(0,8))]; break;
      case "rain": c.strokeStyle=q.c+"66"; c.lineWidth=1.2; c.beginPath(); c.moveTo(q.x,q.y); c.lineTo(q.x+q.vx*.03,q.y-q.s); c.stroke(); break;
      case "hearts": c.save(); c.translate(q.x+Math.sin(bgT+q.ph)*10,q.y); c.fillStyle=q.c; c.globalAlpha=.5; heart(c,q.s*1.6); c.fill(); c.restore(); break;
      case "constellation": c.fillStyle=q.c; c.beginPath(); c.arc(q.x,q.y,q.s,0,TAU); c.fill(); break; }
    c.globalCompositeOperation="source-over"; }
  if(k==="constellation"){ c.lineWidth=.8; for(let i=0;i<BP.length;i++) for(let j=i+1;j<BP.length;j++){ const a=BP[i], b=BP[j], d=Math.hypot(a.x-b.x,a.y-b.y); if(d<130){ c.strokeStyle=`rgba(196,181,253,${(1-d/130)*.45})`; c.beginPath(); c.moveTo(a.x,a.y); c.lineTo(b.x,b.y); c.stroke(); } } }
  c.globalAlpha=1; }

// ---------- entrance ----------
let io=null; const seen=new WeakSet();
function scan(root){ if(!C.enter||C.enter==="off"||!io) return; const els=(root||document).querySelectorAll(E); const vh=innerHeight; let i=0;
  els.forEach(el=>{ if(seen.has(el)||el.closest("#uxpn")||el.hasAttribute("data-reveal")||el.closest("[data-reveal]")) return; seen.add(el); const r=el.getBoundingClientRect(); if(r.top<vh&&r.bottom>0) return; if(!r.width&&!r.height) return;
    el.classList.add("ux-pre"); el.style.setProperty("--ux-dl",((i++%6)*.06)+"s"); io.observe(el); }); }
function reveal(el){ io.unobserve(el); el.style.setProperty("--ux-a","ux"+C.enter); el.classList.remove("ux-pre"); el.classList.add("ux-in"); el.addEventListener("animationend",()=>{ el.classList.remove("ux-in"); el.style.removeProperty("--ux-a"); el.style.removeProperty("--ux-dl"); },{once:true}); }
function enterSetup(){ if(io) io.disconnect(); io=null; document.querySelectorAll(".ux-pre").forEach(el=>el.classList.remove("ux-pre"));
  if(!C.enter||C.enter==="off"||!("IntersectionObserver" in window)) return; io=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting) reveal(e.target); }),{rootMargin:"0px 0px -6% 0px"}); scan(); }
let mo=null, moT=0;
function watch(){ if(mo) return; mo=new MutationObserver(()=>{ clearTimeout(moT); moT=setTimeout(()=>{ scan(); splitTitles(); },120); }); mo.observe(document.body,{childList:true,subtree:true}); }

// ---------- headings: split letters for wave/bounce/float ----------
function splitTitles(){ if(!/^(wave|bounce|float)$/.test(C.text)) return; document.querySelectorAll(T).forEach(h=>{ if(h.dataset.uxs||h.closest("#uxpn")) return; if(h.children.length||!h.textContent.trim()||h.textContent.length>80) return;
  h.dataset.uxs=h.textContent; h.setAttribute("aria-label",h.textContent); h.innerHTML=[...h.textContent].map((ch,i)=>`<span class="ux-l" aria-hidden="true" style="--i:${i}">${ch.replace(/[&<>]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[m]))}</span>`).join(""); }); }
function unsplit(){ document.querySelectorAll("[data-uxs]").forEach(h=>{ h.textContent=h.dataset.uxs; delete h.dataset.uxs; h.removeAttribute("aria-label"); }); }

// ---------- apply ----------
function apply(){ const h=document.documentElement; [...h.classList].forEach(c=>{ if(/^ux[ht]-/.test(c)) h.classList.remove(c); });
  if(C.hover&&C.hover!=="off"&&!TOUCH) h.classList.add("uxh-"+C.hover); if(C.text&&C.text!=="off") h.classList.add("uxt-"+C.text);
  unsplit(); splitTitles(); enterSetup(); bgStart(); }
function set(o){ Object.assign(C,o); save(); apply(); paint(); }

// pointer hooks
const HSEL=H;
addEventListener("pointermove",e=>{ const x=e.clientX, y=e.clientY;
  if(C.cursor&&C.cursor!=="off"&&!TOUCH&&e.pointerType==="mouse"){ const now=performance.now(); if(now-lt>16&&Math.hypot(x-lx,y-ly)>3){ ensureFx(); CUR[C.cursor]&&CUR[C.cursor](x,y); lt=now; } }
  if((C.hover==="tilt"||C.hover==="magnet"||C.hover==="spotlight")&&!TOUCH){ const t=e.target&&e.target.closest&&e.target.closest(HSEL); if(t&&!t.closest("#uxpn")){ const r=t.getBoundingClientRect(), u=(x-r.left)/r.width-.5, v=(y-r.top)/r.height-.5;
      if(C.hover==="tilt") t.style.transform=`perspective(700px) rotateY(${u*10}deg) rotateX(${-v*10}deg) translateZ(0)`; else if(C.hover==="magnet") t.style.transform=`translate(${u*10}px,${v*8}px)`; else { t.style.setProperty("--ux-x",(u+.5)*100+"%"); t.style.setProperty("--ux-y",(v+.5)*100+"%"); }
      if(lastT&&lastT!==t) lastT.style.transform=""; lastT=t; } else if(lastT){ lastT.style.transform=""; lastT=null; } }
  if(C.hover==="sparkle"&&!TOUCH){ const t=e.target&&e.target.closest&&e.target.closest(HSEL); if(t&&Math.random()<.25){ ensureFx(); p({x:x+R(-20,20),y:y+R(-20,20),vy:-30,life:.6,s:R(2,4),sh:"tw",c:col("gold")}); } }
  lx=x; ly=y; },{passive:true});
let lastT=null;
addEventListener("pointerdown",e=>{ if(e.target&&e.target.closest&&e.target.closest("#uxpn,#uxbtn")) return; if(e.button) return; if(C.click&&C.click!=="off"&&CLK[C.click]){ ensureFx(); CLK[C.click](e.clientX,e.clientY,e.target); }
  const t=e.target&&e.target.closest&&e.target.closest(".hot,[data-celebrate],#copyUrl,#copy,.copy,[data-copy]"); if(t&&C.celeb&&C.celeb!=="off") celebrate(t); },{passive:true});
let lastCel=0;
function celebrate(el){ const now=Date.now(); if(now-lastCel<1500) return; lastCel=now; ensureFx(); const r=el&&el.getBoundingClientRect?el.getBoundingClientRect():null; const f=CEL[C.celeb]; if(f) f(r?r.left+r.width/2:null,r?r.top+r.height/2:null); }

// ---------- panel ----------
let btn=null, pn=null;
function opts(o,v){ return Object.entries(o).map(([k,n])=>`<option value="${k}" ${k===v?"selected":""}>${n}</option>`).join(""); }
function panelHTML(){ return `<button class="x" aria-label="Закрыть">✕</button><h4>✨ Анимации интерфейса</h4><div class="sub">${count()} эффектов для сайта и лаунчера. Сохраняются в этом браузере.</div>
  <div class="pr">${Object.entries(PRESETS).map(([k,v])=>`<button data-p="${k}" aria-pressed="${C.preset===k}">${v.name}</button>`).join("")}</div>
  ${CATS.map(([k,t,o])=>`<label for="ux_${k}">${t} <span style="opacity:.6">· ${Object.keys(o).length-1}</span></label><div class="rw"><select id="ux_${k}" data-k="${k}">${opts(o,C[k])}</select><button class="pl" data-try="${k}" title="Показать">▶</button></div>`).join("")}
  <label for="ux_int">Сила эффектов: <b>${Math.round(I()*100)}%</b></label><input type="range" id="ux_int" min="0.4" max="1.8" step="0.1" value="${I()}">
  <div class="sub" style="margin-top:10px">Нажмите ▶, чтобы увидеть эффект. ${RM?"В системе включено «меньше движения», поэтому по умолчанию стоит спокойный режим.":""}</div>`; }
function paint(){ if(pn&&!pn.hidden){ pn.innerHTML=panelHTML(); bindPanel(); } }
function bindPanel(){ pn.querySelector(".x").onclick=()=>{ pn.hidden=true; };
  pn.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{ const pr=Object.assign({},PRESETS[b.dataset.p]); delete pr.name; set(Object.assign(pr,{preset:b.dataset.p})); demo("celeb"); });
  pn.querySelectorAll("select[data-k]").forEach(s=>s.onchange=()=>{ set({[s.dataset.k]:s.value,preset:"custom"}); demo(s.dataset.k); });
  pn.querySelectorAll("[data-try]").forEach(b=>b.onclick=()=>demo(b.dataset.try,b));
  const r=pn.querySelector("#ux_int"); r.oninput=()=>{ C.int=+r.value; save(); r.previousElementSibling.querySelector("b").textContent=Math.round(C.int*100)+"%"; }; r.onchange=()=>apply(); }
function demo(k,b){ ensureFx(); const x=innerWidth/2, y=innerHeight/2;
  if(k==="click"&&CLK[C.click]) for(let i=0;i<3;i++) setTimeout(()=>CLK[C.click](x+R(-120,120),y+R(-80,80),null),i*180);
  else if(k==="cursor"&&CUR[C.cursor]){ let t=0; const it=setInterval(()=>{ t+=.06; CUR[C.cursor](x+Math.cos(t*3)*160,y+Math.sin(t*6)*70); lx=x+Math.cos(t*3)*160; ly=y+Math.sin(t*6)*70; if(t>2.4) clearInterval(it); },16); }
  else if(k==="celeb"&&CEL[C.celeb]) CEL[C.celeb](x,y);
  else if(k==="enter"&&C.enter!=="off"){ const els=[...document.querySelectorAll(E)].filter(el=>{ const r=el.getBoundingClientRect(); return r.top<innerHeight&&r.bottom>0&&!el.closest("#uxpn"); }).slice(0,8); els.forEach((el,i)=>{ el.style.setProperty("--ux-dl",i*.06+"s"); reveal(el); }); }
  else if(k==="text"){ unsplit(); splitTitles(); document.querySelectorAll(T).forEach(h=>{ h.style.animation="none"; h.offsetWidth; h.style.animation=""; }); }
  else if(k==="hover"&&b){ b.textContent="✓"; setTimeout(()=>b.textContent="▶",900); } }
function ui(){ if(document.getElementById("uxbtn")) return; btn=document.createElement("button"); btn.id="uxbtn"; btn.type="button"; btn.title="Анимации интерфейса"; btn.setAttribute("aria-label","Анимации интерфейса"); btn.innerHTML="<span>✨</span>";
  pn=document.createElement("div"); pn.id="uxpn"; pn.hidden=true; pn.setAttribute("role","dialog"); pn.setAttribute("aria-label","Анимации интерфейса");
  btn.onclick=()=>{ pn.hidden=!pn.hidden; if(!pn.hidden){ pn.innerHTML=panelHTML(); bindPanel(); } };
  document.body.appendChild(btn); document.body.appendChild(pn);
  addEventListener("keydown",e=>{ if(e.key==="Escape"&&pn&&!pn.hidden) pn.hidden=true; }); }

function boot(){ const s=document.createElement("style"); s.id="ss-uifx"; s.textContent=css; document.head.appendChild(s); ui(); apply(); watch(); }
window.SSUIFX={v:1,get cfg(){ return C; },set,celebrate:(el)=>{ ensureFx(); const f=CEL[C.celeb]; if(f&&C.celeb!=="off") f(); },burst:(k,x,y)=>{ ensureFx(); CLK[k]&&CLK[k](x,y,null); },BG,ENTER,HOVER,CLICK,CURSOR,TEXT,CELEB,PRESETS,count};
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot); else boot();
})();
