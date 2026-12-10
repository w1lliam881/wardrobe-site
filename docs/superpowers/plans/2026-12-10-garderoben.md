# Garderoben Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** A standalone, polished Wardrobe page (Swedish UI) storing items + photos locally.
**Architecture:** Vite React SPA in `app/`. Pure domain logic in `src/lib` (unit tested with Vitest), Dexie DB in `src/db`, UI in `src/features/wardrobe` and `src/ui`.
**Tech Stack:** React 18+, TypeScript, Vite, Tailwind, Dexie, Vitest, @fontsource fonts, Playwright (screenshots).
**Spec:** `docs/superpowers/specs/2026-12-10-garderoben-design.md`

## Global Constraints
- All UI copy in Swedish; currency SEK formatted `sv-SE` (e.g. "1 299 kr").
- Records: `id` (crypto.randomUUID), `createdAt`, `updatedAt`, `deletedAt|null` (soft delete).
- Only OFL/MIT/Apache licensed fonts and libraries.
- Mobile-first (390px iPhone) and desktop (1440px).

## Review Focus
- Item with no photo → card shows category silhouette, not broken image.
- Missing price / resale → shown as "–", excluded from totals, cost-per-wear hidden.
- Search with Swedish chars / casing ("ÖVERSHIRT") matches.
- Huge photo upload (10+ MB HEIC/JPEG from iPhone) → compressed, no crash; unsupported format → error message.
- Deleted items never appear in grid, stats or catalogue-number allocation reuse.

---

### Task 1: Scaffold + design tokens
Files: `app/` (Vite React TS), `app/tailwind.config.ts`, `app/src/index.css`.
- [ ] Scaffold, add Tailwind, Dexie, Vitest, fonts. Tokens: paper `#EFE6D6`, kraft `#D9C7A7`, ink `#1F1B16`, stamp red `#B5432F`, muted `#7A6E5E`. Fonts: display serif (Fraunces), mono (IBM Plex Mono), body (Inter or Plex Sans).
- [ ] `npm run build` passes. Commit.

### Task 2: Domain model + logic (TDD)
Files: `src/lib/types.ts`, `src/lib/wardrobe.ts`, `src/lib/wardrobe.test.ts`, `src/lib/format.ts`.
Interfaces: `Item` {id, catalogNo:number, brand, model, category:Category, size, colors:string[], fit:Fit|null, condition:Condition|null, purchasePrice:number|null, resaleValue:number|null, purchaseDate:string|null, tags:string[], notes, imageId:string|null, createdAt, updatedAt, deletedAt}. `WearLog` {id, itemId, date, createdAt, updatedAt, deletedAt}.
`filterItems(items, query: Filters): Item[]`, `sortItems(items, sort: SortKey, wearCounts): Item[]`, `summarize(items): {count,totalPurchase,totalResale}`, `costPerWear(item, wears): number|null`, `nextCatalogNo(allItemsInclDeleted): number`, `formatSEK(n|null): string`, `formatCatalogNo(n): "No. 007"`.
- [ ] Tests: search case/diacritic-insensitive; filter by category/color/fit/condition; sort keys; summary skips nulls & deleted; costPerWear null when no price or 0 wears; nextCatalogNo never reuses deleted numbers; formatSEK(1299)="1 299 kr", null="–".
- [ ] Implement, tests pass, commit.

### Task 3: Persistence
Files: `src/db/db.ts`, `src/db/repo.ts`, `src/db/seed.ts`, `src/lib/image.ts`.
Interfaces: `useItems()`, `saveItem(draft)`, `deleteItem(id)`, `logWear(itemId, date)`, `useWearCounts()`, `saveImage(file): Promise<id>` (canvas → WebP max 1600px + 400px thumb), `useImageUrl(id, 'full'|'thumb')`. Seed ~12 example items on first run.
- [ ] Build passes, commit.

### Task 4: UI – page, grid, filters, detail, form
Files: `src/ui/*`, `src/features/wardrobe/*`, `src/App.tsx`.
- [ ] Header + stamp stats; nav with "kommer snart"; tag-card grid; search/filter/sort bar; add/edit sheet; detail view with "Bar idag", wears, cost per wear, delete with confirm; silhouettes per category.
- [ ] Build passes, commit.

### Task 5: Screenshots + verification
- [ ] Playwright script `scripts/screenshots.mjs` → iPhone + desktop: grid, filtered, add sheet, detail. Inspect, fix, commit, push.
