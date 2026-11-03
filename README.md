# AI Expense Tracker

A React and TypeScript expense tracker backed by a NestJS API, PostgreSQL, Drizzle ORM, JWT authentication, and Gemini powered financial insights.

## Stack

- Node.js 24
- React 19, TypeScript, Vite, Tailwind CSS, React Router
- TanStack Query and Axios for API state and requests
- NestJS modules, DTO validation, Swagger/OpenAPI
- Drizzle ORM and PostgreSQL
- Gemini via the Google GenAI SDK

The frontend and backend remain in their existing folders and are managed as npm workspaces.

## Local setup

Install Node.js 24, start a local PostgreSQL instance, and install the workspace dependencies from the repository root:

    npm install

Copy backend/.env.example to backend/.env and set DATABASE_URL, a random JWT_SECRET with at least 32 characters, FRONTEND_ORIGIN, and GEMINI_API_KEY when using AI features. Copy frontend/.env.example to frontend/.env if the API is not at http://localhost:8000/api.

Create or reset the local database, then optionally add demo data:

    npm run db:reset --workspace @expense-tracker/backend
    npm run seed --workspace @expense-tracker/backend

db:reset is intentionally limited to loopback PostgreSQL hosts and drops the Expense Tracker tables and Drizzle migration state. Use it only with a disposable local database.

Start both applications:

    npm run dev

The API listens on port 8000. Swagger UI is at /api-docs, the OpenAPI JSON at /openapi.json, and the health endpoint at /health.

## Workspace commands

    npm run typecheck
    npm run lint
    npm run build
    npm run api:types
    npm test
    npm run verify

api:types builds the Nest application to export its Swagger document and generates frontend/src/api/generated/api-types.ts. Do not edit that generated file directly.

The backend test suite includes Nest unit tests and Supertest tests. PostgreSQL integration tests run when DATABASE_URL_TEST points to a disposable test database that has been migrated. Playwright tests use API stubs and exercise the frontend flows without touching a database.

## API compatibility

The API keeps the existing /api routes, bearer-token behavior, snake_case database fields, date strings, and PostgreSQL numeric strings. Registration creates the user and default categories in one database transaction. JWTs expire after seven days.

Authentication routes are limited to five requests per minute per IP. AI generation routes are limited to five requests per minute per authenticated user.
