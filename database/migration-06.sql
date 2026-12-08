-- পণ্যবাড়ি migration-6: অভিযোগ/রিপোর্ট, প্রিয় তালিকা, শর্তাবলিতে সম্মতি
-- Supabase SQL Editor-এ পুরোটা একবারে চালান। আগের migration-5 চালানো থাকতে হবে। আবার চালালেও সমস্যা নেই।

-- ===== ১. অভিযোগ (রিপোর্ট) =====
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  seller_id uuid not null,
  reason text not null check (reason in ('not_delivered','bad_quality','wrong_item','late','hygiene','behavior','other')),
  details text not null default '',
  status text not null default 'open' check (status in ('open','resolved','rejected')),
  seller_reply text,
  admin_note text,
  refunded boolean not null default false,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create unique index if not exists reports_order_uidx on public.reports(order_id);
create index if not exists reports_seller_idx on public.reports(seller_id, created_at desc);
create index if not exists reports_status_idx on public.reports(status, created_at desc);
alter table public.reports enable row level security;

drop policy if exists reports_read on public.reports;
create policy reports_read on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or seller_id = (select auth.uid()) or (select public.is_admin()));
-- লেখা/বদলানো শুধু নিচের ফাংশন দিয়ে, সরাসরি insert/update নিষেধ

-- ক্রেতা অভিযোগ জানান
create or replace function public.file_report(p_order uuid, p_reason text, p_details text)
returns uuid language plpgsql security definer set search_path to '' as $$
declare v_uid uuid := auth.uid(); o public.orders%rowtype; v_id uuid; a record;
begin
  if v_uid is null then raise exception 'লগইন করুন'; end if;
  select * into o from public.orders where id = p_order;
  if not found or o.buyer_id <> v_uid then raise exception 'অর্ডার পাওয়া যায়নি'; end if;
  if o.status in ('pending','cancelled') then raise exception 'এই অর্ডারে এখন অভিযোগ করা যায় না'; end if;
  if o.created_at < now() - interval '14 days' then raise exception 'অর্ডারের ১৪ দিন পর অভিযোগ করা যায় না'; end if;
  if exists (select 1 from public.reports where order_id = p_order) then raise exception 'এই অর্ডারে আগেই অভিযোগ করা হয়েছে'; end if;
  if length(coalesce(trim(p_details),'')) < 5 then raise exception 'কী সমস্যা হয়েছে একটু লিখে জানান'; end if;
  insert into public.reports(order_id, reporter_id, seller_id, reason, details)
    values (p_order, v_uid, o.seller_id, p_reason, left(trim(p_details), 1000)) returning id into v_id;
  insert into public.notifications(user_id, title, body, link) values
    (o.seller_id, 'অর্ডার #' || o.order_no || '-এ অভিযোগ এসেছে', 'ক্রেতা একটা সমস্যা জানিয়েছেন। আসা অর্ডার থেকে দেখে উত্তর দিন।', '/seller/orders'),
    (v_uid, 'অভিযোগ জমা হয়েছে', 'অর্ডার #' || o.order_no || '-এর অভিযোগ অ্যাডমিন দেখবেন। সিদ্ধান্ত হলে জানানো হবে।', '/orders');
  for a in select id from public.profiles where is_admin loop
    insert into public.notifications(user_id, title, body, link)
      values (a.id, 'নতুন অভিযোগ: অর্ডার #' || o.order_no, left(trim(p_details), 120), '/admin/reports');
  end loop;
  return v_id;
end $$;

-- বিক্রেতা উত্তর দেন
create or replace function public.reply_report(p_report uuid, p_reply text)
returns void language plpgsql security definer set search_path to '' as $$
declare v_uid uuid := auth.uid(); r public.reports%rowtype; n bigint; a record;
begin
  select * into r from public.reports where id = p_report;
  if not found or r.seller_id <> v_uid then raise exception 'অভিযোগ পাওয়া যায়নি'; end if;
  if r.status <> 'open' then raise exception 'এই অভিযোগের সিদ্ধান্ত হয়ে গেছে'; end if;
  if length(coalesce(trim(p_reply),'')) < 2 then raise exception 'উত্তর লিখুন'; end if;
  update public.reports set seller_reply = left(trim(p_reply), 1000) where id = p_report;
  select order_no into n from public.orders where id = r.order_id;
  insert into public.notifications(user_id, title, body, link)
    values (r.reporter_id, 'অভিযোগে বিক্রেতার উত্তর', 'অর্ডার #' || n || ': ' || left(trim(p_reply), 120), '/orders');
  for a in select id from public.profiles where is_admin loop
    insert into public.notifications(user_id, title, body, link)
      values (a.id, 'অভিযোগে বিক্রেতা উত্তর দিয়েছেন', 'অর্ডার #' || n, '/admin/reports');
  end loop;
