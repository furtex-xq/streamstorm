/* StreamStorm Launcher для Windows.
   Окно приложения открывает официальный лаунчер https://streamstorm.fun/launcher/ — поэтому игры, подарки и
   настройки всегда свежие, обновлять приложение ради новых режимов не нужно. Ключи и настройки хранятся
   в профиле приложения (%APPDATA%/StreamStorm Launcher). Нет интернета -> своя страница «Нет связи». */
const { app, BrowserWindow, shell, Menu, dialog, net, session } = require("electron");
const path = require("path");

const HOME = "https://streamstorm.fun/";
const START = HOME + "launcher/?app=win";
const OK_HOSTS = new Set(["streamstorm.fun", "www.streamstorm.fun"]);
const BG = "#0a0718";
const ICON = path.join(__dirname, "build", "icon.png");

function ours(u) { try { const x = new URL(u); return x.protocol === "https:" && OK_HOSTS.has(x.hostname); } catch (e) { return false; } }
function external(u) { try { const x = new URL(u); if (x.protocol === "https:" || x.protocol === "http:" || x.protocol === "mailto:" || x.protocol === "tg:") shell.openExternal(u); } catch (e) {} }

if (!app.requestSingleInstanceLock()) { app.quit(); }
let main = null;

function harden(win) {
  const wc = win.webContents;
  // ссылки на чужие сайты (TikFinity, Telegram, оплата) открываем в обычном браузере
  wc.setWindowOpenHandler(({ url }) => {
    if (ours(url)) return { action: "allow", overrideBrowserWindowOptions: winOpts(1100, 800) };
    external(url); return { action: "deny" };
  });
  wc.on("will-navigate", (e, url) => { if (!ours(url) && !url.startsWith("file:")) { e.preventDefault(); external(url); } });
  wc.on("did-create-window", (w) => harden(w));
  wc.on("before-input-event", (e, i) => {
    if (i.type !== "keyDown") return;
    if (i.key === "F11") { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (i.key === "F5" || (i.control && i.key.toLowerCase() === "r")) { wc.reload(); e.preventDefault(); }
    else if (i.control && (i.key === "=" || i.key === "+")) { wc.setZoomLevel(wc.getZoomLevel() + 0.5); e.preventDefault(); }
    else if (i.control && i.key === "-") { wc.setZoomLevel(wc.getZoomLevel() - 0.5); e.preventDefault(); }
    else if (i.control && i.key === "0") { wc.setZoomLevel(0); e.preventDefault(); }
  });
}

function winOpts(w, h) {
  return { width: w, height: h, minWidth: 380, minHeight: 560, backgroundColor: BG, icon: ICON, autoHideMenuBar: true,
    title: "StreamStorm Launcher",
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false,
      preload: path.join(__dirname, "preload.js"), backgroundThrottling: false } };
}

function createMain() {
  main = new BrowserWindow(Object.assign(winOpts(1380, 880), { show: false }));
  harden(main);
  main.once("ready-to-show", () => { main.maximize(); main.show(); });
  main.webContents.on("did-fail-load", (e, code, desc, url, isMain) => {
    if (!isMain || code === -3) return; // -3 = переход отменён, это не ошибка
    main.loadFile(path.join(__dirname, "offline.html"), { query: { to: url && ours(url) ? url : START } });
  });
  main.loadURL(START);
  main.on("closed", () => { main = null; });
}

// Проверка новой версии самого приложения (раз при запуске, тихо, без автоскачивания)
function checkUpdate() {
  const req = net.request("https://api.github.com/repos/furtex-xq/streamstorm/releases/latest");
  req.setHeader("User-Agent", "StreamStorm-Launcher");
  let body = "";
  req.on("response", (res) => {
    res.on("data", (c) => { body += c; });
    res.on("end", () => {
      try {
        const tag = String(JSON.parse(body).tag_name || "").replace(/^[^0-9]*/, "");
        const newer = (a, b) => { const x = a.split(".").map(Number), y = b.split(".").map(Number);
          for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
        if (tag && newer(tag, app.getVersion()) && main) {
          dialog.showMessageBox(main, { type: "info", title: "StreamStorm", buttons: ["Скачать", "Позже"], defaultId: 0, cancelId: 1,
            message: "Вышла новая версия приложения StreamStorm " + tag,
            detail: "Игры обновляются сами, а новая версия приложения добавляет удобства. Установите её поверх текущей, ключи и настройки сохранятся." })
            .then((r) => { if (r.response === 0) shell.openExternal(HOME + "#connect"); });
        }
      } catch (e) {}
    });
  });
  req.on("error", () => {});
  req.end();
}

app.on("second-instance", () => { if (main) { if (main.isMinimized()) main.restore(); main.focus(); } });
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  const ses = session.defaultSession;
  ses.setUserAgent(ses.getUserAgent().replace(/Electron\/\S+\s?/, "").replace(/streamstorm-launcher\/\S+\s?/i, "") + " StreamStormApp/" + app.getVersion());
  ses.setPermissionRequestHandler((wc, perm, cb, d) => {
    const fromUs = ours(d && d.requestingUrl || wc.getURL());
    cb(fromUs && ["clipboard-sanitized-write", "clipboard-read", "fullscreen", "notifications", "media", "speaker-selection"].includes(perm));
  });
  createMain();
  setTimeout(checkUpdate, 4000);
});
app.on("window-all-closed", () => app.quit());
