(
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
    )
