-- 09 post-install QA only. Run under a reviewed read-only transaction with metadata visibility.
-- Any error, absent value or false check stops activation. Never a production probe.
select
 (select count(*)=1 and bool_and(coalesce(s.active and s.role='admin',false))
  from registry.portal_owner o left join registry.staff s on s.user_id=o.uid) and
 (select count(*)=1 from registry.staff where active and role='admin') as single_owner,
 (select count(*)=6 and bool_and(public is false) from storage.buckets
   where id in ('archive-private','show-images','studio-docs','shoot-parts','viewing','work-proof')) as private_buckets,
 not exists(select from storage.buckets where public is distinct from false) as no_public_buckets,
 (select relrowsecurity from pg_class where oid='storage.objects'::regclass) as object_rls,
 (select count(*)=4 from pg_policies where schemaname='storage' and tablename='objects'
   and policyname in ('show_upload','show_admin','show_display','buyer_display_read')) as display_policy_names,
 not exists(select from pg_roles r where rolname in ('anon','authenticated')
    and (has_schema_privilege(r.oid,'registry','USAGE') or
     has_function_privilege(r.oid,'registry.buyer_contacts(jsonb)','execute'))) as no_registry_api,
 (select count(*)=5 and bool_and(c.relrowsecurity and not exists(select from pg_roles r
   where r.rolname in ('anon','authenticated') and has_table_privilege(r.oid,c.oid,'select,insert,update,delete')))
   from pg_class c where c.relnamespace='registry'::regnamespace and
   c.relname in ('buyer_events','buyer_receipts','buyer_offers','buyer_drafts','buyer_visibility')) as private_tables,
 not has_function_privilege('anon','public.qs_buyer(jsonb)','execute') and
 has_function_privilege('authenticated','public.qs_buyer(jsonb)','execute') and
 not has_function_privilege('anon','public.qs_portal(jsonb)','execute') and
 has_function_privilege('authenticated','public.qs_portal(jsonb)','execute') as rpc_grants,
 not exists(select from pg_roles r where rolname in ('anon','authenticated')
   and has_function_privilege(r.oid,'registry.buyer_previous(jsonb)','execute')) as no_legacy_grant,
 to_regprocedure('storage.allow_only_operation(text)') is not null as storage_helper,
 (select count(*)=3 from pg_indexes where schemaname='registry'
   and indexname in ('buyer_crm_recent','buyer_crm_state','buyer_crm_actor')) as contact_indexes;
