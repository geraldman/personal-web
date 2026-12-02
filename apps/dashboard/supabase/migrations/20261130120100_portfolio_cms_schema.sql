-- Task 1: Portfolio CMS schema (8 relational tables + constraints + triggers).

create table public.site_profile (
  id text primary key default 'main' check (id = 'main'),
  owner_name text not null,
  hero_headline text not null,
  hero_subtitle text not null,
  hero_bio text not null,
  hero_status_messages text[] not null default '{}',
  cv_url text not null,
  home_about_title text not null,
  home_about_paragraphs text[] not null default '{}',
  detailed_about_title text not null,
  detailed_about_paragraphs text[] not null default '{}',
  portrait_url text not null,
  static_stats jsonb not null default '{"projects_label":"7+","years_count":2,"uptime_label":"99%"}'::jsonb,
  security_values text[] not null default '{}',
  contact_availability_text text not null,
  contact_focus_text text not null,
  updated_at timestamptz not null default now()
);

create table public.social_links (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  href text not null,
  description text not null default '',
  icon_kind text not null check (icon_kind in ('builtin', 'uploaded')),
  icon_ref text not null,
  sort_order int not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.skills (
  key text primary key check (key ~ '^[a-z0-9-]+$'),
  label text not null,
  icon_kind text not null check (icon_kind in ('builtin', 'uploaded', 'badge')),
  icon_ref text not null,
  color text not null default 'var(--color-accent)',
  show_in_marquee boolean not null default true,
  sort_order int not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  title text not null,
  description text not null,
  category text not null check (category in ('web-development', 'security', 'ctf')),
  status text not null check (status in ('live', 'in-progress', 'archived')),
  preview_image text,
  preview_images text[] not null default '{}',
  preview_gif text,
  preview_video text,
  featured boolean not null default false,
  featured_order smallint check (featured_order between 1 and 3),
  github_url text,
  live_url text,
  writeup_url text,
  devpost_url text,
  sort_order int not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index projects_featured_order_unique
  on public.projects (featured_order)
  where featured = true and featured_order is not null;

create table public.project_skills (
  project_id text not null references public.projects(id) on delete cascade,
  skill_key text not null references public.skills(key) on delete restrict,
  sort_order int not null default 0,
  primary key (project_id, skill_key)
);

create table public.certificates (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  title text not null,
  issuer text not null,
  category text not null check (category in ('web', 'security', 'community')),
  status text not null check (status in ('completed', 'in-progress', 'planned')),
  summary text not null,
  date_label text not null,
  preview_image text,
  credential_url text,
  sort_order int not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.about_sections (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]+$'),
  eyebrow_label text not null,
  title text not null,
  description text,
  layout_type text not null check (layout_type in ('timeline', 'cards', 'markdown')),
  body_markdown text,
  sort_order int not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.about_section_items (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.about_sections(id) on delete cascade,
  title text not null,
  subtitle text,
  period text,
  highlights text[] not null default '{}',
  link_url text,
  link_label text,
  sort_order int not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index social_links_sort_idx on public.social_links (sort_order, created_at);
create index skills_sort_idx on public.skills (sort_order, key);
create index projects_sort_idx on public.projects (sort_order, created_at);
create index project_skills_skill_idx on public.project_skills (skill_key);
create index certificates_sort_idx on public.certificates (sort_order, created_at);
create index about_sections_sort_idx on public.about_sections (sort_order, created_at);
create index about_section_items_sort_idx on public.about_section_items (section_id, sort_order, created_at);

create trigger site_profile_set_updated_at
  before update on public.site_profile
  for each row execute function public.set_updated_at();

create trigger social_links_set_updated_at
  before update on public.social_links
  for each row execute function public.set_updated_at();

create trigger skills_set_updated_at
  before update on public.skills
  for each row execute function public.set_updated_at();

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

create trigger certificates_set_updated_at
  before update on public.certificates
  for each row execute function public.set_updated_at();

create trigger about_sections_set_updated_at
  before update on public.about_sections
  for each row execute function public.set_updated_at();

create trigger about_section_items_set_updated_at
  before update on public.about_section_items
  for each row execute function public.set_updated_at();
