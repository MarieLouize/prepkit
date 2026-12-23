-- Phase 1: content packs + reports
create table if not exists public.content_packs (
  id bigserial primary key,
  subject text not null,
  tier text not null check (tier in ('lite', 'full')),
  edition text not null,
  version text not null,
  bytes integer not null default 0,
  checksum text not null,
  topics jsonb not null default '[]'::jsonb,
  question_count integer not null default 0,
  url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (subject, tier, version)
);

create table if not exists public.question_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  question_id text not null references public.jamb_questions(id) on delete cascade,
  reason text not null,
  message text,
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  resolution_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists question_reports_status_idx on public.question_reports(status, created_at desc);

-- Phase 2: in-app notifications, squads, referrals, challenges, achievements, shares
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null default '',
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);

create table if not exists public.squads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  emoji text not null default '🛡️',
  description text not null default '',
  owner_id uuid not null references public.profiles(id) on delete cascade,
  invite_code text not null unique,
  privacy text not null default 'invite' check (privacy in ('invite', 'open')),
  target_xp integer not null default 5000,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.squad_members (
  squad_id uuid not null references public.squads(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('host', 'member')),
  joined_at timestamptz not null default now(),
  primary key (squad_id, user_id)
);
create index if not exists squad_members_user_idx on public.squad_members(user_id);

create table if not exists public.referral_codes (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.profiles(id) on delete cascade,
  referred_user_id uuid not null unique references public.profiles(id) on delete cascade,
  code text not null,
  status text not null default 'verified' check (status in ('pending', 'verified', 'rewarded')),
  created_at timestamptz not null default now(),
  rewarded_at timestamptz
);
create index if not exists referrals_referrer_idx on public.referrals(referrer_id, status);

create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  opponent_id uuid references public.profiles(id) on delete set null,
  subject text not null,
  topic_id text,
  question_ids text[] not null,
  wager_gems integer not null default 0 check (wager_gems >= 0),
  status text not null default 'open' check (status in ('open', 'active', 'completed', 'expired', 'cancelled')),
  creator_score integer,
  opponent_score integer,
  creator_submitted_at timestamptz,
  opponent_submitted_at timestamptz,
  winner_id uuid references public.profiles(id),
  expires_at timestamptz not null default now() + interval '24 hours',
  settled_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists challenges_status_idx on public.challenges(status, created_at desc);

create table if not exists public.achievements (
  id text primary key,
  title text not null,
  description text not null,
  icon text not null default '🏅',
  category text not null default 'progress',
  sort_order integer not null default 0
);

