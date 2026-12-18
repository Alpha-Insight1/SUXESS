# Suxess Fees — Complete Update (UI + Contracts)

## Why you may not have seen changes last time

The zip only contains **replacement files**. You must:

1. **Copy** each file into the matching path inside your real project (usually the folder that has `package.json` and `src/`).
2. **Commit and push** from that project.
3. For contracts: **run the SQL migration** in Supabase (UI alone will not create the contracts table).

If you only uploaded the zip as a release asset or extracted it next to the repo without merging, the live app will not change.

---

## Project root

Your Next.js app root is the folder that contains:

- `package.json`
- `src/`
- `public/`

All paths below are relative to that folder.

---

## Step 1 — Database (contracts only)

In **Supabase → SQL Editor**, run the full file:

```
sql/migration-private-lesson-contracts.sql
```

Skip this only if you already ran it successfully.

---

## Step 2 — Copy these files (overwrite existing)

```
src/middleware.ts
src/app/(dashboard)/layout.tsx
src/app/(dashboard)/private-lessons/page.tsx
src/components/layout/sidebar.tsx
src/components/layout/dashboard-shell.tsx          ← NEW
src/components/students/global-student-search.tsx  ← NEW
src/components/private-lessons/private-lesson-form.tsx
src/components/private-lessons/contract-actions.tsx       ← NEW
src/components/private-lessons/contract-sign-form.tsx     ← NEW
src/app/contract/[token]/page.tsx                       ← NEW
public/letterhead.png                                     ← optional
```

On Mac/Linux from the extracted folder (with your project path set):

```bash
# Example — adjust PROJECT path
PROJECT="/path/to/your/suxess-fees"

cp src/middleware.ts "$PROJECT/src/"
cp src/app/\(dashboard\)/layout.tsx "$PROJECT/src/app/(dashboard)/"
cp src/app/\(dashboard\)/private-lessons/page.tsx "$PROJECT/src/app/(dashboard)/private-lessons/"
mkdir -p "$PROJECT/src/app/contract/[token]"
cp src/app/contract/\[token\]/page.tsx "$PROJECT/src/app/contract/[token]/"
cp src/components/layout/sidebar.tsx "$PROJECT/src/components/layout/"
cp src/components/layout/dashboard-shell.tsx "$PROJECT/src/components/layout/"
mkdir -p "$PROJECT/src/components/students" "$PROJECT/src/components/private-lessons"
cp src/components/students/global-student-search.tsx "$PROJECT/src/components/students/"
cp src/components/private-lessons/*.tsx "$PROJECT/src/components/private-lessons/"
cp public/letterhead.png "$PROJECT/public/" 2>/dev/null || true
```

---

## Step 3 — Commit and push

```bash
cd /path/to/your/suxess-fees
git status   # you should see the files above as modified/new
git add src/ public/letterhead.png
git commit -m "Collapsible sidebar, global student search, private lesson contracts"
git push
```

Wait for Vercel/Cloudflare to finish deploying, then hard-refresh the site (Ctrl+Shift+R).

---

## What you should see after deploy

| Feature | Where to look |
|--------|----------------|
| **Collapse sidebar** | Desktop: bottom of green sidebar → “Collapse” (chevron when collapsed) |
| **Student search** | Sticky bar at the **top** of every dashboard page |
| **Private lessons all branches** | Menu shows Private Lessons on Arepo/Ofada too |
| **Contracts** | Record a private lesson → after save, WhatsApp / Copy link; teacher signs on phone |

---

## Quick checks if still no change

1. `git status` / last commit on the deploy branch — are these files in the commit?
2. Deploy log — did the new build succeed?
3. Browser hard refresh / try private window.
4. Confirm you edited the same repo/branch that production deploys from.
