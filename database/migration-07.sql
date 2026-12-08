-- পণ্যবাড়ি migration-7: শুধু bKash / Nagad, ট্রানজ্যাকশন আইডি, বিক্রেতার পেমেন্ট যাচাই
-- Supabase SQL Editor-এ পুরোটা একবারে চালান। migration-6 আগে চালানো থাকতে হবে। আবার চালালেও সমস্যা নেই।
--
-- কীভাবে কাজ করে:
--  ক্রেতা বিক্রেতার bKash/Nagad নম্বরে Send Money করেন → যে নম্বর থেকে পাঠালেন আর TrxID দেন
--  → অর্ডারের পেমেন্ট "যাচাই বাকি" (trx_pending) → বিক্রেতা নিজের bKash/Nagad-এ মিলিয়ে
--    "পেমেন্ট মিলেছে, অর্ডার কনফার্ম" (paid + accepted) অথবা "TrxID মেলেনি" (failed + cancelled) করেন।
--  পেমেন্ট মিলে যাওয়ার পর অর্ডার বাতিল হলে refund_pending → বিক্রেতা টাকা ফেরত দিয়ে "ফেরত দিয়েছি" (refunded)।

-- ===== ১. নতুন কলাম =====
alter table public.sellers add column if not exists bkash_number text;
alter table public.sellers add column if not exists nagad_number text;
alter table public.orders add column if not exists payer_number text;
alter table public.orders add column if not exists trx_id text;
alter table public.orders add column if not exists payment_note text;
alter table public.tiffin_subscriptions add column if not exists payer_number text;
alter table public.tiffin_subscriptions add column if not exists trx_id text;
alter table public.tiffin_subscriptions add column if not exists payment_note text;

alter table public.sellers drop constraint if exists sellers_bkash_number_check;
alter table public.sellers add constraint sellers_bkash_number_check check (bkash_number is null or bkash_number ~ '^01[3-9][0-9]{8}$');
alter table public.sellers drop constraint if exists sellers_nagad_number_check;
alter table public.sellers add constraint sellers_nagad_number_check check (nagad_number is null or nagad_number ~ '^01[3-9][0-9]{8}$');

-- নতুন পেমেন্ট অবস্থা (পুরোনো অর্ডারের মানও রাখা হলো)
alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders add constraint orders_payment_status_check check (payment_status = any (array[
  'held','released','refunded','cod_pending','cod_collected','trx_pending','paid','failed','refund_pending']));
alter table public.tiffin_subscriptions drop constraint if exists tiffin_subscriptions_payment_status_check;
alter table public.tiffin_subscriptions add constraint tiffin_subscriptions_payment_status_check check (payment_status = any (array[
  'held','released','refunded','cod_pending','cod_collected','trx_pending','paid','failed','refund_pending']));

-- একই TrxID দুইবার ব্যবহার করা যাবে না (bKash আর Nagad আলাদা ধরা হয়)
create unique index if not exists orders_trx_uidx on public.orders (payment_method, upper(trx_id)) where trx_id is not null;
create unique index if not exists subs_trx_uidx on public.tiffin_subscriptions (payment_method, upper(trx_id)) where trx_id is not null;

-- ===== ২. পেমেন্ট তথ্য যাচাইয়ের সাহায্যকারী =====
create or replace function public._check_payment(p_seller uuid, p_method text, p_payer text, p_trx text)
returns text language plpgsql stable security definer set search_path to '' as $$
declare v_s public.sellers%rowtype; v_trx text := upper(regexp_replace(coalesce(p_trx,''), '\s', '', 'g'));
begin
  if p_method not in ('bkash','nagad') then raise exception 'পেমেন্ট শুধু bKash বা Nagad দিয়ে করা যাবে'; end if;
  select * into v_s from public.sellers where id = p_seller;
  if p_method = 'bkash' and v_s.bkash_number is null then raise exception 'এই দোকান এখনো bKash নম্বর দেয়নি, Nagad বেছে নিন'; end if;
  if p_method = 'nagad' and v_s.nagad_number is null then raise exception 'এই দোকান এখনো Nagad নম্বর দেয়নি, bKash বেছে নিন'; end if;
  if coalesce(regexp_replace(p_payer, '[\s-]', '', 'g'), '') !~ '^(\+?88)?01[3-9][0-9]{8}$' then
    raise exception 'যে নম্বর থেকে টাকা পাঠিয়েছেন সেটা সঠিকভাবে দিন (01XXXXXXXXX)'; end if;
  if v_trx !~ '^[A-Z0-9]{8,12}$' then raise exception 'ট্রানজ্যাকশন আইডি সঠিক নয় (৮ থেকে ১২ অক্ষরের ইংরেজি অক্ষর ও সংখ্যা)'; end if;
  if exists (select 1 from public.orders where payment_method = p_method and upper(trx_id) = v_trx)
     or exists (select 1 from public.tiffin_subscriptions where payment_method = p_method and upper(trx_id) = v_trx) then
    raise exception 'এই ট্রানজ্যাকশন আইডি আগেই ব্যবহার করা হয়েছে';
  end if;
  return v_trx;
