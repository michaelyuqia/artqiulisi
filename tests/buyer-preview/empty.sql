-- Metadata-only triage on a separately verified, newly created QA project.
-- No user values, bucket names or application rows leave the database.
-- Require every result true. A pass does not prove account ownership or isolation.
select
  to_regnamespace('registry') is null as registry_absent,
  not exists(select from pg_class c join pg_namespace n on n.oid=c.relnamespace
   where n.nspname='public' and c.relkind in ('r','p','v','m','f')) as no_public_tables,
  not exists(select from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' and p.proname like 'qs\_%') as no_studio_rpcs,
  not exists(select from auth.users) as no_identities,
  not exists(select from storage.buckets) as no_buckets,
  not exists(select from storage.objects) as no_objects,
  not exists(select from pg_policies where schemaname='storage' and tablename='objects') as no_object_policies,
  to_regprocedure('auth.uid()') is not null and to_regprocedure('auth.jwt()') is not null as auth_helpers,
  (select count(*)=2 from pg_roles where rolname in ('authenticated','anon')) as api_roles,
  not exists(
   select from (values ('auth','users','id'),('auth','users','email'),('auth','users','deleted_at'),
    ('auth','users','banned_until'),('auth','users','email_confirmed_at'),
    ('auth','sessions','id'),('auth','sessions','user_id'),('auth','sessions','not_after'),
    ('storage','objects','user_metadata'),('storage','objects','metadata'),('storage','objects','bucket_id'),
    ('storage','objects','name'),('storage','objects','created_at'),('storage','buckets','public'),
    ('storage','buckets','file_size_limit'),('storage','buckets','allowed_mime_types')) needed(s,t,c)
    where not exists(select from information_schema.columns i
     where i.table_schema=needed.s and i.table_name=needed.t and i.column_name=needed.c)
  ) as required_columns;
