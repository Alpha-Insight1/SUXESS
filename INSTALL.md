# Private Lessons Contracts — Installation

## 1. Run the migration (Supabase SQL Editor)

Copy and run the full contents of:

```
migration-private-lesson-contracts.sql
```

## 2. Copy files into your project

Merge these paths into your existing `suxess-fees` project (overwrite when the file already exists):

```
src/middleware.ts                          ← allows /contract/* without login
src/components/layout/sidebar.tsx          ← Private Lessons visible on ALL branches
src/app/(dashboard)/private-lessons/page.tsx
src/components/private-lessons/private-lesson-form.tsx
src/components/private-lessons/contract-actions.tsx      ← NEW
src/components/private-lessons/contract-sign-form.tsx    ← NEW
src/app/contract/[token]/page.tsx                      ← NEW (public page)
public/letterhead.png                                    ← school letterhead (optional asset)
```

## 3. Deploy

```bash
git add .
git commit -m "Private lesson contracts + open to all branches"
git push
```

## How secretaries use it

1. Open **Private Lessons** (now available on every campus).
2. Tap **Record private lesson**.
3. Fill parent/student details and add teacher(s).
   - Optionally enter each teacher's WhatsApp number.
4. Tap **Save & create contracts**.
5. On the next screen, for each teacher:
   - **WhatsApp teacher** — opens WhatsApp with the signing link, or
   - **Copy link** — paste anywhere.
6. Teacher opens the link on their phone → sees the letterhead contract → draws signature → taps **Approve**.
7. Back in the app, the table shows **Signed** (green) or **Pending** (amber).
   - Pending contracts still show WhatsApp / Copy link buttons.
   - Signed ones have a **View** link to the signed contract.

## Notes

- Contract links expire after 14 days (changeable in the migration).
- The public `/contract/[token]` page does not require login.
- Letterhead address/phone on the contract matches the design you provided:
  14 Association Avenue, Alhaji Agba, Magboro · 0906 000 8667
