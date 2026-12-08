-- পণ্যবাড়ি migration-5: সবার জন্য নোটিফিকেশন + অ্যাডমিন টুল
-- Supabase SQL Editor-এ পুরোটা একবারে রান করুন। আবার রান করলেও সমস্যা নেই।

-- ১) অর্ডার হলে ক্রেতাও কনফার্মেশন পাবে
create or replace function public.on_order_created()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_shop text;
begin
  select shop_name into v_shop from public.sellers where id = new.seller_id;
  perform public.notify_user(new.seller_id, 'নতুন অর্ডার #' || new.order_no,
    coalesce(nullif(new.buyer_name, ''), 'ক্রেতা') || ' · ৳' || new.total::text, '/seller/orders');
  perform public.notify_user(new.buyer_id, 'অর্ডার #' || new.order_no || ' দেওয়া হয়েছে',
    coalesce(v_shop, 'দোকান') || ' আপনার অর্ডার পেয়েছে · ৳' || new.total::text, '/orders');
  return null;
end $$;

-- ২) রিভিউ পেলে বিক্রেতা জানবে
create or replace function public.on_review_created()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.seller_id is null then return null; end if;
  perform public.notify_user(new.seller_id, 'নতুন রিভিউ: ' || repeat('★', new.rating),
    coalesce(nullif(new.reviewer_name, ''), 'একজন ক্রেতা') || coalesce(': ' || left(new.comment, 80), ''), '/seller');
  return null;
end $$;
drop trigger if exists trg_review_created on public.reviews;
create trigger trg_review_created after insert on public.reviews
  for each row execute function public.on_review_created();

-- ৩) অ্যাডমিন রিভিউ মুছলে ক্রেতা জানবে
create or replace function public.on_review_deleted()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.buyer_id is not null and auth.uid() is distinct from old.buyer_id then
    perform public.notify_user(old.buyer_id, 'আপনার একটি রিভিউ সরানো হয়েছে',
      'নীতিমালার সাথে না মেলায় অ্যাডমিন রিভিউটি সরিয়েছেন', '/orders');
  end if;
  return null;
end $$;
drop trigger if exists trg_review_deleted on public.reviews;
create trigger trg_review_deleted after delete on public.reviews
  for each row execute function public.on_review_deleted();

-- ৪) অফার গৃহীত বা বাতিল হলে বিক্রেতা জানবে
create or replace function public.on_offer_status_changed()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_title text;
begin
  select title into v_title from public.custom_requests where id = new.request_id;
  if new.status = 'accepted' then
    perform public.notify_user(new.seller_id, 'আপনার অফার গৃহীত হয়েছে!', coalesce(v_title, '') || ' · অর্ডার তৈরি হয়েছে', '/seller/orders');
  elsif new.status = 'rejected' then
    perform public.notify_user(new.seller_id, 'ক্রেতা অন্য অফার নিয়েছেন', coalesce(v_title, ''), '/requests');
  end if;
  return null;
end $$;
drop trigger if exists trg_offer_status on public.request_offers;
create trigger trg_offer_status after update of status on public.request_offers
  for each row when (old.status is distinct from new.status) execute function public.on_offer_status_changed();

-- ৫) নতুন দোকান খুললে বিক্রেতা স্বাগত বার্তা পাবে, সব অ্যাডমিন যাচাইয়ের নোটিফিকেশন পাবে
create or replace function public.on_seller_created()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.notify_user(new.id, 'আপনার দোকান "' || new.shop_name || '" খোলা হয়েছে',
    'এখন পণ্য, মিল সার্ভিস প্ল্যান আর আজকের হাঁড়ি দিতে পারবেন', '/seller');
  insert into public.notifications (user_id, title, body, link)
  select p.id, 'নতুন দোকান যাচাইয়ের অপেক্ষায়', new.shop_name || coalesce(' · ' || new.area, ''), '/admin'
  from public.profiles p where p.is_admin and p.id <> new.id;
  return null;
end $$;
drop trigger if exists trg_seller_created on public.sellers;
create trigger trg_seller_created after insert on public.sellers
  for each row execute function public.on_seller_created();

-- ৬) অ্যাডমিন দোকান বন্ধ/চালু করলে বিক্রেতা জানবে
create or replace function public.on_seller_active_changed()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is distinct from new.id then
    perform public.notify_user(new.id,
      case when new.is_active then 'আপনার দোকান আবার চালু করা হয়েছে' else 'অ্যাডমিন আপনার দোকান সাময়িক বন্ধ করেছেন' end,
      null, '/seller');
  end if;
  return null;
