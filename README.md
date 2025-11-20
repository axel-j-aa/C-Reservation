# ms-reservations (NestJS + PostgreSQL, sin Prisma) — FIXED

Microservicio **Reservations** para Colibrí con **Node 20 + NestJS**, **node-postgres (`pg`)** y **SQL puro**.
Sin `API_PREFIX`; rutas directas: `/health`, `/reservations`.

## Endpoints
- `GET /health`
- `POST /reservations`
- `GET /reservations` (filtros: `status, routeId, driverId, passengerId, from, to`, paginado `page,pageSize`)
- `GET /reservations/:id`
- `PATCH /reservations/:id`
- `PATCH /reservations/:id/status`
- `DELETE /reservations/:id` (soft delete)

## BD (PostgreSQL)
Tabla `reservations` con `status` enum, trigger `updated_at` y `deleted_at` para soft delete.

## Uso
1) `.env` desde `.env.example`
2) Docker Postgres y aplicar SQL:
   ```bash
   docker compose up -d postgres
   psql ${DATABASE_URL} -f db/sql/001_schema.sql
   psql ${DATABASE_URL} -f db/sql/002_indexes.sql
   # opcional
   psql ${DATABASE_URL} -f db/sql/099_seed.sql
   ```
3) `npm install` y `npm run start:dev` (o `docker compose up -d app`)
