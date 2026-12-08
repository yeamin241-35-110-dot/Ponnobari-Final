-- ============================================================
-- পণ্যবাড়ি migration-11: নিরাপত্তা শক্ত করা (migration-10-এর পরে একবার চালান)
-- লগইন না করা কেউ যেন মিলের নির্দেশনা/অবস্থা/বাদ দেওয়ার ফাংশন ডাকতে না পারে।
-- ============================================================
grant execute on function public.set_sub_day_note(uuid, date, text) to authenticated;
grant execute on function public.set_sub_day_status(uuid, date, text) to authenticated;
grant execute on function public.set_meal_day_status(uuid, date, text) to authenticated;
grant execute on function public.toggle_tiffin_skip(uuid, date) to authenticated;
revoke execute on function public.set_sub_day_note(uuid, date, text) from public, anon;
revoke execute on function public.set_sub_day_status(uuid, date, text) from public, anon;
revoke execute on function public.set_meal_day_status(uuid, date, text) from public, anon;
revoke execute on function public.toggle_tiffin_skip(uuid, date) from public, anon;

-- লগইন ছাড়া (auth.uid() খালি) ডাকলে সাথে সাথে বাতিল
create or replace function public.set_sub_day_status(p_sub_id uuid, p_date date, p_status text)
returns void language plpgsql security definer set search_path to '' as $$
declare v_sub public.tiffin_subscriptions%rowtype;
begin
  if auth.uid() is null then raise exception 'লগইন করুন'; end if;
  select * into v_sub from public.tiffin_subscriptions where id = p_sub_id for update;
  if not found or (v_sub.seller_id is distinct from auth.uid() and not coalesce(public.is_admin(), false)) then raise exception 'সাবস্ক্রিপশন পাওয়া যায়নি'; end if;
  perform public._sub_day_status(v_sub, p_date, p_status);
end $$;

create or replace function public.set_meal_day_status(p_plan_id uuid, p_date date, p_status text)
returns integer language plpgsql security definer set search_path to '' as $$
declare v_sub public.tiffin_subscriptions%rowtype; v_n int := 0; v_seller uuid;
begin
  if auth.uid() is null then raise exception 'লগইন করুন'; end if;
  select seller_id into v_seller from public.tiffin_plans where id = p_plan_id;
  if v_seller is null or (v_seller is distinct from auth.uid() and not coalesce(public.is_admin(), false)) then raise exception 'প্ল্যান পাওয়া যায়নি'; end if;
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

create or replace function public.set_sub_day_note(p_sub_id uuid, p_date date, p_note text)
returns void language plpgsql security definer set search_path to '' as $$
declare
  v_sub public.tiffin_subscriptions%rowtype;
  v_today date := (now() at time zone 'Asia/Dhaka')::date;
  v_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  if auth.uid() is null then raise exception 'লগইন করুন'; end if;
  select * into v_sub from public.tiffin_subscriptions where id = p_sub_id for update;
  if not found or v_sub.buyer_id is distinct from auth.uid() then raise exception 'সাবস্ক্রিপশন পাওয়া যায়নি'; end if;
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
