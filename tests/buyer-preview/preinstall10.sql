-- First installation only. Return booleans, no user records, artwork data or object names.
-- Caller must open a READ ONLY transaction. A pass still requires manual policy review.
select current_setting('transaction_read_only')='on' as read_only,
 not exists(select from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where (n.nspname='public' and p.proname='qs_buyer') or
    (n.nspname='registry' and p.proname like 'buyer\_%')) as functions_clear,
 not exists(select from pg_class c join pg_namespace n on n.oid=c.relnamespace
   where n.nspname='registry' and c.relname like 'buyer\_%') as relations_clear,
 not exists(select from pg_policies where schemaname='storage' and tablename='objects'
   and policyname='buyer_display_read') as policy_clear,
 not exists(select from unnest(array['assets','archive_catalog','revisions','archive_state',
   'work_history','folders','intake_view','work_folders','sources','current_shows','show_versions',
   'decisions','access_requests','portal_owner','staff','studio_access']) t(n)
   where to_regclass('registry.'||n) is null) as studio_relations,
 to_regprocedure('public.qs_portal(jsonb)') is not null
   and to_regprocedure('auth.uid()') is not null and to_regprocedure('auth.jwt()') is not null
   and to_regprocedure('registry.has_role(text[])') is not null as studio_functions,
 exists(select from registry.portal_owner o join registry.staff s on s.user_id=o.uid
   where s.active and s.role='admin') as has_reviewer,
 to_regprocedure('storage.allow_only_operation(text)') is not null as storage_operation,
 exists(select from storage.buckets where id='show-images' and public is false) as private_display,
 (select relrowsecurity from pg_class where oid='storage.objects'::regclass) as object_rls,
 not exists(select from pg_roles r where rolname in ('anon','authenticated')
   and has_schema_privilege(r.oid,'registry','usage')) as registry_private,
 not exists(select from (values ('auth','sessions','not_after'),('auth','users','banned_until'),
  ('auth','users','deleted_at'),('storage','objects','id'),('storage','objects','version'),
  ('registry','work_history','evidence'),('registry','access_requests','applicant'),
  ('registry','access_requests','project_name'),('registry','intake_view','revision')) req(ns,rel,col)
  where not exists(select from pg_attribute a where a.attrelid=to_regclass(req.ns||'.'||req.rel)
   and a.attname=req.col and not a.attisdropped)) as required_columns;
