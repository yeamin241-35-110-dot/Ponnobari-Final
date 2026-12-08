-- ============================================================
-- পণ্যবাড়ি · বাগ ফিক্স + টিফিন সাবস্ক্রিপশন
-- Supabase Dashboard → SQL Editor-এ পুরোটা একবারে চালান।
-- আবার চালালেও সমস্যা নেই (idempotent)।
-- ============================================================

-- ---------- ১. সিকিউরিটি: বিক্রেতা নিজে রেটিং/হাইজিন বদলাতে পারবে না ----------
-- আগে শুধু verification_status সুরক্ষিত ছিল; বিক্রেতা নিজের hygiene_score = 5
-- বা avg_rating বসিয়ে দিতে পারত।
create or replace function public.protect_seller_fields()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  -- pg_trigger_depth() > 1 মানে অন্য ট্রিগার (যেমন রিভিউ থেকে রেটিং আপডেট) থেকে এসেছে
  if auth.uid() is not null and not public.is_admin() and pg_trigger_depth() < 2 then
    new.verification_status := old.verification_status;
    new.hygiene_score       := old.hygiene_score;
    new.avg_rating          := old.avg_rating;
    new.review_count        := old.review_count;
  end if;
  return new;
end $$;
revoke execute on function public.protect_seller_fields() from public, anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path to ''
as $$ select coalesce((select is_admin from public.profiles where id = auth.uid()), false) $$;

-- ---------- ২. স্বাদ কার্ড অ্যাকাউন্টে সেভ ----------
alter table public.profiles add column if not exists taste jsonb not null default '{}'::jsonb;

-- ---------- ৩. আজকের হাঁড়ি থেকে সরাসরি অর্ডার ----------
create or replace function public.order_pot(
  p_seller_id uuid, p_qty int, p_payment_method text, p_address text,
  p_buyer_phone text default null, p_notes text default null)
returns uuid
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := auth.uid();
  v_pot public.daily_pots%rowtype;
  v_seller public.sellers%rowtype;
  v_profile public.profiles%rowtype;
  v_order_id uuid;
  v_sub numeric;
begin
  if v_uid is null then raise exception 'অর্ডার করতে লগইন করুন'; end if;
  if p_payment_method not in ('bkash','nagad','card','cod') then raise exception 'পেমেন্ট পদ্ধতি সঠিক নয়'; end if;
  if coalesce(trim(p_address), '') = '' then raise exception 'ডেলিভারি ঠিকানা দিন'; end if;
  if p_qty is null or p_qty < 1 or p_qty > 20 then raise exception 'প্লেট ১ থেকে ২০ এর মধ্যে দিন'; end if;

  select * into v_pot from public.daily_pots where seller_id = p_seller_id for update;
  if not found then raise exception 'এই হাঁড়ি আর নেই'; end if;
  if v_pot.order_before <= now() then raise exception 'এই হাঁড়ির অর্ডারের সময় শেষ'; end if;
  if v_pot.portions_left < p_qty then raise exception 'মাত্র % প্লেট বাকি আছে', v_pot.portions_left; end if;

  select * into v_seller from public.sellers
   where id = p_seller_id and is_active and verification_status <> 'rejected';
  if not found then raise exception 'এই বিক্রেতা এখন অর্ডার নিচ্ছেন না'; end if;
  if v_seller.id = v_uid then raise exception 'নিজের হাঁড়ি থেকে অর্ডার করা যাবে না'; end if;

  select * into v_profile from public.profiles where id = v_uid;
  v_sub := v_pot.price * p_qty;

  insert into public.orders (buyer_id, seller_id, status, payment_method, payment_status,
    subtotal, delivery_fee, total, delivery_address, delivery_area, delivery_slot, notes, buyer_name, buyer_phone)
  values (v_uid, p_seller_id, 'pending', p_payment_method,
    case when p_payment_method = 'cod' then 'cod_pending' else 'held' end,
    v_sub, v_seller.delivery_fee, v_sub + v_seller.delivery_fee,
    trim(p_address), v_profile.area, v_pot.order_before + interval '1 hour',
    concat_ws(' | ', 'আজকের হাঁড়ি', nullif(trim(p_notes), '')),
    coalesce(v_profile.full_name, ''), coalesce(nullif(trim(p_buyer_phone), ''), v_profile.phone, ''))
  returning id into v_order_id;

  insert into public.order_items (order_id, product_id, title, unit_price, quantity)
  values (v_order_id, null, v_pot.title, v_pot.price, p_qty);

  update public.daily_pots set portions_left = portions_left - p_qty where seller_id = p_seller_id;
  return v_order_id;
end $$;
revoke execute on function public.order_pot(uuid,int,text,text,text,text) from public, anon;
grant execute on function public.order_pot(uuid,int,text,text,text,text) to authenticated;

-- বিক্রেতা নিজের হাঁড়ি মুছতে পারবে
drop policy if exists "own pot delete" on public.daily_pots;
create policy "own pot delete" on public.daily_pots for delete to authenticated using (auth.uid() = seller_id);

