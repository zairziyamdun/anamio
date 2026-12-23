# Anamio — предвизитные анкеты пациента

Пациент заполняет анкету (жалобы, анамнез, аллергии, препараты) до приёма,
врач видит готовую сводку и переносит её в карту после подтверждения.

Демо-проект. Все данные пациентов — вымышленные.

## Стек
- Backend: NestJS, Prisma, PostgreSQL, Telegram Bot API
- Frontend: React (Vite) PWA, офлайн-режим, RU/KZ
- Инфраструктура: Docker Compose, GitHub Actions

## Состояние
Готов каркас: сервер, PWA и проверки. Анкеты, кабинет врача и Telegram ещё в работе —
см. [план](docs/PLAN.md).

## Запуск (локально)
Нужны Node.js 22.22.2+, pnpm 10 и Docker. Все команды — из корня:
```bash
pnpm install
cp backend/.env.example backend/.env
docker compose up -d --wait db
pnpm dev
```
- Приложение: http://localhost:5173
- Swagger: http://localhost:3000/api/docs

## Разработка
```bash
pnpm lint && pnpm typecheck && pnpm test
```
После изменения API выполните `pnpm api:generate` и закоммитьте `backend/openapi.json`
и `frontend/src/api/schema.d.ts`: по ним фронт получает типы.
