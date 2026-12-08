# সাইট লাইভ করা

তিনজনের অংশ রিপোতে যোগ হওয়ার পরেই লাইভ করবেন। কোনো একটা অংশ না থাকলে সাইট ঠিকমতো খুলবে না।

## Vercel দিয়ে (ফ্রি)

1. vercel.com এ গিয়ে **Continue with GitHub** দিয়ে লগইন করুন।
2. **Add New → Project** চাপুন। তালিকা থেকে `Ponnobari-Final` রিপোর পাশে **Import** চাপুন।
3. Framework Preset: **Other**। Build Command আর Output Directory খালি রাখুন।
4. **Deploy** চাপুন। এক মিনিটের মধ্যে একটা লিংক পাবেন, যেমন `ponnobari-final.vercel.app`।
5. এরপর থেকে `main` ব্রাঞ্চে কিছু যোগ হলে সাইট নিজে থেকেই আপডেট হবে।

## Netlify দিয়ে (বিকল্প)

1. app.netlify.com এ GitHub দিয়ে লগইন করুন।
2. **Add new site → Import an existing project → GitHub** → `Ponnobari-Final` বাছুন।
3. Build command খালি, Publish directory খালি (বা `.`) রাখুন। **Deploy** চাপুন।

## লাইভের পর Supabase-এ লিংক বসানো (জরুরি)

এটা না করলে সাইন আপ আর পাসওয়ার্ড রিসেটের ইমেইলের লিংক ভুল জায়গায় (localhost) নিয়ে যাবে।

1. supabase.com এ আপনার প্রজেক্ট খুলুন।
2. বাঁ দিকে **Authentication → URL Configuration**।
3. **Site URL** এ আপনার লাইভ লিংক দিন, যেমন `https://ponnobari-final.vercel.app`। **Save** চাপুন।
4. **Redirect URLs** এ **Add URL** চেপে দুটো যোগ করুন:
   - `https://ponnobari-final.vercel.app`
   - `https://ponnobari-final.vercel.app/**`
5. পরে নিজের ডোমেইন নিলে সেটাও একইভাবে যোগ করবেন।

## মনে রাখবেন

- কোডে যে `sb_publishable_...` কী আছে, সেটা পাবলিক রাখার জন্যই বানানো। GitHub-এ থাকলে সমস্যা নেই।
- `service_role` বা secret key কখনো কোডে বা GitHub-এ দেবেন না।
