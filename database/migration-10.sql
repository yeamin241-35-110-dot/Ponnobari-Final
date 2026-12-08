-- ============================================================
-- পণ্যবাড়ি migration-10: স্টক, দিনের নির্দেশনা, দিনের ডেলিভারির অবস্থা
-- migration-9 চালানোর পরে একবার চালান। আবার চালালেও সমস্যা নেই।
-- নতুন টেবিল নেই: products আর tiffin_subscriptions-এ কয়েকটা কলাম যোগ হচ্ছে।
-- ============================================================

-- ১) সাধারণ পণ্যে স্টক: stock_qty খালি (null) = স্টকের হিসাব রাখা হয় না (আগের মতো)
alter table public.products add column if not exists stock_qty integer;
alter table public.products add column if not exists low_stock_at integer not null default 3;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'products_stock_chk') then
    alter table public.products add constraint products_stock_chk check (stock_qty is null or stock_qty >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_low_stock_chk') then
    alter table public.products add constraint products_low_stock_chk check (low_stock_at between 0 and 1000);
  end if;
end $$;

-- অর্ডারের প্রতিটি পণ্য ঢোকার সময় স্টক কমে; কম পড়লে অর্ডারই হয় না; সীমার নিচে নামলে বিক্রেতা নোটিফিকেশন পান
create or replace function public._order_item_stock()
returns trigger language plpgsql security definer set search_path to '' as $$
declare v_old int; v_new int; v_low int; v_title text; v_seller uuid;
begin
  if new.product_id is null then return new; end if;
  select stock_qty, low_stock_at, title, seller_id into v_old, v_low, v_title, v_seller
    from public.products where id = new.product_id for update;
  if v_old is null then return new; end if;
  if v_old < new.quantity then
    if v_old = 0 then raise exception '"%" স্টকে নেই', v_title; end if;
    raise exception '"%" স্টকে মাত্র % টা আছে', v_title, v_old;
  end if;
  v_new := v_old - new.quantity;
  update public.products set stock_qty = v_new where id = new.product_id;
  if v_new = 0 then
    perform public.notify_user(v_seller, 'স্টক শেষ: ' || v_title, 'নতুন স্টক যোগ না করা পর্যন্ত ক্রেতারা এটা কিনতে পারবেন না।', '/seller');
  elsif v_new <= v_low and v_old > v_low then
    perform public.notify_user(v_seller, 'স্টক কম: ' || v_title, 'আর মাত্র ' || v_new || ' টা বাকি।', '/seller');
  end if;
  return new;
end $$;
drop trigger if exists trg_order_item_stock on public.order_items;
create trigger trg_order_item_stock before insert on public.order_items
  for each row execute function public._order_item_stock();

-- অর্ডার বাতিল হলে স্টক ফেরত
create or replace function public._order_cancel_restock()
returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if new.status = 'cancelled' and old.status is distinct from 'cancelled' then
    update public.products p set stock_qty = p.stock_qty + i.q
      from (select product_id, sum(quantity) q from public.order_items where order_id = new.id and product_id is not null group by product_id) i
     where p.id = i.product_id and p.stock_qty is not null;
  end if;
  return null;
end $$;
drop trigger if exists trg_order_cancel_restock on public.orders;
create trigger trg_order_cancel_restock after update of status on public.orders
  for each row execute function public._order_cancel_restock();

-- ২) মিল সার্ভিস: নির্দিষ্ট দিনের নির্দেশনা আর দিনের ডেলিভারির অবস্থা ({"2026-12-10": "..."})
alter table public.tiffin_subscriptions add column if not exists day_notes jsonb not null default '{}'::jsonb;
alter table public.tiffin_subscriptions add column if not exists day_status jsonb not null default '{}'::jsonb;

-- ক্রেতা: আগামী কোনো দিনের জন্য বিশেষ নির্দেশনা (খালি দিলে মুছে যায়)
create or replace function public.set_sub_day_note(p_sub_id uuid, p_date date, p_note text)
returns void language plpgsql security definer set search_path to '' as $$
declare
  v_sub public.tiffin_subscriptions%rowtype;
  v_today date := (now() at time zone 'Asia/Dhaka')::date;
  v_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  select * into v_sub from public.tiffin_subscriptions where id = p_sub_id for update;
  if not found or v_sub.buyer_id <> auth.uid() then raise exception 'সাবস্ক্রিপশন পাওয়া যায়নি'; end if;
  if v_sub.status not in ('active', 'paused') then raise exception 'সাবস্ক্রিপশন চালু নেই'; end if;
  if p_date <= v_today then raise exception 'আজকের বা আগের দিনের নির্দেশনা বদলানো যাবে না'; end if;
  if p_date not between v_sub.start_date and v_sub.end_date or not (public.bd_dow(p_date) = any(v_sub.days)) then
    raise exception 'এই দিনে মিল সার্ভিস নেই';
  end if;
  if length(v_note) > 200 then raise exception 'নির্দেশনা ২০০ অক্ষরের মধ্যে লিখুন'; end if;
  update public.tiffin_subscriptions set day_notes =
    case when v_note is null then day_notes - p_date::text else day_notes || jsonb_build_object(p_date::text, v_note) end
  where id = p_sub_id;
  perform public.notify_user(v_sub.seller_id,
    case when v_note is null then 'নির্দেশনা মুছে ফেলা হয়েছে: ' else 'বিশেষ নির্দেশনা: ' end || p_date,
    coalesce(v_sub.buyer_name, '') || coalesce(': ' || v_note, ''), '/seller');
