# ستامب (Stamp)

كارت ولاء رقمي للكافيهات والمحلات الصغيرة في مصر — بدون تطبيق، وبدون ورق.

## التشغيل محليًا

1. انسخ ملف البيئة:
   ```bash
   cp .env.example .env.local
   ```
2. أنشئ مشروعًا جديدًا على [Supabase](https://supabase.com) وشغّل الملفات بالترتيب في **SQL Editor**:
   - `supabase/schema.sql`
   - `supabase/seed.sql`
3. املأ القيم في `.env.local` ثم شغّل:
   ```bash
   npm install
   npm run dev
   ```
4. افتح `http://localhost:3000`.

## متغيرات البيئة

| المتغير | الغرض |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | رابط مشروع Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | مفتاح Anon العام من إعدادات API في Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | مفتاح Service Role (يُستخدم في السيرفر فقط، لا يصل للمتصفح أبدًا) |
| `NEXT_PUBLIC_SITE_URL` | رابط الموقع (مثال: `http://localhost:3000` أو الدومين الفعلي) |
| `STAFF_SESSION_SECRET` | نص عشوائي لتوقيع كوكي جلسة الموظف (HMAC-SHA256) |
| `GOOGLE_WALLET_ISSUER_ID` | رقم الـ Issuer ID من Google Pay & Wallet Console (اختياري) |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | إيميل حساب الخدمة من Google Cloud (اختياري) |
| `GOOGLE_PRIVATE_KEY` | المفتاح الخاص لحساب الخدمة بصيغة PEM (اختياري) |

> **ملاحظة:** إذا لم تضف متغيرات Google Wallet، يعمل التطبيق بالكامل في وضع بطاقة المتصفح (`/c/[token]`) بدون أي أخطاء.

## الحصول على Google Wallet Issuer ID

1. افتح [Google Pay & Wallet Console](https://pay.google.com/business/console) وأنشئ حسابًا، ثم انسخ **Issuer ID**.
2. من [Google Cloud Console](https://console.cloud.google.com)، فعّل **Google Wallet API**، وأنشئ **Service Account** مع مفتاح JSON.
3. أضف إيميل الـ Service Account في Google Wallet Console كـ **Developer**.
4. ضع `GOOGLE_WALLET_ISSUER_ID` و`GOOGLE_SERVICE_ACCOUNT_EMAIL` و`GOOGLE_PRIVATE_KEY` في `.env.local`.
5. **تنبيه النشر:** حتى تحصل على موافقة النشر (Publishing Access) من Google، سيظهر على كل كارت علامة `[TEST ONLY]`. التحويل للإنتاج يتم بتغيير متغيرات البيئة فقط.

## النشر على Cloudflare Workers

يستخدم المشروع `@opennextjs/cloudflare` (وليس `@cloudflare/next-on-pages` المتوقف):

```bash
npm install -D @opennextjs/cloudflare wrangler
npx opennextjs-cloudflare build
npx opennextjs-cloudflare deploy
```

> **ملاحظة أمنية:** في الإنتاج، يُنصح بنقل Rate Limiting من الذاكرة المحلية في Route Handlers إلى **Cloudflare Rate Limiting** لحماية `/api/join` و`/api/staff/search` و`/api/staff/session`.

## التحقق من عدم تكرار الستامب (Idempotency)

يمكن التحقق في SQL بعد نقرتين سريعتين على `+ ستامب` أن هناك صفًا واحدًا فقط في `stamp_events`:

```sql
select id, member_id, kind, delta, idempotency_key, created_at
from public.stamp_events
where member_id = '<member-uuid>'
order by created_at desc
limit 5;
```

## ما لم يُبنَ عمدًا في هذه النسخة

- Apple Wallet
- إرسال رسائل WhatsApp أو SMS
- المدفوعات الإلكترونية
- حسابات متعددة للموظفين (كود واحد للمحل يكفي)

## لما يبقى فيه تعاقد Paymob
عند التعاقد الفعلي مع Paymob لتفعيل الدفع الأونلاين التلقائي، أضف المتغيرات التالية في `.env.local` وVercel Environment Variables:
- `PAYMOB_API_KEY`
- `PAYMOB_INTEGRATION_ID`
- `PAYMOB_HMAC_SECRET`

ثم اربط مسار `/pay` ببوابة Paymob iFrame وwebhook التحقق من الـ HMAC.
