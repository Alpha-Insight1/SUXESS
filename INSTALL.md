# UI Update — Collapsible Sidebar + Global Student Search

## What this adds

1. **Collapsible sidebar (desktop)**  
   - Click **Collapse** at the bottom of the sidebar (or the chevron when collapsed).  
   - Sidebar shrinks to icon-only so the main area gets more space.  
   - Preference is remembered in the browser (`localStorage`).

2. **Global student search (top of every dashboard page)**  
   - Search bar sticky at the top of the main area.  
   - Type name, admission number, parent name, or phone (min 2 characters).  
   - Live results → click (or Enter) to open the **full student profile**.  
   - Keyboard: `⌘K` / `Ctrl+K` focuses the search; ↑↓ navigate; Enter opens; Esc closes.  
   - Secretaries only see students on their campus; admins see all.

3. **Private Lessons** menu item is available on **all branches** (`show: "all"`).

## Files to copy into your project

```
src/components/layout/sidebar.tsx              ← replace
src/components/layout/dashboard-shell.tsx      ← NEW
src/components/students/global-student-search.tsx  ← NEW
src/app/(dashboard)/layout.tsx                 ← replace
```

## Deploy

```bash
# after copying files
git add .
git commit -m "Collapsible sidebar + global student search"
git push
```

No database migration required for this UI update.

## If you also installed Private Lesson Contracts

Apply that package first (migration + contract files), then this UI package.
Both touch `sidebar.tsx` — this package’s version already has Private Lessons on all campuses.
