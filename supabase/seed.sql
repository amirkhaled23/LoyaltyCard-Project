-- Stamp: Seed Data
-- Creates 3 Egyptian cafés, 24 members, and stamp_events over the last 40 days.
-- Note: Requires at least one user in auth.users, or creates a demo owner in auth.users if none exists.

do $$
declare
  v_owner_id uuid;
  v_shop1 uuid := '11111111-1111-1111-1111-111111111101';
  v_shop2 uuid := '11111111-1111-1111-1111-111111111102';
  v_shop3 uuid := '11111111-1111-1111-1111-111111111103';
  -- bcrypt hash for PIN "1234"
  v_pin_hash text := '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
  v_names text[] := array[
    'أحمد محمود', 'سارة علي', 'كريم حسن', 'نور الدين',
    'ياسمين طارق', 'عمر خالد', 'مريم عادل', 'يوسف إبراهيم',
    'هدى مصطفى', 'مصطفى سعيد', 'فرحة نبيل', 'زياد أشرف',
    'ليلى جمال', 'حسام شريف', 'دينا وائل', 'طارق فؤاد',
    'رانيا سمير', 'أدهم تامر', 'سلمى هاني', 'باسم مجدي',
    'ندى عصام', 'رامي عادل', 'آية حسام', 'مازن وليد'
  ];
  v_phones text[] := array[
    '201012345601', '201012345602', '201012345603', '201012345604',
    '201012345605', '201012345606', '201012345607', '201012345608',
    '201112345609', '201112345610', '201112345611', '201112345612',
    '201212345613', '201212345614', '201212345615', '201212345616',
    '201512345617', '201512345618', '201512345619', '201512345620',
    '201098765421', '201098765422', '201098765423', '201098765424'
  ];
  v_member_id uuid;
  v_shop_id uuid;
  v_stamps int;
  v_days_ago int;
  i int;
  j int;
begin
  select id into v_owner_id from auth.users limit 1;
  if v_owner_id is null then
    v_owner_id := '00000000-0000-0000-0000-000000000001';
    insert into auth.users (id, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, aud, role)
    values (
      v_owner_id,
      'owner@stamp.eg',
      crypt('password123', gen_salt('bf')),
      now(), now(), now(),
      '{"provider":"email","providers":["email"]}', '{}',
      'authenticated', 'authenticated'
    )
    on conflict (id) do nothing;
  end if;

  insert into public.shops (id, owner_id, name, slug, brand_color, reward_target, reward_label, staff_pin_hash)
  values
    (v_shop1, v_owner_id, 'كافيه النخلة', 'nakhla-cafe', '#A8532A', 8, 'قهوة مجانية', v_pin_hash),
    (v_shop2, v_owner_id, 'قهوة وبس', 'ahwa-w-bas', '#2E5A44', 6, 'مشروب مجاني', v_pin_hash),
    (v_shop3, v_owner_id, 'روستري', 'roastery-eg', '#4A3525', 10, 'كيس بن ٢٥٠ جم', v_pin_hash)
  on conflict (slug) do nothing;

  for i in 1..24 loop
    if i <= 10 then
      v_shop_id := v_shop1;
    elsif i <= 17 then
      v_shop_id := v_shop2;
    else
      v_shop_id := v_shop3;
    end if;

    -- 5 lapsed members (>21 days), 2 one stamp away from reward, some visited today
    if i in (3, 7, 12, 16, 21) then
      v_days_ago := 24 + (i % 15);
      v_stamps := 2 + (i % 3);
    elsif i in (1, 11) then
      v_days_ago := 0;
      v_stamps := case when v_shop_id = v_shop1 then 7 when v_shop_id = v_shop2 then 5 else 9 end;
    elsif i in (2, 4, 13, 18) then
      v_days_ago := 0;
      v_stamps := 3 + (i % 4);
    else
      v_days_ago := 2 + (i % 16);
      v_stamps := 1 + (i % 5);
    end if;

    insert into public.members (shop_id, name, phone, stamps, lifetime_stamps, last_visit_at, created_at)
    values (
      v_shop_id,
      v_names[i],
      v_phones[i],
      v_stamps,
      v_stamps,
      now() - (v_days_ago || ' days')::interval,
      now() - ((v_days_ago + 10) || ' days')::interval
    )
    on conflict (shop_id, phone) do nothing
    returning id into v_member_id;

    if v_member_id is not null then
      for j in 1..v_stamps loop
        insert into public.stamp_events (shop_id, member_id, kind, delta, idempotency_key, staff_label, created_at)
        values (
          v_shop_id,
          v_member_id,
          'stamp',
          1,
          'seed-' || i || '-' || j,
          'staff',
          now() - ((v_days_ago + (v_stamps - j)) || ' days')::interval
        )
        on conflict (idempotency_key) do nothing;
      end loop;
    end if;
  end loop;
end $$;
