# StreamStorm Launcher для Windows

Приложение-окно для официального лаунчера https://streamstorm.fun/launcher/ (Electron).
Игры и режимы грузятся с сайта, поэтому всегда свежие; ключ и настройки хранятся в профиле приложения.

- `main.js` — окно, внешние ссылки в обычный браузер, окна «Мультиэфира», F5/F11/Ctrl±, страница «Нет связи», проверка новой версии (GitHub Releases).
- `installer.nsi` — установщик NSIS (на пользователя, без прав администратора, ярлыки, удаление через «Приложения»).
- Сборка на Linux без Wine: `npm i && MAKENSIS=/path/to/makensis ./build.sh` → `dist/StreamStorm-Setup.exe`.
- Выпуск: GitHub Release с тегом `vX.Y.Z` и файлом `StreamStorm-Setup.exe`; кнопки на сайте ведут на `releases/latest/download/StreamStorm-Setup.exe`.
- Новая версия: поднять `version` в package.json, собрать, выпустить релиз. Приложение само предложит обновиться.
