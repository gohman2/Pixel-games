#!/bin/bash
# Створює ключ завантаження для Google Play і keystore.properties. Запускати один раз.
# Пароль вводиться тут і нікуди не надсилається. Ключ лежить поза репозиторієм.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="${KEY_DIR:-$(dirname "$ROOT")/pixel-shelf-key}"
KEY="$DIR/key.jks"; PROPS="$ROOT/keystore.properties"
[ ! -e "$KEY" ] || { echo "Ключ уже є: $KEY. Нічого не змінюю."; exit 1; }
[ ! -e "$PROPS" ] || { echo "Уже є $PROPS. Нічого не змінюю."; exit 1; }
echo "Придумай пароль: від 12 символів, лише латинські літери, цифри та - _ . (на екрані його не видно)"
read -rsp "Пароль: " PW; echo
read -rsp "Ще раз: " PW2; echo
[ "$PW" = "$PW2" ] || { echo "Паролі не збігаються."; exit 1; }
[[ "$PW" =~ ^[A-Za-z0-9._-]{12,}$ ]] || { echo "Пароль закороткий або має інші символи."; exit 1; }
umask 077; mkdir -p "$DIR"
export PW
keytool -genkeypair -keystore "$KEY" -storetype PKCS12 -alias shelf -keyalg RSA -keysize 4096 -validity 10950 \
  -dname "CN=Soft Brewer" -storepass:env PW -keypass:env PW
printf 'storeFile=%s\nstorePassword=%s\nkeyAlias=shelf\nkeyPassword=%s\n' "$KEY" "$PW" "$PW" > "$PROPS"
echo "Готово. Ключ: $KEY"
echo "Збережи пароль у менеджері паролів і зроби копію key.jks в іншому надійному місці."
