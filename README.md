# Aura

Лаунчер для LG webOS TV с root (webOS 25, LG G5) в стиле Apple TV. TypeScript и Vite, без фреймворков.

    npm install
    npm run dev      # демо в браузере, http://localhost:5173
    npm run build    # проверка типов и сборка в dist/
    npm run check    # форматирование, ESLint, сборка и тесты в Chrome
    npm run icons    # иконки приложения из assets/icon.svg

## Установка на телевизор

Нужны root, [Homebrew Channel](https://github.com/webosbrew/webos-homebrew-channel) и
[Home Chooser](https://github.com/webosbrew/home-chooser).

1. В Homebrew Channel откройте настройки и добавьте репозиторий:
   `https://raw.githubusercontent.com/lowfie/aura/homebrew/apps.json`
2. Установите Aura из списка приложений. Новые версии появляются там же.
3. Выберите Aura лаунчером в Home Chooser.

## Выпуск версии

    npm version patch         # или minor: меняет package.json, создаёт коммит и тег
    git push --follow-tags

Дальше всё делает GitHub (`.github/workflows/release.yml`): проверяет код, собирает пакет, создаёт релиз и обновляет
`apps.json` в ветке `homebrew`, который читает Homebrew Channel.

## Разработка

Устройство кода: `ARCHITECTURE.md`.

В браузере вместо телевизора работает демо-набор приложений (`src/platform/demo.ts`).
Состояния для проверки: `?hcmock=absent`, `?hcmock=not-home`, `?hcmock=before-elevation`.

| Пульт         | Клавиатура       | Действие                             |
| ------------- | ---------------- | ------------------------------------ |
| Стрелки       | Стрелки          | Выбор                                |
| OK            | Enter            | Открыть                              |
| Удерживать OK | Удерживать Enter | Меню: переместить, избранное, скрыть |
| Back          | Esc              | Назад                                |

Указателем (мышь или Magic Remote) избранное можно перетаскивать, а праздничные фигуры нажимать.
Праздники включаются по датам из `src/features/holidays/calendar.ts` или вручную в настройках.

Кнопку Home, список приложений, иконки и входы даёт [Home Chooser](https://github.com/webosbrew/home-chooser);
его клиент лежит в `src/platform/vendor` (Apache-2.0). Обои: `WALLPAPERS.md`. Погода: Open-Meteo.
