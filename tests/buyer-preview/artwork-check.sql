-- Post-install operator diagnostic. Bind $1 and $2 to distinct registered codes.
-- Use an authorized read-only transaction. No title guesses, no writes or new grants.
-- A work can have more than one offer. Compare the returned offers with the owner's selections.
with requested(slot,code) as (values (1,$1::text),(2,$2::text)),
checked as (
 select r.slot,r.code,a.kind,a.version,
 case when nullif(btrim(r.code),'') is null then 'missing code'
      when $1::text=$2::text then 'duplicate code'
      when a.id is null then 'unknown registration'
      when a.visibility is distinct from 'active' then 'inactive'
      when not exists(select from registry.buyer_sources s where s.asset_id=a.id)
        then 'check current curation, photo and evidence'
      when live.offers is null then 'no current buyer offer'
      else 'buyer visible' end as result,
 coalesce(live.offers,'[]'::jsonb) as offers
 from requested r left join registry.archive_catalog a on a.code=r.code
 left join lateral (
    select jsonb_agg(jsonb_build_object('id',o.id,'version',o.version,'tier',o.fields->'tier') order by o.id) offers
    from registry.buyer_catalog o where o.asset_id=a.id
 ) live on true
)
select slot,code,kind,version,result,offers from checked order by slot;
