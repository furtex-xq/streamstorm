/* StreamStorm Tools v1 — shared by the launcher and all games.
 * - Nick filter: hides offensive nicknames (мат, оскорбления, 18+, ненависть, политика, ссылки),
 *   catches tricks like "x.y.й", "fuсk" with Cyrillic letters, digits instead of letters, zalgo.
 * - Chat filter: masks bad words in comments, ignores blocked viewers' commands.
 * - Command aliases: "го" → "!join" etc.
 * - Voice (TTS) engine with a queue, used by the launcher.
 * Games: settings come in the URL as &st=<base64url JSON> (see launcher/GAME-CONTRACT.md §9).
 * Without &st= the safe default is used: filter on, bad parts of nicks hidden.
 * Gifts are never dropped: a blocked or masked viewer's gift still counts, only the name is hidden.
 */
(function(){
"use strict";
if(window.SSTools&&window.SSTools.v) return;

// ---------- normalization ----------
const ZW=new RegExp("["+[[0x300,0x36f],[0x483,0x489],[0x1ab0,0x1aff],[0x1dc0,0x1dff],[0x20d0,0x20ff],[0xfe20,0xfe2f],[0x200b,0x200f],[0x2028,0x202f],[0x2060,0x206f],[0xfeff,0xfeff]].map(([a,b])=>String.fromCharCode(a)+"-"+String.fromCharCode(b)).join("")+"]","g");
const LOOK_CYR={a:"а",b:"в",c:"с",e:"е",h:"н",k:"к",m:"м",o:"о",p:"р",t:"т",x:"х",y:"у",u:"и",n:"п",r:"г",i:"і","0":"о","3":"з","4":"ч","6":"б","1":"и","@":"а","$":"с","9":"д"};
const TRANS_CYR=[["sch","щ"],["shh","щ"],["zh","ж"],["ch","ч"],["sh","ш"],["ya","я"],["ja","я"],["yu","ю"],["ju","ю"],["yo","е"],["jo","е"],["kh","х"],
  ["a","а"],["b","б"],["v","в"],["w","в"],["g","г"],["d","д"],["e","е"],["z","з"],["i","и"],["j","й"],["y","у"],["k","к"],["l","л"],["m","м"],["n","н"],["o","о"],["p","п"],["r","р"],["s","с"],["t","т"],["u","у"],["f","ф"],["h","х"],["x","х"],["c","к"],["q","к"],
  ["0","о"],["3","з"],["4","ч"],["6","б"],["@","а"],["$","с"]];
const LOOK_LAT={"а":"a","в":"b","с":"c","е":"e","н":"h","к":"k","м":"m","о":"o","р":"p","т":"t","х":"x","у":"y","і":"i","ї":"i","0":"o","1":"i","3":"e","4":"a","5":"s","7":"t","@":"a","$":"s","!":"i","|":"i"};
function base(s){
  s=String(s||"");
  try{ s=s.normalize("NFKD"); }catch(e){}
  s=s.replace(ZW,"").toLowerCase().replace(/ё/g,"е").replace(/[ъ]/g,"ь");
  // fancy unicode letters (𝔣𝔲𝔠𝔨, ｆｕｃｋ) mostly fold under NFKD; drop what is left of symbols but keep separators info
  return s;
}
// joins "х у й", "х.у.й", "х_у_й" into one word; keeps real spaces between real words
function tokens(s){
  s=s.replace(/[._\-*~|/\\'"`^+=,:;()[\]{}<>#%&?!…·•]+/g,m=>/[!|]/.test(m)&&m.length===1?m:"").replace(/\s+/g," ").trim();
  const t=s.split(" "), out=[]; let run="";
  for(const w of t){ if([...w].length===1){ run+=w; continue; } if(run){ out.push(run); run=""; } out.push(w); }
  if(run) out.push(run);
  return out.filter(Boolean);
}
const squeeze=s=>s.replace(/(.)\1+/g,"$1");
function cyrLook(w){ let o=""; for(const ch of w) o+=LOOK_CYR[ch]!==undefined?LOOK_CYR[ch]:ch; return o.replace(/[^а-яіїєґ]/g,""); }
function cyrTrans(w){ let o=w; for(const [a,b] of TRANS_CYR) o=o.split(a).join(b); return o.replace(/[^а-яіїєґ]/g,""); }
function lat(w){ let o=""; for(const ch of w) o+=LOOK_LAT[ch]!==undefined?LOOK_LAT[ch]:ch; return o.replace(/[^a-z]/g,""); }
function forms(word){
  const f=new Set(), has=/[a-z0-9@$]/.test(word), hasC=/[а-яіїєґ]/.test(word);
  const c1=hasC?cyrLook(word):""; if(c1){ f.add("c"+c1); f.add("c"+squeeze(c1)); }
  if(has){ const c2=cyrTrans(word); if(c2){ f.add("c"+c2); f.add("c"+squeeze(c2)); } }
  if(has||!hasC){ const l=lat(word); if(l){ f.add("l"+l); f.add("l"+squeeze(l)); } }
  return [...f];
}

// ---------- dictionaries (roots, regex on normalized letters) ----------
// c: Cyrillic forms, l: Latin forms. Lookbehinds keep common words safe (небо, хлебать, корабля, страхую, мандарин).
const CATS={
  mat:{name:"Мат",c:["хуй","хуя(?!н)","хуе[влн]","хуил","хуйн","(?<![а-я])ху[еийяюл]","(на|по|ни|о|за|до|от|вы|ох)ху[еийяю]","пизд","пезд","(?<![лтрнгсдвзб])еб(ан|ат|ал|уч|ун|ло|лан|ля|ли|ну|нут|ош|ырь|ись|ет|ит)","[ауоыи]еб[аулн]","бляд","(?<![а-я])блят","(?<![а-я])бля(?![хш])","^бля$","сук[аиу]","сучк","сучар","мудак","мудил","мудоз","мудач","гандон","гондон","шлюх","шалав","залуп","дроч","манд[аеуы](?!рин|т|ж|ол)","долб[ао]?е","курв","(?<![а-я])хер(?!сон|увим|ес)","(на|по|ни)хер","срак","говн","жоп[аеуы]","пидр","пидор","пидар","педик","(?<![а-я])чмо(?!к)","чмошн","уебан","уеб[оа]?к","ебло","ебуч"],
       l:["fuck","fuk","fck","fuq","phuck","shit","sh1t","bitch","biatch","(?<![s])cunt","asshole","motherf","wank","dickhead","(?<![a-z])dick(?!ens|son|ey)","(?<![a-z])cock(?!tail|roach|pit|er|atoo)","pussy","bastard","bollock","twat","prick","huy","xuy","xyu","pizd","pizda","(?<![a-z])eban","blyat","blyad","suka(?!r)","pidor","pidar","mudak","gandon","zalup"]},
  insult:{name:"Оскорбления",c:["дебил","идиот","дегенерат","даун(?!лоад)","урод(?!ин)","тупорыл","(?<![а-я])лох(?!матый)","чурк","(?<![а-я])хач(?!апур|атур)","(?<![а-я])жид(?!к)","хохол","хохл","кацап","москал","рашист","ватник","укроп(?!а$)","негр","черномаз","нигер","нигга","пидорас","петух"],
          l:["retard","faggot","(?<![a-z])fag(?!er)","nigg","n1gg","nlgg","idiot","moron","loser","dumbass","whore","slut","(?<![a-z])hoe(?![a-z])","tranny"]},
  adult:{name:"18+",c:["порн","секс","сиськ","(?<![а-я])сиси(?![а-я])","голая","голые","интим","минет","(?<![а-я])анал(?!из|ог|ит)","вагин","пенис","член(?!ств|ск)","(?<!с)трах(?!ей|ея)","шлюш","эскорт","онлифанс"],
         l:["porn","p0rn","xxx","(?<![a-z])sex","nude","nudes","onlyfans","boobs","tits","horny","hentai","nsfw","escort","milf","(?<![a-z])anal(?!y)","penis","vagina","blowjob"]},
  hate:{name:"Ненависть",c:["гитлер","хайль","фашист","нацист","зиг(?!заг|мунд)","свастик","террор","убейся","самоуб"],
        l:["nazi","hitler","heil","siegheil","swastik","kkk","whitepower","(?<![a-z])isis","terror","killyourself","kys(?![a-z])"],raw:["1488","14/88","卐","卍"]},
  politics:{name:"Политика",c:["путин","зеленск","лукашенк","навальн","байден","трамп","шойгу","пригожин","кадыров","(?<![а-я])зов(?![а-я])","сво(?![а-я])","войн","спецоперац","хунт"],
            phrase:["славаукраин","славароссии","славанации","героямслава","славаросии","нетвойне"],l:["putin","zelensk","lukashenk","navaln","biden","trump","kadyrov","prigozhin","(?<![a-z])zov(?![a-z])","zvzv","slavaukrain","slavarossii","(?<![a-z])war(?!d|m|n|ri|e|s|ior|p|t|lock|zone)"]},
  links:{name:"Ссылки и реклама",raw:["http","www.","t.me/","tg://",".com",".ru/",".net/",".gg/",".ly/","discord.gg","instagram.com","youtube.com","youtu.be","onlyfans"]}
};
const CAT_IDS=Object.keys(CATS);
const RX={};
for(const id of CAT_IDS){ const c=CATS[id]; RX[id]={c:c.c?new RegExp(c.c.join("|")):null,l:c.l?new RegExp(c.l.join("|")):null,raw:c.raw||[]}; }

// ---------- config ----------
const DEF={
  f:{on:1,mode:"part",cats:["mat","insult","adult","hate","politics","links"],words:[],allow:[],block:[],chat:1,len:20},
  a:[], // aliases [["го","!join"],["+","!join"]]
  m:{spam:1,flood:6}, // automod: identical repeats within 8 s are dropped; more than `flood` comments per 10 s from one viewer are ignored
  h:{goal:null,top:0,fol:1,keys:1,quiz:0,ev:"",season:0,battle:null,rc:"",sub:null,ach:0} // HUD in games (+ ssplus.js: rc phone remote room, sub subathon timer, ach viewer badges): goal {type:likes|coins|follows|gift|boss, n, gift, title, next}, top 0|1 top-3|2 king of the hill, follow toast, hotkeys, quiz every N min, seasonal event
};
function clone(o){ return JSON.parse(JSON.stringify(o)); }
function merge(cfg){
  const o=clone(DEF); cfg=cfg||{};
  if(cfg.f) for(const k in cfg.f) if(cfg.f[k]!==undefined) o.f[k]=cfg.f[k];
  if(Array.isArray(cfg.a)) o.a=cfg.a.filter(x=>Array.isArray(x)&&x[0]&&x[1]).map(x=>[String(x[0]).toLowerCase().trim(),String(x[1]).trim()]);
  if(cfg.m) for(const k in cfg.m) if(cfg.m[k]!==undefined) o.m[k]=cfg.m[k];
  if(cfg.h) for(const k in cfg.h) if(cfg.h[k]!==undefined) o.h[k]=cfg.h[k];
  if(o.h.goal&&!(+o.h.goal.n>0)) o.h.goal=null;
  o.f.words=(o.f.words||[]).map(w=>base(w).replace(/\s+/g,"")).filter(w=>w.length>=2);
  o.f.allow=(o.f.allow||[]).map(w=>base(w).replace(/\s+/g,"")).filter(Boolean);
  o.f.block=(o.f.block||[]).map(w=>String(w).toLowerCase().replace(/^@/,"").trim()).filter(Boolean);
  o.f.len=Math.max(8,Math.min(30,+o.f.len||20));
  return o;
}
function b64e(str){ const b=new TextEncoder().encode(str); let s=""; for(const x of b) s+=String.fromCharCode(x); return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""); }
function b64d(str){ str=String(str).replace(/-/g,"+").replace(/_/g,"/"); while(str.length%4) str+="="; const s=atob(str), b=new Uint8Array(s.length); for(let i=0;i<s.length;i++) b[i]=s.charCodeAt(i); return new TextDecoder().decode(b); }
// minimal diff vs defaults, so short links stay short; "" = defaults
function encode(cfg){
  const m=merge(cfg), out={}, f={};
  for(const k in DEF.f){ const a=JSON.stringify(m.f[k]), b=JSON.stringify(DEF.f[k]); if(a!==b) f[k]=m.f[k]; }
  if(Object.keys(f).length) out.f=f;
  for(const g of ["m","h"]){ const x={}; for(const k in DEF[g]){ if(JSON.stringify(m[g][k])!==JSON.stringify(DEF[g][k])) x[k]=m[g][k]; } if(Object.keys(x).length) out[g]=x; }
  if(m.a.length) out.a=m.a;
  return Object.keys(out).length?b64e(JSON.stringify(out)):"";
}
function decode(s){ try{ return s?JSON.parse(b64d(s)):{}; }catch(e){ return {}; } }

// ---------- detection ----------
let C=merge({});
function setConfig(cfg){ C=merge(cfg); return C; }
function findBad(text,cats){
  cats=cats||C.f.cats; const raw=base(text);
  for(const id of cats){ const r=RX[id]; if(!r) continue; for(const p of r.raw) if(raw.includes(p)) return id; }
  const glued=cyrTrans(cyrLook(tokens(raw).join("")));
  for(const id of cats){ const ph=CATS[id].phrase; if(ph&&ph.some(p=>glued.includes(p))) return id; }
  for(const w of tokens(raw)){
    const fs=forms(w); const flat=fs.map(x=>x.slice(1));
    if(C.f.allow.length&&flat.some(x=>C.f.allow.includes(x))) continue;
    for(const x of fs){ const kind=x[0], s=x.slice(1);
      for(const id of cats){ const r=RX[id]; if(!r) continue; const re=kind==="c"?r.c:r.l; if(re&&re.test(s)) return id; }
      for(const cw of C.f.words) if(s.includes(cw)||s.includes(cyrLook(cw))||s.includes(lat(cw))) return "custom";
    }
  }
  return null;
}
function hash(s){ let h=2166136261; for(const ch of String(s)) h=Math.imul(h^ch.charCodeAt(0),16777619); return (h>>>0)%9000+1000; }
function clean(name,len){
  let s=String(name||""); try{ s=s.normalize("NFKC"); }catch(e){}
  s=s.replace(ZW,"").replace(/[\u0000-\u001f\u007f]/g,"").replace(/\s+/g," ").trim();
  const a=[...s]; return a.length>len?a.slice(0,len-1).join("")+"…":a.join("");
}
function maskWord(w){ const a=[...w]; return a[0]+"***"; }
function isBlocked(id,name){
  if(!C.f.block.length) return false;
  const a=String(id||"").toLowerCase().replace(/^@/,""), b=String(name||"").toLowerCase().replace(/^@/,"");
  return C.f.block.includes(a)||C.f.block.includes(b);
}
// → {name, masked, blocked, reason}
function filterName(name,id){
  const nm=clean(name||id||"Зритель",C.f.len);
  if(!C.f.on) return {name:nm,masked:false,blocked:false};
  if(isBlocked(id,name)) return {name:"Скрыт",masked:true,blocked:true,reason:"block"};
  if(C.f.mode==="all") return {name:"Зритель "+hash(id||name),masked:true,blocked:false,reason:"privacy"};
  const why=findBad(nm)||(id&&id!==name?findBad(String(id)):null);
  if(!why) return {name:nm,masked:false,blocked:false};
  if(C.f.mode==="viewer") return {name:"Зритель "+hash(id||name),masked:true,reason:why};
  if(C.f.mode==="stars") return {name:maskWord(nm),masked:true,reason:why};
  // part: mask only the bad words; a glued bad nick becomes "Зритель NNNN"
  const parts=nm.split(" "), out=parts.map(w=>findBad(w)?maskWord(w):w), res=out.join(" ");
  if(findBad(res.replace(/\*\*\*/g,""))||out.every(w=>/\*\*\*$/.test(w))) return {name:"Зритель "+hash(id||name),masked:true,reason:why};
  return {name:res,masked:true,reason:why};
}
function filterText(text){
  const t=String(text||"");
  if(!C.f.on||!C.f.chat) return {text:t,bad:null};
  const why=findBad(t); if(!why) return {text:t,bad:null};
  const out=t.split(/(\s+)/).map(w=>/\s/.test(w)||!w?w:(findBad(w)?maskWord(w):w)).join("");
  return {text:out,bad:why};
}
function alias(text){
  const t=String(text||"").trim(), l=t.toLowerCase();
  for(const [a,cmd] of C.a){ if(l===a) return cmd; if(l.startsWith(a+" ")) return cmd+t.slice(a.length); }
  return t;
}

// ---------- games: filter raw events before the game sees them ----------
// handles TikFinity {event,data} and launcher {type,user,gift,likes,text}
const spamLast=new Map(), spamRate=new Map();
// true = drop this comment (same text again within 8 s, or a flood)
function spam(id,text){
  if(!C.m.spam) return false;
  const now=Date.now(), k=String(id), t=String(text||"").trim().toLowerCase();
  const l=spamLast.get(k); spamLast.set(k,{t,at:now});
  if(spamLast.size>3000) spamLast.clear();
  const r=(spamRate.get(k)||[]).filter(x=>now-x<10000); r.push(now); spamRate.set(k,r);
  if(spamRate.size>3000) spamRate.clear();
  if(C.m.flood>0&&r.length>C.m.flood) return true;
  return !!(l&&l.t===t&&now-l.at<8000);
}
const streak=new Map(); let tapFn=null;
// msgId is unique per TikTok message: if the same gift message arrives again it is dropped, otherwise a finished combo would count twice.
const giftIds=new Set(); function dupGift(d){ const m=d.msgId?String(d.msgId):""; if(!m||m==="0") return false; if(giftIds.has(m)) return true; giftIds.add(m); if(giftIds.size>4000) giftIds.delete(giftIds.values().next().value); return false; }
const taps=[]; function tap(e){ if(tapFn) try{ tapFn(e); }catch(_){} for(const f of taps) try{ f(e); }catch(_){} try{ window.dispatchEvent(new CustomEvent("ss:tap",{detail:e})); }catch(_){} } // ss:tap feeds fxpack.js (stream animations)
// x2 bonus (phone remote / voice command): gifts and likes count twice in the game while it lasts
let boostUntil=0; function boostOn(){ return Date.now()<boostUntil; }
function apply(msg){
  if(!msg||typeof msg!=="object") return msg;
  try{
    msg=JSON.parse(JSON.stringify(msg));
    if(msg.type&&msg.user&&!msg.data){ // launcher format
      const r=filterName(msg.user.name,msg.user.id); msg.user.name=r.name;
      const u={id:String(msg.user.id||""),name:r.name,avatar:msg.user.avatar||null};
      if(msg.type==="comment"){ if(r.blocked||spam(u.id,msg.text)) return null; msg.text=alias(filterText(msg.text).text); tap({type:"chat",u,text:msg.text}); }
      if(msg.type==="like"){ if(r.blocked) return null; tap({type:"like",u,n:+msg.likes||1}); if(boostOn()) msg.likes=(+msg.likes||1)*2; }
      if(msg.type==="gift"&&msg.gift){ const n=Math.max(1,+msg.gift.count||1); if(boostOn()) msg.gift.count=n*2; tap({type:"gift",u,coins:(+msg.gift.coins||1)*n,count:n,gift:String(msg.gift.name||"")}); }
      if(msg.type==="follow") tap({type:"follow",u});
      if(msg.type==="share"||msg.type==="join") tap({type:msg.type,u});
      return msg;
    }
    const ev=String(msg.event||msg.type||"").toLowerCase(), d=msg.data||msg, uu=d.user||{};
    const id=String(d.uniqueId||d.userId||uu.uniqueId||""), nm=d.nickname||uu.nickname||d.uniqueId||uu.uniqueId||"";
    const r=filterName(nm,id);
    if(r.masked||nm){ d.nickname=r.name; if(d.user&&typeof d.user==="object") d.user.nickname=r.name; }
    const u={id,name:r.name,avatar:d.profilePictureUrl||uu.profilePictureUrl||null};
    if(ev==="chat"||ev==="comment"){ if(r.blocked||spam(id,d.comment)) return null; d.comment=alias(filterText(d.comment).text); tap({type:"chat",u,text:d.comment}); }
    if(ev==="like"){ if(r.blocked) return null; tap({type:"like",u,n:Math.min(500,+d.likeCount||1)}); if(boostOn()) d.likeCount=(+d.likeCount||1)*2; }
    if(ev==="follow") tap({type:"follow",u});
    if(ev==="share") tap({type:"share",u});
    if(ev==="member"||ev==="join") tap({type:"join",u});
    if(ev==="gift"){ if(dupGift(d)) return null; let n=+d.repeatCount||1;
      if(+d.giftType===1){ const k=id+"|"+(d.giftId||d.giftName), prev=streak.get(k)||0; n=(prev>0&&n>=prev)?n-prev:n; if(d.repeatEnd) streak.delete(k); else streak.set(k,+d.repeatCount||1); }
      if(n>0) tap({type:"gift",u,coins:(+d.diamondCount||1)*n,count:n,gift:String(d.giftName||"")});
      if(boostOn()){ if(n<=0) return null; d.giftType=0; d.repeatEnd=true; d.repeatCount=n*2; } }
    return msg;
  }catch(e){ return msg; }
}
let installed=false;
function install(){
  if(installed||typeof window.handleRaw!=="function") return;
  const oh=window.handleRaw; installed=true;
  const wrap=function(msg){ const m=apply(msg); if(m===null) return; return oh.call(this,m); };
  wrap.__sst=1; window.handleRaw=wrap;
}

// ---------- voice (TTS) ----------
function Voice(opts){
  this.o=Object.assign({on:false,voice:"",rate:1,pitch:1,vol:1,max:12,len:160},opts||{});
  this.q=[]; this.busy=false; this.paused=false; this.onchange=null; this.cur=null;
}
Voice.supported=()=>typeof window.speechSynthesis!=="undefined"&&typeof window.SpeechSynthesisUtterance!=="undefined";
Voice.list=()=>Voice.supported()?speechSynthesis.getVoices():[];
Voice.prototype.set=function(o){ Object.assign(this.o,o||{}); };
// engine: "browser" (speechSynthesis) | "neural" (Piper in the browser) | "server" (own local TTS) — the last two need voicepack.js
Voice.prototype.audio=function(){ return (this.o.engine==="neural"||this.o.engine==="server")&&!!window.SSVoice; };
Voice.prototype.ok=function(){ return this.audio()||Voice.supported(); };
Voice.prototype.say=function(text,prio){
  if(!this.ok()) return false;
  text=String(text||"").replace(/\s+/g," ").trim(); if(!text) return false;
  const a=[...text]; if(a.length>this.o.len) text=a.slice(0,this.o.len).join("")+"…";
  const item={text,prio:+prio||0,t:Date.now()};
  if(item.prio>0){ const i=this.q.findIndex(x=>x.prio<item.prio); if(i<0) this.q.push(item); else this.q.splice(i,0,item); } else this.q.push(item);
  while(this.q.length>this.o.max){ // drop the oldest low-priority line
    let k=-1,lo=1e9; this.q.forEach((x,i)=>{ if(x.prio<lo){ lo=x.prio; k=i; } }); this.q.splice(k<0?0:k,1); }
  if(this.audio()&&!item.p){ item.p=window.SSVoice.synth(item.text,this.o); item.p.catch(()=>{}); }
  this._emit(); this._next(); return true;
};
Voice.prototype._pick=function(){
  const vs=Voice.list(); if(!vs.length) return null;
  return vs.find(v=>v.voiceURI===this.o.voice)||vs.find(v=>/^ru/i.test(v.lang)&&/google|natural|online/i.test(v.name))||vs.find(v=>/^ru/i.test(v.lang))||vs.find(v=>v.default)||vs[0];
};
Voice.prototype._next=function(){
  if(this.busy||this.paused||!this.q.length) return;
  if(this.audio()||this.q[0].p) return this._nextAudio();
  const it=this.q.shift(), u=new SpeechSynthesisUtterance(it.text), v=this._pick();
  if(v){ u.voice=v; u.lang=v.lang; } else u.lang="ru-RU";
  u.rate=+this.o.rate||1; u.pitch=+this.o.pitch||1; u.volume=Math.max(0,Math.min(1,+this.o.vol));
  this.busy=true; this.cur=it; this._emit();
  const done=()=>{ if(this.cur!==it) return; clearTimeout(this._wd); this.busy=false; this.cur=null; this._emit(); setTimeout(()=>this._next(),120); };
  u.onend=done; u.onerror=done;
  // Chrome sometimes never fires onend: watchdog by text length
  this._wd=setTimeout(done,Math.min(30000,2500+it.text.length*120/(+this.o.rate||1)));
  try{ speechSynthesis.speak(u); }catch(e){ done(); }
};
Voice.prototype._nextAudio=function(){
  const it=this.q.shift(); this.busy=true; this.cur=it; this._emit();
  const SV=window.SSVoice, done=()=>{ if(this.cur!==it) return; this.busy=false; this.cur=null; this._emit(); setTimeout(()=>this._next(),90); };
  const p=it.p||(SV?SV.synth(it.text,this.o):Promise.reject());
  p.then(b=>{ if(this.cur!==it) return; return SV.play(b,{vol:this.o.vol,playRate:this.o.engine==="server"?this.o.rate:1,sink:this.o.sink}); })
   .catch(()=>{ // neural/server failed: say it with the browser voice so no thanks is lost
     if(this.cur!==it||!Voice.supported()) return;
     return new Promise(r=>{ try{ const u=new SpeechSynthesisUtterance(it.text), v=this._pick(); if(v){ u.voice=v; u.lang=v.lang; } u.rate=+this.o.rate||1; u.volume=Math.max(0,Math.min(1,+this.o.vol)); u.onend=r; u.onerror=r; setTimeout(r,Math.min(30000,2500+it.text.length*120)); speechSynthesis.speak(u); }catch(e){ r(); } });
   }).then(done,done);
};
Voice.prototype.skip=function(){ try{ speechSynthesis.cancel(); }catch(e){} try{ window.SSVoice&&window.SSVoice.stop(); }catch(e){} const it=this.cur; this.cur=null; this.busy=false; clearTimeout(this._wd); this._emit(); setTimeout(()=>this._next(),80); return it; };
Voice.prototype.clear=function(){ this.q=[]; this.skip(); };
Voice.prototype.pause=function(p){ this.paused=p===undefined?!this.paused:!!p; if(this.paused){ try{ speechSynthesis.cancel(); }catch(e){} try{ window.SSVoice&&window.SSVoice.stop(); }catch(e){} if(this.cur){ this.q.unshift(this.cur); } this.cur=null; this.busy=false; clearTimeout(this._wd); } this._emit(); this._next(); };
Voice.prototype._emit=function(){ try{ this.onchange&&this.onchange(this); }catch(e){} };

// text helpers for speech: links → «ссылка», emoji out, «ааааа» → «ааа», CAPS → normal
function speakable(t){
  t=String(t||""); { const L=t.replace(/[^A-Za-zА-Яа-яЁё]/g,""), U=L.replace(/[^A-ZА-ЯЁ]/g,""); if(L.length>6&&U.length/L.length>.7) t=t.toLowerCase(); }
  t=t.replace(/https?:\/\/\S+|www\.\S+/gi," ссылка ").replace(/@(\w+)/g,"$1");
  try{ t=t.replace(/\p{Extended_Pictographic}|\p{Emoji_Modifier}|\u200d|\ufe0f/gu," "); }catch(e){}
  t=t.replace(/(.)\1{3,}/g,"$1$1$1").replace(/([!?.])\1+/g,"$1").replace(/[_*#~`|<>]/g," ").replace(/\s+/g," ").trim();
  return t;
}

// ---------- sound alerts (WebAudio, no files) ----------
let actx=null;
function chime(tier,vol){
  try{ actx=actx||new (window.AudioContext||window.webkitAudioContext)(); if(actx.state==="suspended") actx.resume();
    const now=actx.currentTime, g=actx.createGain(); g.connect(actx.destination); g.gain.value=Math.max(0,Math.min(1,vol==null?.6:+vol));
    const seq=tier>=3?[523.25,659.25,783.99,1046.5,1318.5]:tier===2?[587.33,880,1174.66]:[880,1318.5];
    seq.forEach((f,i)=>{ const o=actx.createOscillator(), e=actx.createGain(); o.type=i%2?"triangle":"sine"; o.frequency.value=f;
      const t0=now+i*(tier>=3?.11:.09); e.gain.setValueAtTime(0,t0); e.gain.linearRampToValueAtTime(.32,t0+.015); e.gain.exponentialRampToValueAtTime(.001,t0+(tier>=3?.9:.5));
      o.connect(e); e.connect(g); o.start(t0); o.stop(t0+1); });
  }catch(e){}
}

// ---------- HUD in games: goal / stream boss, top-3 or king of the hill, follow toast, quiz, prize card, seasonal events, host hotkeys ----------
// Strip y 152..198 (1080×1920 frame): under TikTok's top zone (150 px), above the game stage (200 px), left of the right zone (110 px).
// Quiz card y 214..380 (over the game title for ~20 s), prize card in the middle of the stage for 8 s.
function plural(n,f){ n=Math.abs(n)%100; const n1=n%10; return n>10&&n<20?f[2]:n1>1&&n1<5?f[1]:n1===1?f[0]:f[2]; }
const GOALS={likes:{ic:"❤",f:["лайк","лайка","лайков"]},coins:{ic:"🪙",f:["монета","монеты","монет"]},follows:{ic:"➕",f:["подписка","подписки","подписок"]},gift:{ic:"🎁",f:["подарок","подарка","подарков"]},boss:{ic:"👹",f:["HP","HP","HP"]},svc:{ic:"🎙",f:["HP","HP","HP"]}};
function fmt(n){ n=Math.round(n); return n>=10000?(n/1000).toFixed(n>=100000?0:1).replace(".0","")+"K":String(n).replace(/\B(?=(\d{3})+(?!\d))/g," "); }
const escH=t=>String(t==null?"":t).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const HUD={st:null,el:null};
function hudStore(){ try{ return JSON.parse(localStorage.getItem("sst_hud_v1")||"null"); }catch(e){ return null; } }
function hudSave(){ try{ localStorage.setItem("sst_hud_v1",JSON.stringify(HUD.st)); }catch(e){} }
function hudSig(){ let g=(location.pathname.match(/games\/([^/]+)/)||[])[1]||""; try{ if(new URLSearchParams(location.search).has("plist")) g="playlist"; }catch(e){} return JSON.stringify([C.h.goal,g]); }
function hudReset(){ HUD.st={sig:hudSig(),t:Date.now(),v:0,lvl:0,done:0,top:{},chat:{},quiz:{},king:""}; hudSave(); hudDraw(); }
// video window of this page: "h" on top (1036×432 at y 116), "v" on the right, "" none
function ytLayout(){ const q=location.search; if(!/[?&]bg=youtube/.test(q)) return ""; let d=q; try{ d=decodeURIComponent(q); }catch(e){} return /[?&]bgo=v/.test(q)||/\/shorts\//i.test(d)?"v":"h"; }
function hudInit(){
  const h=C.h; if(!h.goal&&!h.top&&!h.fol&&!h.keys&&!h.quiz&&!h.ev&&!h.season&&!h.battle&&!h.rc&&!h.sub&&!h.ach) return;
  const old=hudStore(); HUD.st=(old&&old.sig===hudSig()&&Date.now()-old.t<6*3600e3)?old:null; if(!HUD.st) hudReset();
  const st=HUD.st; st.chat=st.chat||{}; st.quiz=st.quiz||{}; st.king=st.king||"";
  const css=document.createElement("style"); css.id="sst-css";
  css.textContent=`#sst{position:fixed;left:0;top:0;width:1080px;height:1920px;transform-origin:0 0;pointer-events:none;z-index:2147480000;font-family:Unbounded,Manrope,"Segoe UI",system-ui,sans-serif;color:#fff}
#sst .bar{position:absolute;top:152px;height:46px;display:flex;align-items:center;gap:12px;padding:0 16px 0 10px;border-radius:23px;background:linear-gradient(180deg,rgba(26,16,58,.92),rgba(10,7,24,.92));box-shadow:0 6px 20px rgba(0,0,0,.45),inset 0 0 0 1.5px rgba(167,139,250,.55);box-sizing:border-box;transition:transform .35s cubic-bezier(.2,.9,.3,1.2),opacity .3s}
#sst .goal .ic{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(255,43,214,.22);font-size:20px;flex:none}
#sst .goal .tx{font-weight:800;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:46%}
#sst .goal .tr{flex:1;height:16px;border-radius:8px;background:rgba(255,255,255,.1);overflow:hidden;position:relative;min-width:60px}
#sst .goal .fl{position:absolute;inset:0 auto 0 0;width:0;border-radius:8px;background:linear-gradient(90deg,#22d3ee,#8b5cf6 45%,#ff2bd6 75%,#fbbf24);box-shadow:0 0 14px rgba(255,43,214,.7);transition:width .6s cubic-bezier(.2,.8,.2,1)}
#sst .goal .nm{font-weight:800;font-size:16px;white-space:nowrap;font-variant-numeric:tabular-nums;color:#e9e5ff}
#sst .goal.win{box-shadow:0 0 0 2px #fbbf24,0 0 34px rgba(251,191,36,.75)}
#sst .goal.win .fl{background:linear-gradient(90deg,#fbbf24,#fde68a,#fbbf24)}
#sst .goal.boss{box-shadow:0 6px 20px rgba(0,0,0,.45),inset 0 0 0 1.5px rgba(248,113,113,.7)}
#sst .goal.boss .ic{background:rgba(248,113,113,.28)}
#sst .goal.boss .fl{background:linear-gradient(90deg,#7f1d1d,#ef4444 55%,#fb923c);box-shadow:0 0 14px rgba(239,68,68,.75)}
#sst .goal.svc{box-shadow:0 6px 20px rgba(0,0,0,.45),inset 0 0 0 1.5px rgba(52,211,153,.7)}
#sst .goal.svc .ic{background:rgba(52,211,153,.25)}
#sst .goal.svc .fl{background:linear-gradient(90deg,#ef4444,#f59e0b 35%,#34d399 70%,#22d3ee);box-shadow:0 0 14px rgba(52,211,153,.6)}
#sst .bat{position:absolute;top:152px;left:24px;width:936px;height:46px;display:flex;align-items:center;gap:10px;padding:0 12px;border-radius:23px;box-sizing:border-box;background:linear-gradient(180deg,rgba(26,16,58,.95),rgba(10,7,24,.95));box-shadow:0 6px 20px rgba(0,0,0,.45),inset 0 0 0 1.5px rgba(255,43,214,.6)}
#sst .bat .me,#sst .bat .op{font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px}
#sst .bat .sc{font-size:18px;font-weight:900;font-variant-numeric:tabular-nums;min-width:56px;text-align:center}
#sst .bat .tr{flex:1;height:18px;border-radius:9px;background:#22d3ee;position:relative;overflow:hidden;box-shadow:0 0 12px rgba(34,211,238,.5)}
#sst .bat .tr i{position:absolute;inset:0 auto 0 0;width:50%;background:linear-gradient(90deg,#ff2bd6,#f472b6);box-shadow:0 0 14px rgba(255,43,214,.8);transition:width .6s cubic-bezier(.2,.8,.2,1)}
#sst .bat .tm{position:absolute;left:50%;top:-14px;transform:translateX(-50%);font-size:14px;font-weight:900;padding:2px 10px;border-radius:10px;background:#0a0718;box-shadow:inset 0 0 0 1.5px #ff2bd6;white-space:nowrap}
#sst .goal.hit{animation:sstHit .28s}
@keyframes sstHit{30%{transform:translateX(-6px)}60%{transform:translateX(5px)}}
#sst .crit{position:absolute;top:120px;font-weight:900;font-size:30px;color:#fde047;text-shadow:0 0 14px rgba(239,68,68,.9),0 3px 0 #7f1d1d;animation:sstCrit 1.1s ease-out forwards;white-space:nowrap}
@keyframes sstCrit{0%{transform:translateY(20px) scale(.6);opacity:0}20%{transform:translateY(0) scale(1.15);opacity:1}100%{transform:translateY(-40px) scale(1);opacity:0}}
#sst .top .ch{display:flex;align-items:center;gap:6px;min-width:0;flex:1}
#sst .top .md{font-size:20px;flex:none}
#sst .top .av{width:28px;height:28px;border-radius:50%;flex:none;background:#3b2a7a center/cover;display:grid;place-items:center;font-size:14px;font-weight:800}
#sst .top .nn{font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
#sst .top .cc{font-size:12px;font-weight:800;color:#fbbf24;flex:none}
#sst .top .em{font-size:14px;color:#c4b5fd;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#sst .top.king{box-shadow:0 6px 20px rgba(0,0,0,.45),inset 0 0 0 1.5px rgba(251,191,36,.75)}
#sst .top.king .nn{font-size:16px}
#sst .top .bt{font-size:12px;font-weight:700;color:#c4b5fd;white-space:nowrap;flex:none}
#sst .toast{position:absolute;top:152px;left:24px;right:120px;height:46px;border-radius:23px;display:flex;align-items:center;justify-content:center;gap:10px;font-weight:800;font-size:20px;background:linear-gradient(100deg,#7c4dff,#ff2bd6);box-shadow:0 8px 30px rgba(255,43,214,.55);transform:translateY(-70px);opacity:0;transition:transform .45s cubic-bezier(.2,.9,.3,1.25),opacity .3s;white-space:nowrap;overflow:hidden}
#sst .toast.on{transform:none;opacity:1}
#sst .quiz{position:absolute;top:212px;left:60px;right:150px;padding:16px 22px 14px;border-radius:24px;background:linear-gradient(160deg,rgba(40,22,92,.96),rgba(12,8,30,.96));box-shadow:0 14px 40px rgba(0,0,0,.55),inset 0 0 0 2px rgba(34,211,238,.6);transform:translateY(-30px) scale(.96);opacity:0;transition:transform .45s cubic-bezier(.2,.9,.3,1.25),opacity .35s}
#sst .quiz.on{transform:none;opacity:1}
#sst .quiz .lb{font-size:15px;font-weight:800;letter-spacing:.12em;color:#67e8f9}
#sst .quiz .q{font-size:30px;font-weight:800;line-height:1.2;margin:8px 0 10px}
#sst .quiz .ft{display:flex;align-items:center;gap:14px;font-size:16px;font-weight:700;color:#c4b5fd}
#sst .quiz .tm{flex:1;height:10px;border-radius:5px;background:rgba(255,255,255,.12);overflow:hidden}
#sst .quiz .tm i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#22d3ee,#8b5cf6,#ff2bd6);transform-origin:0 50%}
#sst .quiz.ok{box-shadow:0 14px 40px rgba(0,0,0,.55),inset 0 0 0 2px #34d399,0 0 40px rgba(52,211,153,.45)}
#sst .prize{position:absolute;top:560px;left:110px;right:200px;padding:30px 30px 26px;border-radius:32px;text-align:center;background:radial-gradient(120% 90% at 50% 0%,rgba(251,191,36,.28),rgba(0,0,0,0) 60%),linear-gradient(170deg,rgba(40,22,92,.97),rgba(10,7,24,.97));box-shadow:0 20px 70px rgba(0,0,0,.6),inset 0 0 0 2px rgba(251,191,36,.75),0 0 60px rgba(251,191,36,.35);transform:scale(.8);opacity:0;transition:transform .5s cubic-bezier(.2,.9,.3,1.3),opacity .35s}
#sst .prize.on{transform:none;opacity:1}
#sst .prize .lb{font-size:20px;font-weight:900;letter-spacing:.1em;color:#fde68a}
#sst .prize .av{width:150px;height:150px;border-radius:50%;margin:18px auto 12px;background:#3b2a7a center/cover;display:grid;place-items:center;font-size:64px;font-weight:900;box-shadow:0 0 0 6px #fbbf24,0 0 40px rgba(251,191,36,.6)}
#sst .prize .nm{font-size:44px;font-weight:900;line-height:1.1;word-break:break-word}
#sst .prize .cc{font-size:24px;font-weight:800;color:#fbbf24;margin-top:6px}
#sst .prize .rw{display:flex;justify-content:space-between;gap:12px;margin-top:12px;padding:12px 16px;border-radius:16px;background:rgba(255,255,255,.06);font-size:19px;font-weight:700;text-align:left}
#sst .prize table{width:100%;border-collapse:collapse;margin-top:10px;font-size:20px;text-align:left}
#sst .prize td{padding:7px 8px;border-top:1px solid rgba(255,255,255,.08);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:330px}
#sst .prize td.r{color:#c4b5fd;font-size:15px;font-weight:700}
#sst .prize td.p{text-align:right;color:#fbbf24;font-weight:900}
#sst .prize .sub{font-size:16px;font-weight:800;letter-spacing:.1em;color:#67e8f9;margin-top:18px;text-align:left}
#sst .prize .rw b{color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:55%}
#sst .pause{position:absolute;inset:0;display:none;place-items:center;background:rgba(6,4,16,.55)}
#sst .pause b{font-size:88px;font-weight:900;letter-spacing:.06em;text-shadow:0 0 40px rgba(255,43,214,.8)}
#sst .pause.on{display:grid}
#sst canvas{position:absolute;inset:0;width:1080px;height:1920px}
/* stream with a video window (bg=youtube): nothing may lie on the player, so the HUD moves to the title row under it (yh) or stays left of the vertical window (yv) */
#sst.yh .bar,#sst.yh .bat{top:571px;height:92px;border-radius:46px;gap:18px;padding:0 28px 0 18px;background:linear-gradient(180deg,#2a1560,#12082e)}
#sst.yh .bat{left:70px;width:940px}
#sst.yh .goal .ic{width:62px;height:62px;font-size:36px}#sst.yh .goal .tx{font-size:28px}#sst.yh .goal .nm{font-size:26px}#sst.yh .goal .tr{height:24px;border-radius:12px}#sst.yh .goal .fl{border-radius:12px}
#sst.yh .top .md{font-size:34px}#sst.yh .top .av{width:50px;height:50px;font-size:24px}#sst.yh .top .nn,#sst.yh .top.king .nn{font-size:25px}#sst.yh .top .cc{font-size:22px}#sst.yh .top .em,#sst.yh .top .bt{font-size:24px}
#sst.yh .bat .me,#sst.yh .bat .op{font-size:26px;max-width:230px}#sst.yh .bat .sc{font-size:32px;min-width:80px}#sst.yh .bat .tr{height:28px;border-radius:14px}#sst.yh .bat .tm{font-size:20px}
#sst.yh.two .bar{height:49px;border-radius:25px;padding:0 18px 0 8px;gap:12px}#sst.yh.two .goal{top:566px}#sst.yh.two .top{top:619px}
#sst.yh.two .goal .ic{width:37px;height:37px;font-size:22px}#sst.yh.two .goal .tx{font-size:22px}#sst.yh.two .goal .nm{font-size:21px}#sst.yh.two .goal .tr{height:18px}
#sst.yh.two .top .md{font-size:24px}#sst.yh.two .top .av{width:34px;height:34px;font-size:17px}#sst.yh.two .top .nn,#sst.yh.two .top.king .nn{font-size:20px}#sst.yh.two .top .cc{font-size:18px}#sst.yh.two .top .em,#sst.yh.two .top .bt{font-size:19px}
#sst.yh .toast{top:566px;left:66px;right:66px;height:102px;border-radius:51px;font-size:30px;white-space:normal;text-align:center;line-height:1.15;padding:0 40px;box-sizing:border-box}
#sst.yh .quiz{top:674px;left:22px;right:22px}#sst.yh .crit{top:676px}#sst.yh .pause{top:556px}
#sst.yv .quiz{right:270px}#sst.yv .prize{left:60px;right:266px}
#sst [hidden]{display:none!important}`;
  document.head.appendChild(css);
  const el=document.createElement("div"); el.id="sst"; el.setAttribute("aria-hidden","true"); HUD.yt=ytLayout(); if(HUD.yt) el.classList.add("y"+HUD.yt);
  el.innerHTML=`<canvas class="fxl" hidden></canvas><div class="bar goal" hidden><span class="ic"></span><span class="tx"></span><span class="tr"><span class="fl"></span></span><span class="nm"></span></div><div class="bar top" hidden></div><div class="bat" hidden><span class="me"></span><span class="sc s1">0</span><span class="tr"><i></i></span><span class="sc s2">0</span><span class="op"></span><span class="tm"></span></div><div class="toast"></div><div class="quiz" hidden><div class="lb"></div><div class="q"></div><div class="ft"><span class="tm"><i></i></span><span class="hn"></span></div></div><div class="prize" hidden></div><div class="pause"><b>ПАУЗА</b></div>`;
  (document.body||document.documentElement).appendChild(el); HUD.el=el;
  const fit=()=>{ const sc=Math.min(innerWidth/1080,innerHeight/1920); el.style.transform=`translate(${(innerWidth-1080*sc)/2}px,${(innerHeight-1920*sc)/2}px) scale(${sc})`; };
  addEventListener("resize",fit); fit();
  tapFn=hudTap; hudDraw();
  if(C.h.keys) hotkeys();
  if(C.h.season) seasonInit();
  if(C.h.goal&&C.h.goal.type==="svc") svcInit();
  if(C.h.battle&&C.h.battle.room) battleInit();
  if(C.h.ev) seasonal(C.h.ev);
  if(+C.h.quiz>0) quizLoop();
}
function later(fn,ms){ setTimeout(fn,ms); }
function hudTap(e){
  const st=HUD.st; if(!st) return; st.t=Date.now(); const g=C.h.goal; let ch=false;
  if(e.type==="chat"){ if(e.u&&e.u.id){ const r=st.chat[e.u.id]||(st.chat[e.u.id]={m:0}); r.m++; r.n=e.u.name; if(e.u.avatar) r.a=e.u.avatar; trim(st.chat,"m"); } quizAnswer(e); hudSave(); return; }
  if(C.h.battle&&C.h.battle.room) battleTap(e);
  if(g&&g.type==="svc"){
    if(st.svc!=="over"){ const hp=goalTarget();
      if(e.type==="gift"){ st.v+=e.coins*5; ch=true; hit(e.coins>=10?e.coins*5:0); }
      else if(e.type==="like"){ st.v=Math.max(0,st.v-e.n/10); ch=true; }
      else if(e.type==="follow"){ st.v=Math.max(0,st.v-10); ch=true; }
      if(st.v>=hp) svcEnd(true,e.u); }
  } else if(g&&g.type==="boss"){
    const dmg=e.type==="like"?e.n:e.type==="gift"?e.coins*5:e.type==="follow"?20:0;
    if(dmg){ st.v+=dmg; ch=true; const hp=goalTarget(); hit(e.type==="gift"&&e.coins>=10?dmg:0);
      if(st.v>=hp){ const lv=st.lvl+1; st.lvl++; st.v=0; toast(`💥 Босс ${lv} повержен. Добил ${e.u&&e.u.name||"чат"}`); confetti(); later(()=>toast(`👹 Новый босс: уровень ${lv+1}, ${fmt(goalTarget())} HP`),300); } }
  } else if(g&&!(st.done&&!g.next)){
    let add=0;
    if(g.type==="likes"&&e.type==="like") add=e.n;
    else if(g.type==="coins"&&e.type==="gift") add=e.coins;
    else if(g.type==="follows"&&e.type==="follow") add=1;
    else if(g.type==="gift"&&e.type==="gift"&&(!g.gift||e.gift.toLowerCase().includes(String(g.gift).toLowerCase()))) add=e.count;
    if(add){ st.v+=add; ch=true; const tgt=goalTarget(); if(st.v>=tgt){ celebrate(); if(g.next){ st.v-=tgt; st.lvl++; } else { st.v=tgt; st.done=1; } } }
  }
  if(e.type==="gift"&&e.u&&e.u.id){ const r=st.top[e.u.id]||(st.top[e.u.id]={c:0}); r.c+=e.coins; r.n=e.u.name; if(e.u.avatar) r.a=e.u.avatar; ch=true; trim(st.top,"c");
    if(+C.h.top===2){ const k=leader(); if(k&&k!==st.king){ const was=st.king; st.king=k; if(was) toast(`👑 Новый король эфира: ${st.top[k].n}`); } } }
  if(e.type==="follow"&&C.h.fol) toast(`➕ Новый подписчик: ${e.u.name}. Спасибо`);
  if(e.u&&e.u.id) award(e.u,e.type==="gift"?e.coins:e.type==="follow"?10:e.type==="like"?e.n/100:0);
  if(ch){ hudSave(); if(!HUD.dt) HUD.dt=setTimeout(()=>{ HUD.dt=0; hudDraw(); },120); }
}
function trim(m,key){ const ks=Object.keys(m); if(ks.length>300) ks.sort((a,b)=>(m[a][key]||0)-(m[b][key]||0)).slice(0,ks.length-100).forEach(k=>delete m[k]); }
function leader(){ let best="",bc=0; for(const k in HUD.st.top){ if(HUD.st.top[k].c>bc){ bc=HUD.st.top[k].c; best=k; } } return best; }
function goalTarget(){ const g=C.h.goal; if(g.type==="svc") return Math.max(10,+g.n||500); return Math.round(+g.n*Math.pow(g.type==="boss"?1.5:2,HUD.st.lvl||0)); }
function hit(crit){ const g=HUD.el&&HUD.el.querySelector(".goal"); if(!g) return; g.classList.remove("hit"); void g.offsetWidth; g.classList.add("hit");
  if(crit>0){ const c=document.createElement("div"); c.className="crit"; c.textContent=`КРИТ −${fmt(crit)}`; c.style.left=(140+Math.random()*260)+"px"; HUD.el.appendChild(c); setTimeout(()=>c.remove(),1200); } }
const setT=(el,v)=>{ if(el.__v!==v){ el.__v=v; el.textContent=v; } };
function hudDraw(){
  const el=HUD.el; if(!el) return; const st=HUD.st, g=C.h.goal, goal=el.querySelector(".goal"), top=el.querySelector(".top");
  const tm=+C.h.top||0, yh=HUD.yt==="h", both=!!(g&&tm)&&!yh, L=yh?70:24, R=yh?1010:960, mid=both?600:R; if(yh) el.classList.toggle("two",!!(g&&tm));
  if(g){ goal.hidden=false; goal.style.left=L+"px"; goal.style.width=(mid-L)+"px";
    const G=GOALS[g.type]||GOALS.likes, tgt=goalTarget(), boss=g.type==="boss", svc=g.type==="svc";
    goal.classList.toggle("boss",boss); goal.classList.toggle("svc",svc); setT(goal.querySelector(".ic"),G.ic);
    if(svc){ const left=Math.max(0,tgt-st.v), sec=Math.max(0,Math.ceil(((st.svcEnd||0)-Date.now())/1000));
      setT(goal.querySelector(".tx"),st.svc==="over"?"Раунд окончен":`Стример против чата · ${Math.floor(sec/60)}:${String(sec%60).padStart(2,"0")}`);
      goal.querySelector(".fl").style.width=(left/tgt*100)+"%"; setT(goal.querySelector(".nm"),`${fmt(left)} HP`); goal.classList.remove("win");
    } else if(boss){ const left=Math.max(0,tgt-st.v);
      setT(goal.querySelector(".tx"),(g.title||"Босс эфира")+" · ур. "+(st.lvl+1));
      goal.querySelector(".fl").style.width=(left/tgt*100)+"%";
      setT(goal.querySelector(".nm"),`${fmt(left)} / ${fmt(tgt)} HP`); goal.classList.remove("win");
    } else { const v=Math.min(st.v,tgt);
      setT(goal.querySelector(".tx"),(g.title||("Цель"+(st.lvl?" "+(st.lvl+1):"")))+(st.done?" выполнена":""));
      goal.querySelector(".fl").style.width=(v/tgt*100)+"%";
      setT(goal.querySelector(".nm"),`${fmt(v)} / ${fmt(tgt)} ${g.type==="gift"&&g.gift?String(g.gift).slice(0,12):plural(tgt,G.f)}`);
      goal.classList.toggle("win",!!st.done); }
  } else goal.hidden=true;
  if(tm){ top.hidden=false; top.style.left=(both?mid+12:L)+"px"; top.style.width=(R-(both?mid+12:L))+"px"; top.classList.toggle("king",tm===2);
    const av=r=>`<span class="av" style="${r.a?`background-image:url('${escH(r.a)}')`:""}">${r.a?"":escH([...r.n||"?"][0].toUpperCase())}</span>`;
    let html;
    if(tm===2){ const k=leader(), r=k&&st.top[k];
      html=r?`<span class="ch"><span class="md">👑</span>${av(r)}<span class="nn">${escH(r.n)}</span>${badgeOf(k)}<span class="cc">${fmt(r.c)}</span></span><span class="bt">перебей: ${fmt(r.c+1)}</span>`:`<span class="em">👑 Трон эфира свободен</span>`;
    } else { const list=Object.entries(st.top).sort((a,b)=>b[1].c-a[1].c).slice(0,both?2:3);
      html=list.length?list.map(([id,r],i)=>`<span class="ch"><span class="md">${["🥇","🥈","🥉"][i]}</span>${av(r)}<span class="nn">${escH(r.n)}</span>${badgeOf(id)}<span class="cc">${fmt(r.c)}</span></span>`).join(""):`<span class="em">🏆 Топ эфира</span>`; }
    if(top.__h!==html){ top.__h=html; top.innerHTML=html; }
  } else top.hidden=true;
}
function badgeOf(id){ try{ return API.badge?API.badge(id):""; }catch(e){ return ""; } }
let toastQ=[], toastBusy=false;
function toast(t){ if(!HUD.el) return; if(toastQ.length<6) toastQ.push(t); if(!toastBusy) nextToast(); }
function nextToast(){ const t=toastQ.shift(); if(!t){ toastBusy=false; return; } toastBusy=true; const el=HUD.el.querySelector(".toast"); el.textContent=t; el.classList.add("on"); setTimeout(()=>{ el.classList.remove("on"); setTimeout(nextToast,450); },2600); }
function celebrate(){ const g=C.h.goal; toast(`🏆 ${g&&g.title?g.title:"Цель эфира"} выполнена. Спасибо, чат`); confetti(); }
function confetti(){
  const cv=document.createElement("canvas"); cv.width=1080; cv.height=1920; HUD.el.appendChild(cv); const x=cv.getContext("2d");
  const cols=["#22d3ee","#8b5cf6","#ff2bd6","#fbbf24","#34d399"], ps=[];
  for(let i=0;i<160;i++) ps.push({x:540+(Math.random()-.5)*300,y:420,vx:(Math.random()-.5)*1400,vy:-Math.random()*1300-300,r:Math.random()*Math.PI,vr:(Math.random()-.5)*12,c:cols[i%5],w:10+Math.random()*12});
  let last=performance.now(); const t0=last, raf=HUD.raf||requestAnimationFrame.bind(window);
  const step=now=>{ const dt=Math.min(.05,(now-last)/1000); last=now; x.clearRect(0,0,1080,1920);
    for(const p of ps){ p.vy+=1600*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.r+=p.vr*dt; x.save(); x.translate(p.x,p.y); x.rotate(p.r); x.fillStyle=p.c; x.fillRect(-p.w/2,-p.w/4,p.w,p.w/2); x.restore(); }
    if(now-t0<3200) raf(step); else cv.remove(); };
  raf(step);
}

// ---------- quiz from chat: question on screen, first right answer in chat gets a point ----------
// Safe, simple questions; answers are words (never «1»/«2», those are team commands in games).
const QUIZ=[
 ["Столица Франции?",["париж"]],["Столица Японии?",["токио"]],["Столица Италии?",["рим"]],["Столица Германии?",["берлин"]],["Столица Испании?",["мадрид"]],
 ["Столица Казахстана?",["астана"]],["Столица Узбекистана?",["ташкент"]],["Столица Турции?",["анкара"]],["Столица Египта?",["каир"]],["Столица Бразилии?",["бразилиа"]],
 ["Самая большая планета Солнечной системы?",["юпитер"]],["Какая планета ближе всех к Солнцу?",["меркурий"]],["Какую планету называют красной?",["марс"]],["Спутник Земли?",["луна"]],
 ["Сколько дней в високосном году?",["366"]],["Сколько минут в часе?",["60","шестьдесят"]],["Сколько часов в сутках?",["24","двадцать четыре"]],["Сколько месяцев в году?",["12","двенадцать"]],
 ["Сколько ног у паука?",["8","восемь"]],["Сколько цветов у радуги?",["7","семь"]],["Сколько будет 7 × 8?",["56"]],["Сколько будет 9 × 9?",["81"]],["Сколько будет 15 + 27?",["42"]],["Сколько будет 100 − 37?",["63"]],
 ["Самое большое животное на Земле?",["синий кит","кит"]],["Самая быстрая наземная кошка?",["гепард"]],["Как называется детёныш коровы?",["теленок","телёнок"]],["Какая птица не умеет летать и живёт в Антарктиде?",["пингвин"]],
 ["Какое животное называют царём зверей?",["лев"]],["Чем дышат рыбы?",["жабры","жабрами"]],["Какой газ нужен людям для дыхания?",["кислород"]],["При какой температуре замерзает вода? (°C)",["0","ноль"]],
 ["Самый большой океан?",["тихий"]],["Самая высокая гора мира?",["эверест","джомолунгма"]],["Самый большой материк?",["евразия"]],["На каком материке Египет?",["африка"]],
 ["Сколько игроков в футбольной команде на поле?",["11","одиннадцать"]],["В какой игре ставят мат королю?",["шахматы"]],["Сколько колец на олимпийском флаге?",["5","пять"]],["Чем забивают гол в хоккее?",["шайба","шайбой"]],
 ["Что растёт на яблоне?",["яблоко","яблоки"]],["Из чего делают попкорн?",["кукуруза","кукурузы"]],["Какой овощ делает борщ красным?",["свекла","свёкла"]],["Какой напиток делают из какао-бобов?",["какао","шоколад"]],
 ["Сколько секунд в минуте?",["60","шестьдесят"]],["Сколько дней в неделе?",["7","семь"]],
 ["Какой цвет получится, если смешать синий и жёлтый?",["зеленый","зелёный"]],["Какой цвет получится из красного и белого?",["розовый"]],["Какого цвета снег?",["белый","белого"]],
 ["Кто написал «Войну и мир»?",["толстой"]],["Кто написал «Евгения Онегина»?",["пушкин"]],["Как зовут мальчика-волшебника со шрамом?",["гарри","гарри поттер","поттер"]],
 ["Какой месяц самый короткий?",["февраль"]],["Какое время года идёт после зимы?",["весна"]],["В каком месяце Новый год?",["январь","январе","декабрь"]],
 ["Самая длинная река в мире?",["нил","амазонка"]],["Сколько континентов на Земле?",["6","7","шесть","семь"]],["Как называется застывшая вода?",["лед","лёд"]],
 ["Какое животное даёт шерсть для свитеров?",["овца","овцы","баран"]],["Кто делает мёд?",["пчелы","пчёлы","пчела","пчёла"]]
];
const QUIZ_EN=[["Capital of France?",["paris"]],["Capital of Japan?",["tokyo"]],["Capital of Italy?",["rome"]],["Capital of Germany?",["berlin"]],["Capital of Spain?",["madrid"]],
 ["Capital of Egypt?",["cairo"]],["Capital of Canada?",["ottawa"]],["Capital of Australia?",["canberra"]],["Capital of Brazil?",["brasilia"]],["Capital of the UK?",["london"]],
 ["Biggest planet of the Solar System?",["jupiter"]],["Planet closest to the Sun?",["mercury"]],["Which planet is called red?",["mars"]],["Earth's natural satellite?",["moon","the moon"]],
 ["Days in a leap year?",["366"]],["Minutes in an hour?",["60","sixty"]],["Hours in a day?",["24","twenty four"]],["Months in a year?",["12","twelve"]],["Legs of a spider?",["8","eight"]],
 ["Largest ocean?",["pacific"]],["Fastest land animal?",["cheetah"]],["Largest animal on Earth?",["blue whale","whale"]],["Animal that says moo?",["cow"]],["King of the jungle?",["lion"]],
 ["Color of a ripe banana?",["yellow"]],["Mix of blue and yellow?",["green"]],["Frozen water is called?",["ice"]],["Which bird cannot fly and lives in Antarctica?",["penguin"]],
 ["Tallest mountain on Earth?",["everest"]],["Longest river in Africa?",["nile"]],["Sport with a puck?",["hockey"]],["How many players in a football team on the field?",["11","eleven"]],
 ["Fruit that keeps the doctor away?",["apple"]],["Opposite of hot?",["cold"]],["What do bees make?",["honey"]],["Baby of a dog?",["puppy"]],["Shape with three sides?",["triangle"]],
 ["5 + 7?",["12","twelve"]],["10 × 10?",["100","hundred","one hundred"]],["Main ingredient of guacamole?",["avocado"]],["Which season comes after winter?",["spring"]],["Star at the center of our system?",["sun","the sun"]]];
const quizSet=()=>window.SSI18N&&SSI18N.lang==="en"?QUIZ_EN:QUIZ;
const qnorm=s=>base(s).replace(/[^a-zа-я0-9іїєґ ]+/g," ").replace(/\s+/g," ").trim();
const Q={on:null,deck:[],next:0};
function quizLoop(){ const every=Math.max(1,+C.h.quiz)*60e3; Q.next=Date.now()+Math.min(every,60e3); setInterval(()=>{ if(!Q.on&&Date.now()>=Q.next&&!HUD.paused) quizStart(); },1000); }
function quizStart(){
  if(Q.on||!HUD.el) return; const QS=quizSet(); if(Q.qs!==QS){ Q.qs=QS; Q.deck=[]; } if(!Q.deck.length) Q.deck=QS.map((_,i)=>i).sort(()=>Math.random()-.5);
  const [q,a]=QS[Q.deck.pop()], el=HUD.el.querySelector(".quiz"), T=20;
  Q.on={q,a:a.map(qnorm),shown:a[0].charAt(0).toUpperCase()+a[0].slice(1),end:Date.now()+T*1000,t:0};
  el.classList.remove("ok"); setT(el.querySelector(".lb"),"🧠 ВИКТОРИНА ЧАТА"); setT(el.querySelector(".q"),q); setT(el.querySelector(".hn"),"пиши ответ в чат");
  const bar=el.querySelector(".tm i"); bar.style.transition="none"; bar.style.transform="scaleX(1)"; el.hidden=false; void el.offsetWidth; el.classList.add("on");
  requestAnimationFrame(()=>{ bar.style.transition=`transform ${T}s linear`; bar.style.transform="scaleX(0)"; });
  Q.on.t=setTimeout(()=>quizEnd(null),T*1000);
}
function quizAnswer(e){
  if(!Q.on) return; const t=" "+qnorm(e.text)+" "; if(!Q.on.a.some(a=>t.includes(" "+a+" "))) return;
  const st=HUD.st, r=st.quiz[e.u.id]||(st.quiz[e.u.id]={p:0}); r.p++; r.n=e.u.name; if(e.u.avatar) r.a=e.u.avatar; trim(st.quiz,"p"); award(e.u,5); hudSave(); quizEnd(e.u);
}
function quizEnd(u){
  const o=Q.on; if(!o) return; clearTimeout(o.t); Q.on=null; Q.next=Date.now()+Math.max(1,+C.h.quiz)*60e3;
  const el=HUD.el.querySelector(".quiz");
  if(u){ el.classList.add("ok"); setT(el.querySelector(".lb"),"✅ ПРАВИЛЬНО"); setT(el.querySelector(".q"),`${u.name}: ${o.shown}`); setT(el.querySelector(".hn"),`+1 очко знатока, всего ${HUD.st.quiz[u.id].p}`); }
  else { setT(el.querySelector(".lb"),"⏱ ВРЕМЯ ВЫШЛО"); setT(el.querySelector(".q"),`Ответ: ${o.shown}`); setT(el.querySelector(".hn"),"следующий вопрос скоро"); }
  setTimeout(()=>{ el.classList.remove("on"); setTimeout(()=>{ if(!Q.on) el.hidden=true; },400); },4000);
}

// ---------- prize of the stream (no chance): top supporter + most active in chat + best quiz player ----------
function best(m,key){ let k="",b=0; for(const id in m){ if((m[id][key]||0)>b){ b=m[id][key]; k=id; } } return k?m[k]:null; }
function prize(){
  const el=HUD.el&&HUD.el.querySelector(".prize"); if(!el) return; const st=HUD.st, d=best(st.top,"c"), c=best(st.chat,"m"), q=best(st.quiz,"p");
  const av=r=>`<div class="av" style="${r&&r.a?`background-image:url('${escH(r.a)}')`:""}">${r&&r.a?"":escH([...(r&&r.n)||"?"][0].toUpperCase())}</div>`;
  el.innerHTML=`<div class="lb">🏆 ГЛАВНЫЙ ЗРИТЕЛЬ ЭФИРА</div>${d?`${av(d)}<div class="nm">${escH(d.n)}</div><div class="cc">🪙 ${fmt(d.c)} ${plural(d.c,["монета","монеты","монет"])} поддержки</div>`:`<div class="nm" style="margin:26px 0">Пока никто, ещё не поздно</div>`}
    ${c?`<div class="rw"><span>💬 Самый активный в чате</span><b>${escH(c.n)} · ${c.m}</b></div>`:""}${q?`<div class="rw"><span>🧠 Лучший знаток</span><b>${escH(q.n)} · ${q.p}</b></div>`:""}`;
  el.hidden=false; void el.offsetWidth; el.classList.add("on"); if(d) confetti();
  clearTimeout(prize.t); prize.t=setTimeout(()=>{ el.classList.remove("on"); setTimeout(()=>el.hidden=true,450); },9000);
}

// ---------- tournament of the stream + weekly season: points for support, roles, table between rounds ----------
// points: 1 coin = 1, follow = 10, 100 likes = 1, right quiz answer = 5. Stream table lives in HUD state, the season in its own store (resets on Monday).
const ROLES=[[1000,"👑 Легенда"],[300,"🏆 Чемпион"],[100,"⭐ Фанат"],[0,"🌱 Новичок"]];
const roleOf=p=>(ROLES.find(r=>p>=r[0])||ROLES[3])[1];
function weekId(){ const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-((d.getDay()+6)%7)); return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate(); }
const SEA={s:null};
function seaLoad(){ let s=null; try{ s=JSON.parse(localStorage.getItem("sst_season_v1")||"null"); }catch(e){} if(!s||s.wk!==weekId()) s={wk:weekId(),v:{}}; SEA.s=s; }
function seaSave(){ try{ localStorage.setItem("sst_season_v1",JSON.stringify(SEA.s)); }catch(e){} }
function award(u,pts){
  if(!C.h.season||!(pts>0)||!HUD.st) return; if(!SEA.s||SEA.s.wk!==weekId()) seaLoad();
  const st=HUD.st; st.pts=st.pts||{}; const r=st.pts[u.id]||(st.pts[u.id]={p:0}); r.p+=pts; r.n=u.name; if(u.avatar) r.a=u.avatar; trim(st.pts,"p");
  const w=SEA.s.v[u.id]||(SEA.s.v[u.id]={p:0}); const before=roleOf(w.p); w.p+=pts; w.n=u.name; const after=roleOf(w.p);
  if(after!==before&&w.p>=100) toast(`${after.split(" ")[0]} ${u.name} теперь ${after.split(" ").slice(1).join(" ")} сезона`);
  const ks=Object.keys(SEA.s.v); if(ks.length>2000) ks.sort((a,b)=>SEA.s.v[a].p-SEA.s.v[b].p).slice(0,ks.length-1500).forEach(k=>delete SEA.s.v[k]);
  clearTimeout(SEA.t); SEA.t=setTimeout(seaSave,800);
}
function seasonInit(){
  seaLoad(); let last="", lastShow=0;
  setInterval(()=>{ let ph=""; try{ ph=String(window.__game&&window.__game.phase||""); }catch(e){}
    if(ph!==last){ if(/^(end|win|over|result)$/.test(ph)&&Date.now()-lastShow>90e3){ lastShow=Date.now(); setTimeout(()=>seasonCard(false),2500); } last=ph; } },1000);
}
function seasonCard(force){
  const el=HUD.el&&HUD.el.querySelector(".prize"); if(!el||!C.h.season) return; if(!SEA.s) seaLoad();
  const top=(m,n)=>Object.entries(m||{}).sort((a,b)=>b[1].p-a[1].p).slice(0,n);
  const sp=top(HUD.st.pts,5), wk=top(SEA.s.v,5);
  if(!force&&!sp.length&&!wk.length) return;
  const row=([id,r],i,season)=>`<tr><td>${["🥇","🥈","🥉","4","5"][i]} ${escH(r.n)}</td>${season?`<td class="r">${roleOf(r.p)}</td>`:""}<td class="p">${fmt(r.p)}</td></tr>`;
  el.innerHTML=`<div class="lb">🏆 ТУРНИР ЭФИРА</div>${sp.length?`<table>${sp.map((x,i)=>row(x,i,false)).join("")}</table>`:`<div class="rw"><span>Пока без очков</span><b>лайкай и отвечай</b></div>`}
    <div class="sub">📅 СЕЗОН НЕДЕЛИ</div>${wk.length?`<table>${wk.map((x,i)=>row(x,i,true)).join("")}</table>`:`<div class="rw"><span>Сезон только начался</span><b>стань первым</b></div>`}
    <div class="rw" style="font-size:15px;margin-top:14px"><span>🪙 1 монета = 1 · ➕ подписка = 10 · ❤ 100 лайков = 1 · 🧠 ответ = 5</span></div>`;
  el.hidden=false; void el.offsetWidth; el.classList.add("on");
  clearTimeout(prize.t); prize.t=setTimeout(()=>{ el.classList.remove("on"); setTimeout(()=>el.hidden=true,450); },8000);
}

// ---------- streamer vs chat: gifts hit the streamer, likes and follows heal; streamer wins if HP lasts until the timer ----------
// goal {type:"svc", n:HP, min:minutes, title:task for the streamer if the chat wins}
function svcStart(){ const st=HUD.st, g=C.h.goal; st.v=0; st.svc="play"; st.svcEnd=Date.now()+Math.max(1,+g.min||5)*60e3; hudSave(); hudDraw(); toast(`🎙 Стример против чата. ${Math.max(1,+g.min||5)} мин`); }
function svcInit(){ const st=HUD.st; if(!st.svcEnd||(st.svc==="over"&&Date.now()-st.svcEnd>40e3)) svcStart();
  setInterval(()=>{ if(!HUD.st) return; if(HUD.st.svc==="play"&&Date.now()>=HUD.st.svcEnd) svcEnd(false); hudDraw(); },1000); }
function svcEnd(chat,u){
  const st=HUD.st, g=C.h.goal; if(st.svc==="over") return; st.svc="over"; st.svcEnd=Date.now(); hudSave();
  const el=HUD.el.querySelector(".prize"), best=Object.values(st.top).sort((a,b)=>b.c-a.c)[0];
  el.innerHTML=chat?`<div class="lb">😈 ЧАТ ПОБЕДИЛ</div><div class="nm" style="margin:18px 0 6px">${escH(g.title||"Стример выполняет задание чата")}</div>${u?`<div class="cc">Последний удар: ${escH(u.name)}</div>`:""}${best?`<div class="rw"><span>💥 Главный атакующий</span><b>${escH(best.n)} · ${fmt(best.c)}</b></div>`:""}`
    :`<div class="lb">🛡 СТРИМЕР ВЫСТОЯЛ</div><div class="nm" style="margin:18px 0 6px">Чат не смог победить</div><div class="cc">Осталось ${fmt(Math.max(0,goalTarget()-st.v))} HP. Реванш через 30 секунд</div>`;
  el.hidden=false; void el.offsetWidth; el.classList.add("on"); confetti();
  clearTimeout(prize.t); prize.t=setTimeout(()=>{ el.classList.remove("on"); setTimeout(()=>el.hidden=true,450); },10000);
  setTimeout(()=>{ if(HUD.st.svc==="over") svcStart(); },30000);
}

// ---------- battle of two streamers: each stream counts its own points, both overlays share them in real time ----------
// h.battle {room, side:"A"|"B", me:name, min:minutes}. Side A drives the round clock. Transport: Supabase Realtime broadcast (public channel).
const RT_URL="https://bxkdvddbjusbcjnzktry.supabase.co", RT_KEY="sb_publishable_loLJqmab1TolWXLIdIrgHA_AlyghDQF";
const BT={ws:null,ref:0,op:null,opAt:0,my:0,t0:0,dur:0,round:1,over:false,hb:0};
function btTopic(){ return "realtime:ssbattle-"+String(C.h.battle.room).toLowerCase().replace(/[^a-z0-9]/g,""); }
function btSend(event,payload){ try{ if(BT.ws&&BT.ws.readyState===1) BT.ws.send(JSON.stringify({topic:btTopic(),event,payload,ref:String(++BT.ref)})); }catch(e){} }
function btConnect(){
  try{ BT.ws=new WebSocket(RT_URL.replace(/^http/,"ws")+"/realtime/v1/websocket?apikey="+encodeURIComponent(RT_KEY)+"&vsn=1.0.0"); }catch(e){ return; }
  BT.ws.onopen=()=>{ btSend("phx_join",{config:{broadcast:{self:false,ack:false},presence:{key:""},private:false}}); clearInterval(BT.hb); BT.hb=setInterval(()=>{ try{ BT.ws.send(JSON.stringify({topic:"phoenix",event:"heartbeat",payload:{},ref:String(++BT.ref)})); }catch(e){} },25000); };
  BT.ws.onmessage=e=>{ try{ const m=JSON.parse(e.data); if(m.event!=="broadcast"||!m.payload||m.payload.event!=="s") return; const p=m.payload.payload||{}; if(p.side===C.h.battle.side) return;
    BT.op=p; BT.opAt=Date.now();
    if(C.h.battle.side!=="A"&&p.t0&&(p.t0!==BT.t0||p.round!==BT.round)){ if(p.round!==BT.round){ BT.my=0; BT.over=false; } BT.t0=p.t0; BT.dur=p.dur; BT.round=p.round; }
    btDraw(); }catch(_){} };
  BT.ws.onclose=()=>{ clearInterval(BT.hb); setTimeout(btConnect,3000); };
  BT.ws.onerror=()=>{ try{ BT.ws.close(); }catch(_){} };
}
function battleInit(){
  const b=C.h.battle; b.side=b.side==="B"?"B":"A"; let saved=null; try{ saved=JSON.parse(localStorage.getItem("sst_battle_v1")||"null"); }catch(e){}
  if(saved&&saved.room===b.room&&Date.now()-saved.at<3600e3){ BT.my=saved.my; BT.t0=saved.t0; BT.dur=saved.dur; BT.round=saved.round; }
  if(b.side==="A"&&!BT.t0){ BT.t0=Date.now()+5000; BT.dur=Math.max(1,+b.min||5)*60e3; }
  HUD.el.querySelector(".bat").hidden=false; HUD.el.querySelector(".goal").style.display="none"; HUD.el.querySelector(".top").style.display="none";
  btConnect(); btDraw();
  setInterval(()=>{ btSend("broadcast",{type:"broadcast",event:"s",payload:{side:b.side,name:b.me||"Стример",score:Math.round(BT.my),t0:BT.t0,dur:BT.dur,round:BT.round}});
    try{ localStorage.setItem("sst_battle_v1",JSON.stringify({room:b.room,my:BT.my,t0:BT.t0,dur:BT.dur,round:BT.round,at:Date.now()})); }catch(e){}
    if(BT.t0&&!BT.over&&Date.now()>=BT.t0+BT.dur) battleEnd();
    if(b.side==="A"&&BT.over&&Date.now()>=BT.t0+BT.dur+30000) battleRestart();
    btDraw(); },1500);
}
function battleTap(e){ if(!BT.t0||Date.now()<BT.t0||BT.over) return; const add=e.type==="gift"?e.coins:e.type==="like"?e.n/50:e.type==="follow"?5:0; if(add>0){ BT.my+=add; btDraw(); } }
function battleRestart(){ if(C.h.battle.side!=="A"){ toast("Новый раунд батла запускает ведущий (сторона A)"); return; } BT.round++; BT.my=0; BT.over=false; BT.t0=Date.now()+5000; BT.dur=Math.max(1,+C.h.battle.min||5)*60e3; toast("⚔️ Новый раунд батла через 5 секунд"); btDraw(); }
function battleEnd(){
  BT.over=true; const me=Math.round(BT.my), op=BT.op?Math.round(BT.op.score):0, opn=BT.op?BT.op.name:"соперник", myn=C.h.battle.me||"Мы", win=me>op, tie=me===op;
  const el=HUD.el.querySelector(".prize");
  el.innerHTML=`<div class="lb">⚔️ БАТЛ СТРИМЕРОВ · РАУНД ${BT.round}</div><div class="nm" style="margin:18px 0 8px">${tie?"Ничья":escH(win?myn:opn)+" побеждает"}</div><div class="rw"><span>${escH(myn)}</span><b>${fmt(me)}</b></div><div class="rw"><span>${escH(opn)}</span><b>${fmt(op)}</b></div><div class="cc" style="margin-top:10px">${tie?"Равный бой":win?"Спасибо, чат, это ваша победа":"Реванш через 30 секунд"}</div>`;
  el.hidden=false; void el.offsetWidth; el.classList.add("on"); if(win) confetti();
  clearTimeout(prize.t); prize.t=setTimeout(()=>{ el.classList.remove("on"); setTimeout(()=>el.hidden=true,450); },12000);
}
function btDraw(){
  const el=HUD.el&&HUD.el.querySelector(".bat"); if(!el) return; const me=Math.round(BT.my), op=BT.op?Math.round(BT.op.score):0, live=BT.op&&Date.now()-BT.opAt<10000;
  setT(el.querySelector(".me"),C.h.battle.me||"Мы"); setT(el.querySelector(".op"),live?BT.op.name:"ждём соперника…");
  setT(el.querySelector(".s1"),fmt(me)); setT(el.querySelector(".s2"),live?fmt(op):"–");
  el.querySelector(".tr i").style.width=(me+op>0?Math.max(4,Math.min(96,me/(me+op)*100)):50)+"%";
  const now=Date.now(); let t;
  if(!BT.t0) t="⚔️ ждём старт"; else if(now<BT.t0) t=`⚔️ старт через ${Math.ceil((BT.t0-now)/1000)}`; else if(BT.over||now>=BT.t0+BT.dur) t="⚔️ раунд окончен"; else { const sec=Math.ceil((BT.t0+BT.dur-now)/1000); t=`⚔️ ${Math.floor(sec/60)}:${String(sec%60).padStart(2,"0")}`; }
  setT(el.querySelector(".tm"),t);
}

// ---------- seasonal events: light particles over the game, drawn on one canvas ----------
const EVENTS={newyear:{hi:"🎄 С наступающим Новым годом",n:70},halloween:{hi:"🎃 Хэллоуин в эфире",n:36},valentine:{hi:"💗 День влюблённых в эфире",n:34},spring:{hi:"🌸 Весенний эфир",n:40}};
function seasonal(kind){
  const E=EVENTS[kind]; if(!E||!HUD.el) return; const cv=HUD.el.querySelector(".fxl"); cv.width=1080; cv.height=1920; cv.hidden=false; const x=cv.getContext("2d");
  const R=Math.random, ps=[]; for(let i=0;i<E.n;i++) ps.push({x:R()*1080,y:R()*1920,s:.5+R(),p:R()*6.28,v:.6+R()*.8,k:kind==="halloween"&&i%3===0?"bat":kind});
  later(()=>toast(E.hi),1500);
  const bulbs=["#ef4444","#fbbf24","#22c55e","#3b82f6","#ec4899"];
  let last=performance.now();
  const draw=now=>{ const dt=Math.min(.05,(now-last)/1000); last=now; x.clearRect(0,0,1080,1920); const t=now/1000;
    for(const p of ps){
      if(p.k==="bat"){ p.x+=120*p.v*dt; p.y+=Math.sin(t*2+p.p)*30*dt; if(p.x>1120){ p.x=-40; p.y=220+R()*700; }
        const f=Math.sin(t*14+p.p)*10*p.s; x.fillStyle="rgba(20,10,30,.85)"; x.beginPath(); x.moveTo(p.x,p.y); x.quadraticCurveTo(p.x-14*p.s,p.y-10*p.s-f,p.x-28*p.s,p.y+f*.3); x.quadraticCurveTo(p.x-16*p.s,p.y+2,p.x,p.y+6*p.s); x.quadraticCurveTo(p.x+16*p.s,p.y+2,p.x+28*p.s,p.y+f*.3); x.quadraticCurveTo(p.x+14*p.s,p.y-10*p.s-f,p.x,p.y); x.fill(); continue; }
      p.y+=(kind==="newyear"?70:55)*p.v*dt; p.x+=Math.sin(t*.8+p.p)*22*dt; if(p.y>1940){ p.y=-20; p.x=R()*1080; }
      x.save(); x.translate(p.x,p.y); x.rotate(Math.sin(t+p.p)*.6); x.globalAlpha=.85;
      if(kind==="newyear"){ x.fillStyle="#fff"; x.shadowColor="rgba(200,230,255,.9)"; x.shadowBlur=6; x.beginPath(); x.arc(0,0,3+3*p.s,0,6.28); x.fill(); }
      else if(kind==="halloween"){ x.fillStyle=p.p>3?"#f97316":"#b45309"; x.beginPath(); x.ellipse(0,0,12*p.s,6*p.s,0,0,6.28); x.fill(); }
      else if(kind==="valentine"){ const s=9*p.s; x.fillStyle=p.p>3?"#ff2bd6":"#f43f5e"; x.beginPath(); x.moveTo(0,s*.9); x.bezierCurveTo(-s*1.6,-s*.2,-s*.6,-s*1.4,0,-s*.45); x.bezierCurveTo(s*.6,-s*1.4,s*1.6,-s*.2,0,s*.9); x.fill(); }
      else { x.fillStyle=p.p>3?"#fbcfe8":"#f9a8d4"; x.beginPath(); x.ellipse(0,0,9*p.s,5*p.s,.5,0,6.28); x.fill(); }
      x.restore();
    }
    if(kind==="newyear"){ // garland along the top edge of the stage
      x.strokeStyle="rgba(30,60,30,.9)"; x.lineWidth=3; x.beginPath(); for(let i=0;i<=24;i++){ const px=24+i*39, py=204+Math.sin(i*1.3)*6; i?x.lineTo(px,py):x.moveTo(px,py); } x.stroke();
      for(let i=0;i<24;i++){ const px=43+i*39, py=212+Math.sin(i*1.3+.6)*6, on=((Math.floor(t*2)+i)%3)!==0, c=bulbs[i%5];
        x.fillStyle=on?c:"rgba(60,60,60,.9)"; x.shadowColor=c; x.shadowBlur=on?16:0; x.beginPath(); x.ellipse(px,py,6,9,0,0,6.28); x.fill(); x.shadowBlur=0; } }
    if(kind==="halloween"){ // pumpkins in the upper corners of the stage
      for(const [px,py] of [[60,236],[900,236]]){ x.fillStyle="#ea580c"; for(const dx of [-14,0,14]){ x.beginPath(); x.ellipse(px+dx,py,16,20,0,0,6.28); x.fill(); }
        x.fillStyle="#3f6212"; x.fillRect(px-3,py-28,6,10); x.fillStyle=`rgba(253,224,71,${.7+.3*Math.sin(t*6)})`; x.beginPath(); x.moveTo(px-12,py-4); x.lineTo(px-5,py-4); x.lineTo(px-8,py-10); x.fill(); x.beginPath(); x.moveTo(px+12,py-4); x.lineTo(px+5,py-4); x.lineTo(px+8,py-10); x.fill(); x.fillRect(px-9,py+6,18,4); } }
    requestAnimationFrame(draw); };
  requestAnimationFrame(draw);
}

// host hotkeys (OBS: right click the source → Interact). Digits, because games use letters (Q W E I O P in duels).
// 9 pause, 8 quiz now, 7 prize card, 5 tournament + season table, 4 new battle / streamer-vs-chat round, 0 reset goal / top / quiz
function hotkeys(){
  const orig=window.requestAnimationFrame.bind(window); HUD.raf=orig; HUD.held=[];
  window.requestAnimationFrame=function(cb){ if(HUD.paused){ HUD.held.push(cb); return 0; } return orig(cb); };
  addEventListener("keydown",e=>{ const t=e.target; if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName)||e.repeat) return;
    const k=HOTKEYS[e.key||""]; if(k) cmd(k); });
}
const HOTKEYS={"9":"pause","8":"quiz","7":"prize","5":"table","4":"round","0":"reset"};
function setPause(on){ if(!HUD.el) return; if(on===HUD.paused) return; HUD.paused=on; HUD.el.querySelector(".pause").classList.toggle("on",HUD.paused);
  if(!HUD.paused&&HUD.raf&&HUD.held){ const q=HUD.held.splice(0); q.forEach(cb=>HUD.raf(cb)); } }
// one entry point for hotkeys, the phone remote and voice commands
const cmdHooks={};
function cmd(name,arg){
  if(cmdHooks[name]) return cmdHooks[name](arg);
  if(name==="pause"){ if(!HUD.raf){ toast("Пауза работает, когда включены горячие клавиши"); return; } setPause(arg===undefined?!HUD.paused:!!arg); }
  else if(name==="quiz") quizStart();
  else if(name==="prize") prize();
  else if(name==="table") seasonCard(true);
  else if(name==="round"){ if(C.h.battle&&C.h.battle.room) battleRestart(); else if(C.h.goal&&C.h.goal.type==="svc") svcStart(); else toast("Новый раунд: включите батл или «Стример против чата»"); }
  else if(name==="reset"){ hudReset(); toast("🔄 Цель, топ и очки сброшены"); }
  else if(name==="boost"){ const s=Math.max(10,Math.min(600,+arg||60)); boostUntil=Date.now()+s*1000; toast(`⚡ БОНУС x2 на ${s} секунд: подарки и лайки считаются дважды`); }
  else if(name==="task"){ const g=C.h.goal; if(g&&g.type==="svc"){ g.title=String(arg||"").slice(0,90); hudDraw(); toast("🎯 Задание, если чат победит: "+g.title); } else toast("🎯 Задание чата: "+String(arg||"").slice(0,90)); }
  else if(name==="say"){ const s=String(arg||"").trim().slice(0,90); if(s) toast("📢 "+filterText(s).text); }
}
const API={v:1,CATS:Object.fromEntries(CAT_IDS.map(id=>[id,CATS[id].name])),DEF:clone(DEF),merge,encode,decode,setConfig,get config(){return C;},
  findBad,filterName,filterText,alias,apply,install,Voice,speakable,chime,hash,plural,fmt,GOALS,spam,EVENTS,QUIZ,ROLES,roleOf,
  cmd,cmdHooks,on:f=>{ taps.push(f); },toast,confetti,escH,hud:HUD,hudDraw,setPause,get boostLeft(){ return Math.max(0,boostUntil-Date.now()); },badge:null};
window.SSTools=API;

// game page: read &st= and wrap handleRaw after the game and its kit (giftfx, sspro) installed theirs
if(!/\/launcher\//.test(location.pathname)&&!window.__SST_NO_AUTO){
  try{ const q=new URLSearchParams(location.search); setConfig(decode(q.get("st")||"")); }catch(e){}
  const later=()=>setTimeout(install,0);
  const me=document.currentScript&&document.currentScript.src;
  const boot=()=>{ later(); try{ hudInit(); }catch(e){}
    const h=C.h; if(me&&(h.rc||h.sub||h.ach||/[#&]sk=/.test(location.hash))&&!document.getElementById("ssplus")){ const s=document.createElement("script"); s.id="ssplus"; s.src=me.replace(/streamtools\.js.*$/,"ssplus.js"); document.head.appendChild(s); } };
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot); else boot();
  window.addEventListener("load",install);
}
})();
