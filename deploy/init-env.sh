#!/bin/sh
# Создаёт deploy/.env со случайными секретами: sh deploy/init-env.sh demo.example.kz
set -eu
domain=${1:?Укажите домен стенда, например demo.example.kz}
target=$(dirname "$0")/.env
if [ -e "$target" ]; then
  echo "$target уже есть, не меняю: с новым ENCRYPTION_KEYS старые ответы не прочитать" >&2
  exit 1
fi
umask 077
cat > "$target" <<ENV
SITE_ADDRESS=$domain
PUBLIC_URL=https://$domain
DB_PASSWORD=$(openssl rand -hex 24)
JWT_SECRET=$(openssl rand -hex 48)
ENCRYPTION_KEYS=1:$(openssl rand -base64 32)
# Пароль всех демо-сотрудников
SEED_PASSWORD=$(openssl rand -hex 8)
# Токен бота от @BotFather. Пусто — работает «Демо-телефон»
TELEGRAM_BOT_TOKEN=
DEMO_INBOX=true
ENV
echo "Готово: $target"
