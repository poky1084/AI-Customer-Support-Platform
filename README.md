# AI Customer Support Platform

A production-style, full-stack customer support platform with AI chat, knowledge-base RAG, ticketing, team management, and analytics. Built as a monorepo with a Next.js frontend and NestJS API.

## What it does

| Module | Description |
|--------|-------------|
| **AI Chat** | Streaming OpenAI responses grounded in your uploaded docs |
| **Knowledge Base** | Upload PDF/DOCX, chunk text, embed with pgvector, retrieve for RAG |
| **Conversations** | Persistent chat threads with sidebar history |
| **Tickets** | Create, assign, and track support tickets |
| **Teams** | Multi-user workspaces with Admin and Agent roles |
| **Analytics** | Dashboard charts for message volume and ticket status |

## Tech stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 15, React 19, Tailwind CSS, Recharts |
| Backend | NestJS, Prisma |
| Database | PostgreSQL + pgvector |
| Cache | Redis |
| AI | OpenAI (`gpt-4o-mini`, `text-embedding-3-small`) |

## Prerequisites

- **Node.js** 18–22 (LTS recommended)
- **Docker Desktop** (PostgreSQL + Redis)
- **OpenAI API key**

## Quick start

### 1. Install dependencies

```bash
git clone https://github.com/topstar0210/businesses_platform.git
cd businesses_platform
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
cp .env apps/api/.env
```

Edit `.env` and set at minimum:

- `OPENAI_API_KEY` — your OpenAI key
- `JWT_SECRET` — a long random string for production

### 3. Start PostgreSQL and Redis

```bash
npm run docker:up
```

### 4. Run database migrations and seed data

```bash
cd apps/api
npx prisma migrate deploy
npx prisma generate
npm run db:seed
cd ../..
```

### 5. Start dev servers

```bash
npm run dev
```

| Service | URL |
|---------|-----|
| Web app | http://localhost:3000 |
| API | http://localhost:3001 |
| Health check | http://localhost:3001/health |

## Demo accounts

Seeded users for local testing:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@demo.com | password123 |
| Agent | agent@demo.com | password123 |

## Project structure

```
apps/
  api/                 # NestJS backend
    src/
      auth/              # JWT authentication
      teams/             # Team & invite management
      knowledge-base/    # Document upload & RAG
      chat/              # AI chat with SSE streaming
      tickets/           # Ticket CRUD
      analytics/         # Dashboard metrics
    prisma/              # Schema & migrations
  web/                   # Next.js frontend
    src/
      app/               # App Router pages
      components/        # UI components
      context/           # Auth context
      lib/               # API client & types
docker-compose.yml       # PostgreSQL (pgvector) + Redis
```

## API overview

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/register` | Create account and team |
| POST | `/auth/login` | Sign in |
| GET | `/auth/me` | Current user profile |
| GET | `/chat/conversations` | List conversations |
| POST | `/chat/messages` | Send message (SSE stream) |
| POST | `/knowledge-base/upload` | Upload document |
| GET | `/knowledge-base` | List documents |
| GET/POST | `/tickets` | List or create tickets |
| GET | `/analytics/dashboard` | Dashboard metrics |
| GET | `/teams/current` | Current team details |

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Run API + web together |
| `npm run dev:api` | API only |
| `npm run dev:web` | Web only |
| `npm run build` | Build both apps |
| `npm run docker:up` | Start Postgres + Redis |
| `npm run docker:down` | Stop containers |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:seed` | Seed demo data |

## License

MIT
