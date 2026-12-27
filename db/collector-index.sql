-- Inline block for the existing Salon RPC. No new callable functions.
if op in ('queue','history') and p->'index'='true'::jsonb then
 declare
  desk boolean:=op='queue';
  v_caller uuid:=auth.uid();
  scope_contact uuid:=case when desk then (p->>'contact')::uuid end;
  prior registry.buyer_receipts;
 begin
  if audience is distinct from (case when desk then 'owner' else 'collector' end)
   then raise insufficient_privilege; end if;
  if p->>'before' is not null then
   select * into prior from registry.buyer_receipts z where z.id=(p->>'before')::uuid
    and (desk or z.buyer=v_caller);
   if not found or p->>'stamp' is null then raise insufficient_privilege;end if;
  end if;
  -- Receipts and events are append-only. Compute page and revision stamp
  -- in one snapshot, including new activity anywhere in this user's scope.
  with eligible as materialized (
   select z.id,z.created from registry.buyer_receipts z
   where (desk or z.buyer=v_caller) and (scope_contact is null or (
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
   select md5(concat_ws('/',v_caller,op,scope_contact,
    (select count(*) from eligible),
    (select coalesce(sum(hashtextextended(e.id::text,0)::numeric),0) from eligible e),
    (select count(*) from registry.buyer_events ev join eligible e on ev.receipt=e.id
      where desk or ev.op in ('publish','reply','withdraw') or ev.status is not null))) stamp
  ), summaries as (
   select (v_item).created,(v_item).id,
    case when desk then (
     -- Apply established CRM link and ownership checks. No note text,
     -- contact candidates, offer terms or message bodies in the index.
     select (s - 'project' - 'lines')||jsonb_build_object('project',jsonb_build_object(
       'org',s->'project'->'org','city',s->'project'->'city',
       'items',(select jsonb_agg(jsonb_build_object('intent',i->'intent','placement',i->'placement') order by num)
        from jsonb_array_elements(s->'project'->'items') with ordinality v(i,num))),
       'lines',(select jsonb_agg((l-'snapshot')||jsonb_build_object(
        'lastBuyerAt',(select ev.at from registry.buyer_events ev where ev.receipt=(v_item).id
          and ev.line=n and ev.op='reply' order by ev.rev desc limit 1),
        'snapshot',jsonb_build_object('id',l->'snapshot'->'id','source',l->'snapshot'->'source',
         'en',l->'snapshot'->'en','zh',l->'snapshot'->'zh','tier',l->'snapshot'->'tier')) order by n)
        from jsonb_array_elements(s->'lines') with ordinality li(l,n)))
     from registry.buyer_view(v_item,true,'summary') s
    ) else jsonb_build_object('id',(v_item).id,'created',(v_item).created,'lines',(
     select jsonb_agg(jsonb_build_object('snapshot',jsonb_build_object('en',i.item->>'en','zh',i.item->>'zh'),
       'status',coalesce((select case when ev.op='note' then 'review' else ev.status end
         from registry.buyer_events ev where ev.receipt=(v_item).id and ev.line=i.num::integer
          and ev.status is not null order by ev.rev desc limit 1),'submitted')) order by i.num)
      from jsonb_array_elements((v_item).snapshots) with ordinality i(item,num)))
    end as entry
   from visible
  )
  select jsonb_build_object('rows',coalesce((select jsonb_agg(entry order by created desc,id desc) from summaries),'[]'),
    'more',(select count(*)>100 from page),'stamp',token.stamp) into data from token;
  if p->>'stamp' is not null and data->>'stamp' is distinct from p->>'stamp'
    then raise exception 'Queue changed';end if;
  return data;
 end;
end if;
