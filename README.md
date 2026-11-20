This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Аккаунты (email + пароль)

Избранное, библиотека и статистика по-прежнему хранятся в `localStorage` браузера.
Аккаунт пока не синхронизирует эти данные — это следующий этап.

Пароли хешируются через `node:crypto` (scrypt, уникальная соль, версионированный
формат `scrypt$1$N$r$p$salt$hash`). Сессии хранятся в PostgreSQL: в базе лежит
только SHA-256 от токена, сам токен — в HttpOnly cookie `gamehub_session`.

### Применение миграции (один раз)

1. Откройте консоль Neon → ваш проект → **SQL Editor**.
2. Скопируйте туда содержимое файла `db/migrations/001_auth.sql` целиком.
3. Нажмите **Run**. Скрипт идемпотентен (`if not exists`) и создаёт только
   новые таблицы `users` и `sessions`; существующие данные не изменяются.
4. Проверьте: `select count(*) from users;` должен вернуть `0`, а не ошибку.

Миграция **не** запускается автоматически ни при сборке, ни при деплое —
её нужно выполнить вручную один раз для каждой базы (локальной и продовой,
если это разные проекты Neon).

Истёкшие сессии перестают работать сразу (проверка `expires_at > now()` в
каждом запросе). Удалить их физически можно вручную:

```sql
delete from sessions where expires_at < now();
```

### Проверка вручную

1. `npm run dev`, открыть <http://localhost:3000/register>, создать аккаунт
   (пароль от 10 символов).
2. Откроется `/account` с вашим email. В DevTools → Application → Cookies
   у `gamehub_session` должны стоять `HttpOnly` и `SameSite=Lax`
   (флаг `Secure` появляется только в production-сборке).
3. Перезагрузите страницу и перейдите на другую вкладку сайта — вход
   сохраняется. Закройте и снова откройте браузер — тоже.
4. Нажмите «Выйти из аккаунта»: cookie исчезает, `/account` снова предлагает войти.
5. Проверьте, что избранное/библиотека/статистика работают как раньше, в том
   числе без входа.

### Пока не реализовано

- подтверждение email и восстановление пароля (нужна отправка писем);
- OAuth и соцвходы;
- ограничение частоты попыток входа (rate limiting) — сейчас его нет;
- синхронизация избранного и библиотеки с аккаунтом;
- «выйти на всех устройствах», автоматическая уборка истёкших сессий по расписанию.


## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