end $$;

-- বিক্রেতা: একজন সাবস্ক্রাইবারের আজকের (বা আগের ৩ দিনের) মিলের অবস্থা
create or replace function public._sub_day_status(v_sub public.tiffin_subscriptions, p_date date, p_status text)
returns void language plpgsql security definer set search_path to '' as $$
declare v_today date := (now() at time zone 'Asia/Dhaka')::date; v_title text;
begin
  if p_status not in ('pending', 'preparing', 'ready', 'out_for_delivery', 'delivered') then raise exception 'অবস্থা সঠিক নয়'; end if;
  if v_sub.status <> 'active' then raise exception 'সাবস্ক্রিপশন চালু নেই'; end if;
  if p_date > v_today or p_date < v_today - 3 then raise exception 'শুধু আজকের (বা আগের ৩ দিনের) মিলের অবস্থা বদলানো যায়'; end if;
  if p_date not between v_sub.start_date and v_sub.end_date or not (public.bd_dow(p_date) = any(v_sub.days))
     or p_date = any(v_sub.skip_dates) then
    raise exception 'এই দিনে এই সাবস্ক্রাইবারের মিল নেই';
  end if;
  update public.tiffin_subscriptions set day_status =
    case when p_status = 'pending' then day_status - p_date::text else day_status || jsonb_build_object(p_date::text, p_status) end
  where id = v_sub.id;
  if p_status in ('out_for_delivery', 'delivered') and (v_sub.day_status ->> p_date::text) is distinct from p_status then
    select title into v_title from public.tiffin_plans where id = v_sub.plan_id;
    perform public.notify_user(v_sub.buyer_id,
      coalesce(v_title, 'মিল') || case when p_status = 'delivered' then ': পৌঁছে গেছে' else ': ডেলিভারির পথে' end,
      null, '/meal');
  end if;
end $$;
revoke all on function public._sub_day_status(public.tiffin_subscriptions, date, text) from public, anon, authenticated;

create or replace function public.set_sub_day_status(p_sub_id uuid, p_date date, p_status text)
returns void language plpgsql security definer set search_path to '' as $$
declare v_sub public.tiffin_subscriptions%rowtype;
begin
  select * into v_sub from public.tiffin_subscriptions where id = p_sub_id for update;
  if not found or (v_sub.seller_id <> auth.uid() and not public.is_admin()) then raise exception 'সাবস্ক্রিপশন পাওয়া যায়নি'; end if;
  perform public._sub_day_status(v_sub, p_date, p_status);
end $$;

-- বিক্রেতা: একটা মিলের (প্ল্যানের) সব সাবস্ক্রাইবারের অবস্থা একসাথে; কতজনের বদলাল তা ফেরত দেয়
create or replace function public.set_meal_day_status(p_plan_id uuid, p_date date, p_status text)
returns integer language plpgsql security definer set search_path to '' as $$
declare v_sub public.tiffin_subscriptions%rowtype; v_n int := 0; v_seller uuid;
begin
  select seller_id into v_seller from public.tiffin_plans where id = p_plan_id;
  if v_seller is null or (v_seller <> auth.uid() and not public.is_admin()) then raise exception 'প্ল্যান পাওয়া যায়নি'; end if;
  for v_sub in select * from public.tiffin_subscriptions
     where plan_id = p_plan_id and status = 'active' and p_date between start_date and end_date
       and public.bd_dow(p_date) = any(days) and not (p_date = any(skip_dates))
       and coalesce(day_status ->> p_date::text, 'pending') <> 'delivered'
     for update loop
    perform public._sub_day_status(v_sub, p_date, p_status);
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;

grant execute on function public.set_sub_day_note(uuid, date, text) to authenticated;
grant execute on function public.set_sub_day_status(uuid, date, text) to authenticated;
grant execute on function public.set_meal_day_status(uuid, date, text) to authenticated;
revoke execute on function public.set_sub_day_note(uuid, date, text) from anon;
revoke execute on function public.set_sub_day_status(uuid, date, text) from anon;
revoke execute on function public.set_meal_day_status(uuid, date, text) from anon;
revoke execute on function public._order_item_stock() from public, anon, authenticated;
revoke execute on function public._order_cancel_restock() from public, anon, authenticated;
