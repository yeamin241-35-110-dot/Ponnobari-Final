-- ============================================================
-- পণ্যবাড়ি migration-13: পেমেন্ট সেটিংস
-- ক্রেতার টাকা পণ্যবাড়ির অ্যাকাউন্টে যাবে, কমিশন ৫%।
-- পরে অ্যাডমিন প্যানেলের "সেটিংস" ট্যাব থেকে যেকোনো সময় বদলানো যাবে।
-- ============================================================
insert into public.site_settings (id) values (1) on conflict (id) do nothing;
update public.site_settings
   set platform_bkash = '01844291782',
       platform_nagad = '01303173398',
       payment_mode   = 'platform',
       commission_pct = 5,
       updated_at     = now()
 where id = 1;
select payment_mode, platform_bkash, platform_nagad, commission_pct from public.site_settings where id = 1;
