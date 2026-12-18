# Clean deploy package

## Structure
- Single Next.js app at this folder root (`package.json`, `src/`, `public/`)
- No nested `suxess-fees/` copy
- No code under `public/src`

## Vercel
- **Root Directory**: leave empty (repo root = this folder)
- Production branch: the branch you push

## SQL (Supabase) — run if not already
1. `migration-private-lesson-contracts.sql` (contracts table)
2. `migration-private-lessons-contract-details.sql` (parent_address, contract_due_date)

## After deploy
- Hamburger (☰) top-left opens the menu on all devices
- `/attendance` works (Daily Attendance)
- Private lessons: not-due on top; due rows marked and at bottom
- Contracts include student, parent address, teacher address, weekly day, hours, contract due
