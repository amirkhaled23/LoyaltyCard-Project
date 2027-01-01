-- Analytics v1 SQL aggregation RPC.
-- Computes all Core Health, Traffic (daily, weekday, 4-band hourly),
-- Rewards & Outstanding Points, Staff PIN breakdown, and deduplicated Fraud Flags
-- directly in Postgres without loading raw events into Node.
-- Safe to run multiple times.

CREATE INDEX IF NOT EXISTS idx_stamp_events_shop_kind_created
  ON public.stamp_events (shop_id, kind, created_at DESC);

CREATE OR REPLACE FUNCTION public.get_shop_analytics_v1(
  p_shop_id uuid,
  p_from date,
  p_to date,
  p_card_filter text DEFAULT 'all'
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
AS $$
DECLARE
  v_span_days integer;
  v_prev_from date;
  v_prev_to date;
  v_shop_mode text;
  v_reward_target integer;
  v_points_target integer;
  v_total_members integer := 0;
  v_prev_total_members integer := 0;
  v_active_members integer := 0;
  v_prev_active_members integer := 0;
  v_new_joined integer := 0;
  v_prev_new_joined integer := 0;
  v_new_stamped integer := 0;
  v_prev_new_stamped integer := 0;
  v_dormant integer := 0;
  v_prev_dormant integer := 0;
  v_visit_days integer := 0;
  v_prev_visit_days integer := 0;
  v_repeat_members integer := 0;
  v_prev_repeat_members integer := 0;
  v_returning_visit_days integer := 0;
  v_prev_returning_visit_days integer := 0;
  v_points_issued bigint := 0;
  v_prev_points_issued bigint := 0;
  v_rewards_redeemed integer := 0;
  v_prev_rewards_redeemed integer := 0;
  v_points_redeemed bigint := 0;
  v_outstanding_points bigint := 0;
  v_last_visit_date date;
  v_daily jsonb := '[]'::jsonb;
  v_weekdays jsonb := '[]'::jsonb;
  v_hours jsonb := '[]'::jsonb;
  v_staff jsonb := '[]'::jsonb;
  v_fraud jsonb := '[]'::jsonb;
  v_recent jsonb := '[]'::jsonb;
BEGIN
  v_span_days := GREATEST(1, (p_to - p_from) + 1);
  v_prev_to := p_from - 1;
  v_prev_from := v_prev_to - (v_span_days - 1);

  SELECT
    COALESCE(loyalty_mode, 'stamps'),
    GREATEST(2, COALESCE(reward_target, 8)),
    GREATEST(1, COALESCE(points_target, 500))
  INTO v_shop_mode, v_reward_target, v_points_target
  FROM public.shops
  WHERE id = p_shop_id;

  -- Filtered members for this shop
  WITH filtered_members AS (
    SELECT
      m.id,
      m.name,
      m.phone,
      m.stamps,
      m.points,
      m.created_at,
      m.last_visit_at,
      CASE
        WHEN m.program IN ('stamps', 'points') THEN m.program
        WHEN LOWER(v_shop_mode) = 'points' THEN 'points'
        ELSE 'stamps'
      END AS resolved_program
    FROM public.members m
    WHERE m.shop_id = p_shop_id
      AND (
        p_card_filter = 'all'
        OR (p_card_filter = 'points' AND (m.program = 'points' OR (m.program IS NULL AND LOWER(v_shop_mode) = 'points')))
        OR (p_card_filter = 'stamps' AND (m.program = 'stamps' OR (m.program IS NULL AND LOWER(v_shop_mode) <> 'points')))
      )
  ),
  -- All-time positive earn events for filtered members
  all_earns AS (
    SELECT
      e.member_id,
      e.created_at,
      (e.created_at AT TIME ZONE 'Africa/Cairo')::date AS cairo_day,
      EXTRACT(HOUR FROM (e.created_at AT TIME ZONE 'Africa/Cairo'))::integer AS cairo_hour,
      GREATEST(1, COALESCE(e.delta, 1)) AS amt
    FROM public.stamp_events e
    JOIN filtered_members fm ON fm.id = e.member_id
    WHERE e.shop_id = p_shop_id
      AND e.kind = 'stamp'
      AND COALESCE(e.delta, 1) > 0
      AND COALESCE(e.staff_label, '') <> 'system'
  ),
  member_first_last AS (
    SELECT
      member_id,
      MIN(cairo_day) AS first_day,
      MAX(cairo_day) AS last_day
    FROM all_earns
    GROUP BY member_id
  ),
  visit_days_in_range AS (
    SELECT DISTINCT member_id, cairo_day
    FROM all_earns
    WHERE cairo_day BETWEEN p_from AND p_to
  ),
  visit_days_prev AS (
    SELECT DISTINCT member_id, cairo_day
    FROM all_earns
    WHERE cairo_day BETWEEN v_prev_from AND v_prev_to
  )
  SELECT
    (SELECT COUNT(*) FROM filtered_members WHERE (created_at AT TIME ZONE 'Africa/Cairo')::date <= p_to),
    (SELECT COUNT(*) FROM filtered_members WHERE (created_at AT TIME ZONE 'Africa/Cairo')::date <= v_prev_to),
    (SELECT COUNT(DISTINCT member_id) FROM visit_days_in_range),
    (SELECT COUNT(DISTINCT member_id) FROM visit_days_prev),
    (SELECT COUNT(*) FROM filtered_members WHERE (created_at AT TIME ZONE 'Africa/Cairo')::date BETWEEN p_from AND p_to),
    (SELECT COUNT(*) FROM filtered_members WHERE (created_at AT TIME ZONE 'Africa/Cairo')::date BETWEEN v_prev_from AND v_prev_to),
    (SELECT COUNT(*) FROM member_first_last WHERE first_day BETWEEN p_from AND p_to),
    (SELECT COUNT(*) FROM member_first_last WHERE first_day BETWEEN v_prev_from AND v_prev_to),
    (SELECT COUNT(*) FROM member_first_last WHERE last_day <= (p_to - 21)),
    (SELECT COUNT(*) FROM member_first_last WHERE first_day <= v_prev_to AND last_day <= (v_prev_to - 21)),
    (SELECT COUNT(*) FROM visit_days_in_range),
    (SELECT COUNT(*) FROM visit_days_prev),
    (SELECT COUNT(*) FROM (SELECT member_id FROM visit_days_in_range GROUP BY member_id HAVING COUNT(*) >= 2) t),
    (SELECT COUNT(*) FROM (SELECT member_id FROM visit_days_prev GROUP BY member_id HAVING COUNT(*) >= 2) t),
    (SELECT COUNT(*) FROM visit_days_in_range v JOIN member_first_last f ON f.member_id = v.member_id WHERE f.first_day < p_from),
    (SELECT COUNT(*) FROM visit_days_prev v JOIN member_first_last f ON f.member_id = v.member_id WHERE f.first_day < v_prev_from),
    (SELECT MAX(last_day) FROM member_first_last),
    (SELECT COALESCE(SUM(COALESCE(points, 0)), 0) FROM filtered_members WHERE resolved_program = 'points')
  INTO
    v_total_members,
    v_prev_total_members,
    v_active_members,
    v_prev_active_members,
    v_new_joined,
    v_prev_new_joined,
    v_new_stamped,
    v_prev_new_stamped,
    v_dormant,
    v_prev_dormant,
    v_visit_days,
    v_prev_visit_days,
    v_repeat_members,
    v_prev_repeat_members,
    v_returning_visit_days,
    v_prev_returning_visit_days,
    v_last_visit_date,
    v_outstanding_points;

  -- Points / stamps issued and rewards redeemed
  WITH filtered_members AS (
    SELECT m.id
    FROM public.members m
    WHERE m.shop_id = p_shop_id
      AND (
        p_card_filter = 'all'
        OR (p_card_filter = 'points' AND (m.program = 'points' OR (m.program IS NULL AND LOWER(v_shop_mode) = 'points')))
        OR (p_card_filter = 'stamps' AND (m.program = 'stamps' OR (m.program IS NULL AND LOWER(v_shop_mode) <> 'points')))
      )
  ),
  range_events AS (
    SELECT
      e.kind,
      COALESCE(e.delta, 0) AS delta,
      (e.created_at AT TIME ZONE 'Africa/Cairo')::date AS cairo_day
    FROM public.stamp_events e
    JOIN filtered_members fm ON fm.id = e.member_id
    WHERE e.shop_id = p_shop_id
      AND COALESCE(e.staff_label, '') <> 'system'
      AND (e.created_at AT TIME ZONE 'Africa/Cairo')::date BETWEEN v_prev_from AND p_to
  )
  SELECT
    COALESCE(SUM(CASE WHEN kind = 'stamp' AND delta > 0 AND cairo_day BETWEEN p_from AND p_to THEN delta ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN kind = 'stamp' AND delta > 0 AND cairo_day BETWEEN v_prev_from AND v_prev_to THEN delta ELSE 0 END), 0),
    COALESCE(COUNT(*) FILTER (WHERE kind = 'redeem' AND cairo_day BETWEEN p_from AND p_to), 0),
    COALESCE(COUNT(*) FILTER (WHERE kind = 'redeem' AND cairo_day BETWEEN v_prev_from AND v_prev_to), 0),
    COALESCE(SUM(CASE WHEN kind = 'redeem' AND cairo_day BETWEEN p_from AND p_to THEN ABS(delta) ELSE 0 END), 0)
  INTO
    v_points_issued,
    v_prev_points_issued,
    v_rewards_redeemed,
    v_prev_rewards_redeemed,
    v_points_redeemed
  FROM range_events;

  -- Daily series (one bar per Cairo calendar day across [p_from, p_to], zeros included)
  WITH filtered_members AS (
    SELECT m.id
    FROM public.members m
    WHERE m.shop_id = p_shop_id
      AND (
        p_card_filter = 'all'
        OR (p_card_filter = 'points' AND (m.program = 'points' OR (m.program IS NULL AND LOWER(v_shop_mode) = 'points')))
        OR (p_card_filter = 'stamps' AND (m.program = 'stamps' OR (m.program IS NULL AND LOWER(v_shop_mode) <> 'points')))
      )
  ),
  days AS (
    SELECT generate_series(p_from, p_to, interval '1 day')::date AS d
  ),
  day_visits AS (
    SELECT
      (e.created_at AT TIME ZONE 'Africa/Cairo')::date AS d,
      COUNT(DISTINCT e.member_id)::integer AS visit_days
    FROM public.stamp_events e
    JOIN filtered_members fm ON fm.id = e.member_id
    WHERE e.shop_id = p_shop_id
      AND e.kind = 'stamp'
      AND COALESCE(e.delta, 1) > 0
      AND COALESCE(e.staff_label, '') <> 'system'
      AND (e.created_at AT TIME ZONE 'Africa/Cairo')::date BETWEEN p_from AND p_to
    GROUP BY 1
  )
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'key', to_char(days.d, 'YYYY-MM-DD'),
      'visitDays', COALESCE(day_visits.visit_days, 0)
    ) ORDER BY days.d
  ), '[]'::jsonb)
  INTO v_daily
  FROM days
  LEFT JOIN day_visits ON day_visits.d = days.d;

  -- Weekday distribution (0=Sun..6=Sat)
  WITH filtered_members AS (
    SELECT m.id
    FROM public.members m
    WHERE m.shop_id = p_shop_id
      AND (
        p_card_filter = 'all'
        OR (p_card_filter = 'points' AND (m.program = 'points' OR (m.program IS NULL AND LOWER(v_shop_mode) = 'points')))
        OR (p_card_filter = 'stamps' AND (m.program = 'stamps' OR (m.program IS NULL AND LOWER(v_shop_mode) <> 'points')))
      )
  ),
  distinct_days AS (
    SELECT DISTINCT
      e.member_id,
      (e.created_at AT TIME ZONE 'Africa/Cairo')::date AS d
    FROM public.stamp_events e
    JOIN filtered_members fm ON fm.id = e.member_id
    WHERE e.shop_id = p_shop_id
      AND e.kind = 'stamp'
      AND COALESCE(e.delta, 1) > 0
      AND COALESCE(e.staff_label, '') <> 'system'
      AND (e.created_at AT TIME ZONE 'Africa/Cairo')::date BETWEEN p_from AND p_to
  ),
  wd AS (
    SELECT EXTRACT(DOW FROM d)::integer AS day_num, COUNT(*)::integer AS visit_days
    FROM distinct_days
    GROUP BY 1
  )
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'day', g.day_num,
      'visitDays', COALESCE(wd.visit_days, 0)
    ) ORDER BY array_position(ARRAY[6,0,1,2,3,4,5], g.day_num)
  ), '[]'::jsonb)
  INTO v_weekdays
  FROM unnest(ARRAY[6,0,1,2,3,4,5]) AS g(day_num)
  LEFT JOIN wd ON wd.day_num = g.day_num;

  -- 4-band hourly distribution (Africa/Cairo): <12, 12-16, 16-20, >=20
  WITH filtered_members AS (
    SELECT m.id
    FROM public.members m
    WHERE m.shop_id = p_shop_id
      AND (
        p_card_filter = 'all'
        OR (p_card_filter = 'points' AND (m.program = 'points' OR (m.program IS NULL AND LOWER(v_shop_mode) = 'points')))
        OR (p_card_filter = 'stamps' AND (m.program = 'stamps' OR (m.program IS NULL AND LOWER(v_shop_mode) <> 'points')))
      )
  ),
  hourly AS (
    SELECT
      CASE
        WHEN EXTRACT(HOUR FROM (e.created_at AT TIME ZONE 'Africa/Cairo')) < 12 THEN 'before12'
        WHEN EXTRACT(HOUR FROM (e.created_at AT TIME ZONE 'Africa/Cairo')) < 16 THEN '12to4'
        WHEN EXTRACT(HOUR FROM (e.created_at AT TIME ZONE 'Africa/Cairo')) < 20 THEN '4to8'
        ELSE 'after8'
      END AS band,
      COUNT(*)::integer AS stamps
    FROM public.stamp_events e
    JOIN filtered_members fm ON fm.id = e.member_id
    WHERE e.shop_id = p_shop_id
      AND e.kind = 'stamp'
      AND COALESCE(e.delta, 1) > 0
      AND COALESCE(e.staff_label, '') <> 'system'
      AND (e.created_at AT TIME ZONE 'Africa/Cairo')::date BETWEEN p_from AND p_to
    GROUP BY 1
  )
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'band', b.band,
      'count', COALESCE(hourly.stamps, 0)
    ) ORDER BY b.ord
  ), '[]'::jsonb)
  INTO v_hours
  FROM (
    VALUES ('before12', 1), ('12to4', 2), ('4to8', 3), ('after8', 4)
  ) AS b(band, ord)
  LEFT JOIN hourly ON hourly.band = b.band;

  -- Staff PIN breakdown (one row per staff_label)
  WITH staff_rows AS (
    SELECT
      COALESCE(NULLIF(TRIM(split_part(COALESCE(e.staff_label, 'staff'), ' @ ', 1)), ''), 'staff') AS label,
      COUNT(*) FILTER (WHERE e.kind = 'stamp' AND COALESCE(e.delta, 1) > 0)::integer AS earns,
      COUNT(*) FILTER (WHERE e.kind = 'redeem')::integer AS redeems
    FROM public.stamp_events e
    WHERE e.shop_id = p_shop_id
      AND COALESCE(e.staff_label, '') <> 'system'
      AND (e.kind = 'redeem' OR (e.kind = 'stamp' AND COALESCE(e.delta, 1) > 0))
      AND (e.created_at AT TIME ZONE 'Africa/Cairo')::date BETWEEN p_from AND p_to
    GROUP BY 1
  )
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'label', label,
      'earns', earns,
      'redeems', redeems,
      'total', earns + redeems
    ) ORDER BY (earns + redeems) DESC, label ASC
  ), '[]'::jsonb)
  INTO v_staff
  FROM staff_rows;

  -- Recent activity (latest 40 non-system stamp/redeem events in range)
  WITH filtered_members AS (
    SELECT m.id, m.name,
      CASE
        WHEN m.program IN ('stamps', 'points') THEN m.program
        WHEN LOWER(v_shop_mode) = 'points' THEN 'points'
        ELSE 'stamps'
      END AS resolved_program
    FROM public.members m
    WHERE m.shop_id = p_shop_id
      AND (
        p_card_filter = 'all'
        OR (p_card_filter = 'points' AND (m.program = 'points' OR (m.program IS NULL AND LOWER(v_shop_mode) = 'points')))
        OR (p_card_filter = 'stamps' AND (m.program = 'stamps' OR (m.program IS NULL AND LOWER(v_shop_mode) <> 'points')))
      )
  )
  SELECT COALESCE(jsonb_agg(row_obj), '[]'::jsonb)
  INTO v_recent
  FROM (
    SELECT jsonb_build_object(
      'key', e.member_id::text || '-' || e.created_at::text,
      'memberId', e.member_id,
      'name', COALESCE(fm.name, '—'),
      'kind', e.kind,
      'program', fm.resolved_program,
      'delta', COALESCE(e.delta, 0),
      'staffLabel', COALESCE(e.staff_label, 'staff'),
      'when', e.created_at
    ) AS row_obj
    FROM public.stamp_events e
    JOIN filtered_members fm ON fm.id = e.member_id
    WHERE e.shop_id = p_shop_id
      AND COALESCE(e.staff_label, '') <> 'system'
      AND (e.kind = 'redeem' OR (e.kind = 'stamp' AND COALESCE(e.delta, 1) > 0))
      AND (e.created_at AT TIME ZONE 'Africa/Cairo')::date BETWEEN p_from AND p_to
    ORDER BY e.created_at DESC
    LIMIT 40
  ) sub;

  RETURN jsonb_build_object(
    'from', to_char(p_from, 'YYYY-MM-DD'),
    'to', to_char(p_to, 'YYYY-MM-DD'),
    'prevFrom', to_char(v_prev_from, 'YYYY-MM-DD'),
    'prevTo', to_char(v_prev_to, 'YYYY-MM-DD'),
    'days', v_span_days,
    'totalMembers', v_total_members,
    'prevTotalMembers', v_prev_total_members,
    'activeMembers', v_active_members,
    'prevActiveMembers', v_prev_active_members,
    'newJoined', v_new_joined,
    'prevNewJoined', v_prev_new_joined,
    'newStamped', v_new_stamped,
    'prevNewStamped', v_prev_new_stamped,
    'dormant', v_dormant,
    'prevDormant', v_prev_dormant,
    'visitDays', v_visit_days,
    'prevVisitDays', v_prev_visit_days,
    'repeatMembers', v_repeat_members,
    'prevRepeatMembers', v_prev_repeat_members,
    'returningVisitDays', v_returning_visit_days,
    'prevReturningVisitDays', v_prev_returning_visit_days,
    'pointsIssued', v_points_issued,
    'prevPointsIssued', v_prev_points_issued,
    'rewardsRedeemed', v_rewards_redeemed,
    'prevRewardsRedeemed', v_prev_rewards_redeemed,
    'pointsRedeemed', v_points_redeemed,
    'outstandingPoints', v_outstanding_points,
    'lastVisitDate', CASE WHEN v_last_visit_date IS NOT NULL THEN to_char(v_last_visit_date, 'YYYY-MM-DD') ELSE NULL END,
    'daily', v_daily,
    'weekdays', v_weekdays,
    'hours', v_hours,
    'staff', v_staff,
    'recent', v_recent
  );
END;
$$;
