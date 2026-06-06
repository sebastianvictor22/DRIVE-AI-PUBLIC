create table if not exists public.recent_destinations (
  id          uuid             primary key default gen_random_uuid(),
  user_id     uuid             not null references auth.users(id) on delete cascade,
  place_id    text             not null,
  name        text             not null,
  address     text             not null,
  latitude    double precision not null,
  longitude   double precision not null,
  driven_at   timestamptz      not null default now(),
  constraint recent_destinations_user_place_unique unique (user_id, place_id)
);

create index if not exists recent_destinations_user_driven_idx
  on public.recent_destinations (user_id, driven_at desc);

alter table public.recent_destinations enable row level security;

create policy "Users manage own recent"
  on public.recent_destinations for all
  using  (auth.uid() = user_id)
  with check (auth.uid() = user_id);
