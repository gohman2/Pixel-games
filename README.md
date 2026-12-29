# Пиксельная полка

Android-приложение с восемью пиксельными ретро-играми. Работает без интернета, без рекламы и ничего не собирает о пользователе.

![Баннер](store/graphics/feature-graphic-1024x500.png)

| Игра | Жанр | Папка |
|---|---|---|
| Ночная луза | Ретро-бильярд | `luza` |
| Огненный рейд | Стрелялка, платформер | `raid` |
| Дикий отряд | Beat ’em up | `otryad` |
| Мистер Баклажан | Платформер по книге | `baklazhan` |
| Ночной таксист | Аркадные гонки | `taxi` |
| Огород не сдаётся | Оборона грядок | `ogorod` |
| Последний этаж | Головоломка на скорость | `lift` |
| Вольт: неоновый рейд | Стрелялка, платформер | `volt` |

## Как устроено

- Все игры написаны на HTML5 и JavaScript и лежат в `app/src/main/assets/www/`. Главная страница: `shelf/index.html`.
- Приложение: одно окно с WebView (`app/src/main/java/com/softbrewer/pixelshelf/MainActivity.java`). Файлы отдаются из assets по адресу `https://appassets.androidplatform.net/`, поэтому интернет не нужен.
- Игры открываются горизонтально и на весь экран, полка в любой ориентации. Кнопка или жест «Назад» возвращают на полку.
- Шрифты локальные, под лицензией SIL OFL (тексты лицензий в `www/fonts/licenses/`).

| Параметр | Значение |
|---|---|
| Пакет | `com.softbrewer.pixelshelf` (после первой публикации в Play менять нельзя) |
| Версия | 1.2 (versionCode 4) |
| minSdk | 24 (Android 7.0) |
| targetSdk | 36 (Android 16, требование Google Play с 31 августа 2026) |

## Структура

```
app/                         Android-проект (Gradle)
  build.gradle.kts           пакет, версия, SDK, подпись
  src/main/AndroidManifest.xml
  src/main/java/…            MainActivity
  src/main/res/              иконки и строки
  src/main/assets/www/       полка, 8 игр, шрифты
tools/build.sh               сборка AAB и APK без Android Studio
tools/icon.py                рисует иконки из пиксель-арта
store/                       всё для Google Play: тексты, графика, политика конфиденциальности
docs/PUBLISHING.md           пошаговая публикация в Play Console
```

## Ключ подписи

Ключ (`key.jks`) и пароли (`keystore.properties`) **в репозиторий не кладутся** (см. `.gitignore`), потому что по ним любой может подписывать обновления от вашего имени.
Оба файла лежат локально в папке `google-play-key+pass/` в корне репозитория (она в `.gitignore`). Образец: `keystore.properties.example`.

## Сборка

### Android Studio (обычный путь)

1. File → Open → папка репозитория. Нужны Android Studio с JDK 17 и Android SDK 36.
2. Для Google Play: Build → Generate Signed App Bundle → выбрать `key.jks`. Получится `app/release/app-release.aab`.
3. Для установки на телефон: Build → Generate Signed APK.

Из командной строки: `./gradlew bundleRelease` (AAB) или `./gradlew assembleRelease` (APK), если лежит `keystore.properties`.

### Без Android Studio (Ubuntu/Debian)

```bash
sudo apt install aapt android-sdk-platform-23 dalvik-exchange apksigner zipalign openjdk-17-jdk-headless zip unzip
tools/build.sh
```

Результат: `dist/pixel-shelf-1.2.aab` (для Google Play) и `dist/pixel-shelf-1.2.apk` (для установки).

## Установка на телефон

1. Скопируйте APK на телефон.
2. Откройте его и разрешите установку из этого источника, когда Android спросит.
3. Если стоит версия с другой подписью (например, из Google Play), сначала удалите её.

## Обновление игр

Замените папку игры в `app/src/main/assets/www/<папка>/`, поднимите `versionCode` и `versionName` в `app/build.gradle.kts` и соберите заново.

## Языки

Русский, украинский, английский. Язык берётся из телефона, переключатель есть на полке. Русский текст остаётся в коде внутри `__t('...')`, переводы лежат в `www/i18n/<игра>.js` в виде `'русский': ['украинский', 'английский']`. Поменяли русскую фразу в коде: поправьте и ключ в словаре, иначе покажется русский текст.

## Публикация в Google Play

Пошагово: [docs/PUBLISHING.md](docs/PUBLISHING.md). Тексты карточки: [store/listing-ru.md](store/listing-ru.md). Политика конфиденциальности: [store/privacy-policy.md](store/privacy-policy.md).
