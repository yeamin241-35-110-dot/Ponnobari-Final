-- পণ্যবাড়ি · নোটিফিকেশনে "টিফিন"-এর বদলে "মিল সার্ভিস"
-- ঐচ্ছিক। Supabase SQL Editor-এ চালান। শুধু ৩টা ফাংশনের মেসেজের লেখা বদলায়, কোনো ডেটা বা টেবিল বদলায় না।

create or replace function public.subscribe_tiffin(
  p_plan_id uuid, p_start date, p_weeks int, p_days int[], p_payment_method text,
  p_address text, p_buyer_phone text default null, p_notes text default null)
returns uuid
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := auth.uid();
  v_plan public.tiffin_plans%rowtype;
  v_profile public.profiles%rowtype;
  v_days int[];
  v_end date;
  v_meals int;
  v_active int;
  v_id uuid;
  v_today date := (now() at time zone 'Asia/Dhaka')::date;
begin
  if v_uid is null then raise exception 'সাবস্ক্রাইব করতে লগইন করুন'; end if;
  if p_payment_method not in ('bkash','nagad','card','cod') then raise exception 'পেমেন্ট পদ্ধতি সঠিক নয়'; end if;
  if coalesce(trim(p_address), '') = '' then raise exception 'ডেলিভারি ঠিকানা দিন'; end if;

  select * into v_plan from public.tiffin_plans where id = p_plan_id and is_active;
  if not found then raise exception 'এই মিল সার্ভিস প্ল্যান এখন চালু নেই'; end if;
  if v_plan.seller_id = v_uid then raise exception 'নিজের প্ল্যানে সাবস্ক্রাইব করা যাবে না'; end if;
  if not exists (select 1 from public.sellers s where s.id = v_plan.seller_id and s.is_active and s.verification_status <> 'rejected') then
    raise exception 'এই কিচেন এখন অর্ডার নিচ্ছে না';
  end if;
  if p_weeks is null or p_weeks < v_plan.min_weeks or p_weeks > 12 then
    raise exception 'কমপক্ষে % সপ্তাহ, সর্বোচ্চ ১২ সপ্তাহ নিতে হবে', v_plan.min_weeks;
  end if;
  if p_start is null or p_start <= v_today then raise exception 'কাল বা তার পরের তারিখ থেকে শুরু করুন'; end if;

  -- শুধু প্ল্যানের দিনগুলোর মধ্য থেকে বাছাই করা দিন রাখা হবে
  select array_agg(distinct d order by d) into v_days
    from unnest(coalesce(p_days, v_plan.days)) d where d = any(v_plan.days);
  if v_days is null then raise exception 'অন্তত একটা দিন বেছে নিন'; end if;

  select count(*) into v_active from public.tiffin_subscriptions
   where plan_id = p_plan_id and status in ('active','paused') and end_date >= v_today;
  if v_active >= v_plan.max_subscribers then raise exception 'এই প্ল্যানের সব সিট পূর্ণ'; end if;

  v_end := p_start + (p_weeks * 7 - 1);
  select count(*) into v_meals from generate_series(p_start, v_end, interval '1 day') g
   where public.bd_dow(g::date) = any(v_days);

  select * into v_profile from public.profiles where id = v_uid;

  insert into public.tiffin_subscriptions (plan_id, buyer_id, seller_id, start_date, end_date, days, meals_count,
    price_per_meal, total, payment_method, payment_status, delivery_address, buyer_name, buyer_phone, notes)
  values (p_plan_id, v_uid, v_plan.seller_id, p_start, v_end, v_days, v_meals,
    v_plan.price_per_meal, v_plan.price_per_meal * v_meals, p_payment_method,
    case when p_payment_method = 'cod' then 'cod_pending' else 'held' end,
    trim(p_address), coalesce(v_profile.full_name, ''),
    coalesce(nullif(trim(p_buyer_phone), ''), v_profile.phone, ''), nullif(trim(p_notes), ''))
  returning id into v_id;

  perform public.notify_user(v_plan.seller_id, 'নতুন মিল সার্ভিস সাবস্ক্রিপশন: ' || v_plan.title,
    coalesce(v_profile.full_name, 'একজন ক্রেতা') || ' · ' || v_meals || ' বেলা · ' || p_start, '/seller');
  return v_id;
