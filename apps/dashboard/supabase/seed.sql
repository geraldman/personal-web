-- Legacy tracker platform seed removed after 20261130120000_drop_tracker.sql dropped public.platforms.
-- Portfolio CMS seeding lives in migrations/20261130120300_portfolio_cms_seed.sql
-- and v2 column backfills live in migrations/20261223110000_correlate_cms_with_web_v2.sql.

update public.site_profile
set
  portrait_url = '/assets/gerald-potrait.webp',
  hero_roles = array['Software Engineer', 'Security Engineer']
where id = 'main';
