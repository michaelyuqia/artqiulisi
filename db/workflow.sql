-- Apply after registry.sql in an empty staging database only.
begin;
set local search_path=registry,pg_catalog;
create table artists(id uuid primary key default gen_random_uuid(), name_en text not null, name_zh text not null);
create table series_details(
 series_id uuid primary key references series, artist_id uuid not null references artists,
 name_en text not null, name_zh text not null, statement_en text, statement_zh text
);
create table intake (
 legacy_id text primary key, source_type text not null check(source_type in ('catalogue','reservation')),
 source_hash text not null, reviewed_by uuid, reviewed_at timestamptz,
 check((reviewed_at is null)=(reviewed_by is null))
);
create table staff (
 user_id uuid not null, role text not null check(role in ('archivist','photographer','reviewer','commercial','artist','admin')),
 active boolean not null default true, primary key(user_id,role)
);
create table assignments(user_id uuid not null,asset_id uuid references assets,primary key(user_id,asset_id));
-- A photography assignment must never grant review access.
create table review_assignments(
 user_id uuid not null, asset_id uuid references assets, assigned_by uuid not null,
 assigned_at timestamptz not null default now(),primary key(user_id,asset_id)
);
alter table review_assignments enable row level security;
revoke all on review_assignments from public;
create table clients(id uuid primary key default gen_random_uuid(), label text not null);
create table members(client_id uuid references clients,user_id uuid not null,active boolean not null default true,primary key(client_id,user_id));
create table media (
 id uuid primary key default gen_random_uuid(),asset_id uuid not null references assets,
 object_key text unique not null, sha256 text not null check(sha256 ~ '^[0-9a-f]{64}$'),
 variant text not null check(variant in ('master','display','client','evidence')),
 source_id uuid, shot text not null, credit text not null, captured date,
 uploaded_by uuid not null, created_at timestamptz default now(),
 unique(asset_id,id), foreign key(asset_id,source_id) references media(asset_id,id),
 check(variant not in ('client','display') or source_id is not null)
);
create table revisions (
 id uuid primary key default gen_random_uuid(),asset_id uuid not null references assets,
 version int not null check(version>0), created_at timestamptz not null default now(), author uuid not null,
 title_status text not null check(title_status in ('titled','untitled','pending')),
 title_en text,title_zh text,body_en text,body_zh text,
 year_from int check(year_from between 1 and 9999), year_to int check(year_to>=year_from and year_to<=9999),
 check(year_to is null or year_from is not null),
 height_mm numeric check(height_mm>0),width_mm numeric check(width_mm>0),depth_mm numeric check(depth_mm>0),
 medium text, technique text, display_id uuid, client_image uuid,
 foreign key(asset_id,display_id) references media(asset_id,id),
 foreign key(asset_id,client_image) references media(asset_id,id),
 unique(asset_id,version),unique(asset_id,id),
 check(title_status <> 'titled' or (coalesce(trim(title_en),'')<>'' and coalesce(trim(title_zh),'')<>''))
);
create table tags(id uuid primary key default gen_random_uuid(),axis text check(axis in ('period','theme','material','technique')),label text not null,unique(axis,label));
create table revision_tags(revision_id uuid references revisions,tag_id uuid references tags,primary key(revision_id,tag_id));
create table exhibitions(id uuid primary key default gen_random_uuid(),slug text not null unique,name_en text,name_zh text);
create table checklist(exhibition_id uuid references exhibitions,asset_id uuid references assets,position int,primary key(exhibition_id,asset_id));
create table decisions (
 id bigint generated always as identity primary key, revision_id uuid not null references revisions,
 action text not null check(action in ('submit','return','confirm','publish','withdraw')),
 actor uuid not null, at timestamptz not null default now(),note text
);
create table releases (
 id bigint generated always as identity primary key,asset_id uuid not null,revision_id uuid not null,
 foreign key(asset_id,revision_id) references revisions(asset_id,id),actor uuid not null,
 action text not null check(action in ('publish','withdraw')), created_at timestamptz default now()
);
create table jobs (
 release_id bigint primary key references releases, state text not null default 'queued'
 check(state in ('queued','building','ready','failed')),deployment_id text,check(state<>'ready' or deployment_id is not null)
);
create table invitations (
 id uuid primary key default gen_random_uuid(),client_id uuid not null references clients,
 asset_id uuid not null,revision_id uuid not null,foreign key(asset_id,revision_id) references revisions(asset_id,id),
 token_hash text unique not null, issued_by uuid not null,expires timestamptz not null, redeemed_by uuid,revoked_at timestamptz,
 foreign key(client_id,redeemed_by) references members(client_id,user_id)
);
create table quotes(invitation_id uuid primary key references invitations,amount numeric(16,2) not null check(amount>0),currency text not null check(currency ~ '^[A-Z]{3}$'));
create table audit(id bigint generated always as identity primary key,actor uuid not null,asset_id uuid references assets,action text not null, at timestamptz default now());
create table routes(asset_id uuid primary key references assets, token text not null unique check(token ~ '^[a-z0-9-]+$' and token not like 'qs-%'));
do $$
declare t text;
begin
 foreach t in array array['artists','series_details','intake','staff','assignments','clients','members','media','revisions','tags','revision_tags','exhibitions','checklist','decisions','releases','jobs','invitations','quotes','audit','routes'] loop
  execute format('alter table registry.%I enable row level security',t);
  if t in ('revisions','media','decisions','releases','quotes','audit','routes') then
   execute format('create trigger immutable before update or delete on registry.%I for each row execute function registry.lock_identity()',t);
  end if;
 end loop;
end $$;
revoke all on all tables in schema registry from public;
commit;
