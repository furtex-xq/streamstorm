/* StreamStorm: комната пульта (window.SSRoom). Общая для игры (ssplus.js), лаунчера (plus.js) и пульта на телефоне (/remote/).
   Комната = канал Supabase Realtime «ssremote-<код>», только broadcast: сервер ничего не хранит.
   SSRoom.join(код,{on(событие,данные), state(есть связь)}) → {send(событие,данные), wake(), leave(), ok}
   События: hi (телефон или лаунчер здесь), s (состояние игры), vl (плейлист), c (команда), ack (игра выполнила команду).
   Игра шлёт s только пока её слушают (есть свежий hi), иначе бесплатный лимит Supabase уходит впустую. */
(function(){
"use strict";
if(window.SSRoom) return;
const WS="wss://bxkdvddbjusbcjnzktry.supabase.co/realtime/v1/websocket", KEY="sb_publishable_loLJqmab1TolWXLIdIrgHA_AlyghDQF";
const clean=c=>String(c||"").toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,24);
const code=n=>{ const a="abcdefghjkmnpqrstuvwxyz23456789", b=new Uint8Array(n||8); crypto.getRandomValues(b); return [...b].map(x=>a[x%a.length]).join(""); };
function join(c,h){
  const topic="realtime:ssremote-"+clean(c); let ws=null, ref=0, beat=0, back=0, tries=0, dead=false, joined=false, heard=0;
  const raw=(event,payload,t)=>{ try{ if(ws&&ws.readyState===1){ ws.send(JSON.stringify({topic:t||topic,event,payload,ref:String(++ref)})); return true; } }catch(e){} return false; };
  const lost=()=>{ clearInterval(beat); if(joined){ joined=false; try{ h.state&&h.state(false); }catch(e){} } };
  function open(){ clearTimeout(back); if(dead||ws) return; let me; try{ me=ws=new WebSocket(WS+"?apikey="+encodeURIComponent(KEY)+"&vsn=1.0.0"); }catch(e){ ws=null; again(); return; }
    const slow=setTimeout(()=>{ if(!joined&&ws===me) drop(me); },12000);
    me.onopen=()=>{ heard=Date.now(); raw("phx_join",{config:{broadcast:{self:false,ack:false},presence:{key:""},private:false}}); clearInterval(beat); beat=setInterval(()=>{ if(Date.now()-heard>62000) drop(me); else raw("heartbeat",{},"phoenix"); },25000); };
    me.onmessage=e=>{ if(ws!==me) return; heard=Date.now(); let m; try{ m=JSON.parse(e.data); }catch(_){ return; }
      if(m.topic===topic&&m.event==="phx_reply"&&!joined&&m.payload&&m.payload.status==="ok"){ joined=true; tries=0; clearTimeout(slow); try{ h.state&&h.state(true); }catch(_){} }
      else if(m.topic===topic&&(m.event==="phx_error"||m.event==="phx_close"||(m.event==="phx_reply"&&!joined))) drop(me);
      else if(m.event==="broadcast"&&m.payload){ try{ h.on&&h.on(String(m.payload.event||""),m.payload.payload||{}); }catch(_){} } };
    me.onclose=()=>{ clearTimeout(slow); if(ws!==me) return; ws=null; lost(); again(); }; me.onerror=()=>drop(me); }
  function drop(me){ if(ws!==me) return; ws=null; lost(); try{ me.close(); }catch(e){} again(); }
  function again(){ if(dead) return; clearTimeout(back); back=setTimeout(open,Math.min(20000,700*Math.pow(1.7,tries++))+Math.random()*500); }
  open();
  return {send:(ev,p)=>joined&&raw("broadcast",{type:"broadcast",event:ev,payload:p||{}}),
    // телефон проснулся: проверяем, что соединение живое, иначе сразу открываем новое
    wake(){ if(dead) return; tries=0; if(!ws){ open(); return; } const me=ws, at=heard; if(me.readyState>1){ drop(me); return; } raw("heartbeat",{},"phoenix"); setTimeout(()=>{ if(ws===me&&heard===at){ tries=0; drop(me); } },2500); },
    leave(){ dead=true; clearTimeout(back); clearInterval(beat); raw("phx_leave",{}); const w=ws; ws=null; joined=false; try{ w&&w.close(); }catch(e){} },
    get ok(){ return joined; }}; }
window.SSRoom={join,clean,code};
})();
