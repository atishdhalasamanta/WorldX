-- ============================================================================
-- Fix admin_profiles profile_completion trigger recursion/insert bug
-- ============================================================================
-- The existing BEFORE trigger called calculate_profile_completion() during
-- INSERT before the row existed, so it always returned 0 and stored 0%.
-- This changes it to an AFTER trigger with a non-recursive update guard.
-- ============================================================================

drop trigger if exists admin_profiles_auto_completion on public.admin_profiles;

create or replace function public.auto_calculate_profile_completion()
returns trigger
language plpgsql
as $$
declare
  new_completion integer;
begin
  new_completion := public.calculate_profile_completion(NEW.admin_id);

  if NEW.profile_completion is distinct from new_completion then
    update public.admin_profiles
       set profile_completion = new_completion
     where id = NEW.id;
  end if;

  return NEW;
end;
$$;

create trigger admin_profiles_auto_completion
  after insert or update on public.admin_profiles
  for each row execute function public.auto_calculate_profile_completion();
