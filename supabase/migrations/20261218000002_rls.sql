alter table public.profiles enable row level security;
alter table public.jamb_topics enable row level security;
alter table public.jamb_questions enable row level security;
alter table public.attempts enable row level security;
alter table public.daily_activity enable row level security;
alter table public.topic_mastery enable row level security;
alter table public.srs_cards enable row level security;
alter table public.review_items enable row level security;
alter table public.sessions enable row level security;
alter table public.daily_challenges enable row level security;
alter table public.xp_ledger enable row level security;
alter table public.gem_ledger enable row level security;

grant usage on schema public to anon, authenticated, service_role;
grant select on public.jamb_topics, public.jamb_questions to anon, authenticated;
grant select on public.profiles, public.attempts, public.daily_activity, public.topic_mastery,
  public.srs_cards, public.review_items, public.sessions, public.daily_challenges,
  public.xp_ledger, public.gem_ledger to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

drop policy if exists "jamb_topics_public_read" on public.jamb_topics;
create policy "jamb_topics_public_read" on public.jamb_topics
  for select using (true);

drop policy if exists "jamb_questions_public_read" on public.jamb_questions;
create policy "jamb_questions_public_read" on public.jamb_questions
  for select using (true);

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (auth.uid() = id);

drop policy if exists "attempts_select_own" on public.attempts;
create policy "attempts_select_own" on public.attempts
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "daily_activity_select_own" on public.daily_activity;
create policy "daily_activity_select_own" on public.daily_activity
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "topic_mastery_select_own" on public.topic_mastery;
create policy "topic_mastery_select_own" on public.topic_mastery
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "srs_cards_select_own" on public.srs_cards;
create policy "srs_cards_select_own" on public.srs_cards
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "review_items_select_own" on public.review_items;
create policy "review_items_select_own" on public.review_items
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "sessions_select_own" on public.sessions;
create policy "sessions_select_own" on public.sessions
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "daily_challenges_select_own" on public.daily_challenges;
create policy "daily_challenges_select_own" on public.daily_challenges
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "xp_ledger_select_own" on public.xp_ledger;
create policy "xp_ledger_select_own" on public.xp_ledger
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "gem_ledger_select_own" on public.gem_ledger;
create policy "gem_ledger_select_own" on public.gem_ledger
  for select to authenticated using (auth.uid() = user_id);
