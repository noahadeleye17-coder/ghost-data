# Devpost write-up (draft)

Copy each section into the matching Devpost field. Replace anything in _italics_.

---

## Project name

Ghost Data

## Tagline

See who still has your data. Ask them to delete it. Catch the ones that don't.

## Inspiration

I counted the loan apps, betting sites and online shops I've signed up to over the years and lost
count. Every one of them still has my name and phone number, and some have my BVN. Nigeria's Data
Protection Act 2023 says I can ask them to erase it, but nobody actually does, because nobody knows
where their data is, how to ask, or whether the company listened.

## What it does

- **Maps who has your data.** Connect Gmail and Ghost Data reads the sender and date of a sample of
  your emails going back over a year. It groups them into companies and shows each one with a
  category, a risk level and what it likely holds (clearly labelled as an estimate).
- **Asks them to delete it.** One click drafts a short, polite erasure request citing the NDPA (and
  GDPR where it applies for foreign companies). You edit it and send it from your own email.
- **Catches ghosts.** After you've asked, every re-scan checks whether the company emailed you
  again. If it did, it becomes a ghost, with the dates and subjects as evidence.
- **Practises what it preaches.** One button deletes everything Ghost Data stored about you.

No Gmail? **Try the demo** runs the whole story on a made-up inbox of 40 fictional Nigerian
companies, including 4 ghosts, with no sign-in.

## Intended users

Everyday people, not businesses: students, traders with smartphones, young professionals. No
legal knowledge needed.

## How I built it

- **Next.js 16** (App Router, TypeScript), **Tailwind CSS 4** and **shadcn/ui**, deployed on
  **Vercel**.
- **Auth.js** with Google sign-in, asking only for the `gmail.metadata` scope, so the app
  technically cannot read message content.
- **Gmail API**: list message IDs, then fetch only the `From` header and received date. The scan
  lists 10,000 recent IDs and reads 1,000 spread evenly across them, to reach back over a year in
  the same time it would take to read 3 weeks.
- **Google Gemini** (`@google/genai`) with structured JSON output turns messy sender names into a
  clean company name, a category and which law applies, about 50 domains per call.
- **Supabase Postgres** stores deletion requests and ghost evidence, and nothing else.

## AI implementation

Gemini does one job: given a sender domain and up to three sender display names, return the
company's name, its category, a confidence level and whether Nigerian or foreign law applies.

- The response must match a fixed JSON schema (category is an enum), and it's validated again with
  Zod. Answers about domains I didn't ask about are thrown away.
- Sender names are written by whoever sent the email, so the prompt treats them as untrusted data.
- If the main model is overloaded, the app falls back to the next one in a list. If all fail, the
  company shows as "Other" and nothing breaks.
- Results are cached per domain, so re-scans don't re-ask.

I deliberately kept AI **out** of the parts where mistakes would hurt: the risk level and "likely
holds" come from fixed rules per category, the deletion letter is a fixed template, and ghost
detection is a plain date comparison.

## Responsible AI

- **Metadata only.** The Gmail permission itself stops us reading email content.
- **Nothing is sent without you.** We never send email. You review every letter and send it
  yourself.
- **Estimates are labelled.** "Likely holds (estimate)" everywhere.
- **Minimal storage.** No email addresses. Users are an anonymous hash of their Google account id,
  and only companies you've asked are stored.
- **AI sees almost nothing.** Gemini only gets domains and sender names. Its free tier may use them
  to improve Google's products, and the site says so.
- **Fair ghost detection.** Emails in the first 3 days after a request don't count, and neither do
  replies about the request, so companies aren't accused unfairly.
- **Delete everything, any time.**
- **Not legal advice**, stated next to every letter.

## Challenges I ran into

- **Gmail's metadata scope doesn't allow search.** No `q` parameter, so I couldn't just ask for
  "emails from X after date Y". Everything is listed and filtered in code.
- **Rate limits.** Gmail returns `403 rateLimitExceeded` (not just 429) when you read too fast. My
  first scan died after 300 emails. I added backoff for those 403s, fewer parallel requests, and a
  partial result instead of a failure.
- **Reach.** Reading the newest 1,000 emails only covered three weeks of my inbox, which misses
  exactly the old signups the app is for. Sampling across 10,000 IDs fixed that.
- **Model overload.** On test day the bigger Gemini models kept returning 503 "high demand", so the
  app tries a list of models in order.
- **Not accusing people wrongly.** A company replying "we got your request" isn't a ghost. That's
  where the grace period and reply filter came from.

## Accomplishments I'm proud of

- It worked on my own inbox: it found 128 companies going back 18 months, and in testing it caught
  a real company that kept emailing after a (test) deletion request, with five dated emails as
  evidence.
- The privacy design: the app proves its own point by storing almost nothing.

## What I learned

How restricted Google scopes and OAuth verification work, how to design around API rate limits,
and that the most responsible use of AI is often deciding where **not** to use it.

## What's next

- Google verification, so anyone can sign in, not just test users.
- Finding each company's real privacy contact instead of guessing `privacy@domain`.
- Outlook and Yahoo support.
- Reminders when a company hasn't replied within a reasonable time.

## Built with

nextjs, typescript, react, tailwindcss, shadcn-ui, auth.js, gmail-api, google-gemini, supabase,
postgresql, vercel

## Links

- Live site: https://ghost-data.vercel.app (click **Try the demo**, no sign-in needed)
- GitHub: https://github.com/noahadeleye17-coder/ghost-data
- Demo video: _YouTube or Vimeo link_

---

_Check the hackathon rules on whether you need to disclose AI coding tools used to build the
project, and add a line here if so._