end $$;
revoke all on function public._check_payment(uuid,text,text,text) from public, anon, authenticated;

-- ===== ৩. পুরোনো অর্ডার ফাংশনগুলোর নাম বদলে ভেতরে রাখা, নতুনগুলো TrxID নেয় =====
do $$ begin
  if to_regprocedure('public.place_order(uuid,jsonb,text,text,text,timestamptz,text,text,text)') is not null then
    alter function public.place_order(uuid,jsonb,text,text,text,timestamptz,text,text,text) rename to _place_order_v1; end if;
  if to_regprocedure('public.order_pot(uuid,integer,text,text,text,text)') is not null then
    alter function public.order_pot(uuid,integer,text,text,text,text) rename to _order_pot_v1; end if;
  if to_regprocedure('public.accept_offer(uuid,text,text,text)') is not null then
    alter function public.accept_offer(uuid,text,text,text) rename to _accept_offer_v1; end if;
  if to_regprocedure('public.subscribe_tiffin(uuid,date,integer,integer[],text,text,text,text)') is not null then
    alter function public.subscribe_tiffin(uuid,date,integer,integer[],text,text,text,text) rename to _subscribe_tiffin_v1; end if;
end $$;
revoke all on function public._place_order_v1(uuid,jsonb,text,text,text,timestamptz,text,text,text) from public, anon, authenticated;
revoke all on function public._order_pot_v1(uuid,integer,text,text,text,text) from public, anon, authenticated;
revoke all on function public._accept_offer_v1(uuid,text,text,text) from public, anon, authenticated;
revoke all on function public._subscribe_tiffin_v1(uuid,date,integer,integer[],text,text,text,text) from public, anon, authenticated;

create or replace function public.place_order(p_seller_id uuid, p_items jsonb, p_payment_method text, p_address text, p_area text,
  p_slot timestamptz, p_buyer_name text default null, p_buyer_phone text default null, p_notes text default null,
  p_payer_number text default null, p_trx_id text default null)
returns uuid language plpgsql security definer set search_path to '' as $$
declare v_trx text; v_id uuid;
begin
  v_trx := public._check_payment(p_seller_id, p_payment_method, p_payer_number, p_trx_id);
  v_id := public._place_order_v1(p_seller_id, p_items, p_payment_method, p_address, p_area, p_slot, p_buyer_name, p_buyer_phone, p_notes);
  update public.orders set payment_status = 'trx_pending', trx_id = v_trx,
    payer_number = regexp_replace(p_payer_number, '[\s-]', '', 'g') where id = v_id;
  return v_id;
end $$;

create or replace function public.order_pot(p_seller_id uuid, p_qty integer, p_payment_method text, p_address text,
  p_buyer_phone text default null, p_notes text default null, p_payer_number text default null, p_trx_id text default null)
returns uuid language plpgsql security definer set search_path to '' as $$
declare v_trx text; v_id uuid;
begin
  v_trx := public._check_payment(p_seller_id, p_payment_method, p_payer_number, p_trx_id);
  v_id := public._order_pot_v1(p_seller_id, p_qty, p_payment_method, p_address, p_buyer_phone, p_notes);
  update public.orders set payment_status = 'trx_pending', trx_id = v_trx,
    payer_number = regexp_replace(p_payer_number, '[\s-]', '', 'g') where id = v_id;
  return v_id;
