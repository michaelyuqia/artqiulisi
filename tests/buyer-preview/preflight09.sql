-- Before any migration. Bind $1 to ONE owner-confirmed registration code.
-- Operator diagnostic only. Require a read-only transaction and exactly one row.
-- No titles, media keys, customers, account details or contents.
-- Matching a private source does not approve the work or grant buyer access.
with work as (
 select a.id,a.code,a.kind,a.version,a.state,a.visibility,
   nullif(btrim(r.title_en),'') is not null as title_en_present,
   nullif(btrim(r.title_zh),'') is not null as title_zh_present,
   coalesce(r.width_mm>0 and r.height_mm>0,false) as dimensions_present
 from registry.archive_catalog a
 left join registry.revisions r on r.asset_id=a.id and r.version=a.version
 where a.code=$1 and current_setting('transaction_read_only')='on'
), photos as (
 select distinct m.path, m.shot='front' as front,
   m.path ~ '/[0-9a-f]{64}[.]webp$' as compatible,
   exists(select from jsonb_array_elements(h.evidence) ev
     where ev->>'path'=m.path and ev->>'revision'=m.revision::text) as evidenced,
   exists(select from storage.objects o join storage.buckets b on b.id=o.bucket_id
     where not b.public and o.bucket_id='show-images'
     and o.name='buyer/'||substring(m.path from '[0-9a-f]{64}[.]webp$')
     and o.id is not null and o.version is not null) as staged
 from work a join registry.work_history h on h.asset_id=a.id and h.version=a.version
 join registry.intake_view m on m.card=h.card
 join registry.folders f on f.card=h.card
 where m.status='accepted' and m.flag<>'reshoot'
   and f.info->>'dashboardTrash' is distinct from '1'
)
select a.code,a.kind,a.version,a.state,a.visibility,
  a.title_en_present,a.title_zh_present,a.dimensions_present,
  exists(select from registry.work_history h where h.asset_id=a.id and h.version=a.version) as registered_evidence_record,
  (select count(distinct path) from photos) as accepted_photos,
  (select count(distinct path) from photos where front) as accepted_fronts,
  (select count(distinct path) from photos where front and compatible and evidenced) as matching_webp_fronts,
  (select count(distinct path) from photos where front and compatible and evidenced and staged) as private_copies,
  to_regprocedure('public.qs_buyer(jsonb)') is not null as has_buyer_rpc,
  to_regclass('registry.buyer_visibility') is not null as has_decision_log,
  to_regprocedure('storage.allow_only_operation(text)') is not null as has_operation_filter,
  exists(select from storage.buckets where id='show-images' and not public) as private_bucket
from work a;
