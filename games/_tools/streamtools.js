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
  h:{goal:null,top:0,fol:1,keys:1} // HUD in games: goal {type:likes|coins|follows|gift, n, gift, title, next}, top-3 donors, follow greeting, host hotkeys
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
function tap(e){ if(tapFn) try{ tapFn(e); }catch(_){} }
function apply(msg){
  if(!msg||typeof msg!=="object") return msg;
  try{
    msg=JSON.parse(JSON.stringify(msg));
    if(msg.type&&msg.user&&!msg.data){ // launcher format
      const r=filterName(msg.user.name,msg.user.id); msg.user.name=r.name;
      const u={id:String(msg.user.id||""),name:r.name,avatar:msg.user.avatar||null};
      if(msg.type==="comment"){ if(r.blocked||spam(u.id,msg.text)) return null; msg.text=alias(filterText(msg.text).text); }
      if(msg.type==="like"){ if(r.blocked) return null; tap({type:"like",u,n:+msg.likes||1}); }
      if(msg.type==="gift"&&msg.gift){ const n=Math.max(1,+msg.gift.count||1); tap({type:"gift",u,coins:(+msg.gift.coins||1)*n,count:n,gift:String(msg.gift.name||"")}); }
      if(msg.type==="follow") tap({type:"follow",u});
      return msg;
    }
    const ev=String(msg.event||msg.type||"").toLowerCase(), d=msg.data||msg, uu=d.user||{};
    const id=String(d.uniqueId||d.userId||uu.uniqueId||""), nm=d.nickname||uu.nickname||d.uniqueId||uu.uniqueId||"";
    const r=filterName(nm,id);
    if(r.masked||nm){ d.nickname=r.name; if(d.user&&typeof d.user==="object") d.user.nickname=r.name; }
    const u={id,name:r.name,avatar:d.profilePictureUrl||uu.profilePictureUrl||null};
    if(ev==="chat"||ev==="comment"){ if(r.blocked||spam(id,d.comment)) return null; d.comment=alias(filterText(d.comment).text); }
    if(ev==="like"){ if(r.blocked) return null; tap({type:"like",u,n:Math.min(500,+d.likeCount||1)}); }
    if(ev==="follow") tap({type:"follow",u});
    if(ev==="gift"){ let n=+d.repeatCount||1;
      if(+d.giftType===1){ const k=id+"|"+(d.giftId||d.giftName), prev=streak.get(k)||0; n=(prev>0&&n>=prev)?n-prev:n; if(d.repeatEnd) streak.delete(k); else streak.set(k,+d.repeatCount||1); }
      if(n>0) tap({type:"gift",u,coins:(+d.diamondCount||1)*n,count:n,gift:String(d.giftName||"")}); }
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
Voice.prototype.say=function(text,prio){
  if(!Voice.supported()) return false;
  text=String(text||"").replace(/\s+/g," ").trim(); if(!text) return false;
  const a=[...text]; if(a.length>this.o.len) text=a.slice(0,this.o.len).join("")+"…";
  const item={text,prio:+prio||0,t:Date.now()};
  if(item.prio>0){ const i=this.q.findIndex(x=>x.prio<item.prio); if(i<0) this.q.push(item); else this.q.splice(i,0,item); } else this.q.push(item);
  while(this.q.length>this.o.max){ // drop the oldest low-priority line
    let k=-1,lo=1e9; this.q.forEach((x,i)=>{ if(x.prio<lo){ lo=x.prio; k=i; } }); this.q.splice(k<0?0:k,1); }
  this._emit(); this._next(); return true;
};
Voice.prototype._pick=function(){
  const vs=Voice.list(); if(!vs.length) return null;
  return vs.find(v=>v.voiceURI===this.o.voice)||vs.find(v=>/^ru/i.test(v.lang)&&/google|natural|online/i.test(v.name))||vs.find(v=>/^ru/i.test(v.lang))||vs.find(v=>v.default)||vs[0];
};
Voice.prototype._next=function(){
  if(this.busy||this.paused||!this.q.length) return;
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
Voice.prototype.skip=function(){ try{ speechSynthesis.cancel(); }catch(e){} const it=this.cur; this.cur=null; this.busy=false; clearTimeout(this._wd); this._emit(); setTimeout(()=>this._next(),80); return it; };
Voice.prototype.clear=function(){ this.q=[]; this.skip(); };
Voice.prototype.pause=function(p){ this.paused=p===undefined?!this.paused:!!p; if(this.paused){ try{ speechSynthesis.cancel(); }catch(e){} if(this.cur){ this.q.unshift(this.cur); } this.cur=null; this.busy=false; clearTimeout(this._wd); } this._emit(); this._next(); };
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

// ---------- HUD in games: stream goal, top-3 donors, follow greeting, host hotkeys ----------
// Lives in the strip y 152..198 (1080×1920 frame): under TikTok's top zone (150 px), above the game stage (200 px), left of the right zone (110 px).
function plural(n,f){ n=Math.abs(n)%100; const n1=n%10; return n>10&&n<20?f[2]:n1>1&&n1<5?f[1]:n1===1?f[0]:f[2]; }
const GOALS={likes:{ic:"❤",f:["лайк","лайка","лайков"]},coins:{ic:"🪙",f:["монета","монеты","монет"]},follows:{ic:"➕",f:["подписка","подписки","подписок"]},gift:{ic:"🎁",f:["подарок","подарка","подарков"]}};
function fmt(n){ n=Math.round(n); return n>=10000?(n/1000).toFixed(n>=100000?0:1).replace(".0","")+"K":String(n).replace(/\B(?=(\d{3})+(?!\d))/g," "); }
const HUD={st:null,el:null};
function hudStore(){ try{ return JSON.parse(localStorage.getItem("sst_hud_v1")||"null"); }catch(e){ return null; } }
function hudSave(){ try{ localStorage.setItem("sst_hud_v1",JSON.stringify(HUD.st)); }catch(e){} }
function hudSig(){ return JSON.stringify([C.h.goal,(location.pathname.match(/games\/([^/]+)/)||[])[1]||""]); }
function hudReset(){ HUD.st={sig:hudSig(),t:Date.now(),v:0,lvl:0,done:0,top:{}}; hudSave(); hudDraw(); }
function hudInit(){
  const h=C.h; if(!h.goal&&!h.top&&!h.fol&&!h.keys) return;
  const old=hudStore(); HUD.st=(old&&old.sig===hudSig()&&Date.now()-old.t<6*3600e3)?old:null; if(!HUD.st) hudReset();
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
#sst .top .ch{display:flex;align-items:center;gap:6px;min-width:0;flex:1}
#sst .top .md{font-size:20px;flex:none}
#sst .top .av{width:28px;height:28px;border-radius:50%;flex:none;background:#3b2a7a center/cover;display:grid;place-items:center;font-size:14px;font-weight:800}
#sst .top .nn{font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
#sst .top .cc{font-size:12px;font-weight:800;color:#fbbf24;flex:none}
#sst .top .em{font-size:14px;color:#c4b5fd;font-weight:700}
#sst .toast{position:absolute;top:152px;left:24px;right:120px;height:46px;border-radius:23px;display:flex;align-items:center;justify-content:center;gap:10px;font-weight:800;font-size:20px;background:linear-gradient(100deg,#7c4dff,#ff2bd6);box-shadow:0 8px 30px rgba(255,43,214,.55);transform:translateY(-70px);opacity:0;transition:transform .45s cubic-bezier(.2,.9,.3,1.25),opacity .3s;white-space:nowrap;overflow:hidden}
#sst .toast.on{transform:none;opacity:1}
#sst .pause{position:absolute;inset:0;display:none;place-items:center;background:rgba(6,4,16,.55)}
#sst .pause b{font-size:88px;font-weight:900;letter-spacing:.06em;text-shadow:0 0 40px rgba(255,43,214,.8)}
#sst .pause.on{display:grid}
#sst canvas{position:absolute;inset:0;width:1080px;height:1920px}
#sst [hidden]{display:none!important}`;
  document.head.appendChild(css);
  const el=document.createElement("div"); el.id="sst"; el.setAttribute("aria-hidden","true");
  el.innerHTML=`<div class="bar goal" hidden><span class="ic"></span><span class="tx"></span><span class="tr"><span class="fl"></span></span><span class="nm"></span></div><div class="bar top" hidden></div><div class="toast"></div><div class="pause"><b>ПАУЗА</b></div>`;
  (document.body||document.documentElement).appendChild(el); HUD.el=el;
  const fit=()=>{ const sc=Math.min(innerWidth/1080,innerHeight/1920); el.style.transform=`translate(${(innerWidth-1080*sc)/2}px,${(innerHeight-1920*sc)/2}px) scale(${sc})`; };
  addEventListener("resize",fit); fit();
  tapFn=hudTap; hudDraw();
  if(C.h.keys) hotkeys();
}
function hudTap(e){
  const st=HUD.st; if(!st) return; st.t=Date.now(); const g=C.h.goal; let ch=false;
  if(g&&!(st.done&&!g.next)){
    let add=0;
    if(g.type==="likes"&&e.type==="like") add=e.n;
    else if(g.type==="coins"&&e.type==="gift") add=e.coins;
    else if(g.type==="follows"&&e.type==="follow") add=1;
    else if(g.type==="gift"&&e.type==="gift"&&(!g.gift||e.gift.toLowerCase().includes(String(g.gift).toLowerCase()))) add=e.count;
    if(add){ st.v+=add; ch=true; const tgt=goalTarget(); if(st.v>=tgt){ celebrate(); if(g.next){ st.v-=tgt; st.lvl++; } else { st.v=tgt; st.done=1; } } }
  }
  if(e.type==="gift"&&e.u&&e.u.id){ const r=st.top[e.u.id]||(st.top[e.u.id]={c:0}); r.c+=e.coins; r.n=e.u.name; if(e.u.avatar) r.a=e.u.avatar; ch=true;
    const ks=Object.keys(st.top); if(ks.length>300){ ks.sort((a,b)=>st.top[a].c-st.top[b].c).slice(0,ks.length-100).forEach(k=>delete st.top[k]); } }
  if(e.type==="follow"&&C.h.fol) toast(`➕ Новый подписчик: ${e.u.name}. Спасибо`);
  if(ch){ hudSave(); if(!HUD.dt) HUD.dt=setTimeout(()=>{ HUD.dt=0; hudDraw(); },120); }
}
function goalTarget(){ const g=C.h.goal; return Math.round(+g.n*Math.pow(2,HUD.st.lvl||0)); }
const setT=(el,v)=>{ if(el.__v!==v){ el.__v=v; el.textContent=v; } };
function hudDraw(){
  const el=HUD.el; if(!el) return; const st=HUD.st, g=C.h.goal, goal=el.querySelector(".goal"), top=el.querySelector(".top");
  const both=!!(g&&C.h.top), L=24, R=960, mid=both?600:R;
  if(g){ goal.hidden=false; goal.style.left=L+"px"; goal.style.width=(mid-L)+"px";
    const G=GOALS[g.type]||GOALS.likes, tgt=goalTarget(), v=Math.min(st.v,tgt);
    setT(goal.querySelector(".ic"),G.ic);
    setT(goal.querySelector(".tx"),(g.title||("Цель"+(st.lvl?" "+(st.lvl+1):"")))+(st.done?" выполнена":""));
    goal.querySelector(".fl").style.width=(v/tgt*100)+"%";
    setT(goal.querySelector(".nm"),`${fmt(v)} / ${fmt(tgt)} ${g.type==="gift"&&g.gift?String(g.gift).slice(0,12):plural(tgt,G.f)}`);
    goal.classList.toggle("win",!!st.done);
  } else goal.hidden=true;
  if(C.h.top){ top.hidden=false; top.style.left=(both?mid+12:L)+"px"; top.style.width=(R-(both?mid+12:L))+"px";
    const list=Object.entries(st.top).sort((a,b)=>b[1].c-a[1].c).slice(0,both?2:3);
    const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
    const html=list.length?list.map(([id,r],i)=>`<span class="ch"><span class="md">${["🥇","🥈","🥉"][i]}</span><span class="av" style="${r.a?`background-image:url('${esc(r.a)}')`:""}">${r.a?"":esc([...r.n||"?"][0].toUpperCase())}</span><span class="nn">${esc(r.n)}</span><span class="cc">${fmt(r.c)}</span></span>`).join(""):`<span class="em">🏆 Топ дарителей эфира: будь первым</span>`;
    if(top.__h!==html){ top.__h=html; top.innerHTML=html; }
  } else top.hidden=true;
}
let toastQ=[], toastBusy=false;
function toast(t){ if(!HUD.el) return; if(toastQ.length<6) toastQ.push(t); if(!toastBusy) nextToast(); }
function nextToast(){ const t=toastQ.shift(); if(!t){ toastBusy=false; return; } toastBusy=true; const el=HUD.el.querySelector(".toast"); el.textContent=t; el.classList.add("on"); setTimeout(()=>{ el.classList.remove("on"); setTimeout(nextToast,450); },2600); }
function celebrate(){
  const g=C.h.goal; toast(`🏆 ${g&&g.title?g.title:"Цель эфира"} выполнена. Спасибо, чат`);
  const cv=document.createElement("canvas"); cv.width=1080; cv.height=1920; HUD.el.appendChild(cv); const x=cv.getContext("2d");
  const cols=["#22d3ee","#8b5cf6","#ff2bd6","#fbbf24","#34d399"], ps=[];
  for(let i=0;i<160;i++) ps.push({x:540+(Math.random()-.5)*300,y:420,vx:(Math.random()-.5)*1400,vy:-Math.random()*1300-300,r:Math.random()*Math.PI,vr:(Math.random()-.5)*12,c:cols[i%5],w:10+Math.random()*12});
  let last=performance.now(); const t0=last, raf=HUD.raf||requestAnimationFrame.bind(window);
  const step=now=>{ const dt=Math.min(.05,(now-last)/1000); last=now; x.clearRect(0,0,1080,1920);
    for(const p of ps){ p.vy+=1600*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.r+=p.vr*dt; x.save(); x.translate(p.x,p.y); x.rotate(p.r); x.fillStyle=p.c; x.fillRect(-p.w/2,-p.w/4,p.w,p.w/2); x.restore(); }
    if(now-t0<3200) raf(step); else cv.remove(); };
  raf(step);
}
// host hotkeys (OBS: right click the source → Interact): P / З pause, 0 reset goal and top
function hotkeys(){
  const orig=window.requestAnimationFrame.bind(window); HUD.raf=orig; let paused=false, held=[];
  window.requestAnimationFrame=function(cb){ if(paused){ held.push(cb); return 0; } return orig(cb); };
  addEventListener("keydown",e=>{ const t=e.target; if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName)) return; const k=(e.key||"").toLowerCase();
    if(k==="p"||k==="з"){ paused=!paused; HUD.el.querySelector(".pause").classList.toggle("on",paused); if(!paused){ const q=held.splice(0); q.forEach(cb=>orig(cb)); } }
    else if(k==="0"&&!e.repeat){ hudReset(); toast("🔄 Цель и топ дарителей сброшены"); } });
}

const API={v:1,CATS:Object.fromEntries(CAT_IDS.map(id=>[id,CATS[id].name])),DEF:clone(DEF),merge,encode,decode,setConfig,get config(){return C;},
  findBad,filterName,filterText,alias,apply,install,Voice,speakable,chime,hash,plural,fmt,GOALS,spam};
window.SSTools=API;

// game page: read &st= and wrap handleRaw after the game and its kit (giftfx, sspro) installed theirs
if(!/\/launcher\//.test(location.pathname)&&!window.__SST_NO_AUTO){
  try{ const q=new URLSearchParams(location.search); setConfig(decode(q.get("st")||"")); }catch(e){}
  const later=()=>setTimeout(install,0);
  const boot=()=>{ later(); try{ hudInit(); }catch(e){} };
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot); else boot();
  window.addEventListener("load",install);
}
})();