end $$;
drop trigger if exists trg_seller_active on public.sellers;
create trigger trg_seller_active after update of is_active on public.sellers
  for each row when (old.is_active is distinct from new.is_active) execute function public.on_seller_active_changed();

-- ৭) অ্যাডমিন পণ্য সরালে বিক্রেতা জানবে
create or replace function public.on_product_deleted()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.seller_id is not null and auth.uid() is distinct from old.seller_id then
    perform public.notify_user(old.seller_id, 'আপনার পণ্য "' || old.title || '" সরানো হয়েছে',
      'নীতিমালার সাথে না মেলায় অ্যাডমিন পণ্যটি সরিয়েছেন', '/seller');
  end if;
  return null;
end $$;
drop trigger if exists trg_product_deleted on public.products;
create trigger trg_product_deleted after delete on public.products
  for each row execute function public.on_product_deleted();

-- ৮) নতুন অ্যাকাউন্টে স্বাগত বার্তা
create or replace function public.on_profile_created()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.notify_user(new.id, 'পণ্যবাড়িতে স্বাগতম!',
    'প্রোফাইলে ফোন, ঠিকানা আর লোকেশন দিন, তাহলে আপনার ক্যাম্পাসের কাছের দোকান আগে দেখাবে', '/profile');
  return null;
end $$;
drop trigger if exists trg_profile_created on public.profiles;
create trigger trg_profile_created after insert on public.profiles
  for each row execute function public.on_profile_created();

-- ৯) অ্যাডমিন: ঘোষণা পাঠানো (সবাই / শুধু ক্রেতা / শুধু বিক্রেতা)
create or replace function public.admin_broadcast(p_title text, p_body text, p_target text default 'all')
returns integer language plpgsql security definer set search_path = '' as $$
declare v_n integer;
begin
  if not public.is_admin() then raise exception 'শুধু অ্যাডমিন এটা করতে পারেন'; end if;
  if coalesce(trim(p_title), '') = '' then raise exception 'শিরোনাম দিন'; end if;
  if p_target not in ('all', 'buyers', 'sellers') then raise exception 'কাদের পাঠাবেন সঠিক নয়'; end if;
  insert into public.notifications (user_id, title, body, link)
  select p.id, '📢 ' || trim(p_title), nullif(trim(p_body), ''), '/notif'
  from public.profiles p
  where p_target = 'all'
     or (p_target = 'sellers' and exists (select 1 from public.sellers s where s.id = p.id))
     or (p_target = 'buyers' and not exists (select 1 from public.sellers s where s.id = p.id));
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- ১০) অ্যাডমিন: অন্য কাউকে অ্যাডমিন বানানো বা সরানো
create or replace function public.admin_set_admin(p_user uuid, p_value boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'শুধু অ্যাডমিন এটা করতে পারেন'; end if;
  if p_user = auth.uid() and not p_value then raise exception 'নিজেকে অ্যাডমিন থেকে সরানো যাবে না'; end if;
  update public.profiles set is_admin = p_value where id = p_user;
  perform public.notify_user(p_user,
    case when p_value then 'আপনাকে অ্যাডমিন করা হয়েছে' else 'আপনার অ্যাডমিন অনুমতি সরানো হয়েছে' end, null, '/profile');
end $$;

-- সাধারণ ইউজার যেন নিজেকে অ্যাডমিন বানাতে না পারে (profiles_update দিয়ে is_admin বদলানো বন্ধ)
create or replace function public.protect_profile_admin()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.is_admin := old.is_admin;
  end if;
  return new;
end $$;
drop trigger if exists trg_protect_profile_admin on public.profiles;
create trigger trg_protect_profile_admin before update on public.profiles
  for each row execute function public.protect_profile_admin();

revoke execute on function public.admin_broadcast(text, text, text) from anon;
revoke execute on function public.admin_set_admin(uuid, boolean) from anon;

-- ১১) রিয়েলটাইম: নতুন নোটিফিকেশন আসলে পেজ রিফ্রেশ ছাড়াই দেখাবে
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications') then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

create index if not exists notifications_user_created_idx on public.notifications (user_id, created_at desc);
