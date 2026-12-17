-- push_subscriptions — Web Push opt-in store (Enrichment Feature 5).
--
-- A row is created only when a user actively subscribes via src/pwa/push.ts
-- (explicit opt-in). The daily-panchang edge function reads these rows with the
-- service-role key and stamps last_sent_at after each successful dispatch.
--
-- `endpoint` is globally unique (it encodes the browser push channel), so a
-- re-subscribe from the same browser upserts rather than duplicating.

create table public.push_subscriptions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint      text not null unique,
  auth          text not null,
  p256dh        text not null,
  location_lat  double precision,
  location_lon  double precision,
  tz            text,
  last_sent_at  timestamptz,
  created_at    timestamptz not null default now()
);

-- Supports the "due for a reminder" scan in the daily-panchang edge function.
create index push_subscriptions_last_sent_at_idx
  on public.push_subscriptions (last_sent_at);

alter table public.push_subscriptions enable row level security;
revoke all on table public.push_subscriptions from public, anon, authenticated;
grant select, insert, update, delete on table public.push_subscriptions to authenticated;
grant all on table public.push_subscriptions to service_role;

create policy "Read own push subscriptions" on public.push_subscriptions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Insert own push subscriptions" on public.push_subscriptions
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Update own push subscriptions" on public.push_subscriptions
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "Delete own push subscriptions" on public.push_subscriptions
  for delete to authenticated using (user_id = (select auth.uid()));
