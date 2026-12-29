begin;
alter policy qs_archive_create on storage.objects with check (
 bucket_id='archive-private' and (select registry.has_role(array['admin','archivist']))
 and name ~ '^intake/[0-9a-f]{64}\.(jpg|jpeg|heic|heif|webp|tiff|tif|png)$'
);
alter policy qs_contributor_insert on storage.objects with check (
 bucket_id='archive-private' and (select registry.has_role(array['photographer']))
 and name ~ ('^intake/'||(select auth.uid())::text||'/[0-9a-f]{64}\.(jpg|jpeg|heic|heif|png|webp|tif|tiff|mp4|mov|webm)$')
);
alter policy qs_intake_add on storage.objects with check (
 registry.intake_path(name) and (
 (bucket_id='archive-private' and name ~ '^intake/[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{64}[.](jpg|jpeg|heic|heif|webp|png|tif|tiff|mp4|mov|webm)$')
 or (bucket_id='studio-docs' and name ~ '^intake/[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{64}[.](heic|heif|pdf|glb|mp3|m4a|wav|ogg|opus|weba)$')));
alter policy qs_shoot_parts_write on storage.objects with check (bucket_id='shoot-parts'
 and name ~ '^intake/[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{64}[.](jpg|jpeg|heic|heif|webp|png|tif|tiff|mp4|mov|webm)/[0-7][.]bin$'
 and registry.intake_path(name));
commit;
