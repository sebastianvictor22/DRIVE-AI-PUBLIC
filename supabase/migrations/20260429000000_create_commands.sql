create table if not exists commands (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  raw_transcript text not null,
  parsed_intent jsonb,
  source text check (source in ('voice', 'text')) not null,
  latency_ms integer,
  success boolean not null default false,
  error_message text,
  created_at timestamptz not null default now()
);

alter table commands enable row level security;

-- Users can read their own commands (e.g. for history/debug views)
create policy "users_read_own_commands"
  on commands for select
  using (auth.uid() = user_id);

-- Service role (Edge Function) handles inserts — bypasses RLS automatically
-- No insert policy needed when using service role key
