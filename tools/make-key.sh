#!/bin/bash
# Создаёт ключ загрузки для Google Play и keystore.properties. Запускать один раз.
# Пароль вводится здесь и никуда не отправляется. Папка google-play-key+pass в .gitignore.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="$ROOT/google-play-key+pass"
KEY="$DIR/key.jks"; PROPS="$DIR/keystore.properties"
[ ! -e "$KEY" ] || { echo "Ключ уже есть: $KEY. Ничего не меняю."; exit 1; }
[ ! -e "$PROPS" ] || { echo "Уже есть $PROPS. Ничего не меняю."; exit 1; }
echo "Придумай пароль: от 12 символов, только латинские буквы, цифры и - _ . (на экране его не видно)"
read -rsp "Пароль: " PW; echo
read -rsp "Ещё раз: " PW2; echo
[ "$PW" = "$PW2" ] || { echo "Пароли не совпадают."; exit 1; }
[[ "$PW" =~ ^[A-Za-z0-9._-]{12,}$ ]] || { echo "Пароль слишком короткий или содержит другие символы."; exit 1; }
umask 077; mkdir -p "$DIR"
export PW
keytool -genkeypair -keystore "$KEY" -storetype PKCS12 -alias shelf -keyalg RSA -keysize 4096 -validity 10950 \
  -dname "CN=Soft Brewer" -storepass:env PW -keypass:env PW
printf 'storeFile=%s\nstorePassword=%s\nkeyAlias=shelf\nkeyPassword=%s\n' key.jks "$PW" "$PW" > "$PROPS"
echo "Готово. Ключ: $KEY"
echo "Сохрани пароль в менеджере паролей и сделай копию key.jks в другом надёжном месте."
