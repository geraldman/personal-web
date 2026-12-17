-- Dynamic project & certificate category tables, seed rows, FK swap, grants, and RLS policies.

create table public.project_categories (
  slug text primary key check (slug ~ '^[a-z0-9-]+$' and slug <> 'all'),
  label text not null check (length(btrim(label)) > 0),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.certificate_categories (
  slug text primary key check (slug ~ '^[a-z0-9-]+$' and slug <> 'all'),
  label text not null check (length(btrim(label)) > 0),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index project_categories_sort_idx on public.project_categories (sort_order, slug);
create index certificate_categories_sort_idx on public.certificate_categories (sort_order, slug);

create trigger project_categories_set_updated_at
  before update on public.project_categories
  for each row execute function public.set_updated_at();

create trigger certificate_categories_set_updated_at
  before update on public.certificate_categories
  for each row execute function public.set_updated_at();

-- Seed existing category slugs before adding foreign keys on projects and certificates.
insert into public.project_categories (slug, label, sort_order)
values
  ('web-development', 'Web Development', 1),
  ('security', 'Security', 2),
  ('ctf', 'CTF', 3)
on conflict (slug) do nothing;

insert into public.certificate_categories (slug, label, sort_order)
values
  ('web', 'Web Development', 1),
  ('security', 'Security', 2),
  ('community', 'Community and Leadership', 3)
on conflict (slug) do nothing;

-- Replace static CHECK constraints with relational foreign keys.
alter table public.projects
  drop constraint if exists projects_category_check,
  add constraint projects_category_fkey
    foreign key (category) references public.project_categories(slug)
    on update cascade on delete restrict;

alter table public.certificates
  drop constraint if exists certificates_category_check,
  add constraint certificates_category_fkey
    foreign key (category) references public.certificate_categories(slug)
    on update cascade on delete restrict;

-- Grants & RLS policies (single designated owner writes; public read for portfolio rendering).
alter table public.project_categories enable row level security;
alter table public.certificate_categories enable row level security;

revoke all on table
  public.project_categories,
  public.certificate_categories
from public, anon;

grant select on table
  public.project_categories,
  public.certificate_categories
to anon, authenticated;

grant insert, update, delete on table
  public.project_categories,
  public.certificate_categories
to authenticated;

create policy project_categories_owner_all on public.project_categories
  for all to authenticated
  using (public.is_owner())
  with check (public.is_owner());

create policy certificate_categories_owner_all on public.certificate_categories
  for all to authenticated
  using (public.is_owner())
  with check (public.is_owner());

create policy project_categories_public_select on public.project_categories
  for select to anon, authenticated
  using (true);

create policy certificate_categories_public_select on public.certificate_categories
  for select to anon, authenticated
  using (true);
