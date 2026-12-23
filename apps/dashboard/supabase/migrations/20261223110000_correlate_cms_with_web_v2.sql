-- Correlate Portfolio CMS schema with apps/web v2 redesign.
-- Strictly additive and idempotent.

-- 1. Expand Selected Builds featured_order from 1..3 to 1..6.
alter table public.projects
  drop constraint if exists projects_featured_order_check;

alter table public.projects
  add constraint projects_featured_order_check
  check (featured_order between 1 and 6);

-- 2. Add CMS-managed domain category column to public.skills.
alter table public.skills
  add column if not exists category text not null default 'other';

alter table public.skills
  drop constraint if exists skills_category_check;

alter table public.skills
  add constraint skills_category_check
  check (category in (
    'languages',
    'web-frameworks',
    'data-streaming',
    'infrastructure',
    'security',
    'other'
  ));

-- Backfill known skill keys where category is still 'other' (idempotent).
update public.skills
set category = 'languages'
where category = 'other'
  and key in (
    'html',
    'css',
    'javascript',
    'typescript',
    'python',
    'go',
    'cplusplus',
    'java',
    'php',
    'bash',
    'sql'
  );

update public.skills
set category = 'web-frameworks'
where category = 'other'
  and key in (
    'react',
    'nextjs',
    'node',
    'nodejs',
    'express',
    'laravel',
    'tailwind',
    'tailwindcss',
    'vite',
    'markdown',
    'midtrans',
    'python-telegram-bot'
  );

update public.skills
set category = 'data-streaming'
where category = 'other'
  and key in (
    'postgres',
    'postgresql',
    'mysql',
    'redis',
    'supabase',
    'firebase',
    'opensearch',
    'elastic',
    'redpanda',
    'hivemq',
    'psycopg'
  );

update public.skills
set category = 'infrastructure'
where category = 'other'
  and key in (
    'docker',
    'docker-compose',
    'nginx',
    'linux',
    'git',
    'vercel',
    'googlecloud',
    'r2',
    'cloudflare',
    'n8n'
  );

update public.skills
set category = 'security'
where category = 'other'
  and key in (
    'wazuh',
    'wireshark',
    'burpsuite'
  );

-- 3. Add rotating hero roles array to public.site_profile.
alter table public.site_profile
  add column if not exists hero_roles text[] not null
  default array['Software Engineer', 'Security Engineer'];
