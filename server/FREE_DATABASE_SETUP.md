# راه‌اندازی رایگان دیتابیس

برای جلوگیری از اتصال به دیتابیس آکادمی، یک دیتابیس مستقل بسازید.

## گزینهٔ پیشنهادی: Neon Free
1. به https://neon.tech بروید و با ایمیل خود وارد شوید.
2. یک Project با نام `fire-shiraz-volunteers` بسازید.
3. در بخش Connect، مقدار **Pooled connection string** را کپی کنید.
4. آن را فقط در Render Dashboard و بخش Environment سرویس API با نام `DATABASE_URL` قرار دهید. مقدار را در چت یا GitHub قرار ندهید.

## Secretهای API
در Render برای سرویس API این متغیرها را تنظیم کنید:
- `DATABASE_URL`: مقدار Neon
- `JWT_SECRET`: یک رشته تصادفی طولانی
- `NATIONAL_ID_ENCRYPTION_KEY`: دقیقاً ۶۴ رقم hex (۳۲ بایت)
- `ADMIN_EMAIL`: ایمیل مدیر
- `ADMIN_PASSWORD`: رمز قوی مدیر
- `FRONTEND_ORIGIN`: `https://fire-shiraz-volunteers-web.onrender.com`
- `NODE_ENV`: `production`

سپس Build Command:
`npm install && npx prisma generate && npx prisma migrate deploy`

و Start Command:
`node src/server.js`

پس از Deploy مسیر `/api/health` را بررسی کنید. رمزها و connection string را هرگز در commit ذخیره نکنید.
