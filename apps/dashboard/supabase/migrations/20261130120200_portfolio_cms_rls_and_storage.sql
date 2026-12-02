-- Task 1: Portfolio CMS RLS policies, grants, and Storage bucket/policies.

alter table public.site_profile enable row level security;
alter table public.social_links enable row level security;
alter table public.skills enable row level security;
alter table public.projects enable row level security;
alter table public.project_skills enable row level security;
alter table public.certificates enable row level security;
alter table public.about_sections enable row level security;
alter table public.about_section_items enable row level security;

revoke all on table
  public.site_profile,
  public.social_links,
  public.skills,
  public.projects,
  public.project_skills,
  public.certificates,
  public.about_sections,
  public.about_section_items
from public, anon;

grant select on table
  public.site_profile,
  public.social_links,
  public.skills,
  public.projects,
  public.project_skills,
  public.certificates,
  public.about_sections,
  public.about_section_items
to anon, authenticated;

grant insert, update, delete on table
  public.site_profile,
  public.social_links,
  public.skills,
  public.projects,
  public.project_skills,
  public.certificates,
  public.about_sections,
  public.about_section_items
to authenticated;

-- Owner policies (single designated GitHub owner via public.is_owner())
create policy site_profile_owner_all on public.site_profile
  for all to authenticated
  using (public.is_owner())
  with check (public.is_owner());

create policy social_links_owner_all on public.social_links
  for all to authenticated
  using (public.is_owner())
  with check (public.is_owner());

create policy skills_owner_all on public.skills
  for all to authenticated
  using (public.is_owner())
  with check (public.is_owner());

create policy projects_owner_all on public.projects
  for all to authenticated
  using (public.is_owner())
  with check (public.is_owner());

create policy project_skills_owner_all on public.project_skills
  for all to authenticated
  using (public.is_owner())
  with check (public.is_owner());

create policy certificates_owner_all on public.certificates
  for all to authenticated
  using (public.is_owner())
  with check (public.is_owner());

create policy about_sections_owner_all on public.about_sections
  for all to authenticated
  using (public.is_owner())
  with check (public.is_owner());

create policy about_section_items_owner_all on public.about_section_items
  for all to authenticated
  using (public.is_owner())
  with check (public.is_owner());

-- Public read policies (published rows only)
create policy site_profile_public_select on public.site_profile
  for select to anon, authenticated
  using (true);

create policy social_links_public_select on public.social_links
  for select to anon, authenticated
  using (is_published = true);

create policy skills_public_select on public.skills
  for select to anon, authenticated
  using (is_published = true);

create policy projects_public_select on public.projects
  for select to anon, authenticated
  using (is_published = true);

create policy certificates_public_select on public.certificates
  for select to anon, authenticated
  using (is_published = true);

create policy about_sections_public_select on public.about_sections
  for select to anon, authenticated
  using (is_published = true);

create policy about_section_items_public_select on public.about_section_items
  for select to anon, authenticated
  using (
    is_published = true
    and exists (
      select 1
      from public.about_sections s
      where s.id = section_id
        and s.is_published = true
    )
  );

create policy project_skills_public_select on public.project_skills
  for select to anon, authenticated
  using (
    exists (
      select 1
      from public.projects p
      where p.id = project_id
        and p.is_published = true
    )
    and exists (
      select 1
      from public.skills s
      where s.key = skill_key
        and s.is_published = true
    )
  );

-- Storage bucket + RLS for portfolio media
insert into storage.buckets (id, name, public)
values ('portfolio-media', 'portfolio-media', true)
on conflict (id) do update set public = true;

drop policy if exists portfolio_media_public_select on storage.objects;
create policy portfolio_media_public_select on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'portfolio-media');

drop policy if exists portfolio_media_owner_insert on storage.objects;
create policy portfolio_media_owner_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'portfolio-media' and public.is_owner());

drop policy if exists portfolio_media_owner_update on storage.objects;
create policy portfolio_media_owner_update on storage.objects
  for update to authenticated
  using (bucket_id = 'portfolio-media' and public.is_owner())
  with check (bucket_id = 'portfolio-media' and public.is_owner());

drop policy if exists portfolio_media_owner_delete on storage.objects;
create policy portfolio_media_owner_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'portfolio-media' and public.is_owner());
