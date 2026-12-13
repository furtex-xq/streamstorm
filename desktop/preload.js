/* Сайт может узнать, что открыт в приложении для Windows (например, чтобы спрятать кнопку «Скачать»). */
const { contextBridge } = require("electron");
contextBridge.exposeInMainWorld("StreamStormApp", { platform: "windows", version: "1.0.0" });
