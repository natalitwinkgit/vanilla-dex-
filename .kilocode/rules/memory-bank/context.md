# Active Context: Next.js Starter Template

## Current State

**App Status**: ✅ VanillaDex — Pokémon Encyclopedia built and deployed

The template is a clean Next.js 16 starter with TypeScript and Tailwind CSS 4. It's ready for AI-assisted expansion to build any type of application.

## Recently Completed

- [x] Base Next.js 16 setup with App Router
- [x] TypeScript configuration with strict mode
- [x] Tailwind CSS 4 integration
- [x] ESLint configuration
- [x] Memory bank documentation
- [x] Recipe system for common features
- [x] VanillaDex Pokémon encyclopedia (Vanilla JS, no frameworks)
  - [x] Gallery with Gen 1 (151) Pokémon, type-colored cards
  - [x] Infinite scroll (20 per batch, IntersectionObserver)
  - [x] Live search + type filter buttons + sort dropdown
  - [x] Detail modal: stats with animated bars, abilities, evolution chain
  - [x] Skeleton loading screens
  - [x] Favorites system with localStorage persistence
  - [x] Dark/Light theme toggle with localStorage
  - [x] Pokémon comparison tool (select 2, side-by-side stats)
  - [x] In-memory API cache to minimize network requests
  - [x] Fully responsive design (mobile + desktop)

## Current Structure

| File/Directory | Purpose | Status |
|----------------|---------|--------|
| `public/index.html` | VanillaDex app shell | ✅ Built |
| `public/styles.css` | Full responsive CSS | ✅ Built |
| `public/src/api.js` | PokéAPI fetch layer + cache | ✅ Built |
| `public/src/ui.js` | DOM rendering functions | ✅ Built |
| `public/src/main.js` | App orchestration + state | ✅ Built |
| `src/app/page.tsx` | Redirects to VanillaDex | ✅ Updated |
| `src/app/layout.tsx` | Root layout (minimal) | ✅ Updated |
| `next.config.ts` | Rewrite /pokedex → /index.html | ✅ Updated |
| `.kilocode/` | AI context & recipes | ✅ Ready |

## Current Focus

The template is ready. Next steps depend on user requirements:

1. What type of application to build
2. What features are needed
3. Design/branding preferences

## Quick Start Guide

### To add a new page:

Create a file at `src/app/[route]/page.tsx`:
```tsx
export default function NewPage() {
  return <div>New page content</div>;
}
```

### To add components:

Create `src/components/` directory and add components:
```tsx
// src/components/ui/Button.tsx
export function Button({ children }: { children: React.ReactNode }) {
  return <button className="px-4 py-2 bg-blue-600 text-white rounded">{children}</button>;
}
```

### To add a database:

Follow `.kilocode/recipes/add-database.md`

### To add API routes:

Create `src/app/api/[route]/route.ts`:
```tsx
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ message: "Hello" });
}
```

## Available Recipes

| Recipe | File | Use Case |
|--------|------|----------|
| Add Database | `.kilocode/recipes/add-database.md` | Data persistence with Drizzle + SQLite |

## Pending Improvements

- [ ] Add more recipes (auth, email, etc.)
- [ ] Add example components
- [ ] Add testing setup recipe

## Session History

| Date | Changes |
|------|---------|
| Initial | Template created with base setup |
| 2026-03-18 | Built complete VanillaDex Pokémon encyclopedia — Vanilla JS, all bonus features included |
