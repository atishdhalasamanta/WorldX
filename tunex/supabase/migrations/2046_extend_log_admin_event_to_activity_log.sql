-- ============================================================================
-- Fix admin activity logging: extend log_admin_event to also populate
-- admin_activity_log so the /admin/admins/activity page receives real data.
-- ============================================================================

create or replace function public.log_admin_event(
  p_action text,
  p_target_user_id uuid,
  p_email text,
  p_detail jsonb default '{}'::jsonb,
  p_ip_address text default null,
  p_user_agent text default null,
  p_admin_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_id uuid;
  v_description text;
begin
  insert into public.admin_audit_log (target_user_id, action, email, detail, ip_address)
  values (p_target_user_id, p_action, lower(p_email), coalesce(p_detail, '{}'::jsonb), p_ip_address);

  insert into public.activity_logs (action, entity, admin_email, details, ip_address)
  values (p_action, 'admin_auth', lower(p_email), coalesce(p_detail, '{}'::jsonb), p_ip_address);

  v_admin_id := p_admin_id;
  if v_admin_id is null then
    select id into v_admin_id
    from public.admin_accounts
    where lower(email) = lower(p_email)
    limit 1;
  end if;

  if v_admin_id is not null then
    v_description := coalesce(
      p_detail->>'description',
      p_detail->>'phase',
      p_detail->>'message',
      p_action
    );

    insert into public.admin_activity_log (
      admin_id,
      activity_type,
      activity_description,
      metadata,
      ip_address,
      user_agent,
      created_at
    ) values (
      v_admin_id,
      p_action,
      v_description,
      coalesce(p_detail, '{}'::jsonb),
      p_ip_address,
      p_user_agent,
      now()
    );
  end if;
end;
$$;

revoke all on function public.log_admin_event(text, uuid, text, jsonb, text, text, uuid) from public, anon, authenticated;
grant execute on function public.log_admin_event(text, uuid, text, jsonb, text, text, uuid) to service_role;