end $$;

create or replace function public.accept_offer(p_offer_id uuid, p_payment_method text, p_address text,
  p_buyer_phone text default null, p_payer_number text default null, p_trx_id text default null)
returns uuid language plpgsql security definer set search_path to '' as $$
declare v_trx text; v_id uuid; v_seller uuid;
begin
  select seller_id into v_seller from public.request_offers where id = p_offer_id;
  if v_seller is null then raise exception 'অফার পাওয়া যায়নি'; end if;
  v_trx := public._check_payment(v_seller, p_payment_method, p_payer_number, p_trx_id);
  v_id := public._accept_offer_v1(p_offer_id, p_payment_method, p_address, p_buyer_phone);
  -- টাকা যাচাই না হওয়া পর্যন্ত অর্ডার "অপেক্ষমাণ" থাকে
  update public.orders set status = 'pending', payment_status = 'trx_pending', trx_id = v_trx,
    payer_number = regexp_replace(p_payer_number, '[\s-]', '', 'g') where id = v_id;
  return v_id;
end $$;

create or replace function public.subscribe_tiffin(p_plan_id uuid, p_start date, p_weeks integer, p_days integer[],
  p_payment_method text, p_address text, p_buyer_phone text default null, p_notes text default null,
  p_payer_number text default null, p_trx_id text default null)
returns uuid language plpgsql security definer set search_path to '' as $$
declare v_trx text; v_id uuid; v_seller uuid;
begin
  select seller_id into v_seller from public.tiffin_plans where id = p_plan_id;
  if v_seller is null then raise exception 'এই মিল সার্ভিস প্ল্যান এখন চালু নেই'; end if;
  v_trx := public._check_payment(v_seller, p_payment_method, p_payer_number, p_trx_id);
  v_id := public._subscribe_tiffin_v1(p_plan_id, p_start, p_weeks, p_days, p_payment_method, p_address, p_buyer_phone, p_notes);
  update public.tiffin_subscriptions set payment_status = 'trx_pending', trx_id = v_trx,
    payer_number = regexp_replace(p_payer_number, '[\s-]', '', 'g') where id = v_id;
  return v_id;
end $$;

revoke all on function public.place_order(uuid,jsonb,text,text,text,timestamptz,text,text,text,text,text) from public, anon;
revoke all on function public.order_pot(uuid,integer,text,text,text,text,text,text) from public, anon;
revoke all on function public.accept_offer(uuid,text,text,text,text,text) from public, anon;
revoke all on function public.subscribe_tiffin(uuid,date,integer,integer[],text,text,text,text,text,text) from public, anon;
grant execute on function public.place_order(uuid,jsonb,text,text,text,timestamptz,text,text,text,text,text) to authenticated;
grant execute on function public.order_pot(uuid,integer,text,text,text,text,text,text) to authenticated;
grant execute on function public.accept_offer(uuid,text,text,text,text,text) to authenticated;
grant execute on function public.subscribe_tiffin(uuid,date,integer,integer[],text,text,text,text,text,text) to authenticated;

-- ===== ৪. বিক্রেতা পেমেন্ট যাচাই করেন =====
create or replace function public.verify_order_payment(p_order uuid, p_ok boolean, p_note text default null)
returns void language plpgsql security definer set search_path to '' as $$
declare o public.orders%rowtype; v_note text := nullif(left(trim(coalesce(p_note,'')),300),'');
begin
  select * into o from public.orders where id = p_order for update;
  if not found or (o.seller_id <> auth.uid() and not public.is_admin()) then raise exception 'অর্ডার পাওয়া যায়নি'; end if;
  if o.payment_status <> 'trx_pending' then raise exception 'এই অর্ডারের পেমেন্ট আগেই যাচাই হয়েছে'; end if;
  if o.status <> 'pending' then raise exception 'অর্ডারটি আর অপেক্ষমাণ নেই'; end if;
  if p_ok then
    -- ক্রেতার নোটিফিকেশন স্ট্যাটাস ট্রিগার থেকে যায় ("পেমেন্ট মিলেছে, অর্ডার গৃহীত")
    update public.orders set payment_status = 'paid', payment_note = v_note, status = 'accepted' where id = p_order;
  else
    update public.orders set payment_status = 'failed', payment_note = coalesce(v_note, 'ট্রানজ্যাকশন আইডি মেলেনি'), status = 'cancelled' where id = p_order;
    perform public.notify_user(o.buyer_id, 'অর্ডার #' || o.order_no || ': পেমেন্ট মেলেনি',
      'বিক্রেতা TrxID ' || o.trx_id || ' খুঁজে পাননি, তাই অর্ডার বাতিল হয়েছে।' || coalesce(' বিক্রেতার কথা: ' || v_note || '।', '') ||
      ' টাকা পাঠিয়ে থাকলে "আমার অর্ডার" থেকে অভিযোগ জানান।', '/orders');
  end if;
