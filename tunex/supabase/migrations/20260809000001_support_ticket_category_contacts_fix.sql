-- ============================================================================
-- TuneX Support — Category Constraint Alignment
-- ============================================================================
-- Keeps existing ticket data readable while allowing the requested support form
-- categories, including Payment/Billing and the singular Playlist & Library.
-- ============================================================================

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
      'Other'
    )
  );
