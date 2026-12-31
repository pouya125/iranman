# سامانه واحد مشارکت‌های مردمی آتش‌نشانی شیراز

MVP فول‌استک RTL برای ثبت‌نام و مدیریت داوطلبان، جوان‌یاران زیر ۱۵ سال، کارت عضویت و دوره‌های مهارتی.

## بخش‌ها
- ثبت‌نام عمومی داوطلب: کد ملی، نام، سن، تلفن و نشانی
- پنل مدیر: تأیید/رد داوطلب، جست‌وجو، کارت عضویت، دوره‌ها و گزارش
- پنل داوطلب: وضعیت عضویت، کارت عضویت و دوره‌های C/B/A
- رمز عبور با bcrypt و کد ملی با AES-256-GCM رمزنگاری می‌شود؛ در فهرست‌ها کد ملی کامل نمایش داده نمی‌شود.
- مدل دادهٔ Prisma/PostgreSQL برای استفادهٔ واقعی

## اجرا
```bash
cd server
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run seed
npm start
```
سپس `index.html` را با یک static server باز کنید و `API_BASE` داخل فایل را به آدرس API تغییر دهید.

قبل از استقرار، مقدارهای `DATABASE_URL`, `JWT_SECRET`, `NATIONAL_ID_ENCRYPTION_KEY`, `ADMIN_EMAIL` و `ADMIN_PASSWORD` را فقط در Secretهای سرویس تنظیم کنید. هیچ رمز پیش‌فرضی در مخزن وجود ندارد.
