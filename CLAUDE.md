# Ghost Data

Hackathon project (Slayy Hacks 2026), built solo. Deadline Dec 7, 2026, 5:00 PM EST.
The full spec is in `GHOST_DATA_SPEC.md`. Read it before starting any phase.

## Working rules

- Show the plan and wait for my approval before writing code for a new phase.
- Review your own work like a senior engineer before committing.
- Commit messages in plain, human English. Short subject line, no AI-sounding text.
- Never add Co-Authored-By lines or any AI attribution to commits, PRs or code comments.
- Dev machine is Windows 11. Use Git Bash-friendly commands (forward slashes, no PowerShell syntax).
- Never commit `.env.local` or any secret. Keep `.env.example` up to date with every new variable.
- Stick to the scope cuts in section 8 of the spec. If something is tempting but not in scope, ask first.

## Stack notes

@AGENTS.md

- Next.js 16 with `cacheComponents` on. Anything that reads the session (`auth()`, `cookies()`)
  must sit inside a `<Suspense>` boundary or the build fails.
- Auth.js v5 (beta), JWT sessions, no auth database. The Google access token stays in the JWT and
  is read server-side with `getGmailToken()` in `src/lib/session.ts`. Never put it in the session object.
- Demo data lives in `src/data/demo-inbox.ts`. Fake names, fake `.demo` domains.

## Gotchas

- The Gmail `q` search parameter does not work with the `gmail.metadata` scope. List and filter in code.
- Demo mode must never use real company names.