end $$;

-- অ্যাডমিন সিদ্ধান্ত দেন (দরকার হলে টাকা ফেরত)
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
  if p_status = 'resolved' and coalesce(p_refund,false) and o.payment_status in ('held','released','cod_collected') then
    update public.orders set payment_status = 'refunded' where id = o.id;
    v_ref := true;
  end if;
  update public.reports set status = p_status, admin_note = nullif(left(trim(coalesce(p_note,'')),1000),''),
    refunded = v_ref, resolved_at = now() where id = p_report;
  v_msg := case when v_ref then 'টাকা ফেরত দেওয়া হয়েছে।' when p_status = 'resolved' then 'অভিযোগের সমাধান হয়েছে।' else 'অভিযোগটি গ্রহণ করা হয়নি।' end
           || coalesce(' অ্যাডমিন: ' || nullif(trim(coalesce(p_note,'')),''), '');
  insert into public.notifications(user_id, title, body, link) values
    (r.reporter_id, 'অর্ডার #' || o.order_no || '-এর অভিযোগের সিদ্ধান্ত', v_msg, '/orders'),
    (r.seller_id, 'অর্ডার #' || o.order_no || '-এর অভিযোগের সিদ্ধান্ত', v_msg, '/seller/orders');
end $$;

revoke all on function public.file_report(uuid,text,text) from public, anon;
revoke all on function public.reply_report(uuid,text) from public, anon;
revoke all on function public.admin_resolve_report(uuid,text,text,boolean) from public, anon;
grant execute on function public.file_report(uuid,text,text) to authenticated;
grant execute on function public.reply_report(uuid,text) to authenticated;
grant execute on function public.admin_resolve_report(uuid,text,text,boolean) to authenticated;

-- ===== ২. প্রিয় তালিকা (দোকান বা পণ্য) =====
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  seller_id uuid references public.sellers(id) on delete cascade,
  product_id uuid references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint favorites_one check ((seller_id is null) <> (product_id is null))
);
create unique index if not exists favorites_user_seller_uidx on public.favorites(user_id, seller_id) where seller_id is not null;
create unique index if not exists favorites_user_product_uidx on public.favorites(user_id, product_id) where product_id is not null;
create index if not exists favorites_seller_idx on public.favorites(seller_id);
create index if not exists favorites_product_idx on public.favorites(product_id);
alter table public.favorites enable row level security;
drop policy if exists favorites_own_read on public.favorites;
drop policy if exists favorites_own_insert on public.favorites;
drop policy if exists favorites_own_delete on public.favorites;
create policy favorites_own_read on public.favorites for select to authenticated using (user_id = (select auth.uid()));
create policy favorites_own_insert on public.favorites for insert to authenticated with check (user_id = (select auth.uid()));
create policy favorites_own_delete on public.favorites for delete to authenticated using (user_id = (select auth.uid()));

-- বিক্রেতা দেখেন কতজন তাঁর দোকান আর পণ্য প্রিয় তালিকায় রেখেছেন (কে রেখেছেন সেটা দেখায় না)
create or replace function public.my_fav_stats()
returns table(shop_favs bigint, product_favs bigint) language sql stable security definer set search_path to '' as $$
  select (select count(*) from public.favorites where seller_id = auth.uid()),
         (select count(*) from public.favorites f join public.products p on p.id = f.product_id where p.seller_id = auth.uid())
$$;
revoke all on function public.my_fav_stats() from public, anon;
grant execute on function public.my_fav_stats() to authenticated;

-- ===== ৩. শর্তাবলিতে সম্মতির সময় =====
alter table public.profiles add column if not exists terms_accepted_at timestamptz;
