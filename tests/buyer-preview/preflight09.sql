-- Before any migration. Bind $1 to ONE owner-confirmed registration code.
-- Run only by an authorized operator in an existing read-only transaction.
-- No titles, media keys, customers, account details or contents.
select a.code, a.kind, a.version, a.state, a.visibility,
  exists (select from registry.work_history h where h.asset_id=a.id and h.version=a.version) as registered_evidence_record,
  (select count(distinct m.path)
   from registry.work_history h join registry.intake_view m on m.card=h.card
   join registry.folders f on f.card=h.card
   where h.asset_id=a.id and h.version=a.version and m.status='accepted'
   and m.shot='front' and m.flag<>'reshoot' and m.path ~ '/[0-9a-f]{64}[.]webp$'
   and f.info->>'dashboardTrash' is distinct from '1'
   and exists(select from jsonb_array_elements(h.evidence) ev
     where ev->>'path'=m.path and ev->>'revision'=m.revision::text)) as matching_webp_fronts,
  to_regprocedure('public.qs_buyer(jsonb)') is not null as has_buyer_rpc,
  to_regclass('registry.buyer_visibility') is not null as has_decision_log,
  to_regprocedure('storage.allow_only_operation(text)') is not null as has_operation_filter,
  exists(select from storage.buckets where id='show-images' and not public) as private_bucket
from registry.archive_catalog a where a.code=$1;
