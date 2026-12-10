-- =====================================================================
-- Espace membres du club de natation Opti-Plus : base de données Supabase
-- À exécuter UNE fois : Supabase → SQL Editor → New query → coller tout → Run.
-- Tout à la fin, remplacez le courriel par le vôtre pour devenir le premier administrateur.
-- =====================================================================

-- ---------- Tables ----------

-- Liste des personnes invitées. Seules ces adresses peuvent créer un compte.
create table if not exists public.invitations (
  courriel   text primary key,
  nom        text not null,
  role       text not null default 'Parent',      -- Parent, Entraîneur, CA, Nageur…
  admin      boolean not null default false,
  canaux     text[] not null default '{}',          -- canaux privés à donner à l'inscription
  created_at timestamptz not null default now()
);

-- Profil de chaque membre (créé automatiquement à la première connexion).
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  nom           text not null,
  courriel      text not null,
  role          text not null default 'Parent',
  admin         boolean not null default false,
  pref_courriel boolean not null default true,
  pref_push     boolean not null default false,
  created_at    timestamptz not null default now()
);

create table if not exists public.channels (
  id          text primary key,                     -- ex. general, ca
  nom         text not null,
  description text not null default '',
  tous        boolean not null default false,       -- true = ouvert à tous les membres
  created_at  timestamptz not null default now()
);

create table if not exists public.channel_members (
  channel_id text not null references public.channels(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  primary key (channel_id, user_id)
);

create table if not exists public.messages (
  id             uuid primary key default gen_random_uuid(),
  channel_id     text not null references public.channels(id) on delete cascade,
  auteur         uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  texte          text not null default '',
  fichier_path   text,
  fichier_nom    text,
  fichier_taille bigint,
  created_at     timestamptz not null default now()
);
create index if not exists messages_channel_idx on public.messages(channel_id, created_at);

create table if not exists public.announcements (
  id             uuid primary key default gen_random_uuid(),
  auteur         uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  titre          text not null,
  texte          text not null default '',
  important      boolean not null default false,
  fichier_path   text,
  fichier_nom    text,
  fichier_taille bigint,
  created_at     timestamptz not null default now()
);

-- Dernière lecture de chaque fil, pour les pastilles « non lus ».
create table if not exists public.reads (
  user_id   uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  cle       text not null,                          -- id du canal, ou 'annonces'
  last_read timestamptz not null default now(),
  primary key (user_id, cle)
);

-- ---------- Fonctions utilitaires (sécurité) ----------

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select admin from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.can_access(cid text) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    public.is_admin()
    or exists (select 1 from public.channels c where c.id = cid and c.tous)
    or exists (select 1 from public.channel_members m where m.channel_id = cid and m.user_id = auth.uid())
  );
$$;

-- Annuaire : noms et rôles seulement (les courriels restent visibles aux administrateurs seulement).
create or replace function public.annuaire()
returns table (id uuid, nom text, role text)
language sql stable security definer set search_path = public as $$
  select p.id, p.nom, p.role from public.profiles p where auth.uid() is not null;
$$;

-- Nombre de messages non lus par fil, pour la personne connectée.
create or replace function public.non_lus()
returns table (cle text, n bigint)
language sql stable set search_path = public as $$
  select m.channel_id, count(*)
    from public.messages m
    left join public.reads r on r.user_id = auth.uid() and r.cle = m.channel_id
   where m.created_at > coalesce(r.last_read, 'epoch') and m.auteur <> auth.uid()
   group by m.channel_id
  union all
  select 'annonces', count(*)
    from public.announcements a
    left join public.reads r on r.user_id = auth.uid() and r.cle = 'annonces'
   where a.created_at > coalesce(r.last_read, 'epoch') and a.auteur <> auth.uid();
$$;

-- Courriels des membres qui veulent recevoir les annonces importantes (administrateurs seulement).
create or replace function public.courriels_annonces()
returns setof text
language sql stable security definer set search_path = public as $$
  select courriel from public.profiles where pref_courriel and public.is_admin();
$$;

-- ---------- Création des comptes : seulement sur invitation ----------

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare inv public.invitations;
begin
  select * into inv from public.invitations where lower(courriel) = lower(new.email);
  if not found then
    raise exception 'Cette adresse n''a pas été invitée par le club.';
  end if;
  insert into public.profiles (id, nom, courriel, role, admin)
  values (new.id, inv.nom, lower(new.email), inv.role, inv.admin);
  insert into public.channel_members (channel_id, user_id)
    select c, new.id from unnest(inv.canaux) c where exists (select 1 from public.channels where id = c)
    on conflict do nothing;
  delete from public.invitations where courriel = inv.courriel;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Un membre peut modifier son nom et ses préférences, mais pas son rôle ni ses droits.
create or replace function public.protect_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and (new.admin <> old.admin or new.role <> old.role or new.courriel <> old.courriel) then
    raise exception 'Seul un administrateur peut changer le rôle ou les droits.';
  end if;
  return new;
