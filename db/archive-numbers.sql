begin;
create table registry.folder_numbers(
 card text primary key references registry.folders(card),
 serial bigint generated always as identity unique,
 created_at timestamptz not null default now()
);
alter table registry.folder_numbers enable row level security;
revoke all on registry.folder_numbers from public,anon,authenticated;
create function registry.number_folder() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into registry.folder_numbers(card) values(new.card);
 return new;
end$$;
revoke all on function registry.number_folder() from public,anon,authenticated;
create trigger number_new_folder after insert on registry.folders for each row execute function registry.number_folder();
insert into registry.folder_numbers(card) select card from registry.folders order by card collate "C";
create function public.qs_archive_index() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not coalesce(registry.has_role(array['admin','archivist']),false) then raise insufficient_privilege; end if;
 return (select coalesce(jsonb_object_agg(n.card,jsonb_build_object('number',lpad(n.serial::text,greatest(6,length(n.serial::text)),'0'),'code',a.code,'primary',w.primary_source)),'{}'::jsonb)
 from registry.folder_numbers n left join registry.work_folders w using(card) left join registry.assets a on a.id=w.asset_id);
end$$;
revoke all on function public.qs_archive_index() from public,anon;
grant execute on function public.qs_archive_index() to authenticated;
commit;
