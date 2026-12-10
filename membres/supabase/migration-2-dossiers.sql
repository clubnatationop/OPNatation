-- =====================================================================
-- Mise à jour 2 : explorateur de fichiers avec dossiers
-- À exécuter UNE fois dans Supabase → SQL Editor → New query → coller → Run.
-- (Déjà inclus dans schema.sql pour une nouvelle installation. Peut être relancé sans danger.)
-- =====================================================================

create table if not exists public.dossiers (
  id         uuid primary key default gen_random_uuid(),
  channel_id text not null references public.channels(id) on delete cascade,
  parent_id  uuid references public.dossiers(id) on delete restrict,   -- un dossier doit être vide pour être supprimé
  nom        text not null check (length(trim(nom)) between 1 and 120),
  created_by uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists dossiers_channel_idx on public.dossiers(channel_id);

create table if not exists public.fichiers (
  id         uuid primary key default gen_random_uuid(),
  channel_id text not null references public.channels(id) on delete cascade,
  dossier_id uuid references public.dossiers(id) on delete restrict,   -- null = racine du canal
  nom        text not null check (length(trim(nom)) between 1 and 200),
  path       text not null,
  taille     bigint,
  auteur     uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists fichiers_channel_idx on public.fichiers(channel_id);

-- Un dossier parent et un fichier doivent rester dans le même canal que leur dossier.
create or replace function public.check_dossier() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and (new.channel_id <> old.channel_id or new.created_by <> old.created_by) then
    raise exception 'Seuls le nom et l''emplacement d''un dossier peuvent être modifiés.';
  end if;
  if new.parent_id is not null then
    if not exists (select 1 from public.dossiers d where d.id = new.parent_id and d.channel_id = new.channel_id) then
      raise exception 'Le dossier de destination n''appartient pas à ce canal.';
    end if;
    -- empêche de placer un dossier dans lui-même ou dans un de ses sous-dossiers
    if exists (with recursive anc(id, parent_id) as (
                 select id, parent_id from public.dossiers where id = new.parent_id
                 union all select d.id, d.parent_id from public.dossiers d join anc on d.id = anc.parent_id)
               select 1 from anc where id = new.id) then
      raise exception 'Un dossier ne peut pas être placé dans lui-même.';
    end if;
  end if;
  return new;
end $$;

create or replace function public.check_fichier() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and (new.channel_id <> old.channel_id or new.auteur <> old.auteur or new.path <> old.path) then
    raise exception 'Seuls le nom et le dossier d''un fichier peuvent être modifiés.';
  end if;
  if new.dossier_id is not null and not exists (select 1 from public.dossiers d where d.id = new.dossier_id and d.channel_id = new.channel_id) then
    raise exception 'Le dossier de destination n''appartient pas à ce canal.';
  end if;
  return new;
end $$;
drop trigger if exists dossiers_meme_canal on public.dossiers;
create trigger dossiers_meme_canal before insert or update on public.dossiers for each row execute function public.check_dossier();
drop trigger if exists fichiers_meme_canal on public.fichiers;
create trigger fichiers_meme_canal before insert or update on public.fichiers for each row execute function public.check_fichier();
drop function if exists public.check_meme_canal();

alter table public.dossiers enable row level security;
alter table public.fichiers enable row level security;

-- Tout membre du canal voit et crée; on modifie ou supprime ce qu'on a créé (les administrateurs : tout).
drop policy if exists dos_select on public.dossiers;
create policy dos_select on public.dossiers for select to authenticated using (public.can_access(channel_id));
drop policy if exists dos_insert on public.dossiers;
create policy dos_insert on public.dossiers for insert to authenticated with check (public.can_access(channel_id) and created_by = auth.uid());
drop policy if exists dos_update on public.dossiers;
create policy dos_update on public.dossiers for update to authenticated
  using (public.can_access(channel_id) and (created_by = auth.uid() or public.is_admin()))
  with check (public.can_access(channel_id));
drop policy if exists dos_delete on public.dossiers;
create policy dos_delete on public.dossiers for delete to authenticated using (created_by = auth.uid() or public.is_admin());

drop policy if exists fic_select on public.fichiers;
create policy fic_select on public.fichiers for select to authenticated using (public.can_access(channel_id));
drop policy if exists fic_insert on public.fichiers;
create policy fic_insert on public.fichiers for insert to authenticated with check (public.can_access(channel_id) and auteur = auth.uid());
drop policy if exists fic_update on public.fichiers;
create policy fic_update on public.fichiers for update to authenticated
  using (public.can_access(channel_id) and (auteur = auth.uid() or public.is_admin()))
  with check (public.can_access(channel_id));
drop policy if exists fic_delete on public.fichiers;
create policy fic_delete on public.fichiers for delete to authenticated using (auteur = auth.uid() or public.is_admin());

revoke all on public.dossiers, public.fichiers from anon;
grant select, insert, update, delete on public.dossiers, public.fichiers to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.dossiers, public.fichiers;
exception when others then null; end $$;
