-- পণ্যবাড়ি migration-9: COD, কুপন, পণ্যের রিভিউ, ব্যবসার ধরন, ক্যাটাগরি ম্যানেজমেন্ট, ওয়েবসাইট সেটিংস,
-- কমিশন, টাকা উত্তোলন/কমিশন শোধ, দৈনিক/সাপ্তাহিক/মাসিক মিল প্যাকেজ।
-- Supabase SQL Editor-এ একবার পুরোটা চালান। আবার চালালেও সমস্যা নেই।

-- ===== ১. ওয়েবসাইট সেটিংস (এক সারি) =====
create table if not exists public.site_settings (
  id int primary key default 1 check (id = 1),
  site_name text not null default 'পণ্যবাড়ি',
  tagline text default 'ঘরে বানানো সবকিছু, ক্যাম্পাসের কাছেই',
  notice text,                                   -- হোমে উপরের ঘোষণা
  support_phone text check (support_phone is null or support_phone ~ '^01[3-9][0-9]{8}$'),
  support_email text,
  cod_enabled boolean not null default true,     -- ক্যাশ অন ডেলিভারি চালু
  commission_pct numeric(5,2) not null default 0 check (commission_pct between 0 and 50),
  payment_mode text not null default 'seller' check (payment_mode in ('seller','platform')), -- টাকা কার কাছে যায়
  platform_bkash text check (platform_bkash is null or platform_bkash ~ '^01[3-9][0-9]{8}$'),
  platform_nagad text check (platform_nagad is null or platform_nagad ~ '^01[3-9][0-9]{8}$'),
  min_withdraw numeric(10,2) not null default 100 check (min_withdraw >= 0),
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (1) on conflict do nothing;
alter table public.site_settings enable row level security;
drop policy if exists site_settings_select on public.site_settings;
create policy site_settings_select on public.site_settings for select using (true);
drop policy if exists site_settings_update on public.site_settings;
create policy site_settings_update on public.site_settings for update using ((select public.is_admin())) with check ((select public.is_admin()));

-- ===== ২. ক্যাটাগরি: কোন ব্যবসার (মিল সার্ভিস / ঘরোয়া দোকান), অ্যাডমিন বানাতে-বদলাতে পারেন =====
alter table public.categories add column if not exists biz text not null default 'shop';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'categories_biz_check') then
    alter table public.categories add constraint categories_biz_check check (biz in ('meal','shop'));
  end if;
end $$;
update public.categories set biz = 'meal'
 where biz = 'shop' and (slug || ' ' || coalesce(name_bn,'') || ' ' || coalesce(name_en,'')) ~* '(home|cook|meal|lunch|tiffin|rice|biryani|khichuri|ঘরোয়া|রান্না|ভাত|বিরিয়ানি|খিচুড়ি|মাছ|মাংস|মুরগি|টিফিন|লাঞ্চ)';
drop policy if exists categories_admin_insert on public.categories;
create policy categories_admin_insert on public.categories for insert with check ((select public.is_admin()));
drop policy if exists categories_admin_update on public.categories;
create policy categories_admin_update on public.categories for update using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists categories_admin_delete on public.categories;
create policy categories_admin_delete on public.categories for delete using ((select public.is_admin()));

-- ===== ৩. বিক্রেতা: ব্যবসার ধরন (একটা বা দুটোই), ক্যাশ অন ডেলিভারি নেবেন কি না =====
alter table public.sellers add column if not exists business_types text[] not null default '{meal,shop}';
alter table public.sellers add column if not exists accepts_cod boolean not null default false;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'sellers_business_types_check') then
    alter table public.sellers add constraint sellers_business_types_check
      check (cardinality(business_types) between 1 and 2 and business_types <@ array['meal','shop']);
  end if;
end $$;

-- মিল প্ল্যানে কোন প্যাকেজ দেওয়া হবে (দৈনিক/সাপ্তাহিক/মাসিক); অ্যাডমিন প্ল্যান চালু/বন্ধ করতে পারেন
alter table public.tiffin_plans add column if not exists packages text[] not null default '{week,month}';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'tiffin_plans_packages_check') then
    alter table public.tiffin_plans add constraint tiffin_plans_packages_check
      check (cardinality(packages) >= 1 and packages <@ array['day','week','month']);
  end if;
end $$;
drop policy if exists tiffin_plans_admin_update on public.tiffin_plans;
create policy tiffin_plans_admin_update on public.tiffin_plans for update using ((select public.is_admin())) with check ((select public.is_admin()));

