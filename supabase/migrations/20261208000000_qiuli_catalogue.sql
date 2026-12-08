create table public.qiuli_catalogue_entries (
  kind text not null check (kind in ('series', 'work', 'exhibition', 'edition')),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  published boolean not null default false,
  primary key (kind, slug)
);

alter table public.qiuli_catalogue_entries enable row level security;
revoke all on table public.qiuli_catalogue_entries from public, anon, authenticated;
grant select (kind, slug, content) on table public.qiuli_catalogue_entries to anon, authenticated;
grant select, insert, update, delete on table public.qiuli_catalogue_entries to service_role;

create policy "Anyone can read published catalogue entries"
on public.qiuli_catalogue_entries for select
to anon, authenticated
using (published);
