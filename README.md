# Ghost Data

**See who still has your data. Ask them to delete it. Catch the ones that don't.**

Ghost Data connects to your Gmail (sender and date only, never message content), finds every
company that holds your details, drafts a deletion request under Nigeria's Data Protection Act,
and flags the "ghosts": companies that keep emailing you after you asked them to delete your data.

Built solo for [Slayy Hacks 2026](https://slayy-hacks.devpost.com).

- **Live site:** https://ghost-data.vercel.app
- **Try it without signing in:** open the live site and click **Try the demo**. It uses a made-up
  inbox of 40 fictional Nigerian companies, including 4 ghosts.

## The problem

Most people have signed up to dozens of loan apps, betting sites, shops, school portals and
newsletters, and forgotten half of them. Those companies still hold their name, phone number and
sometimes BVN or card details. The Nigeria Data Protection Act 2023 gives people the right to have
that data erased, but nobody knows where their data is, how to ask, or whether the company
actually deleted it.

## Who it's for

Everyday people, not businesses: a student, a trader with a smartphone, a young professional. If
you have Gmail, you can use it. No legal knowledge needed.

## How it works

```mermaid
flowchart LR
  A[Gmail<br/>sender + date only] --> B[Group by company domain]
  B --> C[Gemini<br/>name, category, which law]
  C --> D[Data map<br/>risk + what they likely hold]
  D --> E[Deletion request<br/>you review and send]
  E --> F[Ghost check on re-scan<br/>did they email you again?]
```

1. **Connect Gmail** with the `gmail.metadata` scope. Google only lets us see headers. We ask for
   the `From` header and the received date, nothing else.
2. **Scan.** We list your last 10,000 email IDs (cheap) and read 1,000 of them spread evenly across
   that range, so the scan reaches back over a year instead of a few weeks.
3. **Data map.** Senders are grouped by company domain (`mail.shop.com.ng` and `shop.com.ng` are the
   same company). Gemini gives each one a clean name, a category and whether Nigerian or foreign
   law applies. Risk and "what they likely hold" come from the category.
4. **Request deletion.** One click drafts a polite erasure request. You edit it, send it from your
   own email, then tell us you sent it.
5. **Ghost detection.** On every re-scan we read mail received since your earliest request. If a
   company emailed you after asking, it becomes a ghost, with dates and subjects as evidence.

## How AI is used

| Job | Done by | Why |
| --- | --- | --- |
| Clean company name, category, NDPA vs GDPR | Gemini (structured JSON) | Sender names are messy ("support", "Bella from Bolt") |
| Risk level and "likely holds" | Fixed rules per category | Consistent, free, can't be made up |
| The deletion letter | Fixed template | Legal wording should be reliable and identical every time |
| Ghost detection | Plain code | It's a date comparison, not a judgement call |

Safeguards around Gemini ([`src/lib/classify.ts`](src/lib/classify.ts)):

- **It only sees domains and sender display names.** Never your email address, subjects or message
  content.
- **Fixed output shape.** The response must match a JSON schema (category is an enum), then it's
  validated with Zod. Answers for domains we didn't ask about are dropped.
- **Untrusted input.** Sender names are written by whoever sent the email, so the prompt treats
  them as data only. The worst a hostile sender name can do is mislabel its own card.
- **Fallbacks.** If a model is busy, the next one is tried (`GEMINI_MODELS`). If all fail, the
  company shows as "Other" and the app keeps working.
- **Batched and cached.** About 50 domains per call, and each answer is cached so re-scans don't
  re-ask.

## Responsible AI and privacy

| Promise | Where it's enforced |
| --- | --- |
| We never read your email content | Only the `gmail.metadata` scope is requested ([`src/auth.ts`](src/auth.ts)); only `From` is fetched during scans ([`src/lib/gmail.ts`](src/lib/gmail.ts)) |
| Subjects are read only as ghost evidence | Only for companies you asked to delete your data ([`src/lib/ghost.ts`](src/lib/ghost.ts)) |
| Nothing is sent without you | We never send email. The letter opens in your own mail app ([`src/components/request-dialog.tsx`](src/components/request-dialog.tsx)) |
| Estimates are labelled as estimates | "Likely holds (estimate)" on every card and row |
| We store the minimum | No email addresses. Users are an HMAC of their Google account id. Only requested companies are stored ([`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)) |
| Your Google token stays on the server | It lives in the encrypted session cookie and is read only by API routes ([`src/lib/session.ts`](src/lib/session.ts)) |
| Delete everything, any time | One button removes every database row, clears the browser and signs out ([`src/app/api/account/route.ts`](src/app/api/account/route.ts)) |
| Fair ghost detection | Mail in the first 3 days after a request doesn't count, nor do replies about the request |
| Honest about AI | Gemini's free tier may use the domains and sender names we send to improve Google's products. The site says so |
| Not legal advice | Stated next to every letter and in the footer |

## Built with

Next.js 16 (App Router, TypeScript), Tailwind CSS 4, shadcn/ui on Base UI, Auth.js v5 (Google),
Gmail API, Google Gemini via `@google/genai`, Supabase Postgres, Vercel. Font: Open Runde.

## Run it yourself

You need Node.js 20+, a Google Cloud project, a Supabase project and a Gemini API key.

1. **Install**

   ```bash
   git clone <this repo>
   cd ghost-data
   npm install
   cp .env.example .env.local
   ```

2. **Google Cloud**
   - Create a project and enable the **Gmail API**.
   - In **Google Auth Platform**, choose **External**, then under **Data access** add the
     `.../auth/gmail.metadata` scope. Under **Audience**, add yourself as a **test user**.
   - Under **Clients**, create a **Web application** client with:
     - Authorised JavaScript origin: `http://localhost:3000`
     - Redirect URI: `http://localhost:3000/api/auth/callback/google`
   - Put the client ID and secret in `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.

3. **Supabase**
   - Create a project and run the SQL files in [`supabase/migrations`](supabase/migrations) in order
     (SQL editor, or `supabase db push`).
   - Put the project URL in `SUPABASE_URL` and the **secret** key (`sb_secret_…`) in
     `SUPABASE_SERVICE_ROLE_KEY`. Never use it in the browser.

4. **Gemini:** create a key at [aistudio.google.com](https://aistudio.google.com) and put it in
   `GEMINI_API_KEY`.

5. **Secrets:** run `npx auth secret` for `AUTH_SECRET`, and set `USER_ID_SECRET` to another random
   value. Don't change `USER_ID_SECRET` later, or saved requests are orphaned.

6. **Run:** `npm run dev`, then open <http://localhost:3000>.

All settings are described in [`.env.example`](.env.example).

## Limitations

- **Gmail sign-in is limited to test users.** `gmail.metadata` is a restricted scope, and Google's
  verification takes weeks. Until then only accounts added as test users can sign in, which is why
  the demo mode exists.
- **Scans sample your inbox.** A company that sent you a single email years ago can be missed.
- **Scans are slow-ish.** Gmail rate-limits metadata reads, so a 1,000-email scan takes 2 to 4
  minutes.
- **We can't see whether you sent the letter.** Requests are recorded when you confirm.
- **The privacy address is a guess** (`privacy@domain`). Check the company's privacy policy.
- **Not legal advice.** Ghost Data helps you use rights you already have.

## License

[MIT](LICENSE)
