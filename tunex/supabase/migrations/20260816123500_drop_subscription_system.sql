-- ============================================================================
-- TuneX — Drop Subscription / Payment System
-- ============================================================================
-- Reverses the subscription system introduced in the removed migration.
-- Only drops objects that belong exclusively to the payment/subscription system.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Drop triggers on payment tables
-- ----------------------------------------------------------------------------
do $$
begin
  drop trigger if exists subscription_plans_updated_at on public.subscription_plans;
exception
  when undefined_table then null;
end
$$;
do $$
begin
  drop trigger if exists subscriptions_updated_at on public.subscriptions;
exception
  when undefined_table then null;
end
$$;
do $$
begin
  drop trigger if exists student_verifications_updated_at on public.student_verifications;
exception
  when undefined_table then null;
end
$$;
do $$
begin
  drop trigger if exists coupons_updated_at on public.coupons;
exception
  when undefined_table then null;
end
$$;
do $$
begin
  drop trigger if exists increment_coupon_redemption_trigger on public.coupon_redemptions;
exception
  when undefined_table then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 2. Drop helper functions
-- ----------------------------------------------------------------------------
do $$
begin
  drop trigger if exists update_profiles_updated_at on public.profiles;
  drop trigger if exists update_admin_updated_at on public.admin_accounts;
  drop trigger if exists trg_admin_requests_updated on public.admin_requests;
  drop trigger if exists trg_admin_accounts_updated on public.admin_accounts;
  drop trigger if exists update_artists_updated_at on public.artists;
  drop function if exists public.update_updated_at_column();
exception
  when others then null;
end
$$;
drop function if exists public.increment_coupon_redemption();
drop function if exists public.check_subscription_expiry();
drop function if exists public.get_user_subscription(uuid);
drop function if exists public.can_use_feature(uuid, text);
drop function if exists public.calculate_yearly_savings(text, text);

-- ----------------------------------------------------------------------------
-- 3. Drop view
-- ----------------------------------------------------------------------------
drop view if exists public.subscription_stats;

-- ----------------------------------------------------------------------------
-- 4. Revoke grants on the view (no-op if view already dropped)
-- ----------------------------------------------------------------------------
do $$
begin
  revoke all on public.subscription_stats from authenticated;
  revoke all on public.subscription_stats from anon;
exception
  when others then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 5. Drop tables (child tables first to satisfy foreign keys)
-- ----------------------------------------------------------------------------
drop table if exists public.coupon_redemptions;
drop table if exists public.coupons;
drop table if exists public.student_verifications;
drop table if exists public.subscription_events;
drop table if exists public.payment_transactions;
drop table if exists public.subscriptions;
drop table if exists public.subscription_plans;

-- ----------------------------------------------------------------------------
-- 6. Drop remaining indexes that may survive table drops
-- ----------------------------------------------------------------------------
drop index if exists public.subscription_plans_slug_idx;
drop index if exists public.subscription_plans_active_idx;
drop index if exists public.subscriptions_profile_id_idx;
drop index if exists public.subscriptions_plan_id_idx;
drop index if exists public.subscriptions_status_idx;
drop index if exists public.subscriptions_billing_cycle_idx;
drop index if exists public.subscriptions_expires_at_idx;
drop index if exists public.subscriptions_provider_subscription_id_idx;
drop index if exists public.payment_transactions_profile_id_idx;
drop index if exists public.payment_transactions_subscription_id_idx;
drop index if exists public.payment_transactions_provider_order_id_idx;
drop index if exists public.payment_transactions_provider_transaction_id_idx;
drop index if exists public.payment_transactions_status_idx;
drop index if exists public.payment_transactions_billing_cycle_idx;
drop index if exists public.payment_transactions_created_at_idx;
drop index if exists public.subscription_events_profile_id_idx;
drop index if exists public.subscription_events_subscription_id_idx;
drop index if exists public.subscription_events_event_type_idx;
drop index if exists public.subscription_events_created_at_idx;
drop index if exists public.student_verifications_profile_id_idx;
drop index if exists public.student_verifications_status_idx;
drop index if exists public.student_verifications_reviewed_by_idx;
drop index if exists public.student_verifications_expires_at_idx;
drop index if exists public.coupons_code_idx;
drop index if exists public.coupons_plan_id_idx;
drop index if exists public.coupons_active_idx;
drop index if exists public.coupons_validity_idx;
drop index if exists public.coupon_redemptions_coupon_id_idx;
drop index if exists public.coupon_redemptions_profile_id_idx;
drop index if exists public.coupon_redemptions_subscription_id_idx;

-- ----------------------------------------------------------------------------
-- 7. Remove is_premium / premium_since columns added for the payment system
--    These columns were added by earlier migrations but are exclusively
--    related to subscription billing. Removing them keeps the schema clean.
-- ----------------------------------------------------------------------------
alter table public.profiles drop column if exists is_premium;
alter table public.profiles drop column if exists premium_since;
alter table public.admin drop column if exists is_premium;
alter table public.admin drop column if exists premium_since;
drop index if exists public.admin_is_premium_idx;
drop index if exists public.profiles_is_premium_idx;
