create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  name text not null default '',
  exam_year integer not null default 2027,
  state text not null default '',
  target_course text not null default '',
  target_score integer not null default 280,
  daily_goal text not null default '20 questions',
  daily_goal_questions integer not null default 20,
  subjects text[] not null default array['ENG', 'BIO', 'CHE', 'PHY'],
  setup_complete boolean not null default false,
  xp integer not null default 0 check (xp >= 0),
  gems integer not null default 0 check (gems >= 0),
  streak integer not null default 0 check (streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  freezes integer not null default 0 check (freezes >= 0),
  last_active_date date,
  readiness numeric(5, 2) not null default 0,
  subscription_tier text not null default 'free',
  subscription_expires_at timestamptz,
  cancel_at_period_end boolean not null default false,
  premium_mock_credits integer not null default 0 check (premium_mock_credits >= 0),
  role text not null default 'student',
  school text not null default '',
  is_admin boolean not null default false,
  timezone text not null default 'Africa/Lagos',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.jamb_topics (
  id text primary key,
  subject text not null,
  code text not null,
  title text not null,
  subtopics jsonb not null default '[]'::jsonb,
  learning_objectives jsonb not null default '[]'::jsonb,
  appearance jsonb not null default '{}'::jsonb,
  yield_pct numeric(7, 2) not null default 0,
  weighted_yield_pct numeric(7, 2) not null default 0,
  total_questions integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists jamb_topics_subject_idx on public.jamb_topics(subject);

create table if not exists public.jamb_questions (
  id text primary key,
  subject text not null,
  year integer not null,
  topic_id text not null references public.jamb_topics(id),
  stem text not null,
  options jsonb not null,
  answer text not null check (answer in ('A', 'B', 'C', 'D', 'E')),
  explanation text,
  context text,
  topics jsonb not null default '[]'::jsonb,
  source jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists jamb_questions_subject_idx on public.jamb_questions(subject);
create index if not exists jamb_questions_topic_idx on public.jamb_questions(topic_id);
create index if not exists jamb_questions_year_idx on public.jamb_questions(year);

create table if not exists public.attempts (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  client_id text not null,
  session_ref text,
  question_id text not null references public.jamb_questions(id),
  subject text not null,
  topic_id text not null,
  chosen text check (chosen is null or chosen in ('A', 'B', 'C', 'D', 'E')),
  correct boolean not null,
  ms integer not null default 0 check (ms >= 0),
  mode text not null check (mode in ('diagnostic', 'drill', 'mock', 'srs', 'daily', 'checkpoint', 'review')),
  error_type text,
  answered_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (user_id, client_id)
);
create index if not exists attempts_user_answered_idx on public.attempts(user_id, answered_at desc);
create index if not exists attempts_user_topic_idx on public.attempts(user_id, topic_id);
create index if not exists attempts_user_mode_idx on public.attempts(user_id, mode);

create table if not exists public.daily_activity (
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_date date not null,
  question_count integer not null default 0,
  xp_gained integer not null default 0,
  goal_bonus_awarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, activity_date)
);

create table if not exists public.topic_mastery (
  user_id uuid not null references public.profiles(id) on delete cascade,
  topic_id text not null references public.jamb_topics(id),
  subject text not null,
  attempts integer not null default 0,
  correct integer not null default 0,
  accuracy numeric(5, 2) not null default 0,
  state text not null default 'learning' check (state in ('not_started', 'learning', 'practicing', 'mastered')),
  last_seen timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, topic_id)
);
create index if not exists topic_mastery_user_subject_idx on public.topic_mastery(user_id, subject);

create table if not exists public.srs_cards (
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id text not null references public.jamb_questions(id) on delete cascade,
  subject text not null,
  topic_id text not null,
  ease numeric(4, 2) not null default 2.5,
  interval_days integer not null default 0,
  reps integer not null default 0,
  lapses integer not null default 0,
  due_at timestamptz not null default now(),
  last_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, question_id)
);
create index if not exists srs_cards_user_due_idx on public.srs_cards(user_id, due_at);

create table if not exists public.review_items (
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id text not null references public.jamb_questions(id) on delete cascade,
  subject text not null,
  topic_id text not null,
  wrong_count integer not null default 1,
  consecutive_correct integer not null default 0,
  last_wrong_at timestamptz not null default now(),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, question_id)
);
create index if not exists review_items_user_open_idx on public.review_items(user_id, resolved_at, last_wrong_at desc);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('diagnostic', 'mock')),
  subject_codes text[] not null,
  question_ids text[] not null,
  status text not null default 'active' check (status in ('active', 'submitted', 'abandoned')),
  is_preview boolean not null default false,
  duration_minutes integer,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  score numeric(7, 2),
  predicted numeric(7, 2),
  percentile integer,
  breakdown jsonb,
  result jsonb,
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_started_idx on public.sessions(user_id, started_at desc);
create index if not exists sessions_user_kind_idx on public.sessions(user_id, kind, status);

create table if not exists public.daily_challenges (
  user_id uuid not null references public.profiles(id) on delete cascade,
  challenge_date date not null,
  question_ids text[] not null default array[]::text[],
  completed_at timestamptz,
  score integer,
  created_at timestamptz not null default now(),
  primary key (user_id, challenge_date)
);

create table if not exists public.xp_ledger (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null check (amount > 0),
  reason text not null,
  ref_id text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, reason, ref_id)
);
create index if not exists xp_ledger_user_idx on public.xp_ledger(user_id, created_at desc);

create table if not exists public.gem_ledger (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null,
  reason text not null,
  ref_id text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, reason, ref_id)
);
create index if not exists gem_ledger_user_idx on public.gem_ledger(user_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists set_jamb_topics_updated_at on public.jamb_topics;
create trigger set_jamb_topics_updated_at
  before update on public.jamb_topics
  for each row execute function public.set_updated_at();

drop trigger if exists set_daily_activity_updated_at on public.daily_activity;
create trigger set_daily_activity_updated_at
  before update on public.daily_activity
  for each row execute function public.set_updated_at();

drop trigger if exists set_topic_mastery_updated_at on public.topic_mastery;
create trigger set_topic_mastery_updated_at
  before update on public.topic_mastery
  for each row execute function public.set_updated_at();

drop trigger if exists set_srs_cards_updated_at on public.srs_cards;
create trigger set_srs_cards_updated_at
  before update on public.srs_cards
  for each row execute function public.set_updated_at();

drop trigger if exists set_review_items_updated_at on public.review_items;
create trigger set_review_items_updated_at
  before update on public.review_items
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    new.email,
    coalesce(
      nullif(new.raw_user_meta_data->>'full_name', ''),
      nullif(new.raw_user_meta_data->>'name', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      ''
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, email, name)
select
  u.id,
  u.email,
  coalesce(
    nullif(u.raw_user_meta_data->>'full_name', ''),
    nullif(u.raw_user_meta_data->>'name', ''),
    nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
    ''
  )
from auth.users u
on conflict (id) do nothing;
