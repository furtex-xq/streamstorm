# StreamStorm Launcher для Windows

Приложение-окно для официального лаунчера https://streamstorm.fun/launcher/ (Electron).
Игры и режимы грузятся с сайта, поэтому всегда свежие; ключ и настройки хранятся в профиле приложения.

- `main.js` — окно, внешние ссылки в обычный браузер, окна «Мультиэфира», F5/F11/Ctrl±, страница «Нет связи», проверка новой версии (`/download/version.json`).
- `installer.nsi` — установщик NSIS (на пользователя, без прав администратора, ярлыки, удаление через «Приложения»).
- Сборка на Linux без Wine: `npm i && MAKENSIS=/path/to/makensis ./build.sh` → `dist/StreamStorm-Setup.exe`.
- Выпуск: положить `dist/StreamStorm-Setup.exe` в `/download/` сайта (файл должен быть меньше 100 МБ — лимит GitHub) и обновить `/download/version.json`. Кнопки на сайте ведут на `/download/StreamStorm-Windows.zip`.
- Новая версия: поднять `version` в package.json и `!define VERSION` не нужен (build.sh передаёт сам), собрать, заменить файл, поднять version.json. Приложение само предложит обновиться.
