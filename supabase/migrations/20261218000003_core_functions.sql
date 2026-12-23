create or replace function public.award_xp(
  p_user_id uuid,
  p_amount integer,
  p_reason text,
  p_ref_id text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rows integer;
begin
  if p_amount is null or p_amount <= 0 then
    return false;
  end if;
  insert into public.xp_ledger (user_id, amount, reason, ref_id)
  values (p_user_id, p_amount, p_reason, coalesce(p_ref_id, ''))
  on conflict (user_id, reason, ref_id) do nothing;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return false;
  end if;
  update public.profiles
  set xp = xp + p_amount, updated_at = now()
  where id = p_user_id;
  return true;
end;
$$;

create or replace function public.award_gems(
  p_user_id uuid,
  p_amount integer,
  p_reason text,
  p_ref_id text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rows integer;
begin
  if p_amount is null or p_amount <= 0 then
    return false;
  end if;
  insert into public.gem_ledger (user_id, amount, reason, ref_id)
  values (p_user_id, p_amount, p_reason, coalesce(p_ref_id, ''))
  on conflict (user_id, reason, ref_id) do nothing;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return false;
  end if;
  update public.profiles
  set gems = gems + p_amount, updated_at = now()
  where id = p_user_id;
  return true;
end;
$$;

create or replace function public.spend_gems(
  p_user_id uuid,
  p_amount integer,
  p_reason text,
  p_ref_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
  v_rows integer;
  v_ref text;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'INVALID_AMOUNT';
  end if;
  if p_reason not in ('hint', 'reveal', 'streak_freeze', 'clash_wager') then
    raise exception 'INVALID_REASON';
  end if;
  v_ref := coalesce(nullif(trim(p_ref_id), ''), gen_random_uuid()::text);
  select * into v_profile from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'PROFILE_NOT_FOUND';
  end if;
  if v_profile.gems < p_amount then
    raise exception 'INSUFFICIENT_GEMS';
  end if;
  insert into public.gem_ledger (user_id, amount, reason, ref_id)
  values (p_user_id, -p_amount, p_reason, v_ref)
  on conflict (user_id, reason, ref_id) do nothing;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return jsonb_build_object(
      'spent', false,
      'idempotent', true,
      'gems', v_profile.gems,
      'freezes', v_profile.freezes
    );
  end if;
  update public.profiles
  set gems = gems - p_amount,
      freezes = freezes + case when p_reason = 'streak_freeze' then 1 else 0 end,
      updated_at = now()
  where id = p_user_id
  returning * into v_profile;
  return jsonb_build_object(
    'spent', true,
    'gems', v_profile.gems,
    'freezes', v_profile.freezes
  );
end;
$$;

create or replace function public.apply_activity_date(
  p_user_id uuid,
  p_date date
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
  v_gap integer;
  v_missed integer;
  v_new_streak integer;
  v_freezes integer;
  v_old_milestone integer;
  v_new_milestone integer;
  v_m integer;
begin
  select * into v_profile from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'PROFILE_NOT_FOUND';
  end if;
  if v_profile.last_active_date is not null and p_date <= v_profile.last_active_date then
    return;
  end if;
  if v_profile.last_active_date is null then
    v_new_streak := 1;
    v_freezes := v_profile.freezes;
  else
    v_gap := p_date - v_profile.last_active_date;
    v_freezes := v_profile.freezes;
    if v_gap = 1 then
      v_new_streak := v_profile.streak + 1;
    else
      v_missed := greatest(0, v_gap - 1);
      if v_freezes >= v_missed then
        v_freezes := v_freezes - v_missed;
        v_new_streak := v_profile.streak + 1;
      else
        v_new_streak := 1;
      end if;
    end if;
  end if;
  v_old_milestone := floor(v_profile.streak / 7.0)::integer;
  v_new_milestone := floor(v_new_streak / 7.0)::integer;
  update public.profiles
  set streak = v_new_streak,
      longest_streak = greatest(longest_streak, v_new_streak),
      freezes = v_freezes,
      last_active_date = p_date,
      updated_at = now()
  where id = p_user_id;
  if v_new_milestone > v_old_milestone then
    for v_m in (v_old_milestone + 1)..v_new_milestone loop
      if public.award_gems(p_user_id, 10, 'streak_milestone', 'milestone-' || (v_m * 7)) then
        update public.profiles
        set freezes = freezes + 1, updated_at = now()
        where id = p_user_id;
      end if;
    end loop;
  end if;
end;
$$;

create or replace function public.sync_attempts(
  p_user_id uuid,
  p_attempts jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item jsonb;
  v_client_id text;
  v_question_id text;
  v_chosen text;
  v_ms integer;
  v_mode text;
  v_answered_at timestamptz;
  v_error_type text;
  v_session_ref text;
  v_q public.jamb_questions%rowtype;
  v_correct boolean;
  v_attempt_id bigint;
  v_date date;
  v_accepted integer := 0;
  v_duplicates text[] := array[]::text[];
  v_accepted_client_ids text[] := array[]::text[];
  v_rejected jsonb := '[]'::jsonb;
  v_affected text[] := array[]::text[];
  v_xp integer;
  v_profile public.profiles%rowtype;
  v_initial_xp integer;
  v_initial_gems integer;
  v_srs public.srs_cards%rowtype;
  v_new_ease numeric(4, 2);
  v_new_interval integer;
  v_new_reps integer;
  v_new_lapses integer;
  v_daily_count integer;
  v_daily_dates date[] := array[]::date[];
  v_d date;
  v_daily public.daily_challenges%rowtype;
  v_daily_existed boolean;
  v_question_ids text[];
  v_answered_count integer;
  v_daily_score integer;
  v_goal_awarded boolean;
  v_daily_goal integer;
begin
  if jsonb_typeof(p_attempts) is distinct from 'array' then
    raise exception 'INVALID_ATTEMPTS_PAYLOAD';
  end if;
  if jsonb_array_length(p_attempts) > 500 then
    raise exception 'TOO_MANY_ATTEMPTS';
  end if;
  select * into v_profile from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'PROFILE_NOT_FOUND';
  end if;
  v_initial_xp := v_profile.xp;
  v_initial_gems := v_profile.gems;

  for v_item in select elem from jsonb_array_elements(p_attempts) as t(elem) loop
    v_client_id := nullif(trim(v_item->>'client_id'), '');
    v_question_id := nullif(trim(v_item->>'question_id'), '');
    v_chosen := upper(nullif(trim(v_item->>'chosen'), ''));
    v_mode := lower(coalesce(nullif(trim(v_item->>'mode'), ''), 'drill'));
    v_error_type := nullif(trim(v_item->>'error_type'), '');
    v_session_ref := nullif(trim(v_item->>'session_ref'), '');
    begin
      v_ms := coalesce((v_item->>'ms')::integer, 0);
    exception when others then
      v_ms := 0;
    end;
    if v_ms < 0 then
      v_ms := 0;
    end if;
    begin
      v_answered_at := coalesce((v_item->>'answered_at')::timestamptz, now());
    exception when others then
      v_rejected := v_rejected || jsonb_build_object(
        'clientId', coalesce(v_client_id, ''),
        'reason', 'invalid_answered_at'
      );
      continue;
    end;
    if v_client_id is null or length(v_client_id) > 200 then
      v_rejected := v_rejected || jsonb_build_object(
        'clientId', coalesce(v_client_id, ''),
        'reason', 'invalid_client_id'
      );
      continue;
    end if;
    if v_question_id is null then
      v_rejected := v_rejected || jsonb_build_object(
        'clientId', v_client_id,
        'reason', 'missing_question_id'
      );
      continue;
    end if;
    if v_mode not in ('diagnostic', 'drill', 'mock', 'srs', 'daily', 'checkpoint', 'review') then
      v_rejected := v_rejected || jsonb_build_object(
        'clientId', v_client_id,
        'reason', 'invalid_mode'
      );
      continue;
    end if;
    if v_chosen is not null and v_chosen not in ('A', 'B', 'C', 'D', 'E') then
      v_rejected := v_rejected || jsonb_build_object(
        'clientId', v_client_id,
        'reason', 'invalid_choice'
      );
      continue;
    end if;
    select * into v_q from public.jamb_questions where id = v_question_id;
    if not found then
      v_rejected := v_rejected || jsonb_build_object(
        'clientId', v_client_id,
        'reason', 'unknown_question'
      );
      continue;
    end if;
    v_date := (v_answered_at at time zone 'Africa/Lagos')::date;

    if (
      (v_profile.subscription_tier = 'free'
        or (v_profile.subscription_expires_at is not null and v_profile.subscription_expires_at <= now()))
      and v_q.subject <> 'ENG'
    ) then
      if v_session_ref is null or not exists (
        select 1
        from public.sessions s
        where s.id::text = v_session_ref
          and s.user_id = p_user_id
          and s.kind = 'mock'
      ) then
        v_rejected := v_rejected || jsonb_build_object(
          'clientId', v_client_id,
          'reason', 'premium_required'
        );
        continue;
      end if;
    end if;

    v_correct := (v_chosen is not null and v_chosen = v_q.answer);
    insert into public.attempts (
      user_id, client_id, session_ref, question_id, subject, topic_id,
      chosen, correct, ms, mode, error_type, answered_at
    )
    values (
      p_user_id, v_client_id, v_session_ref, v_q.id, v_q.subject, v_q.topic_id,
      v_chosen, v_correct, v_ms, v_mode, v_error_type, v_answered_at
    )
    on conflict (user_id, client_id) do nothing
    returning id into v_attempt_id;
    if v_attempt_id is null then
      v_duplicates := array_append(v_duplicates, v_client_id);
      continue;
    end if;

    v_accepted := v_accepted + 1;
    v_accepted_client_ids := array_append(v_accepted_client_ids, v_client_id);
    if not (v_q.topic_id = any(v_affected)) then
      v_affected := array_append(v_affected, v_q.topic_id);
    end if;

    insert into public.daily_activity as da (user_id, activity_date, question_count, xp_gained)
    values (p_user_id, v_date, 1, 0)
    on conflict (user_id, activity_date) do update
      set question_count = da.question_count + 1,
          updated_at = now();

    if v_correct then
      if v_mode in ('drill', 'checkpoint', 'review', 'srs') then
        v_xp := 10;
      elsif v_mode in ('diagnostic', 'mock') then
        v_xp := 2;
      else
        v_xp := 0;
      end if;
    else
      v_xp := 0;
    end if;
    if v_xp > 0 then
      if public.award_xp(p_user_id, v_xp, 'attempt', v_client_id) then
        update public.daily_activity
        set xp_gained = xp_gained + v_xp, updated_at = now()
        where user_id = p_user_id and activity_date = v_date;
      end if;
    end if;

    if not v_correct then
      insert into public.review_items as ri (
        user_id, question_id, subject, topic_id, wrong_count,
        consecutive_correct, last_wrong_at, resolved_at
      )
      values (p_user_id, v_q.id, v_q.subject, v_q.topic_id, 1, 0, v_answered_at, null)
      on conflict (user_id, question_id) do update
        set wrong_count = ri.wrong_count + 1,
            consecutive_correct = 0,
            last_wrong_at = greatest(ri.last_wrong_at, excluded.last_wrong_at),
            resolved_at = null,
            updated_at = now();
    else
      update public.review_items
      set consecutive_correct = consecutive_correct + 1,
          resolved_at = case
            when consecutive_correct + 1 >= 2 then v_answered_at
            else resolved_at
          end,
          updated_at = now()
      where user_id = p_user_id
        and question_id = v_q.id
        and resolved_at is null;
    end if;

    if v_mode = 'srs' or not v_correct then
      select * into v_srs from public.srs_cards
      where user_id = p_user_id and question_id = v_q.id
      for update;
      if not found then
        v_srs.ease := 2.50;
        v_srs.interval_days := 0;
        v_srs.reps := 0;
        v_srs.lapses := 0;
      end if;
      if v_correct then
        v_new_reps := v_srs.reps + 1;
        if v_new_reps = 1 then
          v_new_interval := 1;
        elsif v_new_reps = 2 then
          v_new_interval := 3;
        elsif v_new_reps = 3 then
          v_new_interval := 7;
        elsif v_new_reps = 4 then
          v_new_interval := 16;
        else
          v_new_interval := greatest(1, round(v_srs.interval_days * v_srs.ease)::integer);
        end if;
        v_new_ease := least(2.80, v_srs.ease + 0.15);
        v_new_lapses := v_srs.lapses;
        insert into public.srs_cards (
          user_id, question_id, subject, topic_id, ease, interval_days,
          reps, lapses, due_at, last_reviewed_at, updated_at
        )
        values (
          p_user_id, v_q.id, v_q.subject, v_q.topic_id, v_new_ease, v_new_interval,
          v_new_reps, v_new_lapses, v_answered_at + make_interval(days => v_new_interval),
          v_answered_at, now()
        )
        on conflict (user_id, question_id) do update
          set ease = excluded.ease,
              interval_days = excluded.interval_days,
              reps = excluded.reps,
              lapses = excluded.lapses,
              due_at = excluded.due_at,
              last_reviewed_at = excluded.last_reviewed_at,
              updated_at = now();
      else
        v_new_ease := greatest(1.30, v_srs.ease - 0.15);
        v_new_lapses := v_srs.lapses + 1;
        insert into public.srs_cards (
          user_id, question_id, subject, topic_id, ease, interval_days,
          reps, lapses, due_at, last_reviewed_at, updated_at
        )
        values (
          p_user_id, v_q.id, v_q.subject, v_q.topic_id, v_new_ease, 1,
          0, v_new_lapses, v_answered_at + interval '1 day', v_answered_at, now()
        )
        on conflict (user_id, question_id) do update
          set ease = excluded.ease,
              interval_days = 1,
              reps = 0,
              lapses = excluded.lapses,
              due_at = excluded.due_at,
              last_reviewed_at = excluded.last_reviewed_at,
              updated_at = now();
      end if;
    end if;

    if v_mode = 'mock' and v_session_ref is not null then
      perform public.award_gems(p_user_id, 5, 'mock_complete', v_session_ref);
    end if;

    if v_mode = 'daily' and not (v_date = any(v_daily_dates)) then
      v_daily_dates := array_append(v_daily_dates, v_date);
    end if;
  end loop;

  if array_length(v_affected, 1) is not null then
    with ranked as (
      select
        topic_id,
        subject,
        correct,
        answered_at,
        row_number() over (partition by topic_id order by answered_at desc, id desc) as rn
      from public.attempts
      where user_id = p_user_id and topic_id = any(v_affected)
    ), agg as (
      select
        topic_id,
        min(subject) as subject,
        count(*)::integer as attempts,
        sum(case when correct then 1 else 0 end)::integer as correct,
        round(100.0 * sum(case when correct then 1 else 0 end) / greatest(count(*), 1), 2) as accuracy,
        max(answered_at) as last_seen
      from ranked
      where rn <= 20
      group by topic_id
    )
    insert into public.topic_mastery (
      user_id, topic_id, subject, attempts, correct, accuracy, state, last_seen, updated_at
    )
    select
      p_user_id,
      agg.topic_id,
      agg.subject,
      agg.attempts,
      agg.correct,
      agg.accuracy,
      case
        when agg.attempts >= 10 and agg.accuracy >= 80 then 'mastered'
        when agg.attempts >= 5 and agg.accuracy >= 50 then 'practicing'
        else 'learning'
      end,
      agg.last_seen,
      now()
    from agg
    on conflict (user_id, topic_id) do update
      set subject = excluded.subject,
          attempts = excluded.attempts,
          correct = excluded.correct,
          accuracy = excluded.accuracy,
          state = excluded.state,
          last_seen = excluded.last_seen,
          updated_at = now();
  end if;

  if v_accepted > 0 then
    for v_d in
      select distinct (answered_at at time zone 'Africa/Lagos')::date as d
      from public.attempts
      where user_id = p_user_id and client_id = any(v_accepted_client_ids)
      order by 1
    loop
      perform public.apply_activity_date(p_user_id, v_d);
    end loop;

    for v_d in
      select distinct (answered_at at time zone 'Africa/Lagos')::date as d
      from public.attempts
      where user_id = p_user_id and client_id = any(v_accepted_client_ids)
      order by 1
    loop
      select question_count, goal_bonus_awarded
      into v_daily_count, v_goal_awarded
      from public.daily_activity
      where user_id = p_user_id and activity_date = v_d;
      select daily_goal_questions into v_daily_goal
      from public.profiles where id = p_user_id;
      if coalesce(v_daily_count, 0) >= coalesce(v_daily_goal, 20) and not coalesce(v_goal_awarded, false) then
        update public.daily_activity
        set goal_bonus_awarded = true,
            xp_gained = xp_gained + 20,
            updated_at = now()
        where user_id = p_user_id and activity_date = v_d;
        perform public.award_xp(p_user_id, 20, 'daily_goal', v_d::text);
      end if;
    end loop;
  end if;

  if array_length(v_daily_dates, 1) is not null then
    for v_d in select unnest(v_daily_dates) loop
      v_daily_existed := true;
      select * into v_daily from public.daily_challenges
      where user_id = p_user_id and challenge_date = v_d
      for update;
      if not found then
        v_daily_existed := false;
        select array_agg(distinct question_id) into v_question_ids
        from public.attempts
        where user_id = p_user_id
          and mode = 'daily'
          and (answered_at at time zone 'Africa/Lagos')::date = v_d;
        insert into public.daily_challenges (user_id, challenge_date, question_ids)
        values (p_user_id, v_d, coalesce(v_question_ids, array[]::text[]))
        on conflict (user_id, challenge_date) do nothing;
        select * into v_daily from public.daily_challenges
        where user_id = p_user_id and challenge_date = v_d
        for update;
      end if;
      if v_daily.completed_at is null then
        select count(*)::integer,
               (count(*) filter (where correct))::integer
        into v_answered_count, v_daily_score
        from public.attempts
        where user_id = p_user_id
          and mode = 'daily'
          and (answered_at at time zone 'Africa/Lagos')::date = v_d
          and question_id = any(v_daily.question_ids);
        if (
          (v_daily_existed and array_length(v_daily.question_ids, 1) is not null
            and v_answered_count >= array_length(v_daily.question_ids, 1))
          or (not v_daily_existed and v_answered_count >= 10)
        ) then
          update public.daily_challenges
          set completed_at = now(), score = v_daily_score
          where user_id = p_user_id and challenge_date = v_d;
          perform public.award_gems(p_user_id, 2, 'daily_complete', v_d::text);
          perform public.award_xp(p_user_id, 30, 'daily_complete', v_d::text);
        end if;
      end if;
    end loop;
  end if;

  select * into v_profile from public.profiles where id = p_user_id;
  return jsonb_build_object(
    'accepted', v_accepted,
    'duplicates', to_jsonb(v_duplicates),
    'rejected', v_rejected,
    'xpGained', v_profile.xp - v_initial_xp,
    'gemsGained', v_profile.gems - v_initial_gems,
    'affectedTopics', to_jsonb(v_affected),
    'profile', jsonb_build_object(
      'xp', v_profile.xp,
      'gems', v_profile.gems,
      'level', floor(sqrt(v_profile.xp::numeric / 100.0))::integer + 1,
      'streak', v_profile.streak,
      'longestStreak', v_profile.longest_streak,
      'freezes', v_profile.freezes,
      'lastActiveDate', v_profile.last_active_date,
      'readiness', v_profile.readiness,
      'subscriptionTier', v_profile.subscription_tier,
      'setupComplete', v_profile.setup_complete
    )
  );
end;
$$;

revoke all on function public.award_xp(uuid, integer, text, text) from public, anon, authenticated;
revoke all on function public.award_gems(uuid, integer, text, text) from public, anon, authenticated;
revoke all on function public.spend_gems(uuid, integer, text, text) from public, anon, authenticated;
revoke all on function public.apply_activity_date(uuid, date) from public, anon, authenticated;
revoke all on function public.sync_attempts(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.award_xp(uuid, integer, text, text) to service_role;
grant execute on function public.award_gems(uuid, integer, text, text) to service_role;
grant execute on function public.spend_gems(uuid, integer, text, text) to service_role;
grant execute on function public.apply_activity_date(uuid, date) to service_role;
grant execute on function public.sync_attempts(uuid, jsonb) to service_role;
