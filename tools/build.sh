#!/bin/bash
# Сборка без Gradle и Android Studio (Ubuntu/Debian).
# Делает dist/pixel-shelf-<версия>.aab (для Google Play) и dist/pixel-shelf-<версия>.apk (для установки на телефон).
#
# Нужно один раз:  sudo apt install aapt android-sdk-platform-23 dalvik-exchange apksigner zipalign openjdk-17-jdk-headless
# Ключ и пароли:   keystore.properties в корне репозитория (образец: keystore.properties.example)
# Запуск:          tools/build.sh
#
# Версия, пакет и уровни SDK берутся из app/build.gradle.kts, чтобы не держать их в двух местах.
# android-23.jar нужен только для компиляции: targetSdk ставится из build.gradle.kts (36).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
AJ=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
G=app/build.gradle.kts
val() { sed -nE "s/^ *$1 *= *\"?([^\"]+)\"?.*/\1/p" "$G" | head -1; }
PKG=$(val applicationId); VC=$(val versionCode); VN=$(val versionName)
MIN=$(val minSdk); TGT=$(val targetSdk)
echo "Пакет $PKG, версия $VN ($VC), minSdk $MIN, targetSdk $TGT"

PROPS="$ROOT/google-play-key+pass/keystore.properties"; [ -f "$PROPS" ] || PROPS="$ROOT/keystore.properties"
prop() { sed -nE "s/^$1=(.*)/\1/p" "$PROPS" | head -1; }
[ -f "$PROPS" ] || { echo "Нет keystore.properties (см. keystore.properties.example)"; exit 1; }
KS=$(prop storeFile); KP=$(prop storePassword); KA=$(prop keyAlias); KK=$(prop keyPassword)
case "$KS" in /*) ;; *) KS="$(dirname "$PROPS")/$KS";; esac

B=build/manual; rm -rf "$B"; mkdir -p "$B"/{gen,classes,res,base} dist
# манифест: в исходнике нет package (его задаёт Gradle), добавляем
sed "s|<manifest |<manifest package=\"$PKG\" |" app/src/main/AndroidManifest.xml > "$B/AndroidManifest.xml"

aapt2 compile --dir app/src/main/res -o "$B/res.zip"
LINK=(-I "$AJ" --manifest "$B/AndroidManifest.xml" --min-sdk-version "$MIN" --target-sdk-version "$TGT"
      --version-code "$VC" --version-name "$VN" --auto-add-overlay "$B/res.zip")
aapt2 link --proto-format -o "$B/proto.apk" --java "$B/gen" "${LINK[@]}"
aapt2 link -o "$B/binary.apk" "${LINK[@]}" -A app/src/main/assets -0 woff2 -0 jpg

javac -nowarn --release 8 -classpath "$AJ" -d "$B/classes" $(find app/src/main/java "$B/gen" -name '*.java') 2>&1 | grep -v -i warning || true
dalvik-exchange --dex --min-sdk-version="$MIN" --output="$B/classes.dex" "$B/classes"

# --- AAB: модуль base + BundleConfig.pb ---
( cd "$B/base" && unzip -q ../proto.apk && mkdir -p manifest dex \
  && mv AndroidManifest.xml manifest/ && cp ../classes.dex dex/ && cp -r "$ROOT/app/src/main/assets" assets )
# BundleConfig { bundletool { version: "1.17.2" } }
printf '\x0a\x08\x12\x06%s' "1.17.2" > "$B/BundleConfig.pb"
AAB="dist/pixel-shelf-$VN.aab"; rm -f "$AAB"
# в архиве: BundleConfig.pb и папка base/ (manifest, dex, res, resources.pb, assets)
( cd "$B" && zip -q -r -X -D -n .woff2:.jpg "$ROOT/$AAB" BundleConfig.pb base )
jarsigner -keystore "$KS" -storepass "$KP" -keypass "$KK" -sigalg SHA256withRSA -digestalg SHA-256 "$AAB" "$KA" >/dev/null
jarsigner -verify "$AAB" | tail -1

# --- APK для прямой установки ---
cp "$B/binary.apk" "$B/unsigned.apk"; ( cd "$B" && zip -q unsigned.apk classes.dex )
zipalign -f -p 4 "$B/unsigned.apk" "$B/aligned.apk"
APK="dist/pixel-shelf-$VN.apk"
apksigner sign --ks "$KS" --ks-pass "pass:$KP" --key-pass "pass:$KK" --ks-key-alias "$KA" --out "$APK" "$B/aligned.apk"
rm -f "$APK.idsig"
apksigner verify "$APK" && echo "APK подписан"
ls -la dist/
