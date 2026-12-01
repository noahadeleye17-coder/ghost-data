Read GHOST_DATA_SPEC.md and CLAUDE.md in this folder. The spec is the full plan for a hackathon project I'm building solo, due Dec 7. CLAUDE.md has the working rules. The folder is already a git repo (branch main, no commits yet) with a .gitignore.

Before writing any code:
1. Tell me anything in the spec you think is wrong, risky, or will slow me down (especially the Gmail metadata scope, Auth.js setup and token refresh, and Gemini structured output).
2. Give me a short plan for Phase 1 only: scaffold Next.js + TypeScript + Tailwind + shadcn/ui, Google sign-in with the gmail.metadata scope, a working Gmail header scan, and the seeded demo-mode data. Note that create-next-app won't run in this folder as-is because it already has files, so say how you'll handle that without deleting the existing docs.
3. List exactly what I need to set up by hand (Google Cloud project, Gmail API, OAuth consent screen, test users, Supabase project, Gemini API key) with step-by-step instructions, and the env vars that go in .env.example.

Wait for my approval before you build anything. I'm on Windows with Git Bash. Follow section 11 of the spec for commits. No Co-Authored-By lines or any AI attribution.
