-- পণ্যবাড়ি migration-8: অর্ডারের টাইমলাইন, "আজ নেই", দোকানের যোগাযোগ নম্বর, সেভ করা ঠিকানা
-- Supabase SQL Editor-এ পুরোটা একবারে চালান। migration-7 আগে চালানো থাকতে হবে। আবার চালালেও সমস্যা নেই।

-- ===== ১. নতুন কলাম =====
alter table public.products add column if not exists sold_out_date date;          -- এই তারিখে "আজ নেই", পরদিন নিজে থেকে ফেরে
alter table public.sellers add column if not exists contact_phone text;           -- ক্রেতা কল/মেসেজ করবেন
alter table public.sellers drop constraint if exists sellers_contact_phone_check;
alter table public.sellers add constraint sellers_contact_phone_check check (contact_phone is null or contact_phone ~ '^01[3-9][0-9]{8}$');
alter table public.profiles add column if not exists saved_addresses jsonb not null default '[]'::jsonb;

-- ===== ২. অর্ডারের স্ট্যাটাস টাইমলাইন =====
create table if not exists public.order_status_log (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  at timestamptz not null default now()
);
create index if not exists order_status_log_order_idx on public.order_status_log(order_id, at);
alter table public.order_status_log enable row level security;
drop policy if exists order_status_log_read on public.order_status_log;
create policy order_status_log_read on public.order_status_log for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id
          and (o.buyer_id = (select auth.uid()) or o.seller_id = (select auth.uid()) or (select public.is_admin()))));

create or replace function public.log_order_status()
returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_status_log(order_id, status) values (new.id, new.status);
  end if;
  return null;
end $$;
drop trigger if exists trg_order_status_log on public.orders;
create trigger trg_order_status_log after insert or update of status on public.orders
  for each row execute function public.log_order_status();

-- আগের অর্ডারগুলোর জন্য অন্তত শুরু আর বর্তমান অবস্থা
insert into public.order_status_log(order_id, status, at)
  select o.id, 'pending', o.created_at from public.orders o
  where not exists (select 1 from public.order_status_log l where l.order_id = o.id);
insert into public.order_status_log(order_id, status, at)
  select o.id, o.status, coalesce((to_jsonb(o)->>'updated_at')::timestamptz, o.created_at) from public.orders o
  where o.status <> 'pending' and not exists (select 1 from public.order_status_log l where l.order_id = o.id and l.status = o.status);

-- ===== ৩. "আজ নেই" পণ্য অর্ডার করা যাবে না =====
create or replace function public.place_order(p_seller_id uuid, p_items jsonb, p_payment_method text, p_address text, p_area text,
  p_slot timestamptz, p_buyer_name text default null, p_buyer_phone text default null, p_notes text default null,
  p_payer_number text default null, p_trx_id text default null)
returns uuid language plpgsql security definer set search_path to '' as $$
declare v_trx text; v_id uuid; v_t text;
begin
  select p.title into v_t from public.products p
   where p.id in (select (e->>'product_id')::uuid from jsonb_array_elements(coalesce(p_items,'[]'::jsonb)) e)
     and p.sold_out_date = (now() at time zone 'Asia/Dhaka')::date limit 1;
  if v_t is not null and (p_slot at time zone 'Asia/Dhaka')::date = (now() at time zone 'Asia/Dhaka')::date then
    raise exception '"%" আজ শেষ হয়ে গেছে, কালকের স্লট বেছে নিন বা কার্ট থেকে সরান', v_t;
  end if;
  v_trx := public._check_payment(p_seller_id, p_payment_method, p_payer_number, p_trx_id);
  v_id := public._place_order_v1(p_seller_id, p_items, p_payment_method, p_address, p_area, p_slot, p_buyer_name, p_buyer_phone, p_notes);
  update public.orders set payment_status = 'trx_pending', trx_id = v_trx,
    payer_number = regexp_replace(p_payer_number, '[\s-]', '', 'g') where id = v_id;
  return v_id;
end $$;
revoke all on function public.place_order(uuid,jsonb,text,text,text,timestamptz,text,text,text,text,text) from public, anon;
grant execute on function public.place_order(uuid,jsonb,text,text,text,timestamptz,text,text,text,text,text) to authenticated;
