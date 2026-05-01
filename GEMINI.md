# Antigravity Agent Configuration - Dairy System

## Project Context
**Dairy Sys** is a full-stack milk collection & management platform for dairy farmers.
- **Frontend:** React 19, Vite, Tailwind CSS v4, Shadcn UI.
- **State Management:** TanStack Query v5 (Server State) + Zustand (Client State).
- **Backend:** Node.js (ESM), Express, Prisma ORM, PostgreSQL.
- **Key Features:** Milk collection recording, Automated Payments, PDF Reports, SMS Notifications (Twilio).

## Tech Stack Rules
### Frontend (React 19 + Vite)
- **Components:** Use functional components with `lucide-react` icons.
- **Styling:** Use Tailwind CSS v4 with `clsx` and `tailwind-merge` for class handling.
- **Forms:** ALWAY use `react-hook-form` with `zod` validation.
- **Data Fetching:** Use custom hooks wrapping `useQuery`/`useMutation`. NEVER call `axios` directly in components.
- **UI Feedback:** Use `sonner` for toast notifications and `optimistic` updates for mutations.

### Backend (Node.js + Prisma)
- **Architecture:** Follow `Controller` -> `Service` -> `Repository` pattern.
- **Database:** Use `prisma` for all DB operations. Maintain Singleton pattern (`src/config/prisma.js`).
- **Auth:** Use `httpOnly` cookies with JWT. See `COOKIE_AUTH_FIX.md` for reference.
- **Security:** Validate all inputs using `zod` schemas before processing.

## Agent Behavior
1. **Skill Priority:** Always check `SKILLS.md` before writing scratch code.
2. **Safety First:** NEVER run `prisma migrate reset` without explicit user confirmation.
3. **Twilio Integration:** When modifying SMS logic, check `backend/package.json` for `twilio` version compatibility.
4. **PDF Generation:** Use `pdfkit` for generating payment receipts (check backend deps).

## Critical Files
- `frontend/src/providers/QueryProvider.jsx`: Main query client setup.
- `backend/src/config/prisma.js`: Database connection singleton.
- `backend/prisma/schema.prisma`: The source of truth for data models.
