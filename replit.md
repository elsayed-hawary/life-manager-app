# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod, `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Project: Life Manager

An iOS-style personal life management app in Arabic (RTL), with 4 main sections:

1. **Self Development (تطوير الذات)** — Task management with types (video/reading/writing/practice), XP system, completion tracking, and reports
2. **Personal Care (العناية الشخصية)** — Daily habit tracking with toggles, streak tracking, and today's progress
3. **Business & Investment (الأعمال)** — Projects with expense and income tracking, P&L summary, expense categories
4. **Relationships (العلاقات)** — Contact management with interaction history and reminders

### Design
- iOS-inspired cards with soft shadows, 20px border radius
- Bottom navigation bar with blur backdrop
- Bottom Sheet drawers for all forms
- Smooth animations via framer-motion
- Arabic RTL layout
- Warm blue + white palette

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Database Tables

- `tasks` — self-development tasks with type, status, XP
- `habit_logs` — daily habit completion records
- `habits` — habit definitions with streak tracking
- `projects` — business projects
- `expenses` — project expenses by category
- `income_entries` — project income entries
- `contacts` — relationship contacts
- `interactions` — contact interaction logs

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
