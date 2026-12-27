-- Private, optional project drafts. Leave the original buyer_drafts row and
-- immutable request records alone. There is no organization-wide sharing.
-- A reapplication may reuse only our two explicitly marked, still-private
-- tables. Abort before touching an unrelated table, trigger or ACL.
do $project_guard$
declare n int;
begin
 select count(*) into n from pg_class c where c.relnamespace='registry'::regnamespace
    and c.relname in ('buyer_projects','buyer_project_receipts');
 if n>0 and (select count(*) from pg_class c where c.relnamespace='registry'::regnamespace
    and c.relname in ('buyer_projects','buyer_project_receipts') and c.relkind='r' and c.relrowsecurity
    and obj_description(c.oid,'pg_class')='Qiuli Si private collector projects v1'
    and not exists(select from pg_roles r where r.rolname in ('anon','authenticated')
       and has_table_privilege(r.oid,c.oid,'select,insert,update,delete,truncate')))<>2
 then raise exception 'Unexpected project baseline';end if;
end $project_guard$;
create table if not exists registry.buyer_projects (
 buyer uuid not null, id uuid primary key default gen_random_uuid(),
 create_key uuid not null, name text not null check(length(name) between 1 and 80),
 rev integer not null default 0 check(rev>=0), draft jsonb not null,
 unique(buyer,create_key),unique(buyer,id)
);
create table if not exists registry.buyer_project_receipts (
 receipt uuid primary key references registry.buyer_receipts(id),
 buyer uuid not null, project_id uuid not null, revision integer not null,
 foreign key(buyer,project_id) references registry.buyer_projects(buyer,id),
 unique(project_id,revision)
);
comment on table registry.buyer_projects is 'Qiuli Si private collector projects v1';
comment on table registry.buyer_project_receipts is 'Qiuli Si private collector projects v1';
alter table registry.buyer_projects enable row level security;
alter table registry.buyer_project_receipts enable row level security;
revoke all on registry.buyer_projects,registry.buyer_project_receipts from public,anon,authenticated;
create or replace trigger immutable before update or delete on registry.buyer_project_receipts
 for each row execute function registry.lock_identity();
