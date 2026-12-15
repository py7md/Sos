# نشر الموقع على Vercel أو Node/Docker

## نشر على Vercel

المشروع يستخدم Vite للواجهة وExpress لوظائف API. يحوّل `vercel.json` الواجهة إلى ملفات ثابتة في `dist/public`، ويوجّه `/api/*` إلى دالة Express الموجودة في `api/[...path].ts`. يوجّه المسارات مثل `/admin` إلى تطبيق SPA من دون تحويل طلبات API إلى صفحة HTML.

1. ارفع مجلد المشروع إلى مستودع Git أو ارفع ملفات ZIP إلى حسابك ثم فك الضغط وارفعها إلى مستودع خاص.
2. في Vercel اختر **Add New → Project**، واربط المستودع، واجعل **Root Directory** مجلد المشروع الذي يحتوي `vercel.json`.
3. استخدم إعدادات المشروع الموجودة في `vercel.json`: أمر البناء `pnpm build` ومجلد الإخراج `dist/public`. إصدار Node محدد في `package.json` إلى 22.
4. في **Settings → Environment Variables** أضف `DATABASE_URL` و`ADMIN_EMAIL` و`ADMIN_PASSWORD` و`MANUS_JWT_SECRET` لكل بيئة ستستخدمها. أعد النشر بعد حفظ المتغيرات.
5. أنشئ قاعدة MySQL/MariaDB مستضافة تسمح باتصال الوظائف من Vercel. أدخل عنوان الاتصال في `DATABASE_URL` وتأكد من تفعيل TLS إذا طلب مزود القاعدة ذلك.
6. قبل استقبال المستخدمين، شغّل ترحيلات Drizzle مرة واحدة باستخدام اتصال قاعدة البيانات نفسه: `pnpm install --frozen-lockfile` ثم `pnpm db:migrate`. نفّذ الأمر من جهاز موثوق أو خطوة إصدار آمنة، وليس من متصفح المستخدم ولا من كل استدعاء للدالة.
7. اختبر `https://اسم-المشروع.vercel.app/api/health` وتأكد من استجابة HTTP 200، ثم اختبر الصفحة الرئيسية ومساراتها وتسجيل دخول الإدارة والعمليات التي تعتمد على قاعدة البيانات.

أنشئ `MANUS_JWT_SECRET` عشوائيًا وفريدًا، مثلًا عبر `openssl rand -base64 48`. لا تضع كلمات المرور أو عناوين قواعد البيانات السرية داخل ملفات المصدر، أو ضمن ZIP، أو في متغيرات `VITE_*`. لا تغيّر مفتاح الجلسات بعد الإطلاق إلا إذا كنت تقبل إبطال الجلسات الحالية.

ميزات الذكاء الاصطناعي والصوت والخرائط التي تعتمد على خدمات Manus قد تحتاج `MANUS_API_URL` و`MANUS_API_KEY` و`MANUS_PROJECT_ID`. أضفها كمتغيرات سرية فقط عند استخدام تلك الميزات وبوجود اعتماد صالح. المتغيران `MANUS_OAUTH_API_URL` و`OWNER_OPEN_ID` اختياريان لمسار OAuth المعني.

### متطلبات لا يوفرها ملف ZIP

لا تتضمن الحزمة حساب Vercel أو قاعدة بيانات أو بيانات دخول المالك أو أي أسرار. الموقع لا يعمل بكامل وظائفه قبل إعداد قاعدة البيانات والمتغيرات وتشغيل الترحيلات. لا يمكن ضمان نشر مباشر أو اختبار اتصال قاعدة بياناتك دون صلاحية حساب الاستضافة والموارد الخارجية.

## تشغيل محلي للتطوير

يتطلب Node.js 22 وpnpm 10.18.0. انسخ `.env.example` إلى `.env` وأدخل إعدادات قاعدة بيانات تطويرية. ثم نفّذ:

```sh
pnpm install --frozen-lockfile
pnpm db:migrate
pnpm dev
```

لا تستخدم بيانات قاعدة الإنتاج في بيئة تطوير غير موثوقة.

## نشر على خدمة Node.js أو Docker

المشروع يحافظ على مدخل Node المحلي في `server/_core/index.ts`، ويمكن تشغيله على استضافة Node.js أو Docker إذا كانت هذه الخيارات أنسب من Vercel. تحتاج هذه الطرق أيضًا إلى قاعدة MySQL/MariaDB دائمة ومتغيرات البيئة نفسها.

لبناء وتشغيل Node.js:

```sh
pnpm install --frozen-lockfile
pnpm build
NODE_ENV=production pnpm start
```

للـDocker:

```sh
docker build -t tawarinet:latest .
docker run --rm -p 3000:3000 \
  -e NODE_ENV=production \
  -e PORT=3000 \
  -e DATABASE_URL="$DATABASE_URL" \
  -e ADMIN_EMAIL="$ADMIN_EMAIL" \
  -e ADMIN_PASSWORD="$ADMIN_PASSWORD" \
  -e MANUS_JWT_SECRET="$MANUS_JWT_SECRET" \
  tawarinet:latest
```

مرّر الأسرار من إعدادات الاستضافة أو مدير أسرار، ولا تضعها في Dockerfile أو صورة منشورة. شغّل `pnpm db:migrate` مرة واحدة كخطوة إصدار آمنة قبل استقبال الزيارات.

## الملفات المهمة

- `vercel.json`: إعداد Vercel وإعادة توجيه مسارات SPA.
- `api/[...path].ts`: نقطة دخول Express serverless لمسارات API.
- `server/_core/application.ts`: تعريف مسارات التطبيق المشترك بين Vercel والخادم المحلي.
- `package.json` و`pnpm-lock.yaml`: أوامر المشروع والاعتماديات المقفلة.
- `.env.example`: أسماء المتغيرات وقيم توضيحية غير حقيقية.
- `drizzle/`: مخطط قاعدة البيانات وترحيلاتها.
