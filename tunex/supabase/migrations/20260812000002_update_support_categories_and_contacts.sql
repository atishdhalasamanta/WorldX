-- ============================================================================
-- TuneX Support — Update Categories and Contact Methods
-- ============================================================================
-- Adds new support categories (Downloads, Premium & Subscription, Social Support)
-- and extends contact_method check constraint to include social platforms.
-- Safe to re-run (uses DROP CONSTRAINT IF EXISTS).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Update support_tickets category constraint
-- ----------------------------------------------------------------------------
alter table public.support_tickets
  drop constraint if exists support_tickets_category_check;

alter table public.support_tickets
  add constraint support_tickets_category_check
  check (
    category in (
      'Music & Playback',
      'Account & Profile',
      'Playlist & Library',
      'Playlists & Library',
      'Artists & Movies',
      'Technical Issue',
      'Payment/Billing',
      'Downloads',
      'Premium & Subscription',
      'Social Support',
      'Other'
    )
  );

-- ----------------------------------------------------------------------------
-- 2. Update support_tickets contact_method constraint
-- ----------------------------------------------------------------------------
alter table public.support_tickets
  drop constraint if exists support_tickets_contact_method_check;

alter table public.support_tickets
  add constraint support_tickets_contact_method_check
  check (
    contact_method in (
      'Email',
      'Phone',
      'Support Ticket',
      'Instagram',
      'Facebook',
      'Threads',
      'Snapchat',
      'WhatsApp',
      'Telegram'
    )
  );
