# Anamio — предвизитные анкеты пациента

Пациент заполняет анкету (жалобы, анамнез, аллергии, препараты) до приёма,
врач видит готовую сводку и переносит её в карту после подтверждения.

Демо-проект. Все данные пациентов — вымышленные.

## Стек
- Backend: NestJS, Prisma, PostgreSQL, Telegram Bot API
- Frontend: React (Vite) PWA, офлайн-режим, RU/KZ
- Инфраструктура: Docker Compose, GitHub Actions

## Запуск (локально)
```bash
docker compose up -d db
cd backend && pnpm i && pnpm prisma migrate dev && pnpm start:dev
cd frontend && pnpm i && pnpm dev
```
