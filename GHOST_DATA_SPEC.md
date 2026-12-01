# Ghost Data — Project Spec (Slayy Hacks 2026)

**One line:** Connect your Gmail, see every company that holds your data, send deletion requests in one click, and catch the ones that keep your data after saying they deleted it.

**Hackathon:** Slayy Hacks (slayy-hacks.devpost.com)
**Deadline:** Dec 7, 2026, 5:00 PM EST (11:00 PM Lagos). Aim to submit by Dec 6 night.
**Builder:** Solo. Windows 11, VS Code, Git Bash.

---

## 1. The problem

Normal people have signed up to dozens of apps and sites over the years: betting apps, loan apps, e-commerce stores, random newsletters. Most have forgotten half of them. Those companies still hold their name, email, phone number and sometimes card or BVN details. Nigeria's Data Protection Act (NDPA 2023) gives people the right to ask for their data to be deleted, but nobody knows where their data is, how to ask, or whether the company actually deleted it.

## 2. Who it's for

Everyday people, not businesses. A student, a market woman with a smartphone, a young professional. If they have a Gmail account, they can use it. No legal knowledge needed.

## 3. Core user flow

1. **Landing page.** Clear one-line pitch. Two buttons: "Connect Gmail" and "Try the demo" (no login).
2. **Connect Gmail.** Google sign-in with the `gmail.metadata` scope only. We can read sender, subject and date. We cannot read message bodies. Say this clearly on screen.
3. **Scan.** Pull headers from the user's recent mail (cap around 2,000 messages for speed). Show a progress bar.
4. **Your data map.** The AI groups senders into companies/services and shows them as cards:
   - Company name and logo (favicon by domain)
   - Category (fintech, betting, shopping, social, education, newsletter, other)
   - First seen / last seen date
   - "What they likely hold" (e.g. name, email, phone, payment info), inferred from category, marked as an estimate
   - Risk level (high for fintech/loan/betting, lower for newsletters)
5. **Request deletion.** On any card, click "Delete my data". The AI drafts a short, polite NDPA-based erasure request (GDPR wording for foreign companies). User can edit it, then send via a `mailto:` link or copy it. Mark the card as "Requested" with the date.
6. **Ghost detection.** After a request, the app keeps checking (on re-scan). If that company emails the user again after the request date, the card flips to **GHOST**: "You asked them to delete your data on Dec 2. They emailed you on Dec 4." Show the evidence (sender, subject, date).
7. **Dashboard summary.** Totals: companies found, requests sent, confirmed deleted (user marks manually when the company replies), ghosts caught.

## 4. Demo mode (important)

Judges may not want to connect their Gmail, and Google will show an "unverified app" warning for the Gmail scope. So:

- "Try the demo" loads a seeded fake inbox (about 40 services, realistic Nigerian mix: loan apps, betting, Jumia-style shopping, banks, newsletters, school portals).
- Seed data must include some already-requested services and at least 3 ghosts so the full story shows in under a minute.
- The demo video will be recorded with demo mode plus a short clip of the real Gmail connect.
- Do NOT use real company names in the seed data, so it never looks like we are accusing a real company. Use clearly made-up names (e.g. "QuickNaira Loans", "LuckySpin NG", "ShopMart Express").

## 5. Responsible AI (counts for 15% of judging)

Show these on the site (an "How we protect you" section) and in the README:

- Metadata scope only. We never read your email content.
- Nothing is sent without your approval. Every request is reviewed by you.
- Data categories are labelled as estimates, not facts.
- The app is not legal advice. Say so in the request screen footer.
- User can delete everything we stored about them with one button ("Delete my Ghost Data account"). Practice what we preach.
- Store the minimum: domain, display name, dates, counts. No subjects stored long-term except for ghost evidence the user chose to keep.

## 6. Suggested stack

Pick for speed and a clean UI. Claude Code may suggest changes, but explain why.

- **Frontend + backend:** Next.js (App Router, TypeScript), Tailwind, shadcn/ui
- **Auth:** Auth.js (NextAuth) with Google provider, scope `https://www.googleapis.com/auth/gmail.metadata`
- **Gmail:** Gmail API `users.messages.list` + batched `users.messages.get` with `format=metadata`. Note: the `q` search parameter does NOT work with the metadata scope, so list and filter in code.
- **AI:** Gemini API (free tier) for: grouping senders into services, categorising, estimating data held, drafting deletion requests. Use structured JSON output. Cache results per domain so we don't re-call for the same company.
- **Database:** Supabase Postgres (free tier)
- **Hosting:** Vercel
- **Secrets:** `.env.local`, never committed. Provide `.env.example`.

## 7. Data model (rough)

- `users`: id, email, created_at
- `services`: id, user_id, domain, display_name, category, risk, est_data_held (json), first_seen, last_seen, email_count
- `requests`: id, service_id, sent_at, status (requested / confirmed_deleted / ghost)
- `ghost_evidence`: id, request_id, sender, subject, received_at

## 8. Scope cuts (do NOT build)

- No sending email through Gmail API (avoids the extra `gmail.send` scope). `mailto:` + copy is enough.
- No Outlook/Yahoo support.
- No mobile app.
- No background cron. Ghost detection runs on manual "Re-scan".
- No payments, no team features.

## 9. Timeline

| Day | Date | Goal |
|---|---|---|
| 1 | Dec 1–2 | Scaffold, Google auth, Gmail metadata scan working, seed demo data |
| 2 | Dec 3 | AI grouping + categorising, data map UI |
| 3 | Dec 4 | Deletion request drafting, ghost detection, dashboard |
| 4 | Dec 5 | Polish UI, responsible AI section, delete-my-account, deploy to Vercel |
| 5 | Dec 6 | README, screenshots, 2–4 min screen-recorded demo video, Devpost write-up |
| 6 | Dec 7 | Buffer. Submit before 11 PM Lagos time. |

## 10. Submission checklist (Devpost)

- [ ] Project name and overview
- [ ] Problem, solution, intended users
- [ ] AI implementation (models, APIs, how they're used)
- [ ] Live link with access instructions (point to demo mode)
- [ ] Screenshots
- [ ] Public GitHub repo with README and setup steps
- [ ] 2–4 minute demo video (screen recording only)

## 11. Rules for working on this repo

- Always show the plan and wait for approval before writing code for a new phase.
- Review your own work like a senior engineer before committing.
- Commit messages in plain, human English. No AI-sounding text.
- Never add Co-Authored-By or any AI attribution to commits.
- Dev machine is Windows; use Git Bash-friendly commands.
