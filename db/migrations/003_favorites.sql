begin;
create table if not exists user_favorites (
  user_id uuid not null references users (id) on delete cascade,
  slug text not null,
  primary key (user_id, slug)
);
commit;
