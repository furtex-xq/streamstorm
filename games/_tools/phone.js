/* PHONE LAYER: catalog filter on the site, section tabs in the launcher (styles: phone.css) */
(function(){
"use strict";
var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};

/* ---------- site: filter by who plays against whom ---------- */
function catalog(){
  var grid=$("#v-catalog .grid"); if(!grid) return;
  var cards=$$(".card",grid);
  cards.forEach(function(c){ var b=$(".badge.live",c); if(b&&/Новая/.test(b.textContent)) b.classList.add("is-new"); });
  var F=[["Все",null],["🌍 Страны",/стран|^Дуэль$|зодиак|знак/i],["⚔️ Дуэли",/дуэл|2 страны/i],["👥 Команды",/команд|Чат против/i],["👤 Каждый за себя",/сам за себя|Все против/i],["🤝 Все вместе",/Все вместе|Кооператив/i]];
  function tagOf(c){ var t=$(".tag",c); return t?t.textContent.trim():""; }
  var box=document.createElement("div"); box.className="cat-f"; box.setAttribute("role","group"); box.setAttribute("aria-label","Фильтр игр");
  F.forEach(function(f,i){
    var hit=cards.filter(function(c){ return !f[1]||f[1].test(tagOf(c)); }); if(!hit.length) return;
    var b=document.createElement("button"); b.type="button"; b.textContent=f[0]; b.setAttribute("aria-pressed",String(!i));
    var n=document.createElement("small"); n.textContent=hit.length; b.appendChild(n);
    b.onclick=function(){
      $$("button",box).forEach(function(o){ o.setAttribute("aria-pressed",String(o===b)); });
      cards.forEach(function(c){ if(hit.indexOf(c)<0) c.setAttribute("data-off",""); else { c.removeAttribute("data-off"); c.classList.remove("mg-pending"); } });
    };
    box.appendChild(b);
  });
  grid.parentNode.insertBefore(box,grid);
}

/* ---------- launcher: tabs that jump to a section ---------- */
function launcher(){
  var main=$("#main"), grid=main&&main.parentNode, head=$("header.top"); if(!main||!head||!$("#lib")) return;
  document.body.classList.add("ss-l");
  /* первая кнопка возвращает к предпросмотру режимов, остальные прокручивают «Запуск в эфир» к своему шагу */
  var T=[["👀 Режимы",null],["Проверка",function(){return $(".preview-col")}],["Эфир",function(){var h=$("#s1");return h&&h.closest(".step")}],["Подарки",function(){var h=$("#s2");return h&&h.closest(".step")}],["Ссылка",function(){var h=$("#s3");return h&&h.closest(".step")}]];
  var bar=document.createElement("div"); bar.className="ph-tabs"; bar.setAttribute("role","navigation"); bar.setAttribute("aria-label","Разделы лаунчера");
  T.forEach(function(t,i){ var b=document.createElement("button"); b.type="button"; b.textContent=t[0];
    b.onclick=function(){ if(!t[1]){ if(window.toPreview) window.toPreview(); return; }
      var el=t[1](); if(!el) return; var y=i>1?el.getBoundingClientRect().top+scrollY-bar.offsetHeight-18:0;
      scrollTo({top:y,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"}); };
    bar.appendChild(b); });
  head.parentNode.insertBefore(bar,grid);
  var tick=0;
  function mark(){ tick=0; if(!bar.offsetHeight) return;
    var line=bar.offsetHeight+40, on=1;
    T.forEach(function(t,i){ var el=t[1]&&t[1](); if(el&&el.getBoundingClientRect().top<=line) on=i; });
    $$("button",bar).forEach(function(b,i){ b.setAttribute("aria-current",String(i===on)); });
    bar.classList.toggle("stuck",scrollY>head.offsetHeight);
  }
  addEventListener("scroll",function(){ if(!tick) tick=requestAnimationFrame(mark); },{passive:true});
  addEventListener("resize",mark); mark();
  if("ResizeObserver" in window) new ResizeObserver(mark).observe(bar); /* панель появляется вместе с разделом «Запуск» */
}
function boot(){ catalog(); launcher(); }
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot); else boot();
})();
