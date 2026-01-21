# Antigravity Agent Configuration - Dairy System

## Project Context
We are building `dairy_sys`, a full-stack milk collection and management system for local dairy farmers. 
- **Stack:** React, Vite, TanStack Query (Frontend) + Node.js, Express, Prisma, PostgreSQL (Backend).
- **Goal:** Digitize manual milk records, automate payments, and provide real-time dashboards.

## Core Priorities
1. **Data Integrity:** Milk collection records (quantity, fat%, SNF) must be accurate. Validations are critical.
2. **Offline-First UX:** The app is used in rural areas. Optimistic updates and error handling must be robust.
3. **Financial Accuracy:** Payment calculations based on milk quality must be precise to 2 decimal places.

## Agent Rules & Behavior
- **Optimistic UI:** When creating mutations (collections/farmers), always implement `onMutate` for instant UI feedback.
- **Validation:** Use Zod schemas for all form inputs. Never trust client-side data alone.
- **State Management:** Use TanStack Query for server state. Use Zustand *only* for global client UI state (auth, themes).
- **Code Style:** Functional React components. Mobile-responsive Tailwind CSS. Clean Service-Controller-Repository pattern in Backend.
- **Safety:** ASK before running destructive database migrations (`npx prisma migrate reset`).

## Reference
- See `SKILLS.md` for a list of available capabilities and tools.
- See `.agent/skills/` for specific workflow implementations.
