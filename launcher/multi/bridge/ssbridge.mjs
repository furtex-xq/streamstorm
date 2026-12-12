// StreamStorm Мост — события из нескольких TikTok LIVE одновременно (до 10 аккаунтов).
// Одна программа на компьютере стримера. Каждое окно игры подключается к своему аккаунту:
//   ws://localhost:21300/@ник   — подарки, лайки, чат, подписки этого эфира (формат как у TikFinity)
//   ws://localhost:21300/status — состояние всех аккаунтов для лаунчера
// Мост сам подключается к эфиру, когда открыто окно игры с этим ником, и отключается, когда окна закрыты.
// Запуск: start.bat (Windows) или `npm install && node ssbridge.mjs`.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { WebcastPushConnection } from "tiktok-live-connector/legacy";

const VERSION = "1.0.0";
const DIR = path.dirname(fileURLToPath(import.meta.url));
let conf = {};
try { conf = JSON.parse(fs.readFileSync(path.join(DIR, "bridge.json"), "utf8")); } catch (e) {}
const PORT = +(process.env.SS_PORT || conf.port || 21300);
const MAX = +(conf.maxAccounts || 10);
const API_KEY = process.env.SS_EULER_KEY || conf.eulerApiKey || undefined; // необязательно: свой ключ Euler Stream снимает лимиты
const RETRY_MS = 20000, LINGER_MS = 30000;
const FORWARD = ["chat", "gift", "like", "follow", "share", "member", "social", "roomUser", "streamEnd", "subscribe", "emote", "envelope", "questionNew"];

