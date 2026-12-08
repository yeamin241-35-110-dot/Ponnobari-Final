-- পণ্যবাড়ি · ডিজাইন আপডেট: রাঁধুনির নাম
-- Supabase Dashboard → SQL Editor-এ চালান। আবার চালালেও সমস্যা নেই।
alter table public.sellers add column if not exists cook_name text
  check (cook_name is null or char_length(cook_name) <= 60);
