# Anamio — предвизитные анкеты пациента

Пациент заполняет анкету (жалобы, анамнез, аллергии, препараты) до приёма,
врач видит готовую сводку и переносит её в карту после подтверждения.

Демо-проект. Все данные пациентов — вымышленные.

## Стек
- Backend: NestJS, Prisma, PostgreSQL, Telegram Bot API
- Frontend: React (Vite) PWA, офлайн-режим, RU/KZ
- Инфраструктура: Docker Compose, GitHub Actions

## Состояние
Работает сквозной сценарий: запись → ссылка и код → анкета (в том числе без связи) →
сводка врачу → подтверждение → mock-ЭМК. Анкеты для пяти специальностей админ правит
в конструкторе, раздел «Анкеты». Что дальше — см. [план](docs/PLAN.md).

## Запуск (локально)
Нужны Node.js 22.22.2+, pnpm 10 и Docker. Все команды — из корня:
```bash
pnpm install
pnpm env:init
docker compose up -d --wait db
pnpm db:migrate
pnpm db:seed
pnpm dev
```
- Приложение: http://localhost:5173
- Swagger: http://localhost:3000/api/docs

`env:init` создаёт `backend/.env` со случайными секретами. `db:seed` загружает вымышленных
врачей, пациентов и приёмы; вход — `admin@anamio.test` или, например,
`therapist@anamio.test`, пароль — `SEED_PASSWORD` из `backend/.env`.

## Как пройти сценарий
1. Войдите на http://localhost:5173/staff как `admin@anamio.test`, выберите завтрашний день
   и нажмите «Показать QR» у пациента.
2. Без Telegram нажмите «Запустить бота вместо пациента»: ссылка и коды придут
   в раздел «Демо-телефон».
3. Откройте ссылку, войдите по коду, заполните и отправьте анкету.
4. Войдите как врач этого пациента, откройте приём и подтвердите запись в карту.

**Telegram:** создайте бота у @BotFather, впишите токен в `TELEGRAM_BOT_TOKEN` в `backend/.env`
и перезапустите сервер. «Демо-телефон» при этом выключится. Ссылка из бота откроется
на телефоне, только если `PUBLIC_URL` доступен с него, — `localhost` не подойдёт.

## Разработка
```bash
pnpm lint && pnpm typecheck && pnpm test
```
Тестам нужна запущенная база; они используют отдельную `anamio_test`. Без базы —
`pnpm --filter @anamio/backend test:unit`.

После изменения API выполните `pnpm api:generate` и закоммитьте `backend/openapi.json`
и `frontend/src/api/schema.d.ts`: по ним фронт получает типы.
