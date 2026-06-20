# Project Management API

A secure backend service for user, project, and task management with JWT authentication, role-based access control, Redis-backed rate limiting, and PostgreSQL persistence.

## What this project is about

This service provides the core engine for a Trello/Jira-like application:
- User registration and login with secure password hashing
- JWT-based authentication and refresh tokens
- RBAC to restrict project creation, updates, and deletion
- Project and task CRUD operations
- Rate limiting to protect the API from abuse
- OpenAPI documentation for frontend integration

## Recommended stack

- Node.js + TypeScript
- Express
- PostgreSQL
- Redis
- TypeORM

## Getting started

1. Copy the example environment file:

```bash
cp .env.example .env
```

2. Install dependencies:

```bash
npm install
```

3. Start the application in development mode:

```bash
npm run dev
```

4. Build for production:

```bash
npm run build
npm start
```

## Docker

You can also run the full stack with Docker Compose:

```bash
docker compose up --build
```

This starts the API service plus PostgreSQL and Redis.

## API structure

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `GET /api/v1/projects`
- `POST /api/v1/projects`
- `GET /api/v1/projects/{id}`
- `PUT /api/v1/projects/{id}`
- `DELETE /api/v1/projects/{id}`
- `GET /api/v1/projects/{id}/tasks`
- `POST /api/v1/projects/{id}/tasks`
- `PATCH /api/v1/tasks/{id}`

## Notes

- The app uses `synchronize: true` for TypeORM, which is convenient for development but should be replaced with migrations in production.
- Refresh tokens are stored in PostgreSQL and delivered via HTTP-only cookies.
- Rate limiting headers are returned on every request: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `Retry-After`.

## Docs

OpenAPI spec is available in `docs/openapi.yaml`.
