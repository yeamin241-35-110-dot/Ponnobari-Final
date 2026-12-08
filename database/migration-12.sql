-- ============================================================
-- পণ্যবাড়ি migration-12: ফাংশনের অনুমতি শক্ত করা (শেষ নিরাপত্তা ধাপ)
-- লগইন না করা কেউ (anon) আর কোনো SECURITY DEFINER ফাংশন ডাকতে পারবে না।
-- ট্রিগার ফাংশন সরাসরি কেউই ডাকতে পারবে না (ট্রিগার আগের মতোই চলবে)।
-- is_admin() খোলা থাকে, কারণ নিরাপত্তা নিয়মে (RLS) এটা লাগে। আবার চালালেও সমস্যা নেই।
-- ============================================================
do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as f, t.typname = 'trigger' as is_trg, p.proname
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      join pg_type t on t.oid = p.prorettype
     where n.nspname = 'public' and p.prosecdef and p.prokind = 'f'
  loop
    if r.proname = 'is_admin' then continue; end if;
    execute format('revoke execute on function %s from public, anon', r.f);
    if r.is_trg then
      execute format('revoke execute on function %s from authenticated', r.f);
    else
      execute format('grant execute on function %s to authenticated', r.f);
    end if;
  end loop;
end $$;

-- ভবিষ্যতে নতুন ফাংশন বানালেও যেন anon নিজে থেকে অনুমতি না পায়
alter default privileges in schema public revoke execute on functions from public, anon;

-- ছোট পারফরম্যান্স ঠিক: যেসব foreign key-তে index ছিল না, আর একটা ডুপ্লিকেট index
create index if not exists coupons_seller_idx on public.coupons (seller_id);
create index if not exists product_reviews_buyer_idx on public.product_reviews (buyer_id);
create index if not exists reports_reporter_idx on public.reports (reporter_id);
create index if not exists seller_payouts_seller_idx on public.seller_payouts (seller_id);
create index if not exists tiffin_subs_plan_idx on public.tiffin_subscriptions (plan_id);
drop index if exists public.notifications_user_id_created_at_idx;
