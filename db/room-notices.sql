begin;
alter table registry.access_requests add column sms_job bigint, add column sms_state text;
create function registry.room_sms() returns void language plpgsql security definer set search_path='' as $$
declare token text; dest text; sender text; k uuid; job bigint;
begin
 update registry.access_requests a set sms_state=case when h.status_code between 200 and 299 then 'accepted' else 'failed' end
 from net._http_response h where h.id=a.sms_job and a.sms_state='sending';
 if not exists(select from registry.access_requests where project='Dallas' and requested='partner' and state='pending' and sms_job is null and created>now()-interval '1 day') then return;end if;
 select decrypted_secret into token from vault.decrypted_secrets where name='studio_telnyx_key';
 select decrypted_secret into dest from vault.decrypted_secrets where name='studio_owner_phone';
 select decrypted_secret into sender from vault.decrypted_secrets where name='studio_sms_from';
 if token is null or coalesce(dest,'') !~ '^[+][1-9][0-9]{7,14}$' or sender is null then return;end if;
 if not exists(select from registry.portal_owner o join registry.staff s on s.user_id=o.uid where s.active and s.role='admin') then return;end if;
 select id into k from registry.access_requests where project='Dallas' and requested='partner' and state='pending' and sms_job is null and created>now()-interval '1 day' order by created limit 1 for update skip locked;
 if k is null then return;end if;
 job:=net.http_post(url:='https://api.telnyx.com/v2/messages',headers:=jsonb_build_object('Authorization','Bearer '||token,'Content-Type','application/json'),
 body:=jsonb_build_object('from',sender,'to',dest,'text','Qiuli Si Studio: Dallas application pending. Review in Members / CRM at https://qiulisistudio.vercel.app/studio/'));
 update registry.access_requests set sms_state='sending',sms_job=job where id=k;
end$$;
revoke all on function registry.room_sms() from public,anon,authenticated;
select cron.schedule('studio-room-notices','* * * * *','select registry.room_sms()');
commit;
