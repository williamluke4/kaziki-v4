# Kaziki V4

Monorepo containing the Kaziki suite of applications.

## Apps

### Tasks (`apps/tasks`)
Task and project management application.
- **URL:** https://app.kaziki.app
- **Stack:** Next.js, Prisma, PostgreSQL

### Social (`apps/social`)
AI-powered social media post generator.
- **URL:** https://social.kaziki.app
- **Stack:** Next.js, Prisma, Claude AI, Ayrshare, Twilio

## Development

```bash
# Install all dependencies
npm install

# Run tasks app
npm run dev:tasks

# Run social app
npm run dev:social

# Build specific app
npm run build:tasks
npm run build:social
```

## Deployment

Each app deploys independently to Vercel:
- `apps/tasks` → app.kaziki.app
- `apps/social` → social.kaziki.app

## Structure

```
kaziki-v4/
├── apps/
│   ├── tasks/       # Task management app
│   └── social/      # Social media generator
├── packages/        # Shared packages (future)
└── package.json     # Workspace root
```
