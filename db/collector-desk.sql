-- Include only in the checked owner branch of the existing RPC. Reduce
-- each immutable event stream once. Project full rows for one page only.
if desk and p->'desk'='true'::jsonb then
 declare
  v_day date:=(p->>'day')::date;
  v_size int:=least(20,greatest(1,coalesce((p->>'limit')::int,20)));
  v_before uuid:=(p->'before'->>'id')::uuid;
  v_line int:=(p->'before'->>'line')::int;
 begin
  if v_day is null or length(v_query)>160 then raise exception 'Invalid desk request';end if;
  if p->>'before' is not null and (v_before is null or v_line is null or p->>'stamp' is null)
    then raise exception 'Queue changed';end if;
  with ownership as (
   select distinct on (ev.receipt) ev.receipt,coalesce((ev.extra->>'to')::uuid,ev.actor) as uid
    from registry.buyer_events ev where ev.op in ('claim','assign') order by ev.receipt,ev.rev desc
  ), links as (
   select distinct on (ev.receipt) ev.receipt,(ev.extra->>'contactId')::uuid as contact
    from registry.buyer_events ev where ev.op='link' order by ev.receipt,ev.rev desc
  ), facts as (
   select ev.receipt,ev.line,
    (array_agg(ev.status order by ev.rev desc) filter(where ev.status is not null))[1] as status,
    (array_agg(ev.op order by ev.rev desc) filter(where ev.op in ('reply','publish')))[1] as visible_op,
    (array_agg(ev.at order by ev.rev desc) filter(where ev.op in ('reply','publish')))[1] as activity,
    (array_agg(ev.extra->>'due' order by ev.rev desc) filter(where ev.op='follow'))[1] as follow,
    bool_or(ev.op='review') as reviewed
   from registry.buyer_events ev where ev.line is not null group by ev.receipt,ev.line
  ), scoped as (
   select r.id,i.n::int as line,coalesce(f.status,'submitted') as status,f.reviewed,f.follow,
    coalesce(f.visible_op='reply',false) as answered,coalesce(f.activity,r.created) as activity,
    o.uid as coordinator,c.id as contact
   from registry.buyer_receipts r
    left join ownership o on o.receipt=r.id
    left join links lk on lk.receipt=r.id
    left join auth.users u on u.id=r.buyer and u.deleted_at is null and u.email_confirmed_at is not null
    left join registry.access_requests c on c.id=coalesce(lk.contact,r.contact) and c.applicant=r.buyer
      and c.email=lower(u.email) and c.state in ('approved','registered')
    cross join lateral jsonb_array_elements(r.snapshots) with ordinality i(s,n)
    left join facts f on f.receipt=r.id and f.line=i.n
   where (scope_contact is null or c.id=scope_contact) and
    (v_query='' or strpos(lower(concat_ws(' / ',r.id,c.person,u.email,r.project->>'org',r.project->>'city',
       i.s->>'id',i.s->>'source',i.s->>'en',i.s->>'zh',r.project->'items'->(i.n::int-1)->>'placement',
       (select a.email from auth.users a where a.id=o.uid))),v_query)>0
     or exists(select from registry.buyer_offers bo join registry.archive_catalog ac on ac.id=bo.asset_id
       where bo.id=i.s->>'id' and bo.version=(i.s->>'version')::int
         and strpos(lower(concat_ws(' / ',ac.code,ac.series)),v_query)>0))
  ), states as (
   select *,status not in ('withdrawn','declined','closed') as opened from scoped
  ), flags as materialized (
   select *,opened and answered as waiting,opened and follow is not null and follow<=v_day::text as due,
     opened and coordinator is null as unassigned,opened and coordinator=v_caller as mine from states
  ), matches as (
   select id,line,row_number() over(order by
     case when waiting then 0 when due then 1 when unassigned then 2 when opened then 3 else 4 end,
     case when due and not waiting then follow end,activity desc,id,line) as seq
   from flags where case v_filter
    when 'all' then true when 'actions' then waiting or due or unassigned
    when 'waiting' then waiting when 'due' then due when 'unassigned' then unassigned
    when 'mine' then mine when 'scheduled' then opened and follow is not null
    when 'unlinked' then contact is null when 'assigned' then opened and coordinator is not null
    when 'ready' then status='review' and reviewed when 'closed' then not opened
    else status=v_filter end
  ), cursor_position as (
   select case when v_before is null then 0 else
    (select seq from matches where id=v_before and line=v_line) end as seq
  ), selected as (
   select id,line,seq from matches where seq>(select seq from cursor_position) order by seq limit v_size
  ), visible as (
   select r as v_item from registry.buyer_receipts r where r.id in (select id from selected)
  ), totals as (
   select count(*) filter(where waiting or due or unassigned) actions,count(*) filter(where waiting) waiting,
     count(*) filter(where due) due,count(*) filter(where unassigned) unassigned,count(*) filter(where mine) mine
    from flags
  )
  select jsonb_build_object('desk',true,'rows',coalesce((select jsonb_agg(
    /* COMPACT RECEIPT */
    ) from visible),'[]'),
    'matches',coalesce((select jsonb_agg(jsonb_build_object('id',id,'line',line) order by seq) from selected),'[]'),
    'counts',(select to_jsonb(t) from totals t),'total',(select count(*) from matches),
    'more',(select count(*) from matches)>pos.seq+v_size,
    'stamp',md5(jsonb_build_array(v_caller,v_day,scope_contact,v_filter,v_query,
       (select count(*) from registry.buyer_events),
       (select count(*) from registry.buyer_receipts),
       (select coalesce(sum(hashtextextended(concat_ws('/',id,line,seq),0)::numeric),0) from matches))::text))
   into data from cursor_position pos where pos.seq is not null;
  if data is null or (p->>'stamp' is not null and data->>'stamp' is distinct from p->>'stamp')
   then raise exception 'Queue changed';end if;
  return data;
 end;
end if;
