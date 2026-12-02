-- Ghost Data schema. We store the minimum:
-- * no email addresses (users are a keyed hash of their Google account id)
-- * only companies the user has asked to delete their data
-- * email subjects only as ghost evidence
--
-- Only the server touches these tables, with the service role key.
-- RLS is on with no policies, so the public anon key can read and write nothing.

create table public.users (
  id text primary key,                 -- HMAC-SHA256 of the Google account id
  created_at timestamptz not null default now()
);

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references public.users(id) on delete cascade,
  domain text not null,
  display_name text not null,
  category text not null,
  sent_at timestamptz not null default now(),
  status text not null default 'requested'
    check (status in ('requested', 'confirmed_deleted', 'ghost')),
  status_changed_at timestamptz not null default now(),
  last_checked_at timestamptz,
  unique (user_id, domain)
);

create table public.ghost_evidence (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  sender text not null,
  subject text not null,
  received_at timestamptz not null,
  unique (request_id, received_at)
);

create index requests_user_id_idx on public.requests (user_id);
create index ghost_evidence_request_id_idx on public.ghost_evidence (request_id);

alter table public.users enable row level security;
alter table public.requests enable row level security;
alter table public.ghost_evidence enable row level security;