end $$;

create or replace function public.verify_sub_payment(p_sub uuid, p_ok boolean, p_note text default null)
returns void language plpgsql security definer set search_path to '' as $$
declare t public.tiffin_subscriptions%rowtype; v_note text := nullif(left(trim(coalesce(p_note,'')),300),'');
begin
  select * into t from public.tiffin_subscriptions where id = p_sub for update;
  if not found or (t.seller_id <> auth.uid() and not public.is_admin()) then raise exception 'সাবস্ক্রিপশন পাওয়া যায়নি'; end if;
  if t.payment_status <> 'trx_pending' then raise exception 'এই পেমেন্ট আগেই যাচাই হয়েছে'; end if;
  if p_ok then
    update public.tiffin_subscriptions set payment_status = 'paid', payment_note = v_note where id = p_sub;
    perform public.notify_user(t.buyer_id, 'মিল সার্ভিসের পেমেন্ট মিলেছে',
      'বিক্রেতা আপনার ' || upper(t.payment_method) || ' পেমেন্ট (TrxID ' || t.trx_id || ') পেয়েছেন।', '/meal');
  else
    update public.tiffin_subscriptions set payment_status = 'failed', payment_note = coalesce(v_note, 'ট্রানজ্যাকশন আইডি মেলেনি'), status = 'cancelled' where id = p_sub;
    perform public.notify_user(t.buyer_id, 'মিল সার্ভিস: পেমেন্ট মেলেনি',
      'বিক্রেতা TrxID ' || t.trx_id || ' খুঁজে পাননি, তাই সাবস্ক্রিপশন বাতিল হয়েছে।' || coalesce(' বিক্রেতার কথা: ' || v_note || '।', ''), '/meal');
  end if;
end $$;

-- বিক্রেতা টাকা ফেরত দিয়েছেন
create or replace function public.mark_refunded(p_kind text, p_id uuid)
returns void language plpgsql security definer set search_path to '' as $$
declare v_buyer uuid; v_seller uuid; v_ps text; v_no bigint;
begin
  if p_kind = 'order' then
    select buyer_id, seller_id, payment_status, order_no into v_buyer, v_seller, v_ps, v_no from public.orders where id = p_id for update;
  else
    select buyer_id, seller_id, payment_status into v_buyer, v_seller, v_ps from public.tiffin_subscriptions where id = p_id for update;
  end if;
  if v_seller is null or (v_seller <> auth.uid() and not public.is_admin()) then raise exception 'পাওয়া যায়নি'; end if;
  if v_ps <> 'refund_pending' then raise exception 'এখানে টাকা ফেরতের কিছু নেই'; end if;
  if p_kind = 'order' then update public.orders set payment_status = 'refunded' where id = p_id;
  else update public.tiffin_subscriptions set payment_status = 'refunded' where id = p_id; end if;
  perform public.notify_user(v_buyer, 'টাকা ফেরত দেওয়া হয়েছে',
    case when p_kind = 'order' then 'অর্ডার #' || v_no else 'মিল সার্ভিস' end || ': বিক্রেতা জানিয়েছেন টাকা আপনার নম্বরে ফেরত পাঠানো হয়েছে। না পেলে অভিযোগ জানান।',
    case when p_kind = 'order' then '/orders' else '/meal' end);
end $$;

