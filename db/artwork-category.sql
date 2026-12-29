begin;
-- Keep all other details, including legacy cover fields, on the server.
create function public.qs_set_artwork_series(p_card text,p_rev integer,p_series text)
returns integer language plpgsql security definer set search_path='' as $$
declare v integer;
begin
 if registry.has_role(array['admin']) is not true then raise insufficient_privilege; end if;
 if p_series is null or length(p_series)>120 or p_series ~ '[[:cntrl:]]' then
  raise exception 'Invalid series';
 end if;
 update registry.folders
 set info=jsonb_set(info,'{series}',to_jsonb(p_series)),editor=auth.uid(),modified=now(),rev=rev+1
 where card=p_card and rev=p_rev and length(jsonb_set(info,'{series}',to_jsonb(p_series))::text)<=16000
 returning rev into v;
 if not found then raise exception 'Stale or invalid folder'; end if;
 insert into registry.audit(actor,action) values(auth.uid(),'folder.series:'||p_card||':'||v);
 return v;
end $$;
revoke all on function public.qs_set_artwork_series(text,integer,text) from public,anon;
grant execute on function public.qs_set_artwork_series(text,integer,text) to authenticated;
commit;
