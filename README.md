# AI Career Navigator — API

الباك إند للتطبيق: Node.js + Express + SQLite (better-sqlite3). بيقدّم التسجيل والدخول، البروفايل، استخراج مهارات السيرة الذاتية، حساب نسبة التوافق مع الوظائف، خطة التعلم، الاختبارات، والتقديم على الوظائف.

## التشغيل محليًا

```bash
npm install
npm run seed     # مرة واحدة: 8 وظائف/تدريبات تجريبية
npm start        # http://localhost:4000
```

المحرك المشترك (`engine-src/`) هو نفس الكود اللي بيشتغل في الفرونت إند، فالأرقام متسقة في الوضعين.

## متغيرات البيئة

| المتغير | الافتراضي | الوظيفة |
|---|---|---|
| `PORT` | `4000` | منفذ التشغيل |
| `AICN_SECRET` | `dev-secret-change-me` | سر توقيع الـ tokens (لازم يتغيّر في الإنتاج) |
| `DB_PATH` | `./data.db` | مسار ملف قاعدة البيانات |
| `ALLOWED_ORIGIN` | `*` | الأصل المسموح له بالاتصال (الفرونت إند) |

## الـ API

| المسار | الوصف |
|---|---|
| `GET /api/health` | حالة الخدمة وعدد الوظائف |
| `POST /api/auth/signup` / `POST /api/auth/login` | إنشاء حساب / دخول — بيرجّع token |
| `GET /api/me` | بيانات المستخدم الحالي ومهاراته |
| `PUT /api/profile` | تحديث البروفايل |
| `POST /api/cv` | استخراج مهارات السيرة الذاتية وحساب جودتها |
| `GET /api/jobs` / `GET /api/jobs/:id` | الوظائف مرتبة بنسبة التوافق / تفاصيل وظيفة |
| `GET /api/plan` | خطة التعلم المتولدة من الفجوات |
| `GET/POST /api/applications` | التقديمات |
| `GET /api/tests` / `POST /api/tests/:skill/submit` | الاختبارات وتصحيحها |
| `GET /api/company/applicants` | لوحة الشركة: المتقدمون |

المصادقة: `Authorization: Bearer <token>`. كلمات السر بـ scrypt + salt، والـ token HMAC موقّع.

## النشر

فيه `render.yaml` جاهز لـ Render (خطة Free، بدون كارت). ملاحظتان مهمتان:

1. **القرص في الخطة المجانية مؤقت**: ملف SQLite بيتمسح مع أي redeploy أو restart أو spin-down. عشان كده السيرفر بيعمل seed للوظائف تلقائيًا لو الجدول فاضي، لكن بيانات المستخدمين نفسها مش هتعيش على الخطة المجانية. الحلول: قاعدة بيانات مستضافة (مثل Turso — متوافقة مع SQLite) أو Render Postgres المجاني (بينتهي بعد 30 يوم).
2. **Cold start**: الخدمة المجانية بتنام بعد 15 دقيقة بدون ترافيك وبترجع في حوالي دقيقة.

## هيكل المشروع

```
server.js      مسارات الـ API والمصادقة
db.js          مخطط قاعدة البيانات (users, skills, jobs, applications, tests)
seed.js        بيانات الوظائف التجريبية
engine-src/    المحرك المشترك: parseCV, matchJob, buildPlan, scoreTest, readiness
```
