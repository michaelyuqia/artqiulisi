-- Isolated prototype. No live data or automatic production migration.
create schema registry;
revoke all on schema registry from public;
create table registry.series (
 id uuid primary key default gen_random_uuid(),
 code text unique not null check(code ~ '^[A-Z]+-[A-Z]+$')
);
create table registry.assets (
 id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in ('O','D','U')),
 code text unique not null,
 series_id uuid not null references registry.series,
 unique(id,kind), unique(id,kind,series_id)
);
create table registry.aliases (
 legacy_id text primary key check(legacy_id ~ '^qs-[a-z]-[0-9]+$'),
 asset_id uuid not null references registry.assets
);
create table registry.designs (
 id uuid primary key,
 kind text generated always as ('D') stored,
 foreign key(id,kind) references registry.assets(id,kind),
 edition_limit int check(edition_limit>0)
);
create table registry.sources (
 id uuid primary key default gen_random_uuid(),
 design_id uuid not null references registry.designs,
 original_id uuid, kind text generated always as ('O') stored,
 foreign key(original_id,kind) references registry.assets(id,kind),
 series_id uuid references registry.series,
 check(num_nonnulls(original_id,series_id)=1),
 unique(design_id,original_id), unique(design_id,series_id)
);
create table registry.batches (
 id uuid primary key default gen_random_uuid(),
 design_id uuid not null references registry.designs,
 batch_no int not null check(batch_no>0),
 unique(design_id,batch_no), unique(id,design_id)
);
create table registry.units (
 id uuid primary key, kind text generated always as ('U') stored,
 series_id uuid not null,
 foreign key(id,kind,series_id) references registry.assets(id,kind,series_id),
 design_id uuid not null, design_kind text generated always as ('D') stored,
 foreign key(design_id,design_kind,series_id) references registry.assets(id,kind,series_id),
 batch_id uuid not null, foreign key(batch_id,design_id) references registry.batches(id,design_id),
 serial_no int not null check(serial_no>0), edition_no int check(edition_no>0),
 unique(design_id,serial_no), unique(design_id,edition_no)
);
create table registry.requests (
 request_id uuid primary key, batch_id uuid not null references registry.batches,
 qty int not null check(qty>0), first_serial int not null
);
create function registry.lock_identity() returns trigger language plpgsql as $$
begin raise exception 'Immutable registry identity'; end $$;
do $$
declare t text;
begin
 foreach t in array array['series','assets','aliases','designs','sources','batches','units','requests'] loop
  execute format('alter table registry.%I enable row level security',t);
  execute format('create trigger immutable before update or delete on registry.%I for each row execute function registry.lock_identity()',t);
 end loop;
end $$;

-- Single controlled writer for originals and designs. Series row serializes allocation.
create function registry.register(s uuid,k text,cap int default null) returns uuid
language plpgsql set search_path=pg_catalog,registry as $$
declare prefix text; n int; result uuid;
begin
 if k not in ('O','D') or (k='O' and cap is not null) then raise exception 'Invalid kind or limit'; end if;
 select code into strict prefix from series where id=s for update;
 select count(*)+1 into n from assets where series_id=s and kind=k;
 insert into assets(series_id,kind,code) values(s,k,prefix||'-'||k||'-'||lpad(n::text,greatest(3,length(n::text)),'0')) returning id into result;
 if k='D' then insert into designs(id,edition_limit) values(result,cap); end if;
 return result;
end $$;

-- Pilot: standard units only. NULL limit denotes an open edition, with no edition number.
create function registry.issue(b uuid,q int,r uuid) returns setof registry.units
language plpgsql set search_path=pg_catalog,registry as $$
declare d uuid; s uuid; prefix text; cap int; first_n int; prev requests%rowtype;
begin
 select a.id,a.series_id,a.code,x.edition_limit into strict d,s,prefix,cap
 from batches y join designs x on x.id=y.design_id join assets a on a.id=x.id
 where y.id=b for update of x;
 select * into prev from requests where request_id=r;
 if found then
  if (prev.batch_id,prev.qty) is distinct from (b,q) then raise exception 'Request conflict'; end if;
  first_n:=prev.first_serial;
 else
  select coalesce(max(serial_no),0)+1 into first_n from units where design_id=d;
  if first_n+q-1>cap then raise exception 'Edition limit exceeded'; end if;
  insert into requests values(r,b,q,first_n);
  with planned as materialized (
   select gen_random_uuid() as uid,n from generate_series(first_n,first_n+q-1) n
  ), created as (
   insert into assets(id,series_id,kind,code)
   select uid,s,'U',prefix||'-U-'||lpad(n::text,greatest(5,length(n::text)),'0') from planned returning id
  )
  insert into units(id,series_id,design_id,batch_id,serial_no,edition_no)
  select uid,s,d,b,n,case when cap is not null then n end from planned join created on uid=id;
 end if;
 return query select * from units where design_id=d and serial_no between first_n and first_n+q-1 order by serial_no;
end $$;
revoke all on all functions in schema registry from public;
revoke all on all tables in schema registry from public;