end $$;

-- একটা দিনের মিল সার্ভিস বাদ দেওয়া / আবার চালু (আগের দিন পর্যন্ত)
create or replace function public.toggle_tiffin_skip(p_sub_id uuid, p_date date)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_sub public.tiffin_subscriptions%rowtype;
  v_today date := (now() at time zone 'Asia/Dhaka')::date;
begin
  select * into v_sub from public.tiffin_subscriptions where id = p_sub_id for update;
  if not found or v_sub.buyer_id <> auth.uid() then raise exception 'সাবস্ক্রিপশন পাওয়া যায়নি'; end if;
  if v_sub.status <> 'active' then raise exception 'সাবস্ক্রিপশন চালু নেই'; end if;
  if p_date <= v_today then raise exception 'আজকের বা আগের দিন বদলানো যাবে না'; end if;
  if p_date not between v_sub.start_date and v_sub.end_date or not (public.bd_dow(p_date) = any(v_sub.days)) then
    raise exception 'এই দিনে মিল সার্ভিস নেই';
  end if;
  update public.tiffin_subscriptions set skip_dates =
    case when p_date = any(skip_dates) then array_remove(skip_dates, p_date) else skip_dates || p_date end
  where id = p_sub_id;
  perform public.notify_user(v_sub.seller_id,
    case when p_date = any(v_sub.skip_dates) then 'মিল সার্ভিস আবার চালু: ' else 'মিল সার্ভিস বাদ: ' end || p_date,
    v_sub.buyer_name, '/seller');
end $$;

-- স্ট্যাটাস: ক্রেতা pause/resume/cancel, বিক্রেতা cancel, অ্যাডমিন সব
create or replace function public.set_tiffin_status(p_sub_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := auth.uid();
  v_sub public.tiffin_subscriptions%rowtype;
  v_ok boolean := false;
  v_left int;
  v_today date := (now() at time zone 'Asia/Dhaka')::date;
begin
  select * into v_sub from public.tiffin_subscriptions where id = p_sub_id for update;
  if not found then raise exception 'সাবস্ক্রিপশন পাওয়া যায়নি'; end if;
  if public.is_admin() then v_ok := true;
  elsif v_sub.buyer_id = v_uid then
    v_ok := (v_sub.status, p_status) in (('active','paused'),('paused','active'),('active','cancelled'),('paused','cancelled'));
  elsif v_sub.seller_id = v_uid then
    v_ok := (v_sub.status, p_status) in (('active','cancelled'),('paused','cancelled'),('active','completed'));
  end if;
  if not v_ok then raise exception 'এই পরিবর্তন করা যাবে না'; end if;

  -- বাতিল হলে বাকি বেলার টাকা ফেরত (অনলাইন পেমেন্টে)
  if p_status = 'cancelled' then
    select count(*) into v_left from generate_series(greatest(v_today + 1, v_sub.start_date), v_sub.end_date, interval '1 day') g
     where public.bd_dow(g::date) = any(v_sub.days) and not (g::date = any(v_sub.skip_dates));
  end if;

  update public.tiffin_subscriptions set status = p_status,
    payment_status = case
      when p_status = 'cancelled' and payment_status = 'held' then 'refunded'
      when p_status = 'completed' and payment_status = 'held' then 'released'
      when p_status = 'completed' and payment_status = 'cod_pending' then 'cod_collected'
      else payment_status end
  where id = p_sub_id;

  perform public.notify_user(case when v_uid = v_sub.buyer_id then v_sub.seller_id else v_sub.buyer_id end,
    'মিল সার্ভিস সাবস্ক্রিপশন: ' || case p_status when 'paused' then 'বিরতি' when 'active' then 'আবার চালু'
      when 'cancelled' then 'বাতিল' || coalesce(' (' || v_left || ' বেলা বাকি ছিল)', '') else 'সম্পন্ন' end,
    null, '/meal');
end $$;

