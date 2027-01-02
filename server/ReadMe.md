# Inventory and Sales Management

Inventory app for small shops. The API is complete; the web and mobile apps are in progress.

## Features

- Admin and staff roles, email invites and password reset
- Rotating refresh tokens, with cookie (web) and bearer (mobile) login
- Products, categories, images and full stock history
- Sales in database transactions, so stock can't be oversold
- Revenue, profit and low-stock dashboard

## Stack

Express, TypeScript, PostgreSQL (Neon) with raw SQL, Zod, Vitest

## Run the API

```bash
cd server
npm install
cp .env.example .env
npm run db:setup
ADMIN_NAME="Admin" ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="choose-one" npm run create-admin
npm run dev
```

## Tests

Create `server/.env.test` with a **separate** database. The tests erase its data.

```bash
npm test
```

## API

See [docs/api.md](docs/api.md).
