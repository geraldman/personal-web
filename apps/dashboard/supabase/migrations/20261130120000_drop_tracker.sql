-- Task 1: Remove unused multi-domain tracker schema, views, cron job, and RPCs.
-- Preserves private.app_config (owner_github_id), public.owner_id(), public.is_owner(),
-- public.rls_auto_enable(), and hardens public.set_updated_at().

do $$
begin
  if exists (select 1 from cron.job where jobname = 'weekly-analysis') then
    perform cron.unschedule('weekly-analysis');
  end if;
end;
$$;

delete from private.app_config where key = 'analyze_function_url';

drop view if exists public.public_entries;
drop view if exists public.public_records;
drop view if exists public.tag_usage;
drop view if exists public.time_rollup;

drop table if exists public.record_links cascade;
drop table if exists public.records cascade;
drop table if exists public.record_kinds cascade;
drop table if exists public.import_batches cascade;
drop table if exists public.sync_runs cascade;
drop table if exists public.platform_accounts cascade;
drop table if exists public.analyses cascade;
drop table if exists public.platforms cascade;

drop function if exists private.review_prefill(uuid, date, date);
drop function if exists private.stats_activity(uuid, text, text, date, date);
drop function if exists private.stats_by_field(uuid, text, text);
drop function if exists private.stats_by_platform(uuid, text);
drop function if exists private.stats_by_rank(uuid, text);
drop function if exists private.stats_by_tag(uuid, text, integer);
drop function if exists private.stats_kpis(uuid, text);
drop function if exists private.trigger_weekly_analysis();
drop function if exists private.validate_record();

drop function if exists public.compute_stats_snapshot(uuid);
drop function if exists public.review_prefill(uuid, date, date);
drop function if exists public.stats_activity(uuid, text, date, date, text);
drop function if exists public.stats_by_field(uuid, text, text);
drop function if exists public.stats_by_platform(uuid, text);
drop function if exists public.stats_by_rank(uuid, text);
drop function if exists public.stats_by_tag(uuid, text, integer);
drop function if exists public.stats_kpis(uuid, text);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;
