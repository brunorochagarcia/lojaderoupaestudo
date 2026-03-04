# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start development server at http://localhost:3000
npm run build     # Create optimized production build
npm run start     # Start production server (requires build first)
npm run lint      # Run ESLint
```

There is no test runner configured yet.

## Architecture

This is a **Next.js 16** application using the **App Router** (`app/` directory). It was bootstrapped with `create-next-app` and is in early development as a clothing store (loja de roupas).

**Stack:**
- Next.js 16 + React 19 with TypeScript
- Tailwind CSS v4 (via PostCSS)
- Geist font family (loaded via `next/font`)

**Key conventions:**
- All routes live under `app/` as `page.tsx` files; layouts use `layout.tsx`
- Components default to React Server Components; add `"use client"` only when needed (event handlers, hooks)
- Path alias `@/*` maps to the project root (e.g., `@/app/components/...`)
- Global styles in `app/globals.css`; CSS custom properties define the color theme with automatic dark mode via `prefers-color-scheme`