revoke all on function public.verify_order_payment(uuid,boolean,text) from public, anon;
revoke all on function public.verify_sub_payment(uuid,boolean,text) from public, anon;
revoke all on function public.mark_refunded(text,uuid) from public, anon;
grant execute on function public.verify_order_payment(uuid,boolean,text) to authenticated;
grant execute on function public.verify_sub_payment(uuid,boolean,text) to authenticated;
grant execute on function public.mark_refunded(text,uuid) to authenticated;

-- ===== ৫. স্ট্যাটাস বদলের নিয়ম: যাচাইয়ের আগে "গ্রহণ" নয়, বাতিলে টাকা ফেরতের অবস্থা =====
create or replace function public.set_order_status(p_order_id uuid, p_status text)
returns void language plpgsql security definer set search_path to '' as $$
declare
  v_uid uuid := auth.uid();
  v_order public.orders%rowtype;
  v_ok boolean := false;
begin
  if v_uid is null then raise exception 'লগইন করুন'; end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'অর্ডার পাওয়া যায়নি'; end if;

  if public.is_admin() then
    v_ok := true;
  elsif v_order.seller_id = v_uid then
    v_ok := (v_order.status, p_status) in (
      ('pending','accepted'), ('pending','cancelled'),
      ('accepted','preparing'), ('accepted','cancelled'),
      ('preparing','out_for_delivery'), ('out_for_delivery','delivered'));
  elsif v_order.buyer_id = v_uid then
    v_ok := (v_order.status, p_status) in (('pending','cancelled'), ('delivered','completed'));
  end if;
  if not v_ok then raise exception 'এই স্ট্যাটাস পরিবর্তন করা যাবে না'; end if;
  if p_status = 'accepted' and v_order.payment_status = 'trx_pending' then
    raise exception 'আগে পেমেন্ট যাচাই করুন: TrxID মিললে "পেমেন্ট মিলেছে, কনফার্ম" চাপুন';
  end if;

  update public.orders set
    status = p_status,
    payment_status = case
      when p_status = 'cancelled' and payment_status = 'held' then 'refunded'
      when p_status = 'cancelled' and payment_status in ('paid','trx_pending') then 'refund_pending'
      when p_status = 'completed' and payment_status = 'held' then 'released'
      when p_status = 'completed' and payment_status = 'cod_pending' then 'cod_collected'
      else payment_status end
  where id = p_order_id;

  if p_status = 'cancelled' and v_order.payment_status in ('paid','trx_pending') then
    perform public.notify_user(v_order.seller_id, 'অর্ডার #' || v_order.order_no || ': ক্রেতাকে টাকা ফেরত দিন',
      'অর্ডার বাতিল হয়েছে। ' || upper(v_order.payment_method) || ' ' || coalesce(v_order.payer_number,'') || ' নম্বরে টাকা ফেরত পাঠিয়ে "টাকা ফেরত দিয়েছি" চাপুন।', '/seller/orders');
  end if;
end $$;

create or replace function public.set_tiffin_status(p_sub_id uuid, p_status text)
returns void language plpgsql security definer set search_path to '' as $$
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

  if p_status = 'cancelled' then
    select count(*) into v_left from generate_series(greatest(v_today + 1, v_sub.start_date), v_sub.end_date, interval '1 day') g
     where public.bd_dow(g::date) = any(v_sub.days) and not (g::date = any(v_sub.skip_dates));
  end if;

  update public.tiffin_subscriptions set status = p_status,
    payment_status = case
      when p_status = 'cancelled' and payment_status = 'held' then 'refunded'
      when p_status = 'cancelled' and payment_status in ('paid','trx_pending') then 'refund_pending'
      when p_status = 'completed' and payment_status = 'held' then 'released'
      when p_status = 'completed' and payment_status = 'cod_pending' then 'cod_collected'
      else payment_status end
  where id = p_sub_id;

  perform public.notify_user(case when v_uid = v_sub.buyer_id then v_sub.seller_id else v_sub.buyer_id end,
    'মিল সার্ভিস সাবস্ক্রিপশন: ' || case p_status when 'paused' then 'বিরতি' when 'active' then 'আবার চালু'
      when 'cancelled' then 'বাতিল' || coalesce(' (' || v_left || ' বেলা বাকি ছিল)', '') else 'সম্পন্ন' end,
    case when p_status = 'cancelled' and v_sub.payment_status in ('paid','trx_pending') then 'বাকি বেলার টাকা ক্রেতাকে ফেরত দিতে হবে।' else null end, '/meal');
