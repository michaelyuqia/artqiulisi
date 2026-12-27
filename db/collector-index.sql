-- Inline block for the existing Salon RPC. No new callable functions.
if op in ('queue','history') and p->'index'='true'::jsonb then
 declare
  desk boolean:=op='queue';
  v_caller uuid:=auth.uid();
  scope_contact uuid:=case when desk then (p->>'contact')::uuid end;
  prior registry.buyer_receipts;
  v_query text:=lower(trim(coalesce(p->>'query','')));
  v_filter text:=coalesce(p->>'filter','all');
  v_search boolean:=not desk and coalesce(p->'search'='true'::jsonb,false);
 begin
  if audience is distinct from (case when desk then 'owner' else 'collector' end)
   then raise insufficient_privilege; end if;
  /* STAFF PAGE */
  if length(v_query)>200 then raise exception 'Invalid search';end if;
  if p->>'before' is not null then
   select * into prior from registry.buyer_receipts z where z.id=(p->>'before')::uuid
    and (desk or z.buyer=v_caller);
   if not found or p->>'stamp' is null then raise insufficient_privilege;end if;
  end if;
  -- Receipts and events are append-only. Compute page and revision stamp
  -- in one snapshot, including new activity anywhere in this user's scope.
  with eligible as materialized (
   select z.id,z.created from registry.buyer_receipts z
   where (desk or z.buyer=v_caller)
   and (not v_search or exists(
    select from jsonb_array_elements(z.snapshots) with ordinality si(work,no)
    left join lateral (
      select case when ev.op='note' then 'review' else ev.status end as status
      from registry.buyer_events ev where ev.receipt=z.id and ev.line=si.no and ev.status is not null
      order by ev.rev desc limit 1
    ) current_line on true
    where (v_query='' or strpos(z.id::text,v_query)>0 or strpos(lower(si.work->>'en'),v_query)>0
       or strpos(lower(si.work->>'zh'),v_query)>0)
     and (v_filter='all' or (v_filter='closed' and current_line.status in ('closed','declined','withdrawn'))
       or coalesce(current_line.status,'submitted')=v_filter)
   ))
   and (scope_contact is null or (
    z.buyer=(select a.applicant from registry.access_requests a join auth.users u on u.id=a.applicant
     where a.id=scope_contact and a.email=lower(u.email) and u.email_confirmed_at is not null
     and u.deleted_at is null and a.state in ('registered','approved'))
    and coalesce((select (e.extra->>'contactId')::uuid from registry.buyer_events e
      where e.receipt=z.id and e.op='link' order by e.rev desc limit 1),z.contact)=scope_contact))
  ), page as materialized (
   select e.id,e.created from eligible e
    where prior.id is null or (e.created,e.id)<(prior.created,prior.id)
    order by e.created desc,e.id desc limit 101
  ), visible as (
   select r as v_item from (select id from page order by created desc,id desc limit 100) a
    join registry.buyer_receipts r on r.id=a.id
  ), token as (
   select md5(concat_ws('/',v_caller,op,scope_contact,v_filter,v_query,
    (select count(*) from eligible),
    (select coalesce(sum(hashtextextended(e.id::text,0)::numeric),0) from eligible e),
    (select count(*) from registry.buyer_events ev join eligible e on ev.receipt=e.id
      where desk or ev.op in ('publish','reply','withdraw') or ev.status is not null))) stamp
  ), summaries as (
   select (v_item).created,(v_item).id,
    case when desk then /* COMPACT RECEIPT */ else jsonb_build_object('id',(v_item).id,'created',(v_item).created,'lines',(
     select jsonb_agg(jsonb_build_object('snapshot',jsonb_build_object('en',i.item->>'en','zh',i.item->>'zh'),
       'status',coalesce((select case when ev.op='note' then 'review' else ev.status end
         from registry.buyer_events ev where ev.receipt=(v_item).id and ev.line=i.num::integer
          and ev.status is not null order by ev.rev desc limit 1),'submitted')) order by i.num)
      from jsonb_array_elements((v_item).snapshots) with ordinality i(item,num)))
    end as entry
   from visible
  )
  select jsonb_build_object('rows',coalesce((select jsonb_agg(entry order by created desc,id desc) from summaries),'[]'),
    'search',v_search,'more',(select count(*)>100 from page),'stamp',token.stamp) into data from token;
  if p->>'stamp' is not null and data->>'stamp' is distinct from p->>'stamp'
    then raise exception 'Queue changed';end if;
  return data;
 end;
end if;