const log = (...a) => console.log(new Date().toLocaleTimeString("ru-RU", { hour12: false }), ...a);
const clean = s => String(s || "").trim().replace(/^https?:\/\/(www\.)?tiktok\.com\//i, "").replace(/\/live.*$/i, "").replace(/^@/, "").toLowerCase();
const okName = s => /^[a-z0-9._]{2,24}$/.test(s);

/** @type {Map<string, Acc>} */
const accounts = new Map();
const statusClients = new Set();

class Acc {
  constructor(name) {
    this.name = name; this.clients = new Set(); this.state = "idle"; this.err = ""; this.viewers = 0;
    this.gifts = 0; this.since = 0; this.conn = null; this.retry = null; this.linger = null;
  }
  info() { return { user: this.name, state: this.state, err: this.err, viewers: this.viewers, gifts: this.gifts, windows: this.clients.size, since: this.since }; }
  send(obj) { let s; try { s = JSON.stringify(obj, (k, v) => typeof v === "bigint" ? String(v) : v); } catch (e) { return; } for (const c of this.clients) if (c.readyState === 1) c.send(s); }
  setState(st, err = "") { this.state = st; this.err = err; this.send({ event: "ssbridge", data: { user: this.name, state: st, err } }); pushStatus(); }
  attach(ws) {
    clearTimeout(this.linger); this.linger = null; this.clients.add(ws);
    ws.send(JSON.stringify({ event: "ssbridge", data: { user: this.name, state: this.state, err: this.err } }));
    if (!this.conn) this.connect();
    pushStatus();
  }
  detach(ws) {
    this.clients.delete(ws); pushStatus();
    if (!this.clients.size && !this.linger) this.linger = setTimeout(() => { this.linger = null; if (!this.clients.size) this.stop(); }, LINGER_MS);
  }
  connect() {
    clearTimeout(this.retry); this.retry = null;
    const opt = { processInitialData: false, enableExtendedGiftInfo: false, fetchRoomInfoOnConnect: true };
    if (API_KEY) opt.apiKey = API_KEY;
    const c = new WebcastPushConnection(this.name, opt); this.conn = c;
    this.setState("connecting");
    for (const ev of FORWARD) c.on(ev, data => {
      if (c !== this.conn) return;
      if (ev === "roomUser") { this.viewers = +data.viewerCount || this.viewers; }
      if (ev === "gift") this.gifts++;
      this.send({ event: ev, data });
      if (ev === "streamEnd") { this.setState("offline", "Эфир закончился"); this.later(); }
    });
    c.on("disconnected", () => { if (c !== this.conn) return; if (this.state === "live") { this.setState("offline", "Связь с эфиром потеряна"); this.later(); } });
    c.on("error", () => {}); // подробности приходят в catch ниже, здесь только глушим шум
    c.connect().then(st => {
      if (c !== this.conn) return;
      this.since = Date.now(); this.setState("live");
      log(`🟢 @${this.name}: подключено к эфиру (комната ${st && st.roomId || "?"})`);
    }).catch(e => {
      if (c !== this.conn) return;
      const m = String(e && (e.message || e.info) || e || "") + " " + String(e && e.exception && e.exception.message || "");
      if (/ENOTFOUND|ECONN|ETIMEDOUT|EAI_AGAIN|socket hang up/i.test(m)) {
        this.setState("error", "Нет связи с TikTok: проверьте интернет");
        log(`🔴 @${this.name}: нет связи с TikTok, повторю через ${RETRY_MS / 1000} сек`);
        return this.later();
      }
      const off = /offline|not.*live|isn't online|UserOffline|LIVE has ended|room.?id/i.test(m) || (e && e.name === "UserOfflineError");
      this.setState(off ? "offline" : "error", off ? "Аккаунт сейчас не в эфире" : m.slice(0, 160));
      log(off ? `⚪ @${this.name}: не в эфире, жду…` : `🔴 @${this.name}: ${m}`);
      this.later();
    });
  }
  later() {
    try { this.conn && this.conn.disconnect(); } catch (e) {}
    this.conn = null;
    if (this.clients.size) { clearTimeout(this.retry); this.retry = setTimeout(() => this.connect(), RETRY_MS); }
  }
  stop() {
    clearTimeout(this.retry); clearTimeout(this.linger);
    try { this.conn && this.conn.disconnect(); } catch (e) {}
    this.conn = null; accounts.delete(this.name); log(`⏹ @${this.name}: окна закрыты, отключился`); pushStatus();
  }
}

function status() { return { bridge: "streamstorm", v: VERSION, max: MAX, keyed: !!API_KEY, accounts: [...accounts.values()].map(a => a.info()) }; }
let pushT = null;
function pushStatus() {
  if (pushT) return;
  pushT = setTimeout(() => { pushT = null; const s = JSON.stringify(status()); for (const c of statusClients) if (c.readyState === 1) c.send(s); }, 150);
}
setInterval(pushStatus, 5000);

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Private-Network", "true");
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
  res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(status()));
});
const wss = new WebSocketServer({ server });
wss.on("error", () => {}); // ошибки порта разбираем ниже, на server
wss.on("connection", (ws, req) => {
  const p = decodeURIComponent((req.url || "/").split("?")[0]).replace(/^\/+/, "");
  const q = new URL(req.url || "/", "http://x").searchParams;
  if (p === "status") {
    statusClients.add(ws); ws.send(JSON.stringify(status()));
    ws.on("close", () => statusClients.delete(ws));
    return;
  }
  const name = clean(q.get("user") || p);
  if (!okName(name)) { ws.send(JSON.stringify({ event: "ssbridge", data: { state: "error", err: "Укажите ник: ws://localhost:" + PORT + "/@ник" } })); return ws.close(); }
  let a = accounts.get(name);
  if (!a) {
    if (accounts.size >= MAX) { ws.send(JSON.stringify({ event: "ssbridge", data: { user: name, state: "error", err: `Максимум ${MAX} аккаунтов` } })); return ws.close(); }
    a = new Acc(name); accounts.set(name, a); log(`➕ @${name}: открыто окно игры`);
  }
  a.attach(ws);
  ws.on("close", () => a.detach(ws));
  ws.on("error", () => {});
});
server.on("error", e => {
  if (e.code === "EADDRINUSE") { log(`Порт ${PORT} уже занят: мост, похоже, уже запущен. Это окно можно закрыть.`); process.exit(1); }
  throw e;
});
server.listen(PORT, "127.0.0.1", () => {
  log(`⚡ StreamStorm Мост ${VERSION} запущен: ws://localhost:${PORT}/@ник (до ${MAX} аккаунтов)`);
  log("Не закрывайте это окно во время эфиров. Окна игр подключатся сами.");
});
process.on("unhandledRejection", e => log("Ошибка:", e && e.message || e));