create table if not exists public.user_achievements (
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id text not null references public.achievements(id) on delete cascade,
  awarded_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create table if not exists public.share_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  artifact_type text not null,
  channel text not null default 'unknown',
  ref_code text,
  campaign text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists share_events_created_idx on public.share_events(created_at desc);

-- Phase 3: plans, subscriptions, Paystack transactions
create table if not exists public.plans (
  code text primary key,
  name text not null,
  price_kobo integer not null,
  duration_days integer not null default 30,
  active boolean not null default true
);

insert into public.plans (code, name, price_kobo, duration_days, active)
values
  ('monthly', 'PrepKit Premium Monthly', 300000, 30, true)
on conflict (code) do update
  set name = excluded.name,
      price_kobo = excluded.price_kobo,
      duration_days = excluded.duration_days,
      active = true;

create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  reference text not null unique,
  provider text not null default 'paystack',
  plan_code text not null references public.plans(code),
  amount_kobo integer not null,
  status text not null default 'pending' check (status in ('pending', 'success', 'failed', 'abandoned')),
  authorization_url text,
  access_code text,
  channel text,
  metadata jsonb not null default '{}'::jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists payment_transactions_user_idx on public.payment_transactions(user_id, created_at desc);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_code text not null references public.plans(code),
  status text not null default 'active' check (status in ('active', 'cancelled', 'expired')),
  started_at timestamptz not null default now(),
  current_period_end timestamptz not null,
  cancel_at_period_end boolean not null default false,
  provider_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists subscriptions_user_idx on public.subscriptions(user_id, created_at desc);

-- Phase 4: parent accounts + links, institutions
create table if not exists public.parent_invites (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  code text not null unique,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.parent_links (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  invite_code text,
  status text not null default 'active' check (status in ('active', 'revoked')),
  linked_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (parent_id, student_id)
);
create index if not exists parent_links_parent_idx on public.parent_links(parent_id, status);
create index if not exists parent_links_student_idx on public.parent_links(student_id, status);

create table if not exists public.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.institution_members (
  institution_id uuid not null references public.institutions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'student' check (role in ('owner', 'teacher', 'student')),
  joined_at timestamptz not null default now(),
  primary key (institution_id, user_id)
);

create table if not exists public.institution_invites (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  code text not null unique,
  role text not null default 'student' check (role in ('teacher', 'student')),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- Phase 5: analytics, audit, fraud
create table if not exists public.analytics_events (
  id bigserial primary key,
  user_id uuid references public.profiles(id) on delete set null,
  name text not null,
  properties jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists analytics_events_name_idx on public.analytics_events(name, occurred_at desc);

create table if not exists public.audit_logs (
  id bigserial primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.fraud_flags (
  id bigserial primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  kind text not null,
  severity text not null default 'low' check (severity in ('low', 'medium', 'high')),
  details jsonb not null default '{}'::jsonb,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

-- Seed achievements
insert into public.achievements (id, title, description, icon, category, sort_order)
values
  ('first_steps', 'First steps', 'Answer your first question', '🌱', 'progress', 1),
  ('questions_50', 'Warm up', 'Answer 50 questions', '🔥', 'progress', 2),
  ('first_mock', 'Exam ready', 'Complete your first mock', '🎯', 'mock', 3),
  ('streak_7', 'Week strong', 'Reach a 7-day streak', '⚡', 'streak', 4),
  ('streak_30', 'Unstoppable', 'Reach a 30-day streak', '🏆', 'streak', 5),
  ('daily_first', 'Daily habit', 'Complete a daily challenge', '📅', 'habit', 6),
  ('mastery_5', 'Topic master', 'Master 5 topics', '🧠', 'mastery', 7)
on conflict (id) do update
  set title = excluded.title,
      description = excluded.description,
      icon = excluded.icon,
      category = excluded.category,
      sort_order = excluded.sort_order;

-- updated_at triggers for new tables
drop trigger if exists set_question_reports_updated_at on public.question_reports;
create trigger set_question_reports_updated_at before update on public.question_reports
  for each row execute function public.set_updated_at();

drop trigger if exists set_squads_updated_at on public.squads;
create trigger set_squads_updated_at before update on public.squads
  for each row execute function public.set_updated_at();

drop trigger if exists set_payment_transactions_updated_at on public.payment_transactions;
create trigger set_payment_transactions_updated_at before update on public.payment_transactions
  for each row execute function public.set_updated_at();

drop trigger if exists set_subscriptions_updated_at on public.subscriptions;
create trigger set_subscriptions_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();

drop trigger if exists set_institutions_updated_at on public.institutions;
create trigger set_institutions_updated_at before update on public.institutions
  for each row execute function public.set_updated_at();

-- RLS for new tables
alter table public.content_packs enable row level security;
alter table public.question_reports enable row level security;
alter table public.notifications enable row level security;
alter table public.squads enable row level security;
alter table public.squad_members enable row level security;
alter table public.referral_codes enable row level security;
alter table public.referrals enable row level security;
alter table public.challenges enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.share_events enable row level security;
alter table public.plans enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.subscriptions enable row level security;
alter table public.parent_invites enable row level security;
alter table public.parent_links enable row level security;
alter table public.institutions enable row level security;
alter table public.institution_members enable row level security;
alter table public.institution_invites enable row level security;
alter table public.analytics_events enable row level security;
alter table public.audit_logs enable row level security;
alter table public.fraud_flags enable row level security;

grant select on public.content_packs, public.achievements, public.plans to anon, authenticated;
grant select on public.question_reports, public.notifications, public.squads, public.squad_members,
  public.referral_codes, public.referrals, public.challenges, public.user_achievements,
  public.share_events, public.payment_transactions, public.subscriptions, public.parent_invites,
  public.parent_links, public.institutions, public.institution_members, public.institution_invites,
  public.analytics_events to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

drop policy if exists "content_packs_public_read" on public.content_packs;
create policy "content_packs_public_read" on public.content_packs for select using (true);
drop policy if exists "achievements_public_read" on public.achievements;
create policy "achievements_public_read" on public.achievements for select using (true);
drop policy if exists "plans_public_read" on public.plans;
create policy "plans_public_read" on public.plans for select using (true);
drop policy if exists "question_reports_select_own" on public.question_reports;
create policy "question_reports_select_own" on public.question_reports for select to authenticated using (auth.uid() = user_id);
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own" on public.notifications for select to authenticated using (auth.uid() = user_id);
drop policy if exists "squads_select_own" on public.squads;
create policy "squads_select_own" on public.squads for select to authenticated using (auth.uid() = owner_id);
drop policy if exists "squad_members_select_own" on public.squad_members;
create policy "squad_members_select_own" on public.squad_members for select to authenticated using (auth.uid() = user_id);
drop policy if exists "referral_codes_select_own" on public.referral_codes;
create policy "referral_codes_select_own" on public.referral_codes for select to authenticated using (auth.uid() = user_id);
drop policy if exists "referrals_select_own" on public.referrals;
create policy "referrals_select_own" on public.referrals for select to authenticated using (auth.uid() = referrer_id or auth.uid() = referred_user_id);
drop policy if exists "challenges_select_own" on public.challenges;
create policy "challenges_select_own" on public.challenges for select to authenticated using (auth.uid() = creator_id or auth.uid() = opponent_id);
drop policy if exists "user_achievements_select_own" on public.user_achievements;
create policy "user_achievements_select_own" on public.user_achievements for select to authenticated using (auth.uid() = user_id);
drop policy if exists "share_events_select_own" on public.share_events;
create policy "share_events_select_own" on public.share_events for select to authenticated using (auth.uid() = user_id);
drop policy if exists "payment_transactions_select_own" on public.payment_transactions;
create policy "payment_transactions_select_own" on public.payment_transactions for select to authenticated using (auth.uid() = user_id);
drop policy if exists "subscriptions_select_own" on public.subscriptions;
create policy "subscriptions_select_own" on public.subscriptions for select to authenticated using (auth.uid() = user_id);
drop policy if exists "parent_invites_select_own" on public.parent_invites;
create policy "parent_invites_select_own" on public.parent_invites for select to authenticated using (auth.uid() = student_id);
drop policy if exists "parent_links_select_own" on public.parent_links;
create policy "parent_links_select_own" on public.parent_links for select to authenticated using (auth.uid() = parent_id or auth.uid() = student_id);
drop policy if exists "institutions_select_own" on public.institutions;
create policy "institutions_select_own" on public.institutions for select to authenticated using (auth.uid() = owner_id);
drop policy if exists "institution_members_select_own" on public.institution_members;
create policy "institution_members_select_own" on public.institution_members for select to authenticated using (auth.uid() = user_id);
drop policy if exists "institution_invites_select_own" on public.institution_invites;
create policy "institution_invites_select_own" on public.institution_invites for select to authenticated using (false);
drop policy if exists "analytics_events_select_own" on public.analytics_events;
create policy "analytics_events_select_own" on public.analytics_events for select to authenticated using (auth.uid() = user_id);