-- ===== ৪. অর্ডার/সাবস্ক্রিপশনে কুপন, কমিশন, টাকা কার কাছে =====
alter table public.orders add column if not exists coupon_code text;
alter table public.orders add column if not exists discount numeric(10,2) not null default 0;
alter table public.orders add column if not exists commission numeric(10,2) not null default 0;
alter table public.orders add column if not exists platform_held boolean not null default false;
alter table public.tiffin_subscriptions add column if not exists package text;
alter table public.tiffin_subscriptions add column if not exists commission numeric(10,2) not null default 0;
alter table public.tiffin_subscriptions add column if not exists platform_held boolean not null default false;

-- ===== ৫. কুপন (বিক্রেতার নিজের দোকানের, বা অ্যাডমিনের সব দোকানের) =====
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null check (code ~ '^[A-Z0-9]{3,20}$'),
  seller_id uuid references public.sellers(id) on delete cascade,   -- null = সব দোকানে চলবে (অ্যাডমিন)
  kind text not null default 'percent' check (kind in ('percent','flat')),
  value numeric(10,2) not null check (value > 0),
  min_order numeric(10,2) not null default 0 check (min_order >= 0),
  max_discount numeric(10,2) check (max_discount is null or max_discount > 0),
  max_uses int check (max_uses is null or max_uses > 0),
  per_user int not null default 1 check (per_user between 1 and 100),
  used_count int not null default 0,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (kind <> 'percent' or value <= 90)
);
create unique index if not exists coupons_code_uq on public.coupons (code);
alter table public.coupons enable row level security;
drop policy if exists coupons_select on public.coupons;
create policy coupons_select on public.coupons for select using (seller_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists coupons_insert on public.coupons;
create policy coupons_insert on public.coupons for insert with check ((seller_id = (select auth.uid()) and used_count = 0) or (select public.is_admin()));
drop policy if exists coupons_update on public.coupons;
create policy coupons_update on public.coupons for update using (seller_id = (select auth.uid()) or (select public.is_admin()))
  with check (seller_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists coupons_delete on public.coupons;
create policy coupons_delete on public.coupons for delete using (seller_id = (select auth.uid()) or (select public.is_admin()));

-- কুপনের ছাড় হিসাব (কোড গোপন থাকে; ক্রেতা শুধু নিজের কোডের ফল দেখেন)
create or replace function public.coupon_discount(p_code text, p_seller uuid, p_subtotal numeric)
returns numeric language plpgsql stable security definer set search_path to '' as $$
declare c public.coupons%rowtype; v_used int; v_d numeric;
begin
  select * into c from public.coupons where code = upper(trim(coalesce(p_code,'')));
  if not found or not c.is_active then raise exception 'কুপন কোডটি সঠিক নয়'; end if;
  if c.seller_id is not null and c.seller_id <> p_seller then raise exception 'এই কুপন এই দোকানে চলবে না'; end if;
  if c.expires_at is not null and c.expires_at < now() then raise exception 'কুপনের মেয়াদ শেষ'; end if;
  if c.max_uses is not null and c.used_count >= c.max_uses then raise exception 'কুপনটি আর ব্যবহার করা যাবে না'; end if;
  if p_subtotal < c.min_order then raise exception 'এই কুপনের জন্য কমপক্ষে ৳% এর অর্ডার লাগবে', c.min_order; end if;
  select count(*) into v_used from public.orders where buyer_id = auth.uid() and coupon_code = c.code and status <> 'cancelled';
  if v_used >= c.per_user then raise exception 'আপনি এই কুপন আগেই ব্যবহার করেছেন'; end if;
  v_d := case when c.kind = 'percent' then round(p_subtotal * c.value / 100) else c.value end;
  if c.max_discount is not null then v_d := least(v_d, c.max_discount); end if;
  return least(v_d, p_subtotal);
end $$;
create or replace function public.check_coupon(p_code text, p_seller uuid, p_subtotal numeric)
returns numeric language sql stable security definer set search_path to '' as $$ select public.coupon_discount(p_code, p_seller, p_subtotal) $$;
revoke execute on function public.coupon_discount(text,uuid,numeric) from public, anon;
grant execute on function public.check_coupon(text,uuid,numeric) to authenticated;

-- ===== ৬. পেমেন্ট যাচাই: COD আর "টাকা কার কাছে" সেটিং অনুযায়ী =====
create or replace function public._check_payment(p_seller uuid, p_method text, p_payer text, p_trx text)
returns text language plpgsql stable security definer set search_path to '' as $$
declare v_s public.sellers%rowtype; st public.site_settings%rowtype; v_trx text := upper(regexp_replace(coalesce(p_trx,''), '\s', '', 'g'));
  v_bk text; v_ng text;
begin
  select * into st from public.site_settings where id = 1;
  select * into v_s from public.sellers where id = p_seller;
  if p_method = 'cod' then
    if not coalesce(st.cod_enabled, false) then raise exception 'ক্যাশ অন ডেলিভারি এখন বন্ধ আছে'; end if;
    if not coalesce(v_s.accepts_cod, false) then raise exception 'এই দোকান ক্যাশ অন ডেলিভারি নেয় না, bKash বা Nagad বেছে নিন'; end if;
    return null;
  end if;
  if p_method not in ('bkash','nagad') then raise exception 'পেমেন্ট bKash, Nagad বা ক্যাশ অন ডেলিভারি দিয়ে করা যাবে'; end if;
  if coalesce(st.payment_mode,'seller') = 'platform' then v_bk := st.platform_bkash; v_ng := st.platform_nagad;
  else v_bk := v_s.bkash_number; v_ng := v_s.nagad_number; end if;
  if p_method = 'bkash' and v_bk is null then raise exception 'এখনো bKash নম্বর দেওয়া হয়নি, Nagad বেছে নিন'; end if;
  if p_method = 'nagad' and v_ng is null then raise exception 'এখনো Nagad নম্বর দেওয়া হয়নি, bKash বেছে নিন'; end if;
  if coalesce(regexp_replace(p_payer, '[\s-]', '', 'g'), '') !~ '^(\+?88)?01[3-9][0-9]{8}$' then
    raise exception 'যে নম্বর থেকে টাকা পাঠিয়েছেন সেটা সঠিকভাবে দিন (01XXXXXXXXX)'; end if;
  if v_trx !~ '^[A-Z0-9]{8,12}$' then raise exception 'ট্রানজ্যাকশন আইডি সঠিক নয় (৮ থেকে ১২ অক্ষরের ইংরেজি অক্ষর ও সংখ্যা)'; end if;
  if exists (select 1 from public.orders where payment_method = p_method and upper(trx_id) = v_trx)
     or exists (select 1 from public.tiffin_subscriptions where payment_method = p_method and upper(trx_id) = v_trx) then
    raise exception 'এই ট্রানজ্যাকশন আইডি আগেই ব্যবহার করা হয়েছে'; end if;
  return v_trx;
end $$;
create or replace function public._platform_held(p_method text) returns boolean language sql stable security definer set search_path to '' as $$
  select p_method <> 'cod' and coalesce((select payment_mode from public.site_settings where id = 1),'seller') = 'platform' $$;
revoke execute on function public._check_payment(uuid,text,text,text) from public, anon, authenticated;
revoke execute on function public._platform_held(text) from public, anon, authenticated;

-- অর্ডার (কুপনসহ)। পুরোনো ১১ ঘরের ভার্সন সরিয়ে নতুনটা
drop function if exists public.place_order(uuid,jsonb,text,text,text,timestamptz,text,text,text,text,text);
create or replace function public.place_order(p_seller_id uuid, p_items jsonb, p_payment_method text, p_address text, p_area text,
  p_slot timestamptz, p_buyer_name text default null, p_buyer_phone text default null, p_notes text default null,
  p_payer_number text default null, p_trx_id text default null, p_coupon text default null)
returns uuid language plpgsql security definer set search_path to '' as $$
declare v_trx text; v_id uuid; v_t text; v_sub numeric; v_d numeric := 0; v_code text := nullif(upper(trim(coalesce(p_coupon,''))),'');
begin
  select p.title into v_t from public.products p
   where p.id in (select (e->>'product_id')::uuid from jsonb_array_elements(coalesce(p_items,'[]'::jsonb)) e)
     and p.sold_out_date = (now() at time zone 'Asia/Dhaka')::date limit 1;
  if v_t is not null and (p_slot at time zone 'Asia/Dhaka')::date = (now() at time zone 'Asia/Dhaka')::date then
    raise exception '"%" আজ শেষ হয়ে গেছে, কালকের স্লট বেছে নিন বা কার্ট থেকে সরান', v_t;
  end if;
  v_trx := public._check_payment(p_seller_id, p_payment_method, p_payer_number, p_trx_id);
  v_id := public._place_order_v1(p_seller_id, p_items, p_payment_method, p_address, p_area, p_slot, p_buyer_name, p_buyer_phone, p_notes);
  if v_code is not null then
    select subtotal into v_sub from public.orders where id = v_id;
    v_d := public.coupon_discount(v_code, p_seller_id, v_sub);
    update public.coupons set used_count = used_count + 1 where code = v_code;
  end if;
  update public.orders set payment_status = case when p_payment_method = 'cod' then 'cod_pending' else 'trx_pending' end,
    trx_id = v_trx, payer_number = nullif(regexp_replace(coalesce(p_payer_number,''), '[\s-]', '', 'g'),''),
    coupon_code = case when v_d > 0 then v_code end, discount = v_d, total = total - v_d,
    platform_held = public._platform_held(p_payment_method)
   where id = v_id;
  return v_id;
end $$;

create or replace function public.order_pot(p_seller_id uuid, p_qty integer, p_payment_method text, p_address text, p_buyer_phone text default null,
  p_notes text default null, p_payer_number text default null, p_trx_id text default null)
returns uuid language plpgsql security definer set search_path to '' as $$
declare v_trx text; v_id uuid;
begin
  v_trx := public._check_payment(p_seller_id, p_payment_method, p_payer_number, p_trx_id);
  v_id := public._order_pot_v1(p_seller_id, p_qty, p_payment_method, p_address, p_buyer_phone, p_notes);
  update public.orders set payment_status = case when p_payment_method = 'cod' then 'cod_pending' else 'trx_pending' end, trx_id = v_trx,
    payer_number = nullif(regexp_replace(coalesce(p_payer_number,''), '[\s-]', '', 'g'),''), platform_held = public._platform_held(p_payment_method) where id = v_id;
  return v_id;
end $$;

create or replace function public.accept_offer(p_offer_id uuid, p_payment_method text, p_address text, p_buyer_phone text default null,
  p_payer_number text default null, p_trx_id text default null)
returns uuid language plpgsql security definer set search_path to '' as $$
declare v_trx text; v_id uuid; v_seller uuid;
begin
  select seller_id into v_seller from public.request_offers where id = p_offer_id;
  if v_seller is null then raise exception 'অফার পাওয়া যায়নি'; end if;
  v_trx := public._check_payment(v_seller, p_payment_method, p_payer_number, p_trx_id);
  v_id := public._accept_offer_v1(p_offer_id, p_payment_method, p_address, p_buyer_phone);
  update public.orders set status = 'pending', payment_status = case when p_payment_method = 'cod' then 'cod_pending' else 'trx_pending' end, trx_id = v_trx,
    payer_number = nullif(regexp_replace(coalesce(p_payer_number,''), '[\s-]', '', 'g'),''), platform_held = public._platform_held(p_payment_method) where id = v_id;
  return v_id;
end $$;

-- মিল সার্ভিস: দৈনিক (এক দিন) / সাপ্তাহিক / মাসিক প্যাকেজ
drop function if exists public.subscribe_tiffin(uuid,date,integer,integer[],text,text,text,text,text,text);
create or replace function public.subscribe_tiffin(p_plan_id uuid, p_start date, p_weeks integer, p_days integer[], p_payment_method text,
  p_address text, p_buyer_phone text default null, p_notes text default null, p_payer_number text default null, p_trx_id text default null,
  p_package text default null)
returns uuid language plpgsql security definer set search_path to '' as $$
declare v_trx text; v_id uuid; v_plan public.tiffin_plans%rowtype; v_uid uuid := auth.uid(); v_today date := (now() at time zone 'Asia/Dhaka')::date;
  v_profile public.profiles%rowtype; v_active int; v_weeks int;
begin
  select * into v_plan from public.tiffin_plans where id = p_plan_id and is_active;
  if not found then raise exception 'এই মিল সার্ভিস প্ল্যান এখন চালু নেই'; end if;
  if p_package is not null and not (p_package = any(v_plan.packages)) then raise exception 'এই প্ল্যানে এই প্যাকেজ নেই'; end if;
  v_trx := public._check_payment(v_plan.seller_id, p_payment_method, p_payer_number, p_trx_id);
  if p_package = 'day' then
    -- দৈনিক: শুধু একদিনের এক বেলা
    if v_uid is null then raise exception 'সাবস্ক্রাইব করতে লগইন করুন'; end if;
    if coalesce(trim(p_address),'') = '' then raise exception 'ডেলিভারি ঠিকানা দিন'; end if;
    if v_plan.seller_id = v_uid then raise exception 'নিজের প্ল্যানে সাবস্ক্রাইব করা যাবে না'; end if;
    if not exists (select 1 from public.sellers s where s.id = v_plan.seller_id and s.is_active and s.verification_status <> 'rejected') then
      raise exception 'এই দোকান এখন অর্ডার নিচ্ছে না'; end if;
    if p_start is null or p_start <= v_today then raise exception 'কাল বা তার পরের তারিখ বেছে নিন'; end if;
    if not (public.bd_dow(p_start) = any(v_plan.days)) then raise exception 'এই দিনে এই প্ল্যানের খাবার দেওয়া হয় না, অন্য তারিখ বেছে নিন'; end if;
    select count(*) into v_active from public.tiffin_subscriptions where plan_id = p_plan_id and status in ('active','paused') and end_date >= v_today;
    if v_active >= v_plan.max_subscribers then raise exception 'এই প্ল্যানের সব সিট পূর্ণ'; end if;
    select * into v_profile from public.profiles where id = v_uid;
    insert into public.tiffin_subscriptions (plan_id, buyer_id, seller_id, start_date, end_date, days, meals_count, price_per_meal, total,
      payment_method, payment_status, delivery_address, buyer_name, buyer_phone, notes)
    values (p_plan_id, v_uid, v_plan.seller_id, p_start, p_start, array[public.bd_dow(p_start)], 1, v_plan.price_per_meal, v_plan.price_per_meal,
      p_payment_method, 'held', trim(p_address), coalesce(v_profile.full_name,''), coalesce(nullif(trim(p_buyer_phone),''), v_profile.phone, ''), nullif(trim(p_notes),''))
    returning id into v_id;
    perform public.notify_user(v_plan.seller_id, 'নতুন দৈনিক মিল: ' || v_plan.title, coalesce(v_profile.full_name,'একজন ক্রেতা') || ' · ১ বেলা · ' || p_start, '/seller');
  else
    v_weeks := case p_package when 'week' then 1 when 'month' then 4 else p_weeks end;
    v_id := public._subscribe_tiffin_pkg(p_plan_id, p_start, v_weeks, p_days, p_payment_method, p_address, p_buyer_phone, p_notes, p_package is not null);
  end if;
  update public.tiffin_subscriptions set package = p_package,
    payment_status = case when p_payment_method = 'cod' then 'cod_pending' else 'trx_pending' end, trx_id = v_trx,
    payer_number = nullif(regexp_replace(coalesce(p_payer_number,''), '[\s-]', '', 'g'),''), platform_held = public._platform_held(p_payment_method)
   where id = v_id;
  return v_id;
end $$;

-- সাপ্তাহিক/মাসিক: আগের নিয়ম, শুধু প্যাকেজ বেছে নিলে "কমপক্ষে কত সপ্তাহ" মানা হয় না
create or replace function public._subscribe_tiffin_pkg(p_plan_id uuid, p_start date, p_weeks integer, p_days integer[], p_payment_method text,
  p_address text, p_buyer_phone text, p_notes text, p_pkg boolean)
returns uuid language plpgsql security definer set search_path to '' as $$
declare v_uid uuid := auth.uid(); v_plan public.tiffin_plans%rowtype; v_profile public.profiles%rowtype; v_days int[]; v_end date; v_meals int; v_active int; v_id uuid;
  v_today date := (now() at time zone 'Asia/Dhaka')::date;
begin
  if v_uid is null then raise exception 'সাবস্ক্রাইব করতে লগইন করুন'; end if;
  if coalesce(trim(p_address), '') = '' then raise exception 'ডেলিভারি ঠিকানা দিন'; end if;
  select * into v_plan from public.tiffin_plans where id = p_plan_id and is_active;
  if not found then raise exception 'এই মিল সার্ভিস প্ল্যান এখন চালু নেই'; end if;
  if v_plan.seller_id = v_uid then raise exception 'নিজের প্ল্যানে সাবস্ক্রাইব করা যাবে না'; end if;
  if not exists (select 1 from public.sellers s where s.id = v_plan.seller_id and s.is_active and s.verification_status <> 'rejected') then
    raise exception 'এই দোকান এখন অর্ডার নিচ্ছে না'; end if;
  if p_weeks is null or p_weeks < (case when p_pkg then 1 else v_plan.min_weeks end) or p_weeks > 12 then
    raise exception 'কমপক্ষে % সপ্তাহ, সর্বোচ্চ ১২ সপ্তাহ নিতে হবে', v_plan.min_weeks; end if;
  if p_start is null or p_start <= v_today then raise exception 'কাল বা তার পরের তারিখ থেকে শুরু করুন'; end if;
  select array_agg(distinct d order by d) into v_days from unnest(coalesce(p_days, v_plan.days)) d where d = any(v_plan.days);
  if v_days is null then raise exception 'অন্তত একটা দিন বেছে নিন'; end if;
  select count(*) into v_active from public.tiffin_subscriptions where plan_id = p_plan_id and status in ('active','paused') and end_date >= v_today;
  if v_active >= v_plan.max_subscribers then raise exception 'এই প্ল্যানের সব সিট পূর্ণ'; end if;
  v_end := p_start + (p_weeks * 7 - 1);
  select count(*) into v_meals from generate_series(p_start, v_end, interval '1 day') g where public.bd_dow(g::date) = any(v_days);
  select * into v_profile from public.profiles where id = v_uid;
  insert into public.tiffin_subscriptions (plan_id, buyer_id, seller_id, start_date, end_date, days, meals_count, price_per_meal, total,
    payment_method, payment_status, delivery_address, buyer_name, buyer_phone, notes)
  values (p_plan_id, v_uid, v_plan.seller_id, p_start, v_end, v_days, v_meals, v_plan.price_per_meal, v_plan.price_per_meal * v_meals,
    p_payment_method, 'held', trim(p_address), coalesce(v_profile.full_name, ''), coalesce(nullif(trim(p_buyer_phone), ''), v_profile.phone, ''), nullif(trim(p_notes), ''))
  returning id into v_id;
  perform public.notify_user(v_plan.seller_id, 'নতুন মিল সার্ভিস সাবস্ক্রিপশন: ' || v_plan.title,
    coalesce(v_profile.full_name, 'একজন ক্রেতা') || ' · ' || v_meals || ' বেলা · ' || p_start, '/seller');
  return v_id;
end $$;
revoke execute on function public._subscribe_tiffin_pkg(uuid,date,integer,integer[],text,text,text,text,boolean) from public, anon, authenticated;

-- টাকা সাইটের অ্যাকাউন্টে গেলে পেমেন্ট শুধু অ্যাডমিন যাচাই করবেন
create or replace function public._can_verify(p_seller uuid, p_held boolean) returns boolean language sql stable security definer set search_path to '' as $$
  select public.is_admin() or (p_seller = auth.uid() and not p_held) $$;
revoke execute on function public._can_verify(uuid,boolean) from public, anon, authenticated;

create or replace function public.verify_order_payment(p_order uuid, p_ok boolean, p_note text default null)
returns void language plpgsql security definer set search_path to '' as $$
declare o public.orders%rowtype; v_note text := nullif(left(trim(coalesce(p_note,'')),300),'');
begin
  select * into o from public.orders where id = p_order for update;
  if not found or not (o.seller_id = auth.uid() or public.is_admin()) then raise exception 'অর্ডার পাওয়া যায়নি'; end if;
  if not public._can_verify(o.seller_id, o.platform_held) then raise exception 'এই অর্ডারের টাকা পণ্যবাড়ির অ্যাকাউন্টে এসেছে, অ্যাডমিন যাচাই করবেন'; end if;
  if o.payment_status <> 'trx_pending' then raise exception 'এই অর্ডারের পেমেন্ট আগেই যাচাই হয়েছে'; end if;
  if o.status <> 'pending' then raise exception 'অর্ডারটি আর অপেক্ষমাণ নেই'; end if;
  if p_ok then
    update public.orders set payment_status = 'paid', payment_note = v_note, status = 'accepted' where id = p_order;
  else
    update public.orders set payment_status = 'failed', payment_note = coalesce(v_note, 'ট্রানজ্যাকশন আইডি মেলেনি'), status = 'cancelled' where id = p_order;
    perform public.notify_user(o.buyer_id, 'অর্ডার #' || o.order_no || ': পেমেন্ট মেলেনি',
      'TrxID ' || o.trx_id || ' খুঁজে পাওয়া যায়নি, তাই অর্ডার বাতিল হয়েছে।' || coalesce(' কারণ: ' || v_note || '।', '') ||
      ' টাকা পাঠিয়ে থাকলে "আমার অর্ডার" থেকে অভিযোগ জানান।', '/orders');
  end if;
end $$;

create or replace function public.verify_sub_payment(p_sub uuid, p_ok boolean, p_note text default null)
returns void language plpgsql security definer set search_path to '' as $$
declare t public.tiffin_subscriptions%rowtype; v_note text := nullif(left(trim(coalesce(p_note,'')),300),'');
begin
  select * into t from public.tiffin_subscriptions where id = p_sub for update;
  if not found or not (t.seller_id = auth.uid() or public.is_admin()) then raise exception 'সাবস্ক্রিপশন পাওয়া যায়নি'; end if;
  if not public._can_verify(t.seller_id, t.platform_held) then raise exception 'এই টাকা পণ্যবাড়ির অ্যাকাউন্টে এসেছে, অ্যাডমিন যাচাই করবেন'; end if;
  if t.payment_status <> 'trx_pending' then raise exception 'এই পেমেন্ট আগেই যাচাই হয়েছে'; end if;
  if p_ok then
    update public.tiffin_subscriptions set payment_status = 'paid', payment_note = v_note where id = p_sub;
    perform public.notify_user(t.buyer_id, 'মিল সার্ভিসের পেমেন্ট মিলেছে', upper(t.payment_method) || ' পেমেন্ট (TrxID ' || t.trx_id || ') পাওয়া গেছে।', '/meal');
  else
    update public.tiffin_subscriptions set payment_status = 'failed', payment_note = coalesce(v_note, 'ট্রানজ্যাকশন আইডি মেলেনি'), status = 'cancelled' where id = p_sub;
    perform public.notify_user(t.buyer_id, 'মিল সার্ভিস: পেমেন্ট মেলেনি', 'TrxID ' || t.trx_id || ' খুঁজে পাওয়া যায়নি, তাই সাবস্ক্রিপশন বাতিল হয়েছে।' || coalesce(' কারণ: ' || v_note || '।', ''), '/meal');
  end if;
end $$;

-- ক্যাশ অন ডেলিভারিতে টাকা হাতে পেয়েছি
create or replace function public.mark_cod_collected(p_kind text, p_id uuid)
returns void language plpgsql security definer set search_path to '' as $$
begin
  if p_kind = 'order' then
    update public.orders set payment_status = 'cod_collected'
     where id = p_id and payment_status = 'cod_pending' and status in ('out_for_delivery','delivered','completed')
       and (seller_id = auth.uid() or public.is_admin());
  else
    update public.tiffin_subscriptions set payment_status = 'cod_collected'
     where id = p_id and payment_status = 'cod_pending' and status <> 'cancelled' and (seller_id = auth.uid() or public.is_admin());
  end if;
  if not found then raise exception 'এখন টাকা পাওয়ার হিসাব রাখা যাবে না'; end if;
end $$;
grant execute on function public.mark_cod_collected(text,uuid) to authenticated;

-- ===== ৭. কমিশন: অর্ডার সম্পন্ন হলে / সাবস্ক্রিপশনের টাকা পেলে তখনকার হারে হিসাব হয় =====
create or replace function public._set_commission() returns trigger language plpgsql security definer set search_path to '' as $$
declare v_pct numeric := coalesce((select commission_pct from public.site_settings where id = 1), 0);
begin
  if tg_table_name = 'orders' then
    if new.status = 'completed' and old.status is distinct from 'completed' then new.commission := round(new.total * v_pct / 100, 2); end if;
    if new.status = 'cancelled' then new.commission := 0; end if;
  else
    if new.payment_status in ('paid','cod_collected') and old.payment_status not in ('paid','cod_collected') then new.commission := round(new.total * v_pct / 100, 2); end if;
    if new.payment_status in ('refunded','refund_pending','failed') then new.commission := 0; end if;
  end if;
  return new;
end $$;
drop trigger if exists trg_order_commission on public.orders;
create trigger trg_order_commission before update on public.orders for each row execute function public._set_commission();
drop trigger if exists trg_sub_commission on public.tiffin_subscriptions;
create trigger trg_sub_commission before update on public.tiffin_subscriptions for each row execute function public._set_commission();

-- ===== ৮. টাকা উত্তোলন (সাইটের কাছে জমা টাকা) আর কমিশন শোধ (বিক্রেতার কাছে জমা টাকা) =====
create table if not exists public.seller_payouts (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.sellers(id) on delete cascade,
  kind text not null check (kind in ('withdraw','dues')),
  amount numeric(10,2) not null check (amount > 0),
  method text not null check (method in ('bkash','nagad')),
  account_number text not null check (account_number ~ '^01[3-9][0-9]{8}$'),
  trx_id text,                                   -- dues: বিক্রেতার পাঠানো; withdraw: অ্যাডমিনের পাঠানো
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  note text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
alter table public.seller_payouts enable row level security;
drop policy if exists payouts_select on public.seller_payouts;
create policy payouts_select on public.seller_payouts for select using (seller_id = (select auth.uid()) or (select public.is_admin()));

create or replace function public.seller_balance(p_seller uuid default null)
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare v uuid := coalesce(p_seller, auth.uid()); r jsonb;
begin
  if v <> auth.uid() and not public.is_admin() then raise exception 'অনুমতি নেই'; end if;
  with o as (
    select total, commission, platform_held from public.orders where seller_id = v and status = 'completed' and payment_status in ('paid','cod_collected','released','cod_pending')
    union all
    select total, commission, platform_held from public.tiffin_subscriptions where seller_id = v and payment_status in ('paid','cod_collected')
  ), pz as (
    select coalesce(sum(amount) filter (where kind='withdraw' and status in ('pending','approved')),0) w,
           coalesce(sum(amount) filter (where kind='withdraw' and status='pending'),0) wp,
           coalesce(sum(amount) filter (where kind='dues' and status='approved'),0) d,
           coalesce(sum(amount) filter (where kind='dues' and status='pending'),0) dp
      from public.seller_payouts where seller_id = v
  )
  select jsonb_build_object(
    'sales', coalesce((select sum(total) from o),0),
    'commission', coalesce((select sum(commission) from o),0),
    'held', coalesce((select sum(total) filter (where platform_held) from o),0),
    'withdrawn', pz.w, 'withdraw_pending', pz.wp, 'dues_paid', pz.d, 'dues_pending', pz.dp,
    'balance', coalesce((select sum(case when platform_held then total else 0 end) - sum(commission) from o),0) + pz.d - pz.w)
   into r from pz;
  return r;
end $$;
grant execute on function public.seller_balance(uuid) to authenticated;

create or replace function public.request_payout(p_kind text, p_amount numeric, p_method text, p_number text, p_trx text default null)
returns uuid language plpgsql security definer set search_path to '' as $$
declare v uuid := auth.uid(); b jsonb; st public.site_settings%rowtype; v_id uuid; v_trx text := nullif(upper(regexp_replace(coalesce(p_trx,''),'\s','','g')),'');
begin
  if v is null or not exists (select 1 from public.sellers where id = v) then raise exception 'শুধু বিক্রেতারা পারবেন'; end if;
  select * into st from public.site_settings where id = 1;
  b := public.seller_balance(v);
  if p_amount is null or p_amount <= 0 then raise exception 'টাকার পরিমাণ দিন'; end if;
  if p_kind = 'withdraw' then
    if p_amount < st.min_withdraw then raise exception 'কমপক্ষে ৳% তোলা যাবে', st.min_withdraw; end if;
    if p_amount > (b->>'balance')::numeric then raise exception 'আপনার ব্যালান্সের চেয়ে বেশি তোলা যাবে না'; end if;
  elsif p_kind = 'dues' then
    if v_trx is null or v_trx !~ '^[A-Z0-9]{8,12}$' then raise exception 'ট্রানজ্যাকশন আইডি সঠিক নয়'; end if;
    if exists (select 1 from public.seller_payouts where trx_id = v_trx) then raise exception 'এই ট্রানজ্যাকশন আইডি আগেই ব্যবহার করা হয়েছে'; end if;
  else raise exception 'ভুল ধরন'; end if;
  insert into public.seller_payouts (seller_id, kind, amount, method, account_number, trx_id)
  values (v, p_kind, round(p_amount,2), p_method, regexp_replace(p_number,'[\s-]','','g'), case when p_kind='dues' then v_trx end)
  returning id into v_id;
  return v_id;
end $$;
grant execute on function public.request_payout(text,numeric,text,text,text) to authenticated;

create or replace function public.admin_decide_payout(p_id uuid, p_ok boolean, p_trx text default null, p_note text default null)
returns void language plpgsql security definer set search_path to '' as $$
declare r public.seller_payouts%rowtype; v_trx text := nullif(upper(regexp_replace(coalesce(p_trx,''),'\s','','g')),'');
begin
  if not public.is_admin() then raise exception 'শুধু অ্যাডমিন'; end if;
  select * into r from public.seller_payouts where id = p_id for update;
  if not found or r.status <> 'pending' then raise exception 'এই অনুরোধ আগেই নিষ্পত্তি হয়েছে'; end if;
  if p_ok and r.kind = 'withdraw' and v_trx is null then raise exception 'বিক্রেতাকে পাঠানো টাকার TrxID দিন'; end if;
  update public.seller_payouts set status = case when p_ok then 'approved' else 'rejected' end, decided_at = now(),
    note = nullif(left(trim(coalesce(p_note,'')),300),''), trx_id = coalesce(case when r.kind='withdraw' then v_trx end, trx_id) where id = p_id;
  perform public.notify_user(r.seller_id,
    case when r.kind='withdraw' then (case when p_ok then 'টাকা পাঠানো হয়েছে: ৳' else 'টাকা তোলার অনুরোধ বাতিল: ৳' end)
         else (case when p_ok then 'কমিশন শোধ গ্রহণ হয়েছে: ৳' else 'কমিশন শোধ মেলেনি: ৳' end) end || r.amount,
    coalesce(case when r.kind='withdraw' and p_ok then upper(r.method) || ' ' || r.account_number || ' নম্বরে, TrxID ' || v_trx end, nullif(trim(coalesce(p_note,'')),''), ''), '/seller');
end $$;
grant execute on function public.admin_decide_payout(uuid,boolean,text,text) to authenticated;

-- ===== ৯. পণ্যের রেটিং ও রিভিউ =====
create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  buyer_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  reviewer_name text,
  rating int not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  unique (order_id, product_id)
);
alter table public.product_reviews enable row level security;
drop policy if exists previews_select on public.product_reviews;
create policy previews_select on public.product_reviews for select using (true);
drop policy if exists previews_insert on public.product_reviews;
create policy previews_insert on public.product_reviews for insert with check (
  buyer_id = (select auth.uid()) and exists (select 1 from public.orders o join public.order_items i on i.order_id = o.id
   where o.id = order_id and o.buyer_id = (select auth.uid()) and o.status in ('delivered','completed') and i.product_id = product_reviews.product_id));
drop policy if exists previews_delete on public.product_reviews;
create policy previews_delete on public.product_reviews for delete using ((select public.is_admin()) or buyer_id = (select auth.uid()));
create index if not exists product_reviews_product_idx on public.product_reviews (product_id);
