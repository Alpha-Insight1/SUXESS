# Suxess Fees — Ready to Deploy

This folder is the full app with these features already applied:

1. **Collapsible sidebar** — desktop: click Collapse at bottom of green menu
2. **Global student search** — sticky search bar at top of every page → opens student profile
3. **Private Lessons on all branches**
4. **Teacher contracts** for private lessons (letterhead + WhatsApp/sign link)

## Deploy

1. This folder (`suxess-fees`) is your project root (has `package.json`, `src/`, `public/`).
2. Push **this folder’s contents** to your GitHub repo root (or replace your repo contents with this folder).
3. In Supabase SQL Editor, run once:
   `migration-private-lesson-contracts.sql`
   (or `sql/migration-private-lesson-contracts.sql`)
4. Wait for Vercel/Cloudflare build, then hard-refresh the site (Ctrl+Shift+R).

## Do not

- Do not leave code under `public/src` (removed; source is only under `src/`).
- Do not push only a nested zip without replacing the files in the repo.