-- ---------- ৪. টিফিন সাবস্ক্রিপশন ----------
create table if not exists public.tiffin_plans (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.sellers(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 100),
  menu text,                                   -- সপ্তাহের মেনু / কী থাকবে
  meal text not null default 'lunch' check (meal in ('breakfast','lunch','dinner')),
  delivery_time time not null default '13:00',
  days int[] not null default '{0,1,2,3,4}',   -- 0=শনি ... 6=শুক্র
  price_per_meal numeric not null check (price_per_meal >= 0),
  min_weeks int not null default 1 check (min_weeks between 1 and 12),
  max_subscribers int not null default 20 check (max_subscribers between 1 and 500),
  diet_tags text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.tiffin_plans enable row level security;

create table if not exists public.tiffin_subscriptions (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.tiffin_plans(id),
  buyer_id uuid not null references public.profiles(id),
  seller_id uuid not null references public.sellers(id),
  start_date date not null,
  end_date date not null,
  days int[] not null,
  skip_dates date[] not null default '{}',
  meals_count int not null,
  price_per_meal numeric not null,
  total numeric not null,
  payment_method text not null check (payment_method in ('bkash','nagad','card','cod')),
  payment_status text not null check (payment_status in ('held','released','refunded','cod_pending','cod_collected')),
  status text not null default 'active' check (status in ('active','paused','cancelled','completed')),
  delivery_address text not null,
  buyer_name text not null default '',
  buyer_phone text not null default '',
  notes text,
  created_at timestamptz not null default now()
);
alter table public.tiffin_subscriptions enable row level security;
create index if not exists tiffin_subs_seller_idx on public.tiffin_subscriptions(seller_id, status);
create index if not exists tiffin_subs_buyer_idx on public.tiffin_subscriptions(buyer_id);
create index if not exists tiffin_plans_seller_idx on public.tiffin_plans(seller_id);

drop policy if exists tiffin_plans_select on public.tiffin_plans;
create policy tiffin_plans_select on public.tiffin_plans for select to anon, authenticated
  using (is_active or seller_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists tiffin_plans_insert on public.tiffin_plans;
create policy tiffin_plans_insert on public.tiffin_plans for insert to authenticated
  with check (seller_id = (select auth.uid()));
drop policy if exists tiffin_plans_update on public.tiffin_plans;
create policy tiffin_plans_update on public.tiffin_plans for update to authenticated
  using (seller_id = (select auth.uid())) with check (seller_id = (select auth.uid()));
drop policy if exists tiffin_plans_delete on public.tiffin_plans;
create policy tiffin_plans_delete on public.tiffin_plans for delete to authenticated
  using (seller_id = (select auth.uid()) or (select public.is_admin()));

-- সাবস্ক্রিপশন শুধু দেখা যাবে; বানানো/বদলানো হবে নিচের ফাংশন দিয়ে
drop policy if exists tiffin_subs_select on public.tiffin_subscriptions;
create policy tiffin_subs_select on public.tiffin_subscriptions for select to authenticated
  using (buyer_id = (select auth.uid()) or seller_id = (select auth.uid()) or (select public.is_admin()));

-- বাংলাদেশি সপ্তাহ: শনি=0 ... শুক্র=6  (Postgres dow: রবি=0 ... শনি=6)
create or replace function public.bd_dow(d date) returns int
language sql immutable set search_path to '' as $$ select ((extract(dow from d)::int + 1) % 7) $$;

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
  if not found then raise exception 'এই টিফিন প্ল্যান এখন চালু নেই'; end if;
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

  perform public.notify_user(v_plan.seller_id, 'নতুন টিফিন সাবস্ক্রিপশন: ' || v_plan.title,
    coalesce(v_profile.full_name, 'একজন ক্রেতা') || ' · ' || v_meals || ' বেলা · ' || p_start, '/seller');
  return v_id;
end $$;

-- একটা দিনের টিফিন বাদ দেওয়া / আবার চালু (আগের দিন পর্যন্ত)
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
    raise exception 'এই দিনে টিফিন নেই';
  end if;
  update public.tiffin_subscriptions set skip_dates =
    case when p_date = any(skip_dates) then array_remove(skip_dates, p_date) else skip_dates || p_date end
  where id = p_sub_id;
  perform public.notify_user(v_sub.seller_id,
    case when p_date = any(v_sub.skip_dates) then 'টিফিন আবার চালু: ' else 'টিফিন বাদ: ' end || p_date,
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
    'টিফিন সাবস্ক্রিপশন: ' || case p_status when 'paused' then 'বিরতি' when 'active' then 'আবার চালু'
      when 'cancelled' then 'বাতিল' || coalesce(' (' || v_left || ' বেলা বাকি ছিল)', '') else 'সম্পন্ন' end,
    null, '/tiffin');
end $$;

revoke execute on function public.subscribe_tiffin(uuid,date,int,int[],text,text,text,text) from public, anon;
revoke execute on function public.toggle_tiffin_skip(uuid,date) from public, anon;
revoke execute on function public.set_tiffin_status(uuid,text) from public, anon;
grant execute on function public.subscribe_tiffin(uuid,date,int,int[],text,text,text,text) to authenticated;
grant execute on function public.toggle_tiffin_skip(uuid,date) to authenticated;
grant execute on function public.set_tiffin_status(uuid,text) to authenticated;
