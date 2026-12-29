# Атлас благополучия

| Папка или файл | Назначение |
|---|---|
| [.github/workflows](.github/workflows/) | проверки и публикация |
| [blocks](blocks/) | стили БЭМ |
| [data](data/) | статистика и карта |
| [docs](docs/) | макеты и скриншоты |
| [images](images/) | фото и иллюстрации |
| [js](js/) | логика сайта |
| [notebooks](notebooks/) | обработка в Colab |
| [scripts](scripts/) | подготовка материалов |
| [tests](tests/) | тесты сайта |
| [.gitignore](.gitignore) | исключения Git |

[Открыть сайт на GitHub Pages](https://rmisterbeast-hash.github.io/wellbeing-atlas/) · [Запустить обработку в Google Colab](https://colab.research.google.com/github/rmisterbeast-hash/wellbeing-atlas/blob/main/notebooks/preprocess_whr2024.ipynb) · [Скриншоты](./docs/screenshots/README.md)

**Автор** — Канивец Егор, группа 301, экономический факультет ПГУ им. Т. Г. Шевченко.  
**Руководитель** — Саломатина Е. В.  
**Тема курсовой работы по дисциплине «WEB-дизайн»** — «Разработка информационного веб-сайта об уровне счастья и благополучия в странах мира».

На основе данных World Happiness Report 2024 сайт помогает найти страну, сопоставить средние оценки жизни её жителей за разные годы и сравнить данные нескольких стран. Например, можно открыть Финляндию и Молдову, выбрать Данию третьей страной и посмотреть, в каком году есть наблюдения сразу для всех трёх.

## Страницы и возможности

| Страница | Что можно сделать |
| --- | --- |
| [Главная](https://rmisterbeast-hash.github.io/wellbeing-atlas/) | Переключить год рейтинга, найти страну на карте мышью, с клавиатуры или касанием. На карте 137 контуров и 6 точечных маркеров. |
| [Каталог](https://rmisterbeast-hash.github.io/wellbeing-atlas/countries.html) | Ввести русское или английское название, отобрать страны по региону, выбрать период, вид карточек или таблицы, изменить сортировку и перейти к следующей странице результатов. |
| [Карточка страны](https://rmisterbeast-hash.github.io/wellbeing-atlas/country.html?name=Finland) | Открыть подробности страны, посмотреть годовые оценки, вклады факторов и соседей по рейтингу. В избранном браузера можно хранить до пяти стран. |
| [Сравнение](https://rmisterbeast-hash.github.io/wellbeing-atlas/compare.html) | Сопоставить две или три страны, прочитать вывод по последнему общему году, изучить таблицу вкладов за период отчёта. |
| [Факторы](https://rmisterbeast-hash.github.io/wellbeing-atlas/factors.html) | Выбрать один из шести факторов, открыть пояснение, задать веса от 0 до 5 и посмотреть подробности расчёта. Калькулятор даёт условный результат, который не влияет на опубликованные места стран. |
| [О данных](https://rmisterbeast-hash.github.io/wellbeing-atlas/about.html) | Уточнить происхождение данных, способ обработки, значения терминов и условия использования материалов. |

[![Главная страница в браузере при ширине 1280 пикселей](./docs/screenshots/index-1280.jpg)](./docs/screenshots/README.md)

## Данные и воспроизведение расчётов

Исходный набор — [World Happiness Report 2024 на Kaggle](https://www.kaggle.com/datasets/jainaru/world-happiness-report-2024-yearly-updated). Методика описана в [докладе 2024 года](https://www.worldhappiness.report/ed/2024/). Рейтинг выпуска основан на средних оценках за 2021–2023 годы. Отдельные годовые оценки за 2005–2023 годы образуют другой ряд. Значение из доклада не добавляется на график как наблюдение за 2024 год.

1. Открыть [блокнот из репозитория](https://colab.research.google.com/github/rmisterbeast-hash/wellbeing-atlas/blob/main/notebooks/preprocess_whr2024.ipynb). В меню «Среда выполнения» выбрать «Выполнить все».
2. Первая ячейка загружает две таблицы CSV автоматически. Вторая показывает пропуски и проверяет поля. В [описании источников](./data/README.md) приведены адреса копий. Для [проверки оригинала Kaggle](https://github.com/rmisterbeast-hash/wellbeing-atlas/actions/workflows/kaggle-original.yml) используются [контрольные суммы и сопоставление записей](./docs/audit/kaggle-sha256-verification.md).
3. Привести заголовки и названия стран к общей схеме. Английское название служит ключом. Для каталога добавлены русские названия и регионы. Пропуски сохраняются как `null`.
4. Сохранить позиции рейтинга выпуска и отдельно рассчитать места по имеющимся оценкам каждого года. Число стран меняется от года к году. При охвате менее 50 стран сайт показывает предупреждение.
5. Поместить результаты в `data/` и выполнить проверки, приведённые ниже.

| Файл | Содержание |
| --- | --- |
| `data/countries.json` | 143 страны и территории, место, балл, регион и шесть вкладов факторов |
| `data/happiness.json` | 2363 годовых наблюдения за 2005–2023 годы |
| `data/ranking.json` | 19 пересчитанных годовых списков и опубликованный рейтинг выпуска 2024 года |

[Геометрия карты](./data/world-map-README.md) хранится отдельно в `data/world-map.json`. Она используется для отрисовки границ и маркеров. Оценки поступают из справочника стран.

### Как проследить путь одной записи

В блокноте найдите строку `example = 'Moldova'`. Ниже выводятся последние наблюдения по Молдове и её места в двух рейтингах. Оценка 5,801 относится к 2023 году, а 5,816 — к выпуску 2024 года за 2021–2023 годы. Итоговую строку можно сверить с приложением А.

На сайте введите Moldova в каталоге и откройте карточку. Параметр `name=Moldova` связывает карточку с записями в таблицах. В [data.js](js/data.js) загружаются данные, в [app.js](js/app.js) функция `renderCountry` заполняет карточку, а `renderCompare` сопоставляет страны. За контуры и выбор страны отвечает [world-map.js](js/world-map.js).

## Реализация и запуск

Шесть HTML-документов и общая таблица стилей `style.css` находятся в корне. В `blocks/` собраны компоненты Nested БЭМ с каталогами `elements/` и `modifiers/`. Стили построены по принципу mobile-first. Применены CSS-переменные, Grid и Flexbox. Папка `js/` содержит модули JavaScript, загрузку данных через Fetch API, построение графиков Chart.js и работу с localStorage. В `notebooks/` находится блокнот обработки, в `scripts/` — сценарии подготовки и проверки материалов.

Для локального просмотра запустить из корня проекта `python -m http.server 8000` и открыть [http://localhost:8000/](http://localhost:8000/). Сервер нужен для загрузки JSON. Для публикации GitHub Actions собирает статические файлы из ветки `main` и передаёт их в GitHub Pages. Отдельный [сценарий](./scripts/verify_preprocessing.py) повторно выполняет код блокнота и сопоставляет результаты с тремя файлами JSON.

## Проектирование и проверка

- [Интеллект-карта](./docs/architecture/mindmap.svg) и [18 прототипов](./docs/prototypes/README.md) показывают устройство шести страниц на трёх ширинах.
- [Снимки в Chromium](./docs/screenshots/README.md) и [протокол](./docs/screenshots/manifest.json) фиксируют HTTP-код, ширину окна и документа, ошибки JavaScript при 320, 768 и 1280 пикселях.
- Для проверки структуры и данных выполнить `node tests/validate.mjs`, для проверки контраста — `node tests/contrast.mjs`.
- Для повторения браузерных проверок при запущенном локальном сервере выполнить `npm install --no-save @playwright/test@1.56.1`, затем `npx playwright install --with-deps` и `npx playwright test --config=playwright.config.cjs`.
- [Журнал автоматических проверок](https://github.com/rmisterbeast-hash/wellbeing-atlas/actions/workflows/quality.yml) содержит результаты для Chromium, Firefox и WebKit. Проверка WebKit в Playwright не подтверждает ручной запуск Safari на устройстве Apple.
- [Релиз 1.0](https://github.com/rmisterbeast-hash/wellbeing-atlas/releases/tag/v1.0) содержит исходный код сайта, данные и скриншоты. [Журнал публикаций](https://github.com/rmisterbeast-hash/wellbeing-atlas/actions/workflows/deploy.yml) показывает результаты сверки файлов сайта с репозиторием.

## Лицензии и авторы материалов

Авторский код и оригинальные SVG-иллюстрации распространяются по [лицензии MIT](./LICENSE). В папке `images/` сохранены подготовленные для сайта варианты WebP шириной 640 и 1200 пикселей. Для фотографий из Wikimedia Commons использована лицензия CC BY-SA 4.0. Ссылки на оригиналы и описание преобразований приведены в [реестре изображений](./docs/image-credits.md).

- Хельсинки — [JIP](https://commons.wikimedia.org/wiki/File:Skyline_of_Helsinki_seen_from_Hotel_Torni.jpg).
- Токио — [Maksym Kozlenko](https://commons.wikimedia.org/wiki/File:Tokyo_Street.jpg).
- Париж — [DiscoA340](https://commons.wikimedia.org/wiki/File:City_Street_in_Paris,_France_2.jpg).

Границы подготовлены по данным Natural Earth. Для графиков используется Chart.js, для оформления — шрифты Nunito и Open Sans. Лицензии этих материалов действуют отдельно. В [метаданных набора Kaggle](https://www.kaggle.com/datasets/jainaru/world-happiness-report-2024-yearly-updated) указана CC0. Для первичных данных Gallup следует учитывать [условия доступа World Happiness Report](https://www.worldhappiness.report/data-sharing/).
