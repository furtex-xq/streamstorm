#!/usr/bin/env python3
"""ss-clean-v1: демо (превью в лаунчере, src=demo, демо-боты) не оставляет следов в живой игре.
Вставляет <script id="ss-clean"> первым тегом в <head> каждой игры. Повторный запуск заменяет старую версию.
Запуск: python3 games/_tools/demo_clean.py <repo>"""
import re, sys, pathlib

SHIM = r'''<script id="ss-clean">/* ss-clean-v1: демо не оставляет следов в эфире.
   Пока идёт демо (src=demo, превью лаунчера, демо-боты) победы, уровни, рекорды, топ дарителей и цели
   пишутся только в память вкладки и пропадают при закрытии. Ключ, картинки подарков и настройки не трогаем.
   В живой игре один раз чистим то, что демо успело записать раньше. */
(function(){
  var S; try{ S=window.localStorage; if(!S) return; }catch(e){ return; }
  var q=new URLSearchParams(location.search), DEMO=(q.get("src")||"demo").toLowerCase()==="demo"||q.get("demo")==="1";
  var KEEP=/^(ss_license_v1|ss_giftpics_v1|ss:|ml:|sb-|ss_clean_v1)/;   // общие: ключ, подарки, настройки сайта и лаунчера
  var P=Storage.prototype, get=P.getItem, set=P.setItem, del=P.removeItem, mem={};
  function bots(){ try{ return !!botsOn; }catch(e){ return false; } }   // демо-боты, включённые вручную
  function sand(st,k){ return st===S&&(DEMO||bots())&&!KEEP.test(String(k)); }
  P.getItem=function(k){ if(sand(this,k)&&Object.prototype.hasOwnProperty.call(mem,k)) return mem[k]; return get.call(this,k); };
  P.setItem=function(k,v){ if(sand(this,k)){ mem[k]=String(v); return; } return set.call(this,k,v); };
  P.removeItem=function(k){ if(sand(this,k)){ mem[k]=null; return; } return del.call(this,k); };
  if(DEMO) return;
  try{
    if(get.call(S,"ss_clean_v1")) return;
    var BOT=/^(bot\d+|Саня_228|katya\.love|Мурат|DimonPro|Олежка|айгерим|Vlad_TT|Настя|Бека|Lena_K|Тимур|Ярик|ZhanaR|Макс|Polina|Арман|Dasha|Kostya|Аня|Mira)$/;
    var keys=[]; for(var i=0;i<S.length;i++){ var k=S.key(i); if(k&&!KEEP.test(k)&&k!=="sst_battle_v1") keys.push(k); }
    keys.forEach(function(k){
      if(k==="sst_season_v1"){ try{ var s=JSON.parse(get.call(S,k)||"null"); if(s&&s.v){ for(var id in s.v) if(BOT.test(id)||BOT.test((s.v[id]||{}).n||"")) delete s.v[id]; set.call(S,k,JSON.stringify(s)); } }catch(e){ del.call(S,k); } }
      else if(/(_wins|_pops|_miles|_record|_level)(_|$)|^sst_hud_v1$|^(boss_level|car_record_|horse_wins_)/.test(k)) del.call(S,k);   // старые счётчики эфира, куда могли попасть демо-боты
    });
    set.call(S,"ss_clean_v1",String(Date.now()));
  }catch(e){}
})();
</script>'''

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
n = 0
for f in sorted(root.glob("games/*/index.html")):
    if f.parent.name.startswith("_"):
        continue
    s = f.read_text(encoding="utf-8")
    s = re.sub(r'<script id="ss-clean">.*?</script>\n?', "", s, flags=re.S)
    m = re.search(r'<meta charset="utf-8">\n?', s, flags=re.I) or re.search(r"<head>\n?", s)
    if not m:
        print("skip (no <head>):", f); continue
    s = s[:m.end()] + SHIM + "\n" + s[m.end():]   # после meta charset: кодировка должна быть в первых 1024 байтах
    f.write_text(s, encoding="utf-8"); n += 1
print("patched", n)