end $$;

-- অভিযোগে টাকা ফেরত: এখন টাকা বিক্রেতার কাছে, তাই বিক্রেতাকে ফেরত দিতে বলা হয়
create or replace function public.admin_resolve_report(p_report uuid, p_status text, p_note text, p_refund boolean)
returns void language plpgsql security definer set search_path to '' as $$
declare r public.reports%rowtype; o public.orders%rowtype; v_ref boolean := false; v_msg text;
begin
  if not public.is_admin() then raise exception 'শুধু অ্যাডমিন পারবেন'; end if;
  if p_status not in ('resolved','rejected') then raise exception 'ভুল সিদ্ধান্ত'; end if;
  select * into r from public.reports where id = p_report for update;
  if not found then raise exception 'অভিযোগ পাওয়া যায়নি'; end if;
  if r.status <> 'open' then raise exception 'এই অভিযোগের সিদ্ধান্ত আগেই হয়েছে'; end if;
  select * into o from public.orders where id = r.order_id for update;
  if p_status = 'resolved' and coalesce(p_refund,false) and o.payment_status in ('held','released','cod_collected','paid','failed') then
    update public.orders set payment_status = case when o.payment_status in ('paid','failed') then 'refund_pending' else 'refunded' end where id = o.id;
    v_ref := true;
  end if;
  update public.reports set status = p_status, admin_note = nullif(left(trim(coalesce(p_note,'')),1000),''),
    refunded = v_ref, resolved_at = now() where id = p_report;
  v_msg := case when v_ref and o.payment_status in ('paid','failed') then 'বিক্রেতাকে টাকা ফেরত দিতে বলা হয়েছে।'
                when v_ref then 'টাকা ফেরত দেওয়া হয়েছে।'
                when p_status = 'resolved' then 'অভিযোগের সমাধান হয়েছে।' else 'অভিযোগটি গ্রহণ করা হয়নি।' end
           || coalesce(' অ্যাডমিন: ' || nullif(trim(coalesce(p_note,'')),''), '');
  insert into public.notifications(user_id, title, body, link) values
    (r.reporter_id, 'অর্ডার #' || o.order_no || '-এর অভিযোগের সিদ্ধান্ত', v_msg, '/orders'),
    (r.seller_id, 'অর্ডার #' || o.order_no || '-এর অভিযোগের সিদ্ধান্ত', v_msg, '/seller/orders');
end $$;

-- ===== ৬. স্ট্যাটাস নোটিফিকেশন: পেমেন্টের কথা বলে, দুইবার পাঠায় না =====
create or replace function public.on_order_status_changed()
returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if new.status = 'pending' then return null; end if;  -- অফার থেকে তৈরি অর্ডার যাচাইয়ের জন্য অপেক্ষমাণে ফেরে
  if new.payment_status = 'failed' and old.payment_status = 'trx_pending' then return null; end if; -- আলাদা বার্তা যায়
  perform public.notify_user(new.buyer_id,
    case when new.status = 'accepted' and new.payment_status = 'paid' and old.payment_status = 'trx_pending'
         then 'পেমেন্ট মিলেছে, অর্ডার #' || new.order_no || ' গৃহীত'
         else 'অর্ডার #' || new.order_no || ': ' || public.status_label_bn(new.status) end,
    case when new.status = 'accepted' and new.payment_status = 'paid' and old.payment_status = 'trx_pending'
         then 'বিক্রেতা আপনার ' || upper(new.payment_method) || ' পেমেন্ট (TrxID ' || coalesce(new.trx_id,'') || ') পেয়েছেন।' else null end,
    '/orders');
  if new.status in ('completed', 'cancelled') then
    perform public.notify_user(new.seller_id, 'অর্ডার #' || new.order_no || ': ' || public.status_label_bn(new.status), null, '/seller/orders');
  end if;
  return null;
end $$;
