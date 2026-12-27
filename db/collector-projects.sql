-- Private, optional project drafts. Leave the original buyer_drafts row and
-- immutable request records alone. There is no organization-wide sharing.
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
alter table registry.buyer_projects enable row level security;
alter table registry.buyer_project_receipts enable row level security;
revoke all on registry.buyer_projects,registry.buyer_project_receipts from public,anon,authenticated;
create or replace trigger immutable before update or delete on registry.buyer_project_receipts
 for each row execute function registry.lock_identity();
