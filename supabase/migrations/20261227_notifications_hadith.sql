-- Notifications du hadith du jour : abonnements des téléphones (adresse de notification + 2 clés, aucun nom ni e-mail),
-- journal des envois (une ligne par jour) et clés de signature VAPID. Accès réservé aux fonctions (clé de service) : RLS activée, aucune règle publique.
create table public.push_abonnements (
  id bigint generated always as identity primary key,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_id uuid,
  cree_le timestamptz not null default now()
);
create table public.push_envois (
  jour date primary key,
  envoyes int not null default 0,
  supprimes int not null default 0,
  echecs int not null default 0,
  cree_le timestamptz not null default now()
);
create table public.push_config (
  id int primary key check (id = 1),
  cle_publique text not null,
  cle_privee text not null
);
alter table public.push_abonnements enable row level security;
alter table public.push_envois enable row level security;
alter table public.push_config enable row level security;
revoke all on public.push_abonnements, public.push_envois, public.push_config from anon, authenticated;