end $$;
drop trigger if exists protect_profile on public.profiles;
create trigger protect_profile before update on public.profiles
  for each row execute function public.protect_profile();

-- ---------- Règles d'accès (Row Level Security) ----------

alter table public.invitations     enable row level security;
alter table public.profiles        enable row level security;
alter table public.channels        enable row level security;
alter table public.channel_members enable row level security;
alter table public.messages        enable row level security;
alter table public.announcements   enable row level security;
alter table public.reads           enable row level security;

-- Invitations : administrateurs seulement
drop policy if exists inv_admin on public.invitations;
create policy inv_admin on public.invitations for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Profils : chacun voit et modifie le sien; les administrateurs voient et gèrent tout
drop policy if exists prof_select on public.profiles;
create policy prof_select on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
drop policy if exists prof_update on public.profiles;
create policy prof_update on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin());
drop policy if exists prof_delete on public.profiles;
create policy prof_delete on public.profiles for delete to authenticated using (public.is_admin() and id <> auth.uid());

-- Canaux : visibles si ouverts à tous, si on en est membre, ou si on est administrateur
drop policy if exists ch_select on public.channels;
create policy ch_select on public.channels for select to authenticated using (public.can_access(id));
drop policy if exists ch_admin on public.channels;
create policy ch_admin on public.channels for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists cm_select on public.channel_members;
create policy cm_select on public.channel_members for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists cm_admin on public.channel_members;
create policy cm_admin on public.channel_members for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Messages : lire et écrire dans les canaux accessibles; effacer les siens (ou tout, si administrateur)
drop policy if exists msg_select on public.messages;
create policy msg_select on public.messages for select to authenticated using (public.can_access(channel_id));
drop policy if exists msg_insert on public.messages;
create policy msg_insert on public.messages for insert to authenticated with check (public.can_access(channel_id) and auteur = auth.uid());
drop policy if exists msg_delete on public.messages;
create policy msg_delete on public.messages for delete to authenticated using (auteur = auth.uid() or public.is_admin());

-- Annonces : tous les membres les lisent; seuls les administrateurs publient
drop policy if exists ann_select on public.announcements;
create policy ann_select on public.announcements for select to authenticated using (true);
drop policy if exists ann_admin on public.announcements;
create policy ann_admin on public.announcements for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists reads_own on public.reads;
create policy reads_own on public.reads for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- Fichiers (Storage) ----------
-- Dossiers : annonces/…  et  canal/<id du canal>/…

insert into storage.buckets (id, name, public, file_size_limit)
values ('fichiers', 'fichiers', false, 26214400)   -- 25 Mo par fichier
on conflict (id) do nothing;

drop policy if exists fich_select on storage.objects;
create policy fich_select on storage.objects for select to authenticated using (
  bucket_id = 'fichiers' and (
    (storage.foldername(name))[1] = 'annonces'
    or ((storage.foldername(name))[1] = 'canal' and public.can_access((storage.foldername(name))[2]))
  ));
drop policy if exists fich_insert on storage.objects;
create policy fich_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'fichiers' and (
    ((storage.foldername(name))[1] = 'annonces' and public.is_admin())
    or ((storage.foldername(name))[1] = 'canal' and public.can_access((storage.foldername(name))[2]))
  ));
drop policy if exists fich_delete on storage.objects;
create policy fich_delete on storage.objects for delete to authenticated using (
  bucket_id = 'fichiers' and (owner = auth.uid() or public.is_admin()));

-- ---------- Droits d'accès de base (les règles RLS ci-dessus filtrent ensuite ligne par ligne) ----------
revoke all on public.invitations, public.profiles, public.channels, public.channel_members,
              public.messages, public.announcements, public.reads from anon;
grant select, insert, update, delete on public.invitations, public.profiles, public.channels, public.channel_members,
              public.messages, public.announcements, public.reads to authenticated;
grant execute on function public.is_admin(), public.can_access(text), public.annuaire(),
                          public.non_lus(), public.courriels_annonces() to authenticated;

-- Petite fonction publique utilisée par la tâche GitHub qui garde le projet éveillé (ne lit aucune donnée).
create or replace function public.ping() returns integer language sql stable as $$ select 1 $$;
grant execute on function public.ping() to anon, authenticated;

-- ---------- Temps réel (les nouveaux messages apparaissent sans recharger) ----------
do $$ begin
  alter publication supabase_realtime add table public.messages, public.announcements;
exception when others then null; end $$;

-- ---------- Canaux de départ ----------
insert into public.channels (id, nom, description, tous) values
  ('general', 'Général', 'Annonces et échanges pour tous les membres du club.', true),
  ('ca', 'Conseil d''administration', 'Espace réservé au CA : documents, procès-verbaux et discussions.', false)
on conflict (id) do nothing;

-- ---------- PREMIER ADMINISTRATEUR : remplacez le courriel et le nom ci-dessous ----------
insert into public.invitations (courriel, nom, role, admin, canaux)
values ('0livier.7heriault@gmail.com', 'Olivier Thériault', 'CA', true, '{ca}')
on conflict (courriel) do update set admin = true;
