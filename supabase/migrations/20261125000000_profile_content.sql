-- Profil: hesap silme · İçerik: makaleler ve story'ler (yalnızca onaylı içerik yayınlanır).

/**
 * Hesap silme (App Store 5.1.1(v) zorunluluğu; PO Kararı 1, 19 Ekim 2026).
 * auth.users satırı silinir; profil, döngü, kayıt, rıza ve okuma geçmişi cascade ile silinir.
 */
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  delete from auth.users where id = v_uid;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- İçerik ------------------------------------------------------------------
create type public.content_status as enum ('draft', 'review', 'published', 'archived');

create table public.articles (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null,
  locale        text not null check (locale in ('tr', 'en')),
  category      text not null, -- cycle | pregnancy | perimenopause | relief | nutrition | exercise | pms ...
  modes         public.tracking_mode[] not null default '{cycle,ttc,pregnancy,perimenopause}',
  title         text not null check (char_length(title) between 3 and 140),
  summary       text check (char_length(summary) <= 300),
  body          text not null, -- Markdown
  read_minutes  smallint check (read_minutes between 1 and 60),
  cover_emoji   text,
  status        public.content_status not null default 'draft',
  approved_by   text,          -- ⚕️ uzman adı/unvanı
  approved_at   timestamptz,
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (slug, locale),
  -- Yayın için uzman onayı zorunlu (eski panel kuralı korunur).
  check (status <> 'published' or (approved_by is not null and approved_at is not null and published_at is not null))
);
create index articles_feed_idx on public.articles (locale, category, published_at desc) where status = 'published';

create table public.stories (
  id            uuid primary key default gen_random_uuid(),
  topic         text not null, -- forYou | period101 | pms | nutrition | exercise
  locale        text not null check (locale in ('tr', 'en')),
  modes         public.tracking_mode[] not null default '{cycle,ttc,pregnancy,perimenopause}',
  title         text not null,
  slides        jsonb not null check (jsonb_typeof(slides) = 'array' and jsonb_array_length(slides) between 1 and 10),
  article_id    uuid references public.articles (id) on delete set null, -- "Devamını oku"
  sort          smallint not null default 0,
  status        public.content_status not null default 'draft',
  approved_by   text,
  approved_at   timestamptz,
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  check (status <> 'published' or (approved_by is not null and approved_at is not null and published_at is not null))
);

create table public.story_views (
  user_id   uuid not null references auth.users (id) on delete cascade,
  story_id  uuid not null references public.stories (id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (user_id, story_id)
);

create trigger articles_updated_at before update on public.articles for each row execute function public.set_updated_at();

alter table public.articles    enable row level security;
alter table public.stories     enable row level security;
alter table public.story_views enable row level security;

-- Yayınlanmış içerik herkese açık (giriş yapmamış dahil); taslaklar görünmez.
create policy "articles: yayındakiler okunur" on public.articles for select to anon, authenticated
  using (status = 'published' and published_at <= now());
create policy "stories: yayındakiler okunur" on public.stories for select to anon, authenticated
  using (status = 'published' and published_at <= now());
create policy "story_views: sahibi yönetir" on public.story_views for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select on public.articles, public.stories to anon, authenticated;
grant select, insert, delete on public.story_views to authenticated;
revoke insert, update, delete on public.articles, public.stories from anon, authenticated;
