-- Dagplafond voor de chatbot (api/chat.js). Project: lkcfwndigzhzcjnhxcmb (gedeeld).
-- Aangemaakt 08-12-2026, naar het voorbeeld van stolksupport_chat_verbruik.
--
-- Aanleiding: api/chat.js is publiek en had alleen een limiet per Edge-instantie. Vercel
-- draait er meerdere naast elkaar, dus wie van IP wisselt of op een andere instantie landt,
-- kon de bot onbeperkt laten draaien op de Anthropic-rekening. Deze tabel is de enige teller
-- die over alle instanties heen geldt: één rij per dag met het verbruik in dollarcent.
--
-- Alleen de service-sleutel komt erbij (RLS aan, geen policy voor anon of authenticated);
-- staff mag meelezen voor een latere admin-weergave.

begin;

create table if not exists public.stolkwebdesign_chat_verbruik (
  dag date primary key,
  berichten integer not null default 0,
  tokens_in integer not null default 0,
  tokens_uit integer not null default 0,
  kosten_cent numeric(10, 3) not null default 0,
  bijgewerkt timestamptz not null default now()
);

alter table public.stolkwebdesign_chat_verbruik enable row level security;

drop policy if exists "staff leest chatverbruik" on public.stolkwebdesign_chat_verbruik;
create policy "staff leest chatverbruik" on public.stolkwebdesign_chat_verbruik
  for select to authenticated using (public.is_staff());

-- Eén atomaire ophoging per antwoord. Security definer zodat de tabel dicht kan blijven;
-- alleen service_role mag hem aanroepen.
create or replace function public.swd_chat_verbruik_bij(
  p_tokens_in integer,
  p_tokens_uit integer,
  p_kosten_cent numeric
)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  insert into public.stolkwebdesign_chat_verbruik as v (dag, berichten, tokens_in, tokens_uit, kosten_cent)
  values ((now() at time zone 'UTC')::date, 1, greatest(p_tokens_in, 0), greatest(p_tokens_uit, 0), greatest(p_kosten_cent, 0))
  on conflict (dag) do update set
    berichten = v.berichten + 1,
    tokens_in = v.tokens_in + excluded.tokens_in,
    tokens_uit = v.tokens_uit + excluded.tokens_uit,
    kosten_cent = v.kosten_cent + excluded.kosten_cent,
    bijgewerkt = now();
$$;

revoke execute on function public.swd_chat_verbruik_bij(integer, integer, numeric) from public, anon, authenticated;
grant execute on function public.swd_chat_verbruik_bij(integer, integer, numeric) to service_role;

commit;
