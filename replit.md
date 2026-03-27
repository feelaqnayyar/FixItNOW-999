# FixItNow

A real-life problem solving app where people can post urgent issues and get fast help from others nearby.

## Architecture

- **Frontend**: React + TypeScript + Vite, styled with Tailwind CSS + Shadcn UI
- **Backend**: Express.js + TypeScript
- **Storage**: In-memory (MemStorage) — no database required
- **Auth**: Passport.js (local strategy) + express-session + bcryptjs
- **Routing**: wouter (client-side)
- **Data fetching**: TanStack Query v5

## Features

- User registration and login (sessions persist across page loads)
- Post issues with title, description, category, urgency level, location, and optional photo
- Camera capture or file upload for issue photos
- Feed of nearby issues with urgency color-coded left borders
- Filter issues by urgency and category
- "My Issues" tab for logged-in users
- Issue detail page with responses/offers to help
- Status management (Open / In Progress / Resolved)
- Owner-only controls on their own issues

## Data Model

### Users
- `id`, `username` (unique), `displayName`, `password` (bcrypt hashed)

### Issues
- `id`, `title`, `description`, `category`, `location`, `urgency`, `status`, `authorName`, `authorId`, `imageData` (base64), `createdAt`

### Responses
- `id`, `issueId`, `message`, `helperName`, `helperId`, `createdAt`

## API Routes

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/register | — | Create account |
| POST | /api/login | — | Sign in |
| POST | /api/logout | — | Sign out |
| GET | /api/user | — | Get current user |
| GET | /api/issues | — | List all issues |
| GET | /api/issues/mine | Required | List current user's issues |
| GET | /api/issues/:id | — | Get single issue |
| POST | /api/issues | Required | Create issue |
| PATCH | /api/issues/:id/status | — | Update issue status |
| GET | /api/issues/:id/responses | — | List responses |
| POST | /api/issues/:id/responses | Required | Add response |

## Pages

- `/` — Issue feed (home)
- `/login` — Login + Register (togglable)
- `/post` — Post a new issue (protected, redirects to /login)
- `/issues/:id` — Issue detail + respond

## Key Files

- `shared/schema.ts` — Zod schemas and TypeScript types
- `server/auth.ts` — Passport + session setup, bcrypt helpers
- `server/storage.ts` — In-memory storage implementation
- `server/routes.ts` — API route handlers
- `client/src/hooks/use-user.ts` — Auth state hook
- `client/src/pages/auth.tsx` — Login/Register page
- `client/src/pages/home.tsx` — Issue feed
- `client/src/pages/post-issue.tsx` — Post issue form with camera
- `client/src/pages/issue-detail.tsx` — Issue detail + respond

## Running

The "Start application" workflow runs `npm run dev` on port 5000.
