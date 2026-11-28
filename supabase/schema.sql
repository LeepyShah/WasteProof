-- WasteProof — Supabase schema
-- Run once in your project: Supabase dashboard → SQL Editor → paste this file → Run.
-- Safe to re-run (uses IF NOT EXISTS / CREATE OR REPLACE).
--
-- Access model
--   • The Next.js server talks to the database with the service_role key and enforces
--     every business rule + "you can only act for your own account" in its API routes.
--   • Row-level security is ON for every table, so the public anon key (used in the
--     browser for login) can only read rows that belong to the signed-in user's
--     organisation, and can't write anything directly.

-- ── Organisations ───────────────────────────────────────────────
create table if not exists public.sites (            -- givers
  id            text primary key,
  org           text not null,
  name          text not null,
  title         text,
  type          text not null,
  area          text not null,
  address       text,
  pickup_days   smallint[] not null default '{}',
  lat           double precision,
  lng           double precision,
  upi_id        text,
  upi_name      text,
  demo          boolean not null default false,
  created_at    timestamptz default now()
);
create unique index if not exists sites_org_unique on public.sites (lower(org));

create table if not exists public.takers (
  id                 text primary key,
  org                text not null,
  name               text not null,
  title              text,
  type               text not null,
  taker_type         text not null check (taker_type in ('scrap', 'compost', 'reuse')),
  ewaste_authorised  boolean not null default false,
  registration_no    text,                 -- self-declared, never verified
  accepts            text[] not null default '{}',
  area               text,
  address            text,
  accepts_dropoff    boolean not null default false,
  lat                double precision,
  lng                double precision,
  demo               boolean not null default false,
  created_at         timestamptz default now()
);
create unique index if not exists takers_org_unique on public.takers (lower(org));

-- ── Login → organisation ────────────────────────────────────────
create table if not exists public.profiles (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  role        text not null check (role in ('giver', 'taker')),
  org_id      text not null,               -- sites.id or takers.id
  email       text,
  created_at  timestamptz default now()
);

-- ── Waste entries (incl. booking, handover, pickup record, payment) ──
create table if not exists public.waste_entries (
  id                   text primary key,
  site_id              text not null references public.sites (id) on delete cascade,
  site_name            text not null,
  site_area            text,
  date                 date not null,
  category             text not null,
  est_weight           double precision check (est_weight is null or est_weight > 0),  -- null = weight unknown, checked at pickup
  is_estimated         boolean not null default true,
  bag_count            integer,
  notes                text,
  photo_url            text,
  status               text not null check (status in ('logged', 'available', 'booked', 'collected', 'missed')),
  ai                   jsonb,
  restored_at          timestamptz,
  edited_at            timestamptz,
  expected_min         integer,
  expected_max         integer,
  offered_min          integer,
  offered_max          integer,
  offer_mode           text check (offer_mode in ('per_kg', 'total')),
  offer_rate           double precision check (offer_rate is null or offer_rate > 0),  -- ₹ per kg
  giver_agreed         boolean,
  booking_id           text,
  handover_mode        text check (handover_mode in ('pickup', 'dropoff')),
  pickup_time_from     text,
  pickup_time_to       text,
  schedule_status      text check (schedule_status in ('proposed', 'confirmed')),
  schedule_by          text,
  schedule_updated_at  timestamptz,
  schedule_note        text,
  booked_by_id         text references public.takers (id) on delete set null,
  booked_by_name       text,
  booked_at            timestamptz,
  pickup_date          date,
  booking_note         text,
  collected_by         text,
  collected_at         timestamptz,
  actual_weight        double precision,
  actual_is_estimated  boolean not null default false,
  amount               integer,
  collection_note      text,
  payment_status       text check (payment_status in ('unpaid', 'paid')),
  payment_method       text check (payment_method in ('upi', 'cash')),
  payment_ref          text,
  paid_at              timestamptz,
  paid_marked_by       text,
  created_at           timestamptz not null default now()
);
create index if not exists waste_site_idx   on public.waste_entries (site_id, date desc);
create index if not exists waste_taker_idx  on public.waste_entries (booked_by_id);
create index if not exists waste_status_idx on public.waste_entries (status);

create table if not exists public.notifications (
  id          text primary key,
  to_role     text not null,
  to_id       text not null,
  kind        text not null,
  text        text not null,
  link        text,
  item_id     text,
  created_at  timestamptz not null default now(),
  read_at     timestamptz
);
create index if not exists notifications_to_idx on public.notifications (to_role, to_id, created_at desc);

create table if not exists public.messages (
  id          text primary key,
  thread      text not null,
  site_id     text not null,
  taker_id    text not null,
  from_role   text not null,
  from_name   text,
  text        text not null,
  created_at  timestamptz not null default now()
);
create index if not exists messages_thread_idx on public.messages (thread, created_at);

-- Upgrades for projects created with an earlier version of this file (no-ops on a fresh install).
alter table public.waste_entries alter column est_weight drop not null;
alter table public.waste_entries drop constraint if exists waste_entries_est_weight_check;
alter table public.waste_entries add column if not exists offer_mode text check (offer_mode in ('per_kg', 'total'));
alter table public.waste_entries add column if not exists offer_rate double precision check (offer_rate is null or offer_rate > 0);
alter table public.waste_entries add column if not exists giver_agreed boolean;

-- ── Row-level security ──────────────────────────────────────────
alter table public.sites          enable row level security;
alter table public.takers         enable row level security;
alter table public.profiles       enable row level security;
alter table public.waste_entries  enable row level security;
alter table public.notifications  enable row level security;
alter table public.messages       enable row level security;

-- The signed-in user's organisation (null if they haven't joined yet).
create or replace function public.my_org() returns text
  language sql stable security definer set search_path = public as
  $$ select org_id from public.profiles where user_id = auth.uid() $$;

drop policy if exists "own profile"            on public.profiles;
drop policy if exists "directory: sites"       on public.sites;
drop policy if exists "directory: takers"      on public.takers;
drop policy if exists "own or open entries"    on public.waste_entries;
drop policy if exists "own notifications"      on public.notifications;
drop policy if exists "own conversations"      on public.messages;

create policy "own profile"         on public.profiles      for select to authenticated using (user_id = auth.uid());
create policy "directory: sites"    on public.sites         for select to authenticated using (true);
create policy "directory: takers"   on public.takers        for select to authenticated using (true);
create policy "own or open entries" on public.waste_entries for select to authenticated
  using (status = 'available' or site_id = public.my_org() or booked_by_id = public.my_org());
create policy "own notifications"   on public.notifications for select to authenticated using (to_id = public.my_org());
create policy "own conversations"   on public.messages      for select to authenticated
  using (site_id = public.my_org() or taker_id = public.my_org());
-- No insert/update/delete policies: all writes go through the app's API (service role).
