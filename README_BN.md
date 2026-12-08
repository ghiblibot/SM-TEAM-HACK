# SM TEAM HACK 🚫

Cloudflare Pages + Workers + D1 ভিত্তিক starter project.

## কী আছে
- Dark neon responsive PWA interface
- Password-only member login এবং আলাদা admin login flow
- Dashboard: latest 10 market periods, signal card, activity panel
- Admin overview, device list, period archive placeholder
- Worker API + D1 schema
- Telegram Support এবং Official Channel links
- PWA manifest এবং service worker

## গুরুত্বপূর্ণ সীমাবদ্ধতা
এটি প্রথম build/starter। WinGo provider API-এর নির্ভরযোগ্য authentication, response format, pagination এবং terms যাচাই না করে live data বা auto-settlement চালু করা হয়নি। ডেমো ফলাফল/সিগন্যালকে বাস্তব বলে দেখানো হয় না। Production চালুর আগে provider API endpoint ও sample response যাচাই করতে হবে।

## Deploy (Cloudflare)
1. GitHub-এ এই ZIP extract করে সব ফাইল upload/commit করুন।
2. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git.
3. Framework preset: None; Build command ফাঁকা; Build output directory: `public`.
4. Worker deploy করতে `wrangler.toml` অনুযায়ী Workers project তৈরি করুন এবং D1 database bind করুন।
5. D1 তৈরি করে `schema.sql` চালান।
6. Worker secrets হিসেবে `MEMBER_PASSWORD`, `ADMIN_PASSWORD`, `SESSION_SECRET` সেট করুন। এগুলো GitHub-এ লিখবেন না।
7. Pages-এর `/api/*` route Worker-এ route/proxy করতে হবে অথবা Pages Functions-এ একই API বসাতে হবে।

## Admin/member password
কোনো default production password দেওয়া নেই। Secret environment variables-এ দিতে হবে। Member login password-only; Admin-এর জন্য আলাদা password দরকার।

## নিরাপত্তা
- এই starter-এ session/token logic আরও harden এবং rate-limit করা দরকার।
- Device model browser থেকে নির্ভুলভাবে পাওয়া যায় না; browser/platform best-effort তথ্যই দেখাতে পারে।
- Cloudflare Free limits ও service availability পরিবর্তন হতে পারে।
