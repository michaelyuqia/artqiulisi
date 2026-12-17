begin;
create extension if not exists pg_net;
create extension if not exists pg_cron;
create function registry.portal_mail() returns void language plpgsql security definer set search_path='' as $$
declare token text; recipient text; sender text; item registry.access_requests; job bigint;
begin
 select u.email into recipient from registry.portal_owner o join auth.users u on u.id=o.uid
 join registry.staff s on s.user_id=o.uid and s.role='admin' and s.active
 where u.deleted_at is null and u.email_confirmed_at is not null;
 select decrypted_secret into token from vault.decrypted_secrets where name='studio_resend_key';
 if recipient is null or token is null then return;end if;
 select decrypted_secret into sender from vault.decrypted_secrets where name='studio_from';
 update registry.access_requests a set mail=case when h.status_code between 200 and 299 then 'accepted' else 'failed' end
 from net._http_response h where a.delivery=h.id and a.mail='sending';
 update registry.access_requests set mail='failed' where mail='sending' and attempted<now()-interval '10 minutes';
 for item in select * from registry.access_requests where state='pending' and requested<>'collector' and
 (mail='queued' or (mail='failed' and attempted<now()-interval '30 minutes' and created>now()-interval '24 hours'))
 order by created limit 1 for update skip locked loop
 job:=net.http_post(url:='https://api.resend.com/emails',
 headers:=jsonb_build_object('Authorization','Bearer '||token,'Content-Type','application/json','Idempotency-Key','studio-'||item.id),
 body:=jsonb_build_object('from',coalesce(sender,'Qiuli Si <onboarding@resend.dev>'),'to',jsonb_build_array(recipient),
 'subject','Studio · 新的权限申请 / '||item.requested,
 'text','Sign in to review the request under Members / CRM. 请登录后在成员与客户中审核。 https://qiulisistudio.vercel.app/studio/'));
 update registry.access_requests set delivery=job,mail='sending',attempted=now() where id=item.id;
 end loop;
end$$;
revoke all on function registry.portal_mail() from public,anon,authenticated;
select cron.schedule('studio-application-notices','* * * * *','select registry.portal_mail()');
commit;
