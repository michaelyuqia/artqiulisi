begin;
create table registry.studio_covers(
 card text primary key references registry.folders(card) on delete cascade,
 path text not null
);
alter table registry.studio_covers enable row level security;
revoke all on registry.studio_covers from public,anon,authenticated;

-- A choice is usable only while the original remains assigned and eligible.
create view registry.cover_candidates as
 select i.card,i.path,i.turns from registry.intake_view i
 join registry.folders f on f.card=i.card
 where i.status in ('pending','accepted') and i.flag <> 'reshoot'
 and i.path ~* '[.](jpg|jpeg|png|webp|heic|heif)$';
revoke all on registry.cover_candidates from public,anon,authenticated;

create function public.qs_studio_covers(p_cards text[]) returns table(card text,path text,turns integer)
language sql stable security definer set search_path='' as $$
 select c.card,c.path,i.turns::integer from registry.studio_covers c
 join registry.cover_candidates i using(card,path)
 where (select registry.has_role(array['admin','archivist'])) and c.card=any(p_cards)
$$;

create function public.qs_set_studio_cover(p_card text,p_path text,p_previous text) returns boolean
language plpgsql security definer set search_path='' as $$
declare prior text;
begin
 if registry.has_role(array['admin']) is not true then raise exception 'Admin required'; end if;
 perform 1 from registry.folders where card=p_card for update;
 if not found then raise exception 'Missing folder'; end if;
 select path into prior from public.qs_studio_covers(array[p_card]);
 if prior is distinct from p_previous then raise exception 'Cover changed'; end if;
 if p_path is null then
  delete from registry.studio_covers where card=p_card;
 else
  if not exists(select from registry.cover_candidates where card=p_card and path=p_path)
   then raise exception 'Photo unavailable'; end if;
  insert into registry.studio_covers(card,path) values(p_card,p_path)
   on conflict(card) do update set path=excluded.path;
 end if;
 return true;
end $$;
revoke all on function public.qs_studio_covers(text[]),public.qs_set_studio_cover(text,text,text) from public,anon;
grant execute on function public.qs_studio_covers(text[]),public.qs_set_studio_cover(text,text,text) to authenticated;
commit;
