-- 001_auth.sql — пользователи и серверные сессии GameHub.
--
-- Применяется один раз вручную через Neon SQL Editor
-- (см. раздел «Аккаунты» в README.md).
-- Скрипт идемпотентен (if not exists) и не трогает существующие данные.

begin;

-- Пользователи. Email хранится уже нормализованным
-- (trim + lower), это же закреплено ограничением ниже.
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  -- Формат: scrypt$1$N$r$p$<salt>$<hash> — см. src/lib/auth/password.ts.
  password_hash text not null,
  created_at timestamptz not null default now(),
  constraint users_email_key unique (email),
  constraint users_email_normalized check (email = lower(btrim(email))),
  constraint users_email_length check (char_length(email) between 3 and 254),
  constraint users_password_hash_format check (password_hash like 'scrypt$%')
);

-- Сессии. В базе лежит только SHA-256 от токена:
-- сам токен есть только в HttpOnly cookie браузера.
create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  token_hash text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  -- Уникальность даёт и защиту от коллизий, и индекс для поиска сессии.
  constraint sessions_token_hash_key unique (token_hash),
  constraint sessions_token_hash_format check (token_hash ~ '^[0-9a-f]{64}$'),
  constraint sessions_expires_at_after_created check (expires_at > created_at)
);

-- Поиск всех сессий пользователя (пригодится для «выйти везде»).
create index if not exists sessions_user_id_idx on sessions (user_id);
-- Уборка просроченных сессий по времени.
create index if not exists sessions_expires_at_idx on sessions (expires_at);

commit;

-- Уборка истёкших сессий (необязательно, можно запускать вручную или по cron):
--   delete from sessions where expires_at < now();
