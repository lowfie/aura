<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg" />
  <img src="docs/images/logo-light.svg" width="300" alt="Aura" />
</picture>

Лаунчер в стиле Apple TV для телевизоров LG webOS с root

[![Check](https://github.com/lowfie/aura/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/lowfie/aura/actions/workflows/check.yml)
[![Release](https://img.shields.io/github/v/release/lowfie/aura)](https://github.com/lowfie/aura/releases/latest)

**Русский** · [English](README.en.md)

<img src="docs/images/demo.gif" width="800" alt="Демо: главный экран, погода, приложения и смена обоев" />

</div>

## Возможности

- **Главный экран** с избранным, часами, погодой и устройствами HDMI. Плитки можно переставлять, скрывать и перетаскивать.
- **Погода:** OK на виджете открывает прогноз по часам и на 10 дней, ветер, давление, УФ-индекс и другое.
- **Оформление:** светлая и тёмная тема, прозрачность, фото и живые обои, стили и шрифты часов. Изменения видны сразу.
- **Праздники:** снег, гирлянда и рисованные фигуры появляются по датам; их можно выключить.
- **Пульт и указатель** Magic Remote работают одинаково удобно.
- Русский и английский язык.

![Главный экран в новогоднем оформлении](docs/images/main.jpg)

| Погода                              | Настройки                              |
| ----------------------------------- | -------------------------------------- |
| ![Погода](docs/images/weather.jpg)  | ![Настройки](docs/images/settings.jpg) |
| **Обои**                            | **Светлая тема**                       |
| ![Обои](docs/images/wallpapers.jpg) | ![Светлая тема](docs/images/light.jpg) |

## Установка

Нужны телевизор LG с root и [Homebrew Channel](https://github.com/webosbrew/webos-homebrew-channel).
[Home Chooser](https://github.com/webosbrew/home-chooser) нужен только для кнопки Home на пульте: без него Aura
открывается как обычное приложение. Проверено на LG G5 с webOS 25. Рассчитано
на webOS 5 и новее (телевизоры с 2020 года), но на других моделях не проверялось. На webOS 5 и 6 падающий
снег, живые обои и часть анимаций сначала выключены: чтобы включить, выберите «Все» в «Настройки → Оформление →
Анимации».

1. В настройках Homebrew Channel добавьте репозиторий:

   ```
   https://raw.githubusercontent.com/lowfie/aura/homebrew/apps.json
   ```

2. Установите Aura из списка приложений. Новые версии появляются там же.
3. Чтобы Aura открывалась кнопкой Home, установите из Homebrew Channel приложение Home Chooser и выберите в нём Aura.

## Управление

| Пульт         | Клавиатура       | Действие                             |
| ------------- | ---------------- | ------------------------------------ |
| Стрелки       | Стрелки          | Выбор                                |
| OK            | Enter            | Открыть                              |
| Удерживать OK | Удерживать Enter | Меню: переместить, избранное, скрыть |
| Back          | Esc              | Назад, на главном экране запущенные  |
| Home          |                  | На главный экран из любого места     |

Указателем избранное можно перетаскивать, а праздничные фигуры нажимать.

## Разработка

TypeScript и Vite, без фреймворков. Нужны Node.js 18 или 20 и Chrome для тестов.

```sh
npm install
npm run dev      # демо в браузере, http://localhost:5173
npm run check    # форматирование, ESLint, сборка и тесты в Chrome
npm run package  # пакет .ipk в release/
```

Вместо телевизора в браузере работает демо-набор приложений. Состояния Home Chooser для проверки: `?hcmock=absent`,
`?hcmock=not-home`, `?hcmock=before-elevation`.

- [Устройство кода](ARCHITECTURE.md)
- [Как участвовать и выпускать версии](CONTRIBUTING.md)
- [Список изменений](CHANGELOG.md)

## Благодарности

- [Home Chooser](https://github.com/webosbrew/home-chooser): кнопка Home, список приложений и входов (без него список даёт Homebrew Channel). Его клиент лежит в
  `src/platform/vendor` (Apache-2.0).
- [Open-Meteo](https://open-meteo.com/): погода.
- [Wikimedia Commons](WALLPAPERS.md): фотографии обоев (CC0).
- [Fontsource](https://fontsource.org/): шрифты (OFL).

## Лицензия

[PolyForm Noncommercial 1.0.0](LICENSE): Aura можно пользоваться, менять её и делиться ею в некоммерческих целях.
Продавать её и использовать в бизнесе нельзя. У клиента Home Chooser, шрифтов и фотографий свои лицензии, они указаны
выше.

Проект не связан с LG и Apple. Названия приложений принадлежат их владельцам.
