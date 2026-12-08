-- পণ্যবাড়ি · ঘরে বানানো সব ধরনের পণ্যের ক্যাটাগরি
-- Supabase Dashboard → SQL Editor-এ চালান। আবার চালালেও সমস্যা নেই (একই slug থাকলে বাদ যায়)।
insert into public.categories (slug, name_bn, name_en, emoji, sort_order) values
  ('nakshi-kantha', 'নকশিকাঁথা ও সেলাই',      'Nakshi Kantha & Sewing',   '🧵', 7),
  ('gohona',        'হাতে বানানো গয়না',       'Handmade Jewelry',          '💍', 8),
  ('boutique',      'পোশাক ও বুটিক',          'Clothing & Boutique',       '👗', 9),
  ('home-decor',    'ঘর সাজানো',              'Home Decor',                '🏺', 10),
  ('soap-candle',   'সাবান, মোমবাতি ও প্রসাধন', 'Soap, Candles & Beauty',   '🕯️', 11),
  ('mati-bash-bet', 'মাটি, বাঁশ ও বেতের কাজ',  'Clay, Bamboo & Cane',       '🧺', 12)
on conflict (slug) do nothing;
