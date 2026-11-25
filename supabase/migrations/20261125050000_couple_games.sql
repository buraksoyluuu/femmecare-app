-- 13a–c / C1–C3 çift oyunları (+18 isteğe bağlı modül). ⚖️ Yaş beyanı ve karşılıklı rıza zorunlu.
-- Kart içerikleri istemcide (deste + anahtar); sunucu yalnızca kim, hangi kartı, ne zaman gönderdi bilgisini tutar.

create table public.couple_game_optins (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  age18       boolean not null check (age18),
  share       boolean not null check (share),
  notify      boolean not null default true,
  accepted_at timestamptz not null default now()
);

create table public.couple_cards (
  id         uuid primary key default gen_random_uuid(),
  from_user  uuid not null references auth.users (id) on delete cascade,
  to_user    uuid not null references auth.users (id) on delete cascade,
  deck       text not null check (deck in ('romance', 'empathy', 'truth')),
  card_key   text not null check (card_key ~ '^[a-z0-9_]{1,40}$'),
  reaction   text check (reaction in ('love', 'laugh', 'later', 'done')),
  sent_at    timestamptz not null default now(),
  reacted_at timestamptz
);
create index couple_cards_to_idx on public.couple_cards (to_user, sent_at desc);

create table public.mood_guesses (
  id        uuid primary key default gen_random_uuid(),
  guesser   uuid not null references auth.users (id) on delete cascade,
  target    uuid not null references auth.users (id) on delete cascade,
  guess     text not null check (guess in ('good', 'sensitive', 'crampy', 'tired', 'irritable', 'energetic')),
  actual    text check (actual in ('good', 'sensitive', 'crampy', 'tired', 'irritable', 'energetic')),
  for_date  date not null default current_date,
  created_at timestamptz not null default now(),
  unique (guesser, for_date)
);

alter table public.couple_game_optins enable row level security;
alter table public.couple_cards enable row level security;
alter table public.mood_guesses enable row level security;
-- Doğrudan erişim yok; yalnızca aşağıdaki security definer fonksiyonları.

create function public.my_partner_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select partner_id from public.partner_links where user_id = auth.uid()
$$;

/** Durum: ben ve partnerim katıldık mı? Kartlarım ve bugünkü tahmin. */
create function public.couple_games_status() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_p uuid := public.my_partner_id();
begin
  return jsonb_build_object(
    'linked', v_p is not null,
    'me', exists (select 1 from public.couple_game_optins where user_id = v_uid),
    'partner', v_p is not null and exists (select 1 from public.couple_game_optins where user_id = v_p),
    'inbox', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'deck', c.deck, 'card_key', c.card_key, 'reaction', c.reaction, 'sent_at', c.sent_at) order by c.sent_at desc)
                         from (select * from public.couple_cards where to_user = v_uid order by sent_at desc limit 20) c), '[]'),
    'sent', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'deck', c.deck, 'card_key', c.card_key, 'reaction', c.reaction, 'sent_at', c.sent_at) order by c.sent_at desc)
                        from (select * from public.couple_cards where from_user = v_uid order by sent_at desc limit 20) c), '[]'),
    'guess_today', (select jsonb_build_object('guess', g.guess, 'actual', g.actual) from public.mood_guesses g where g.guesser = v_uid and g.for_date = current_date),
    'partner_guess_today', (select jsonb_build_object('guess', g.guess, 'actual', g.actual) from public.mood_guesses g where g.target = v_uid and g.for_date = current_date)
  );
end $$;

create function public.couple_games_optin(p_age18 boolean, p_share boolean, p_notify boolean default true) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or not public.is_account(v_uid) then return jsonb_build_object('ok', false, 'code', 'account_required'); end if;
  if not coalesce(p_age18, false) or not coalesce(p_share, false) then return jsonb_build_object('ok', false, 'code', 'consent_required'); end if;
  insert into public.couple_game_optins (user_id, age18, share, notify) values (v_uid, true, true, coalesce(p_notify, true))
  on conflict (user_id) do update set notify = excluded.notify;
  return jsonb_build_object('ok', true);
end $$;

create function public.couple_games_optout() returns void
language sql security definer set search_path = '' as $$
  delete from public.couple_game_optins where user_id = auth.uid();
$$;

create function public.send_couple_card(p_deck text, p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_p uuid := public.my_partner_id();
begin
  if v_p is null then return jsonb_build_object('ok', false, 'code', 'no_partner'); end if;
  if not exists (select 1 from public.couple_game_optins where user_id = v_uid)
     or not exists (select 1 from public.couple_game_optins where user_id = v_p) then
    return jsonb_build_object('ok', false, 'code', 'consent_required');
  end if;
  if (select count(*) from public.couple_cards where from_user = v_uid and sent_at > now() - interval '1 day') >= 10 then
    return jsonb_build_object('ok', false, 'code', 'rate');
  end if;
  insert into public.couple_cards (from_user, to_user, deck, card_key) values (v_uid, v_p, p_deck, p_key);
  return jsonb_build_object('ok', true);
end $$;

create function public.react_couple_card(p_id uuid, p_reaction text) returns void
language sql security definer set search_path = '' as $$
  update public.couple_cards set reaction = p_reaction, reacted_at = now() where id = p_id and to_user = auth.uid();
$$;

/** C3: partnerimin bugünkü ruh halini tahmin et. Partner kendi gerçek halini yanıtlayınca sonuç iki tarafa görünür. */
create function public.guess_partner_mood(p_guess text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_p uuid := public.my_partner_id();
begin
  if v_p is null then return jsonb_build_object('ok', false, 'code', 'no_partner'); end if;
  if not exists (select 1 from public.couple_game_optins where user_id = v_uid)
     or not exists (select 1 from public.couple_game_optins where user_id = v_p) then
    return jsonb_build_object('ok', false, 'code', 'consent_required');
  end if;
  insert into public.mood_guesses (guesser, target, guess) values (v_uid, v_p, p_guess)
  on conflict (guesser, for_date) do update set guess = excluded.guess;
  return jsonb_build_object('ok', true);
end $$;

create function public.answer_my_mood(p_actual text) returns void
language sql security definer set search_path = '' as $$
  update public.mood_guesses set actual = p_actual where target = auth.uid() and for_date = current_date;
$$;

-- Partner bağlantısı kalkınca oyun verisi de temizlenir (karşılıklı rıza bağlantıya bağlı).
create function public.couple_cleanup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.couple_cards where (from_user = old.user_id and to_user = old.partner_id) or (from_user = old.partner_id and to_user = old.user_id);
  delete from public.mood_guesses where (guesser = old.user_id and target = old.partner_id) or (guesser = old.partner_id and target = old.user_id);
  return old;
end $$;
create trigger partner_links_couple_cleanup after delete on public.partner_links for each row execute function public.couple_cleanup();

grant execute on function public.couple_games_status(), public.couple_games_optin(boolean, boolean, boolean), public.couple_games_optout(),
  public.send_couple_card(text, text), public.react_couple_card(uuid, text), public.guess_partner_mood(text), public.answer_my_mood(text) to authenticated;
revoke execute on function public.my_partner_id() from anon;
