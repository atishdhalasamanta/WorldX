# Admin Profile Center - Setup Guide

## Overview

The Admin Profile Center is a comprehensive, production-ready profile management system for the TuneX Admin Dashboard. It provides admins with full control over their profile, security settings, activity tracking, and more.

## Features Implemented

### ✅ Core Features
- **Profile Header**: Display name, username, admin ID, role, verified badge, online status, join date, last login
- **Personal Information**: Full editing capabilities for all personal details
- **Security Center**: Password management, 2FA toggle, secret code, trusted devices, logout from all devices
- **Profile Picture Upload**: Upload with crop, zoom, rotate capabilities
- **Cover Image Upload**: Custom banner image management
- **Login History**: Real-time login activity with location and device info
- **Activity Timeline**: Activity feed tracking all admin actions
- **Dashboard Statistics**: Beautiful stat cards with key metrics
- **Profile Completion**: Circular progress indicator with completion tracking
- **Bio Section**: About me, skills, experience, and social links
- **Preferences**: Theme, language, timezone, notifications, security settings
- **Notification Center**: Real-time notifications with priority levels
- **Storage Usage**: Monitor storage consumption across file types
- **Admin Performance**: Charts showing activity metrics (weekly/monthly)
- **Connected Accounts**: OAuth provider management (Google, Microsoft, GitHub)
- **Data Export**: Export data in CSV, Excel, and PDF formats
- **Danger Zone**: Delete images, deactivate account, delete account with password confirmation

## Database Setup

### 1. Run the Supabase Migrations

Run the following SQL migrations in your Supabase Dashboard SQL Editor:

```sql
-- Migration 1: Create admin_profiles and related tables
-- File: supabase/migrations/2036_create_admin_profiles_table.sql
```

This creates:
- `admin_profiles` table (main profile data)
- `admin_activity_log` table (activity timeline)
- `admin_security_log` table (security events)
- `admin_notifications` table (notification center)
- `admin_performance_stats` table (performance metrics)

### 2. Set up Storage Buckets

Run the storage migration:

```sql
-- Migration 2: Create storage buckets
-- File: supabase/migrations/2037_create_admin_storage_buckets.sql
```

This creates:
- `admin-avatars` bucket (profile pictures, 5MB limit)
- `admin-covers` bucket (cover images, 10MB limit)
- `admin-documents` bucket (documents, 25MB limit)

**Important**: You may need to create these buckets manually in the Supabase Dashboard > Storage section if the SQL doesn't create them automatically.

### 3. Enable Realtime

The migrations already enable Supabase Realtime for all tables. Ensure Realtime is enabled in your Supabase project settings.

## Installation

### 1. Install Dependencies

```bash
npm install @radix-ui/react-slider
```

### 2. Environment Variables

Ensure your `.env.local` file has:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

## Navigation

The profile page is accessible at:
- **Route**: `/admin/profile`
- **Sidebar**: "My Profile" under the "Account" section

## File Structure

```
src/app/admin/profile/
├── page.tsx                          # Main profile page with tabs
└── components/
    ├── ProfileHeader.tsx             # Profile header with cover and avatar
    ├── PersonalInformation.tsx       # Personal info editing
    ├── SecurityCenter.tsx            # Security settings
    ├── ProfilePictureUpload.tsx      # Avatar upload with crop/zoom
    ├── CoverImageUpload.tsx          # Cover image upload
    ├── LoginHistory.tsx              # Login activity table
    ├── ActivityTimeline.tsx         # Activity feed
    ├── DashboardStatistics.tsx       # Stats cards
    ├── ProfileCompletion.tsx         # Completion progress
    ├── BioSection.tsx                # Bio and social links
    ├── Preferences.tsx               # Settings preferences
    ├── NotificationCenter.tsx         # Notification management
    ├── StorageUsage.tsx              # Storage monitoring
    ├── AdminPerformance.tsx          # Performance charts
    ├── ConnectedAccounts.tsx         # OAuth connections
    ├── DataExport.tsx                # Data export functionality
    └── DangerZone.tsx               # Account deletion/deactivation
```

## UI Components Used

All components use the existing shadcn/ui components. A new `slider.tsx` component was added for the Preferences section.

## Key Features

### Real-time Updates
- Profile updates sync instantly across the dashboard via Supabase Realtime
- Login history updates in real-time
- Notifications appear instantly
- Activity timeline updates live

### Security
- Row Level Security (RLS) enabled on all tables
- Admins can only read/update their own data
- Service role required for privileged operations
- Password confirmation for sensitive actions

### Responsive Design
- Fully responsive for desktop, laptop, tablet, and mobile
- Glassmorphism design with dark theme
- Smooth animations and transitions
- Loading skeletons for better UX

### Data Export
- CSV export (fully functional)
- Excel export (CSV format, requires xlsx library for native Excel)
- PDF export (text format, requires jsPDF library for native PDF)

## Production Checklist

Before deploying to production:

- [ ] Run all Supabase migrations
- [ ] Create storage buckets manually if needed
- [ ] Set up proper RLS policies
- [ ] Enable Realtime in Supabase
- [ ] Configure environment variables
- [ ] Test profile creation
- [ ] Test image uploads
- [ ] Test security features
- [ ] Test real-time updates
- [ ] Test data export
- [ ] Verify responsive design on mobile

## Future Enhancements

To add native Excel/PDF export support:
```bash
npm install xlsx jspdf
```

Then update `DataExport.tsx` to use these libraries.

## Troubleshooting

### Storage buckets not created
If the SQL migration doesn't create buckets:
1. Go to Supabase Dashboard > Storage
2. Create buckets manually with the names: `admin-avatars`, `admin-covers`, `admin-documents`
3. Set them as public for avatars and covers
4. Configure file size limits and allowed MIME types

### Realtime not working
1. Check Supabase Dashboard > Replication > Realtime
2. Ensure tables are added to Realtime publication
3. Check your Supabase project has Realtime enabled

### Profile not loading
1. Check admin is logged in via `useAdminAuth`
2. Verify admin exists in `admin_accounts` table
3. Check RLS policies allow the admin to read their own profile

## Support

For issues or questions, check:
1. Supabase logs in the dashboard
2. Browser console for client-side errors
3. Network tab for API request failures
