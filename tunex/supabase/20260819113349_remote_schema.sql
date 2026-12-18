drop extension if exists "pg_net";

drop trigger if exists "update_artists_updated_at" on "public"."artists";

drop trigger if exists "touch_fusion_updated_at" on "public"."fusions";

drop trigger if exists "playlist_collaborators_touch_updated_at" on "public"."playlist_collaborators";

drop trigger if exists "touch_user_listening_stats_updated_at" on "public"."user_listening_stats";

drop trigger if exists "admin_protect_privileges" on "public"."admin";

drop trigger if exists "admin_touch_updated_at" on "public"."admin";

drop trigger if exists "trigger_sync_login_activity_presence" on "public"."admin";

drop trigger if exists "admin_accounts_protect_approved_by" on "public"."admin_accounts";

drop trigger if exists "admin_accounts_revoke_token" on "public"."admin_accounts";

drop trigger if exists "admin_accounts_touch_updated_at" on "public"."admin_accounts";

drop trigger if exists "admin_performance_stats_touch_updated_at" on "public"."admin_performance_stats";

drop trigger if exists "admin_profiles_auto_completion" on "public"."admin_profiles";

drop trigger if exists "admin_profiles_touch_updated_at" on "public"."admin_profiles";

drop trigger if exists "admin_requests_protect_approved_by" on "public"."admin_requests";

drop trigger if exists "admin_requests_revoke_token" on "public"."admin_requests";

drop trigger if exists "admin_requests_touch_updated_at" on "public"."admin_requests";

drop trigger if exists "album_songs_touch_updated_at" on "public"."album_songs";

drop trigger if exists "albums_touch_updated_at" on "public"."albums";

drop trigger if exists "announcements_touch_updated_at" on "public"."announcements";

drop trigger if exists "app_settings_touch_updated_at" on "public"."app_settings";

drop trigger if exists "artists_touch_updated_at" on "public"."artists";

drop trigger if exists "banners_touch_updated_at" on "public"."banners";

drop trigger if exists "categories_touch_updated_at" on "public"."categories";

drop trigger if exists "device_sessions_touch_updated_at" on "public"."device_sessions";

drop trigger if exists "download_history_touch_updated_at" on "public"."download_history";

drop trigger if exists "trigger_increment_song_downloads" on "public"."download_history";

drop trigger if exists "email_templates_touch_updated_at" on "public"."email_templates";

drop trigger if exists "explore_sections_touch_updated_at" on "public"."explore_sections";

drop trigger if exists "feature_requests_updated_at" on "public"."feature_requests";

drop trigger if exists "featured_items_touch_updated_at" on "public"."featured_items";

drop trigger if exists "genres_touch_updated_at" on "public"."genres";

drop trigger if exists "homepage_sections_touch_updated_at" on "public"."homepage_sections";

drop trigger if exists "jam_sessions_touch_updated_at" on "public"."jam_sessions";

drop trigger if exists "trigger_detect_impossible_travel" on "public"."login_activity";

drop trigger if exists "trigger_sync_admin_presence" on "public"."login_activity";

drop trigger if exists "trigger_sync_profiles_presence" on "public"."login_activity";

drop trigger if exists "trigger_update_login_activity_updated_at" on "public"."login_activity";

drop trigger if exists "movies_touch_updated_at" on "public"."movies";

drop trigger if exists "notifications_touch_updated_at" on "public"."notifications";

drop trigger if exists "playlists_touch_updated_at" on "public"."playlists";

drop trigger if exists "profiles_touch_updated_at" on "public"."profiles";

drop trigger if exists "reports_touch_updated_at" on "public"."reports";

drop trigger if exists "songs_touch_updated_at" on "public"."songs";

drop trigger if exists "support_tickets_updated_at" on "public"."support_tickets";

drop trigger if exists "trending_items_touch_updated_at" on "public"."trending_items";

drop trigger if exists "user_notifications_touch_updated_at" on "public"."user_notifications";

drop trigger if exists "user_player_settings_touch_updated_at" on "public"."user_player_settings";

drop trigger if exists "trigger_update_user_presence_updated_at" on "public"."user_presence";

drop trigger if exists "video_songs_touch_updated_at" on "public"."video_songs";

drop trigger if exists "whatsapp_conversations_touch_updated_at" on "public"."whatsapp_conversations";

drop trigger if exists "whatsapp_messages_touch_updated_at" on "public"."whatsapp_messages";

drop trigger if exists "whatsapp_templates_touch_updated_at" on "public"."whatsapp_templates";

drop policy "admin_insert_clerk_safe" on "public"."admin";

drop policy "admin_select_clerk" on "public"."admin";

drop policy "admin_update_clerk_safe" on "public"."admin";

drop policy "admins_can_view_admin" on "public"."admin";

drop policy "admin_accounts_no_access" on "public"."admin_accounts";

drop policy "admins_can_insert_admin_accounts" on "public"."admin_accounts";

drop policy "admin_logs_select_all" on "public"."admin_logs";

drop policy "album_songs_delete_admin" on "public"."album_songs";

drop policy "album_songs_insert_admin" on "public"."album_songs";

drop policy "album_songs_update_admin" on "public"."album_songs";

drop policy "analytics_events_delete_admin" on "public"."analytics_events";

drop policy "analytics_events_insert_system" on "public"."analytics_events";

drop policy "analytics_events_select_admin" on "public"."analytics_events";

drop policy "analytics_events_update_admin" on "public"."analytics_events";

drop policy "api_keys_insert_admin" on "public"."api_keys";

drop policy "api_keys_select_admin" on "public"."api_keys";

drop policy "api_keys_update_admin" on "public"."api_keys";

drop policy "anon_can_read_published_active_artists" on "public"."artists";

drop policy "admins_can_view_backups" on "public"."backups";

drop policy "backups_insert_admin" on "public"."backups";

drop policy "backups_select_all" on "public"."backups";

drop policy "admins_can_delete_blocked_ips" on "public"."blocked_ips";

drop policy "admins_can_insert_blocked_ips" on "public"."blocked_ips";

drop policy "admins_can_update_blocked_ips" on "public"."blocked_ips";

drop policy "admins_can_view_blocked_ips" on "public"."blocked_ips";

drop policy "blocked_ips_select_all" on "public"."blocked_ips";

drop policy "users_can_insert_reports" on "public"."content_reports";

drop policy "users_can_view_own_reports" on "public"."content_reports";

drop policy "anon_can_read_active_explore_sections" on "public"."explore_sections";

drop policy "fusion_members_delete" on "public"."fusion_members";

drop policy "fusion_members_insert" on "public"."fusion_members";

drop policy "users_can_view_fusion_members" on "public"."fusion_members";

drop policy "users_can_insert_fusion_messages" on "public"."fusion_messages";

drop policy "users_can_view_fusion_messages" on "public"."fusion_messages";

drop policy "users_can_delete_fusion_reactions" on "public"."fusion_reactions";

drop policy "users_can_insert_fusion_reactions" on "public"."fusion_reactions";

drop policy "users_can_view_fusion_reactions" on "public"."fusion_reactions";

drop policy "users_can_view_fusion_tracks" on "public"."fusion_tracks";

drop policy "users_can_delete_own_fusions" on "public"."fusions";

drop policy "users_can_insert_own_fusions" on "public"."fusions";

drop policy "users_can_update_own_fusions" on "public"."fusions";

drop policy "users_can_view_own_fusions" on "public"."fusions";

drop policy "anon_can_read_active_homepage_sections" on "public"."homepage_sections";

drop policy "Admins can manage moods" on "public"."moods";

drop policy "Public can view active moods" on "public"."moods";

drop policy "owners_can_manage_collaborators" on "public"."playlist_collaborators";

drop policy "users_can_view_collaborators" on "public"."playlist_collaborators";

drop policy "playlists_delete_own" on "public"."playlists";

drop policy "playlists_insert_own" on "public"."playlists";

drop policy "playlists_select_own" on "public"."playlists";

drop policy "playlists_select_public" on "public"."playlists";

drop policy "playlists_update_own" on "public"."playlists";

drop policy "Admins can view search analytics" on "public"."search_analytics";

drop policy "Service role can insert search analytics" on "public"."search_analytics";

drop policy "Users can insert own search analytics" on "public"."search_analytics";

drop policy "Users can delete own search history" on "public"."search_history";

drop policy "Users can insert own search history" on "public"."search_history";

drop policy "Users can update own search history" on "public"."search_history";

drop policy "Users can view own search history" on "public"."search_history";

drop policy "Admins can delete FAQs" on "public"."support_faqs";

drop policy "Admins can insert FAQs" on "public"."support_faqs";

drop policy "Admins can update FAQs" on "public"."support_faqs";

drop policy "Admins can view all FAQs" on "public"."support_faqs";

drop policy "Public can view published FAQs" on "public"."support_faqs";

drop policy "users_can_update_own_stats" on "public"."user_listening_stats";

drop policy "users_can_view_own_stats" on "public"."user_listening_stats";

drop policy "Users can delete own nav preferences" on "public"."user_navigation_preferences";

drop policy "Users can insert own nav preferences" on "public"."user_navigation_preferences";

drop policy "Users can update own nav preferences" on "public"."user_navigation_preferences";

drop policy "Users can view own nav preferences" on "public"."user_navigation_preferences";

drop policy "admins_can_view_all_activity_logs" on "public"."activity_logs";

drop policy "admin_select_admin_all" on "public"."admin";

drop policy "admins_can_update_admin_accounts" on "public"."admin_accounts";

drop policy "admins_can_view_all_admin_accounts" on "public"."admin_accounts";

drop policy "super_admins_can_delete_admin_accounts" on "public"."admin_accounts";

drop policy "admin_activity_log_select_own" on "public"."admin_activity_log";

drop policy "admins_can_view_admin_logs" on "public"."admin_logs";

drop policy "admin_notifications_select_own" on "public"."admin_notifications";

drop policy "admin_notifications_update_own" on "public"."admin_notifications";

drop policy "admin_performance_stats_select_own" on "public"."admin_performance_stats";

drop policy "admin_profiles_insert_own" on "public"."admin_profiles";

drop policy "admin_profiles_select_own" on "public"."admin_profiles";

drop policy "admin_profiles_update_own" on "public"."admin_profiles";

drop policy "admin_security_log_select_own" on "public"."admin_security_log";

drop policy "super_admins_can_delete_app_settings" on "public"."app_settings";

drop policy "super_admins_can_insert_app_settings" on "public"."app_settings";

drop policy "super_admins_can_update_app_settings" on "public"."app_settings";

drop policy "admins_can_delete_artists" on "public"."artists";

drop policy "admins_can_insert_artists" on "public"."artists";

drop policy "admins_can_update_artists" on "public"."artists";

drop policy "admins_can_view_all_artists" on "public"."artists";

drop policy "artists_delete_admin" on "public"."artists";

drop policy "artists_insert_admin" on "public"."artists";

drop policy "artists_update_admin" on "public"."artists";

drop policy "super_admins_can_delete_backups" on "public"."backups";

drop policy "super_admins_can_insert_backups" on "public"."backups";

drop policy "super_admins_can_update_backups" on "public"."backups";

drop policy "frv_delete_admin" on "public"."feature_request_votes";

drop policy "frv_select_admin" on "public"."feature_request_votes";

drop policy "feature_requests_select_admin" on "public"."feature_requests";

drop policy "feature_requests_update_admin" on "public"."feature_requests";

drop policy "feedback_select_admin" on "public"."feedback";

drop policy "jam_participants_select_own" on "public"."jam_participants";

drop policy "jam_playback_state_select_participants" on "public"."jam_playback_state";

drop policy "jam_playback_state_update_participants" on "public"."jam_playback_state";

drop policy "jam_queue_delete_host" on "public"."jam_queue";

drop policy "jam_queue_insert_participants" on "public"."jam_queue";

drop policy "jam_queue_select_participants" on "public"."jam_queue";

drop policy "jam_queue_update_host" on "public"."jam_queue";

drop policy "Allow admins to read all login activity" on "public"."login_activity";

drop policy "admins_can_delete_movie_songs" on "public"."movie_songs";

drop policy "admins_can_insert_movie_songs" on "public"."movie_songs";

drop policy "admins_can_update_movie_songs" on "public"."movie_songs";

drop policy "admins_can_view_all_movie_songs" on "public"."movie_songs";

drop policy "movie_songs_select_published" on "public"."movie_songs";

drop policy "admins_can_delete_movies" on "public"."movies";

drop policy "admins_can_insert_movies" on "public"."movies";

drop policy "admins_can_update_movies" on "public"."movies";

drop policy "admins_can_view_all_movies" on "public"."movies";

drop policy "admins_can_view_all_notifications" on "public"."notifications";

drop policy "playlist_items_delete_own" on "public"."playlist_items";

drop policy "playlist_items_insert_own" on "public"."playlist_items";

drop policy "playlist_items_select_own" on "public"."playlist_items";

drop policy "playlist_songs_delete_own" on "public"."playlist_songs";

drop policy "playlist_songs_insert_own" on "public"."playlist_songs";

drop policy "playlist_songs_select_own" on "public"."playlist_songs";

drop policy "admins_can_update_profiles" on "public"."profiles";

drop policy "admins_can_view_all_profiles" on "public"."profiles";

drop policy "profiles_select_admin" on "public"."profiles";

drop policy "users_can_update_own_profile" on "public"."profiles";

drop policy "users_can_view_own_profile" on "public"."profiles";

drop policy "super_admins_can_delete_roles" on "public"."roles";

drop policy "super_admins_can_insert_roles" on "public"."roles";

drop policy "super_admins_can_update_roles" on "public"."roles";

drop policy "admins_can_delete_songs" on "public"."songs";

drop policy "admins_can_insert_songs" on "public"."songs";

drop policy "admins_can_update_songs" on "public"."songs";

drop policy "admins_can_view_all_songs" on "public"."songs";

drop policy "sin_delete_admin" on "public"."support_internal_notes";

drop policy "sin_insert_admin" on "public"."support_internal_notes";

drop policy "sin_select_admin" on "public"."support_internal_notes";

drop policy "sin_update_admin" on "public"."support_internal_notes";

drop policy "support_messages_insert_admin" on "public"."support_messages";

drop policy "support_messages_insert_user" on "public"."support_messages";

drop policy "support_messages_select_admin" on "public"."support_messages";

drop policy "support_messages_select_own_ticket" on "public"."support_messages";

drop policy "support_tickets_select_admin" on "public"."support_tickets";

drop policy "support_tickets_update_admin" on "public"."support_tickets";

drop policy "Admins can read all presence" on "public"."user_presence";

drop policy "admins_can_delete_sessions" on "public"."user_sessions";

drop policy "admins_can_view_all_sessions" on "public"."user_sessions";

drop policy "users_can_view_own_sessions" on "public"."user_sessions";

revoke references on table "public"."admin" from "anon";

revoke trigger on table "public"."admin" from "anon";

revoke truncate on table "public"."admin" from "anon";

revoke references on table "public"."admin_accounts" from "anon";

revoke trigger on table "public"."admin_accounts" from "anon";

revoke truncate on table "public"."admin_accounts" from "anon";

revoke references on table "public"."admin_activity_log" from "anon";

revoke trigger on table "public"."admin_activity_log" from "anon";

revoke truncate on table "public"."admin_activity_log" from "anon";

revoke references on table "public"."admin_audit_log" from "anon";

revoke trigger on table "public"."admin_audit_log" from "anon";

revoke truncate on table "public"."admin_audit_log" from "anon";

revoke references on table "public"."admin_logs" from "anon";

revoke trigger on table "public"."admin_logs" from "anon";

revoke truncate on table "public"."admin_logs" from "anon";

revoke references on table "public"."admin_notifications" from "anon";

revoke trigger on table "public"."admin_notifications" from "anon";

revoke truncate on table "public"."admin_notifications" from "anon";

revoke references on table "public"."admin_performance_stats" from "anon";

revoke trigger on table "public"."admin_performance_stats" from "anon";

revoke truncate on table "public"."admin_performance_stats" from "anon";

revoke references on table "public"."admin_profiles" from "anon";

revoke trigger on table "public"."admin_profiles" from "anon";

revoke truncate on table "public"."admin_profiles" from "anon";

revoke references on table "public"."admin_security_log" from "anon";

revoke trigger on table "public"."admin_security_log" from "anon";

revoke truncate on table "public"."admin_security_log" from "anon";

revoke references on table "public"."analytics_events" from "anon";

revoke trigger on table "public"."analytics_events" from "anon";

revoke truncate on table "public"."analytics_events" from "anon";

revoke references on table "public"."analytics_events" from "authenticated";

revoke trigger on table "public"."analytics_events" from "authenticated";

revoke truncate on table "public"."analytics_events" from "authenticated";

revoke references on table "public"."analytics_events" from "service_role";

revoke trigger on table "public"."analytics_events" from "service_role";

revoke truncate on table "public"."analytics_events" from "service_role";

revoke references on table "public"."api_keys" from "anon";

revoke trigger on table "public"."api_keys" from "anon";

revoke truncate on table "public"."api_keys" from "anon";

revoke references on table "public"."api_keys" from "authenticated";

revoke trigger on table "public"."api_keys" from "authenticated";

revoke truncate on table "public"."api_keys" from "authenticated";

revoke references on table "public"."api_keys" from "service_role";

revoke trigger on table "public"."api_keys" from "service_role";

revoke truncate on table "public"."api_keys" from "service_role";

revoke references on table "public"."backups" from "anon";

revoke trigger on table "public"."backups" from "anon";

revoke truncate on table "public"."backups" from "anon";

revoke references on table "public"."blocked_ips" from "anon";

revoke trigger on table "public"."blocked_ips" from "anon";

revoke truncate on table "public"."blocked_ips" from "anon";

revoke references on table "public"."content_reports" from "anon";

revoke trigger on table "public"."content_reports" from "anon";

revoke truncate on table "public"."content_reports" from "anon";

revoke references on table "public"."content_reports" from "authenticated";

revoke trigger on table "public"."content_reports" from "authenticated";

revoke truncate on table "public"."content_reports" from "authenticated";

revoke references on table "public"."content_reports" from "service_role";

revoke trigger on table "public"."content_reports" from "service_role";

revoke truncate on table "public"."content_reports" from "service_role";

revoke references on table "public"."email_history" from "anon";

revoke trigger on table "public"."email_history" from "anon";

revoke truncate on table "public"."email_history" from "anon";

revoke references on table "public"."email_templates" from "anon";

revoke trigger on table "public"."email_templates" from "anon";

revoke truncate on table "public"."email_templates" from "anon";

revoke references on table "public"."fusion_members" from "anon";

revoke trigger on table "public"."fusion_members" from "anon";

revoke truncate on table "public"."fusion_members" from "anon";

revoke references on table "public"."fusion_members" from "authenticated";

revoke trigger on table "public"."fusion_members" from "authenticated";

revoke truncate on table "public"."fusion_members" from "authenticated";

revoke references on table "public"."fusion_members" from "service_role";

revoke trigger on table "public"."fusion_members" from "service_role";

revoke truncate on table "public"."fusion_members" from "service_role";

revoke references on table "public"."fusion_messages" from "anon";

revoke trigger on table "public"."fusion_messages" from "anon";

revoke truncate on table "public"."fusion_messages" from "anon";

revoke references on table "public"."fusion_messages" from "authenticated";

revoke trigger on table "public"."fusion_messages" from "authenticated";

revoke truncate on table "public"."fusion_messages" from "authenticated";

revoke references on table "public"."fusion_messages" from "service_role";

revoke trigger on table "public"."fusion_messages" from "service_role";

revoke truncate on table "public"."fusion_messages" from "service_role";

revoke references on table "public"."fusion_reactions" from "anon";

revoke trigger on table "public"."fusion_reactions" from "anon";

revoke truncate on table "public"."fusion_reactions" from "anon";

revoke references on table "public"."fusion_reactions" from "authenticated";

revoke trigger on table "public"."fusion_reactions" from "authenticated";

revoke truncate on table "public"."fusion_reactions" from "authenticated";

revoke references on table "public"."fusion_reactions" from "service_role";

revoke trigger on table "public"."fusion_reactions" from "service_role";

revoke truncate on table "public"."fusion_reactions" from "service_role";

revoke references on table "public"."fusion_tracks" from "anon";

revoke trigger on table "public"."fusion_tracks" from "anon";

revoke truncate on table "public"."fusion_tracks" from "anon";

revoke references on table "public"."fusion_tracks" from "authenticated";

revoke trigger on table "public"."fusion_tracks" from "authenticated";

revoke truncate on table "public"."fusion_tracks" from "authenticated";

revoke references on table "public"."fusion_tracks" from "service_role";

revoke trigger on table "public"."fusion_tracks" from "service_role";

revoke truncate on table "public"."fusion_tracks" from "service_role";

revoke references on table "public"."fusions" from "anon";

revoke trigger on table "public"."fusions" from "anon";

revoke truncate on table "public"."fusions" from "anon";

revoke references on table "public"."fusions" from "authenticated";

revoke trigger on table "public"."fusions" from "authenticated";

revoke truncate on table "public"."fusions" from "authenticated";

revoke references on table "public"."fusions" from "service_role";

revoke trigger on table "public"."fusions" from "service_role";

revoke truncate on table "public"."fusions" from "service_role";

revoke references on table "public"."login_history" from "anon";

revoke trigger on table "public"."login_history" from "anon";

revoke truncate on table "public"."login_history" from "anon";

revoke references on table "public"."moods" from "anon";

revoke trigger on table "public"."moods" from "anon";

revoke truncate on table "public"."moods" from "anon";

revoke references on table "public"."moods" from "authenticated";

revoke trigger on table "public"."moods" from "authenticated";

revoke truncate on table "public"."moods" from "authenticated";

revoke references on table "public"."moods" from "service_role";

revoke trigger on table "public"."moods" from "service_role";

revoke truncate on table "public"."moods" from "service_role";

revoke references on table "public"."password_reset_tokens" from "anon";

revoke trigger on table "public"."password_reset_tokens" from "anon";

revoke truncate on table "public"."password_reset_tokens" from "anon";

revoke references on table "public"."playlist_collaborators" from "anon";

revoke trigger on table "public"."playlist_collaborators" from "anon";

revoke truncate on table "public"."playlist_collaborators" from "anon";

revoke references on table "public"."playlist_collaborators" from "authenticated";

revoke trigger on table "public"."playlist_collaborators" from "authenticated";

revoke truncate on table "public"."playlist_collaborators" from "authenticated";

revoke references on table "public"."playlist_collaborators" from "service_role";

revoke trigger on table "public"."playlist_collaborators" from "service_role";

revoke truncate on table "public"."playlist_collaborators" from "service_role";

revoke references on table "public"."search_analytics" from "anon";

revoke trigger on table "public"."search_analytics" from "anon";

revoke truncate on table "public"."search_analytics" from "anon";

revoke references on table "public"."search_analytics" from "authenticated";

revoke trigger on table "public"."search_analytics" from "authenticated";

revoke truncate on table "public"."search_analytics" from "authenticated";

revoke references on table "public"."search_analytics" from "service_role";

revoke trigger on table "public"."search_analytics" from "service_role";

revoke truncate on table "public"."search_analytics" from "service_role";

revoke references on table "public"."search_history" from "anon";

revoke trigger on table "public"."search_history" from "anon";

revoke truncate on table "public"."search_history" from "anon";

revoke references on table "public"."search_history" from "authenticated";

revoke trigger on table "public"."search_history" from "authenticated";

revoke truncate on table "public"."search_history" from "authenticated";

revoke references on table "public"."search_history" from "service_role";

revoke trigger on table "public"."search_history" from "service_role";

revoke truncate on table "public"."search_history" from "service_role";

revoke references on table "public"."secret_codes" from "anon";

revoke trigger on table "public"."secret_codes" from "anon";

revoke truncate on table "public"."secret_codes" from "anon";

revoke references on table "public"."support_faqs" from "anon";

revoke trigger on table "public"."support_faqs" from "anon";

revoke truncate on table "public"."support_faqs" from "anon";

revoke references on table "public"."support_faqs" from "authenticated";

revoke trigger on table "public"."support_faqs" from "authenticated";

revoke truncate on table "public"."support_faqs" from "authenticated";

revoke references on table "public"."support_faqs" from "service_role";

revoke trigger on table "public"."support_faqs" from "service_role";

revoke truncate on table "public"."support_faqs" from "service_role";

revoke references on table "public"."user_listening_stats" from "anon";

revoke trigger on table "public"."user_listening_stats" from "anon";

revoke truncate on table "public"."user_listening_stats" from "anon";

revoke references on table "public"."user_listening_stats" from "authenticated";

revoke trigger on table "public"."user_listening_stats" from "authenticated";

revoke truncate on table "public"."user_listening_stats" from "authenticated";

revoke references on table "public"."user_listening_stats" from "service_role";

revoke trigger on table "public"."user_listening_stats" from "service_role";

revoke truncate on table "public"."user_listening_stats" from "service_role";

revoke references on table "public"."user_navigation_preferences" from "anon";

revoke trigger on table "public"."user_navigation_preferences" from "anon";

revoke truncate on table "public"."user_navigation_preferences" from "anon";

revoke references on table "public"."user_navigation_preferences" from "authenticated";

revoke trigger on table "public"."user_navigation_preferences" from "authenticated";

revoke truncate on table "public"."user_navigation_preferences" from "authenticated";

revoke references on table "public"."user_navigation_preferences" from "service_role";

revoke trigger on table "public"."user_navigation_preferences" from "service_role";

revoke truncate on table "public"."user_navigation_preferences" from "service_role";

alter table "public"."admin_requests" drop constraint "admin_requests_supabase_user_id_fkey";

alter table "public"."analytics_events" drop constraint "analytics_events_song_id_fkey";

alter table "public"."analytics_events" drop constraint "analytics_events_user_id_fkey";

alter table "public"."api_keys" drop constraint "api_keys_key_key";

alter table "public"."artists" drop constraint "artists_visibility_check";

alter table "public"."banners" drop constraint "banners_position_check";

alter table "public"."content_reports" drop constraint "content_reports_content_type_check";

alter table "public"."content_reports" drop constraint "content_reports_report_type_check";

alter table "public"."content_reports" drop constraint "content_reports_status_check";

alter table "public"."fusion_members" drop constraint "fusion_members_fusion_id_fkey";

alter table "public"."fusion_members" drop constraint "fusion_members_fusion_id_user_id_key";

alter table "public"."fusion_members" drop constraint "fusion_members_role_check";

alter table "public"."fusion_messages" drop constraint "fusion_messages_fusion_id_fkey";

alter table "public"."fusion_messages" drop constraint "fusion_messages_message_type_check";

alter table "public"."fusion_reactions" drop constraint "fusion_reactions_fusion_id_fkey";

alter table "public"."fusion_reactions" drop constraint "fusion_reactions_fusion_id_song_id_user_id_key";

alter table "public"."fusion_reactions" drop constraint "fusion_reactions_reaction_type_check";

alter table "public"."fusion_reactions" drop constraint "fusion_reactions_song_id_fkey";

alter table "public"."fusion_tracks" drop constraint "fusion_tracks_fusion_id_fkey";

alter table "public"."fusion_tracks" drop constraint "fusion_tracks_fusion_id_song_id_key";

alter table "public"."fusion_tracks" drop constraint "fusion_tracks_section_check";

alter table "public"."fusion_tracks" drop constraint "fusion_tracks_song_id_fkey";

alter table "public"."fusions" drop constraint "fusions_fusion_type_check";

alter table "public"."fusions" drop constraint "fusions_match_score_check";

alter table "public"."moods" drop constraint "moods_name_key";

alter table "public"."moods" drop constraint "moods_slug_key";

alter table "public"."moods" drop constraint "moods_status_check";

alter table "public"."playlist_collaborators" drop constraint "playlist_collaborators_playlist_id_fkey";

alter table "public"."playlist_collaborators" drop constraint "playlist_collaborators_role_check";

alter table "public"."playlist_collaborators" drop constraint "playlist_collaborators_unique";

alter table "public"."profiles" drop constraint "profiles_email_key";

alter table "public"."profiles" drop constraint "profiles_status_check";

alter table "public"."search_analytics" drop constraint "search_analytics_user_id_fkey";

alter table "public"."search_history" drop constraint "search_history_user_id_fkey";

alter table "public"."songs" drop constraint "songs_status_check";

alter table "public"."support_faqs" drop constraint "support_faqs_created_by_fkey";

alter table "public"."support_faqs" drop constraint "support_faqs_updated_by_fkey";

alter table "public"."user_listening_stats" drop constraint "user_listening_stats_top_album_id_fkey";

alter table "public"."user_listening_stats" drop constraint "user_listening_stats_top_movie_id_fkey";

alter table "public"."user_listening_stats" drop constraint "user_listening_stats_top_song_id_fkey";

alter table "public"."user_listening_stats" drop constraint "user_listening_stats_user_id_key";

alter table "public"."user_navigation_preferences" drop constraint "user_navigation_preferences_user_id_fkey";

alter table "public"."user_navigation_preferences" drop constraint "user_navigation_preferences_user_id_key";

alter table "public"."admin" drop constraint "admin_approved_by_fkey";

alter table "public"."admin" drop constraint "admin_rejected_by_fkey";

alter table "public"."admin_accounts" drop constraint "admin_accounts_approved_by_fkey";

alter table "public"."admin_accounts" drop constraint "admin_accounts_role_check";

alter table "public"."admin_activity_log" drop constraint "admin_activity_log_admin_id_fkey";

alter table "public"."admin_logs" drop constraint "admin_logs_admin_id_fkey";

alter table "public"."admin_notifications" drop constraint "admin_notifications_admin_id_fkey";

alter table "public"."admin_performance_stats" drop constraint "admin_performance_stats_admin_id_fkey";

alter table "public"."admin_profiles" drop constraint "admin_profiles_admin_id_fkey";

alter table "public"."admin_security_log" drop constraint "admin_security_log_admin_id_fkey";

alter table "public"."album_songs" drop constraint "album_songs_album_id_fkey";

alter table "public"."album_songs" drop constraint "album_songs_song_id_fkey";

alter table "public"."albums" drop constraint "albums_artist_id_fkey";

alter table "public"."categories" drop constraint "categories_parent_id_fkey";

alter table "public"."device_sessions" drop constraint "device_sessions_current_song_id_fkey";

alter table "public"."download_history" drop constraint "download_history_song_id_fkey";

alter table "public"."email_history" drop constraint "email_history_template_id_fkey";

alter table "public"."explore_section_songs" drop constraint "explore_section_songs_section_id_fkey";

alter table "public"."explore_section_songs" drop constraint "explore_section_songs_song_id_fkey";

alter table "public"."explore_section_songs" drop constraint "explore_section_songs_video_id_fkey";

alter table "public"."favorites" drop constraint "favorites_song_id_fkey";

alter table "public"."favorites" drop constraint "favorites_video_id_fkey";

alter table "public"."feature_request_votes" drop constraint "feature_request_votes_request_id_fkey";

alter table "public"."history" drop constraint "history_song_id_fkey";

alter table "public"."history" drop constraint "history_video_id_fkey";

alter table "public"."jam_participants" drop constraint "jam_participants_jam_id_fkey";

alter table "public"."jam_playback_state" drop constraint "jam_playback_state_current_song_id_fkey";

alter table "public"."jam_playback_state" drop constraint "jam_playback_state_jam_id_fkey";

alter table "public"."jam_queue" drop constraint "jam_queue_jam_id_fkey";

alter table "public"."jam_queue" drop constraint "jam_queue_song_id_fkey";

alter table "public"."likes" drop constraint "likes_song_id_fkey";

alter table "public"."likes" drop constraint "likes_video_id_fkey";

alter table "public"."login_activity" drop constraint "fk_login_activity_terminated_by";

alter table "public"."movie_songs" drop constraint "movie_songs_movie_id_fkey";

alter table "public"."movie_songs" drop constraint "movie_songs_song_id_fkey";

alter table "public"."password_reset_tokens" drop constraint "password_reset_tokens_admin_id_fkey";

alter table "public"."playlist_items" drop constraint "playlist_items_playlist_id_fkey";

alter table "public"."playlist_items" drop constraint "playlist_items_song_id_fkey";

alter table "public"."playlist_items" drop constraint "playlist_items_video_id_fkey";

alter table "public"."playlist_songs" drop constraint "playlist_songs_playlist_id_fkey";

alter table "public"."playlist_songs" drop constraint "playlist_songs_song_id_fkey";

alter table "public"."profiles" drop constraint "profiles_role_check";

alter table "public"."recently_played" drop constraint "recently_played_song_id_fkey";

alter table "public"."recently_played" drop constraint "recently_played_video_id_fkey";

alter table "public"."songs" drop constraint "songs_album_id_fkey";

alter table "public"."songs" drop constraint "songs_artist_id_new_fkey";

alter table "public"."songs" drop constraint "songs_movie_id_fkey";

alter table "public"."support_attachments" drop constraint "support_attachments_message_id_fkey";

alter table "public"."support_internal_notes" drop constraint "support_internal_notes_ticket_id_fkey";

alter table "public"."support_messages" drop constraint "support_messages_ticket_id_fkey";

alter table "public"."user_notifications" drop constraint "user_notifications_notification_id_fkey";

alter table "public"."whatsapp_messages" drop constraint "whatsapp_messages_conversation_id_fkey";

drop function if exists "public"."is_super_admin_user"();

drop function if exists "public"."update_artist_followers_count"();

drop function if exists "public"."update_listening_stats"(p_user_id text, p_listening_seconds integer);

drop function if exists "public"."update_updated_at_column"();

drop view if exists "public"."active_artists";

drop view if exists "public"."active_banners";

drop view if exists "public"."active_playlists";

drop view if exists "public"."active_songs";

alter table "public"."analytics_events" drop constraint "analytics_events_pkey";

alter table "public"."api_keys" drop constraint "api_keys_pkey";

alter table "public"."content_reports" drop constraint "content_reports_pkey";

alter table "public"."fusion_members" drop constraint "fusion_members_pkey";

alter table "public"."fusion_messages" drop constraint "fusion_messages_pkey";

alter table "public"."fusion_reactions" drop constraint "fusion_reactions_pkey";

alter table "public"."fusion_tracks" drop constraint "fusion_tracks_pkey";

alter table "public"."fusions" drop constraint "fusions_pkey";

alter table "public"."moods" drop constraint "moods_pkey";

alter table "public"."playlist_collaborators" drop constraint "playlist_collaborators_pkey";

alter table "public"."search_analytics" drop constraint "search_analytics_pkey";

alter table "public"."search_history" drop constraint "search_history_pkey";

alter table "public"."support_faqs" drop constraint "support_faqs_pkey";

alter table "public"."user_listening_stats" drop constraint "user_listening_stats_pkey";

alter table "public"."user_navigation_preferences" drop constraint "user_navigation_preferences_pkey";

drop index if exists "public"."admin_accounts_login_secret_hash_idx";

drop index if exists "public"."admin_accounts_login_secret_lock_idx";

drop index if exists "public"."albums_deleted_at_idx";

drop index if exists "public"."albums_published_idx";

drop index if exists "public"."analytics_events_created_at_idx";

drop index if exists "public"."analytics_events_event_type_idx";

drop index if exists "public"."analytics_events_pkey";

drop index if exists "public"."analytics_events_user_id_idx";

drop index if exists "public"."api_keys_is_active_idx";

drop index if exists "public"."api_keys_key_idx";

drop index if exists "public"."api_keys_key_key";

drop index if exists "public"."api_keys_pkey";

drop index if exists "public"."artists_deleted_at_idx";

drop index if exists "public"."artists_published_idx";

drop index if exists "public"."banners_position_idx";

drop index if exists "public"."content_reports_content_idx";

drop index if exists "public"."content_reports_created_at_idx";

drop index if exists "public"."content_reports_pkey";

drop index if exists "public"."content_reports_status_idx";

drop index if exists "public"."content_reports_user_id_idx";

drop index if exists "public"."favorites_song_id_idx";

drop index if exists "public"."fusion_members_fusion_id_idx";

drop index if exists "public"."fusion_members_fusion_id_user_id_key";

drop index if exists "public"."fusion_members_pkey";

drop index if exists "public"."fusion_members_user_id_idx";

drop index if exists "public"."fusion_messages_created_at_idx";

drop index if exists "public"."fusion_messages_fusion_id_idx";

drop index if exists "public"."fusion_messages_pkey";

drop index if exists "public"."fusion_messages_user_id_idx";

drop index if exists "public"."fusion_reactions_fusion_id_idx";

drop index if exists "public"."fusion_reactions_fusion_id_song_id_user_id_key";

drop index if exists "public"."fusion_reactions_pkey";

drop index if exists "public"."fusion_reactions_song_id_idx";

drop index if exists "public"."fusion_reactions_user_id_idx";

drop index if exists "public"."fusion_tracks_fusion_id_idx";

drop index if exists "public"."fusion_tracks_fusion_id_song_id_key";

drop index if exists "public"."fusion_tracks_pkey";

drop index if exists "public"."fusion_tracks_section_idx";

drop index if exists "public"."fusion_tracks_song_id_idx";

drop index if exists "public"."fusions_created_at_idx";

drop index if exists "public"."fusions_created_by_idx";

drop index if exists "public"."fusions_pkey";

drop index if exists "public"."fusions_type_idx";

drop index if exists "public"."history_song_id_idx";

drop index if exists "public"."idx_moods_slug";

drop index if exists "public"."idx_moods_status_priority";

drop index if exists "public"."idx_search_analytics_created_at";

drop index if exists "public"."idx_search_analytics_is_no_result";

drop index if exists "public"."idx_search_analytics_query";

drop index if exists "public"."idx_search_history_created_at";

drop index if exists "public"."idx_search_history_user_id";

drop index if exists "public"."idx_support_faqs_category";

drop index if exists "public"."idx_support_faqs_created_at";

drop index if exists "public"."idx_support_faqs_published";

drop index if exists "public"."idx_user_nav_prefs_user_id";

drop index if exists "public"."moods_name_key";

drop index if exists "public"."moods_pkey";

drop index if exists "public"."moods_slug_key";

drop index if exists "public"."playlist_collaborators_pkey";

drop index if exists "public"."playlist_collaborators_playlist_id_idx";

drop index if exists "public"."playlist_collaborators_unique";

drop index if exists "public"."playlist_collaborators_user_id_idx";

drop index if exists "public"."playlist_items_song_id_idx";

drop index if exists "public"."profiles_email_key";

drop index if exists "public"."search_analytics_pkey";

drop index if exists "public"."search_history_pkey";

drop index if exists "public"."songs_deleted_at_idx";

drop index if exists "public"."songs_published_idx";

drop index if exists "public"."songs_status_idx";

drop index if exists "public"."support_faqs_pkey";

drop index if exists "public"."user_listening_stats_pkey";

drop index if exists "public"."user_listening_stats_user_id_idx";

drop index if exists "public"."user_listening_stats_user_id_key";

drop index if exists "public"."user_navigation_preferences_pkey";

drop index if exists "public"."user_navigation_preferences_user_id_key";

drop index if exists "public"."playlist_items_user_id_idx";

drop index if exists "public"."playlists_user_id_idx";

drop table "public"."analytics_events";

drop table "public"."api_keys";

drop table "public"."content_reports";

drop table "public"."fusion_members";

drop table "public"."fusion_messages";

drop table "public"."fusion_reactions";

drop table "public"."fusion_tracks";

drop table "public"."fusions";

drop table "public"."moods";

drop table "public"."playlist_collaborators";

drop table "public"."search_analytics";

drop table "public"."search_history";

drop table "public"."support_faqs";

drop table "public"."user_listening_stats";

drop table "public"."user_navigation_preferences";


  create table "public"."admin_activity" (
    "id" uuid not null default gen_random_uuid(),
    "admin_email" text,
    "action" text,
    "details" text,
    "created_at" timestamp with time zone default now()
      );


alter table "public"."admin_activity" enable row level security;

alter table "public"."admin_accounts" drop column "secret_code_encrypted";

alter table "public"."admin_accounts" add column "rejection_reason" text;

alter table "public"."admin_accounts" alter column "created_at" drop not null;

alter table "public"."admin_accounts" alter column "failed_secret_attempts" drop not null;

alter table "public"."admin_accounts" alter column "password_hash" set not null;

alter table "public"."admin_accounts" alter column "role" drop not null;

alter table "public"."admin_accounts" alter column "secret_code_generated" drop not null;

alter table "public"."admin_accounts" alter column "secret_code_hash" set not null;

alter table "public"."admin_accounts" alter column "secret_code_sent" drop not null;

alter table "public"."admin_accounts" alter column "status" drop not null;

alter table "public"."admin_accounts" alter column "updated_at" drop not null;

alter table "public"."admin_requests" drop column "browser";

alter table "public"."admin_requests" drop column "ip_address";

alter table "public"."admin_requests" drop column "operating_system";

alter table "public"."admin_requests" drop column "organization";

alter table "public"."admin_requests" add column "secret_code" text not null;

alter table "public"."admin_requests" alter column "approved_by" set data type text using "approved_by"::text;

alter table "public"."admin_requests" alter column "created_at" drop not null;

alter table "public"."admin_requests" alter column "full_name" set not null;

alter table "public"."admin_requests" alter column "password_hash" set not null;

alter table "public"."admin_requests" alter column "rejected_by" set data type text using "rejected_by"::text;

alter table "public"."admin_requests" alter column "updated_at" drop not null;

alter table "public"."artists" add column "website_url" text;

alter table "public"."artists" alter column "display_order" set not null;

alter table "public"."artists" alter column "followers" set not null;

alter table "public"."artists" alter column "is_featured" set not null;

alter table "public"."artists" alter column "is_recommended" set not null;

alter table "public"."artists" alter column "is_trending" set not null;

alter table "public"."artists" alter column "published" set not null;

alter table "public"."artists" alter column "visibility" set not null;

alter table "public"."banners" drop column "position";

alter table "public"."movies" add column "test_column" text;

alter table "public"."playlist_items" alter column "user_id" set data type uuid using "user_id"::uuid;

alter table "public"."playlists" alter column "user_id" set data type uuid using "user_id"::uuid;

alter table "public"."profiles" drop column "name";

alter table "public"."profiles" alter column "created_at" drop not null;

alter table "public"."profiles" alter column "full_name" set not null;

alter table "public"."profiles" alter column "status" drop default;

alter table "public"."profiles" alter column "status" drop not null;

alter table "public"."profiles" alter column "updated_at" drop not null;

alter table "public"."songs" drop column "cover_url";

alter table "public"."songs" add column "approved_by" uuid;

alter table "public"."songs" add column "image_url" text not null;

alter table "public"."songs" add column "uploaded_by" uuid;

alter table "public"."songs" alter column "audio_url" set not null;

alter table "public"."songs" alter column "created_at" drop not null;

alter table "public"."songs" alter column "duration" set default 0;

alter table "public"."songs" alter column "genre" drop not null;

alter table "public"."songs" alter column "language" drop not null;

alter table "public"."songs" alter column "updated_at" drop not null;

alter table "public"."user_presence" enable row level security;

CREATE UNIQUE INDEX admin_activity_pkey ON public.admin_activity USING btree (id);

CREATE UNIQUE INDEX admin_requests_email_key ON public.admin_requests USING btree (email);

CREATE UNIQUE INDEX artists_slug_unique ON public.artists USING btree (slug) WHERE (slug IS NOT NULL);

CREATE INDEX idx_admin_accounts_email ON public.admin_accounts USING btree (email);

CREATE INDEX idx_admin_email ON public.admin_accounts USING btree (email);

CREATE INDEX idx_admin_requests_status ON public.admin_requests USING btree (status);

CREATE INDEX idx_admin_status ON public.admin_accounts USING btree (status);

CREATE INDEX idx_profiles_email ON public.profiles USING btree (email);

CREATE INDEX idx_profiles_role ON public.profiles USING btree (role);

CREATE INDEX idx_songs_artist ON public.songs USING btree (artist);

CREATE INDEX idx_songs_created_at ON public.songs USING btree (created_at DESC);

CREATE INDEX idx_songs_status ON public.songs USING btree (status);

CREATE INDEX idx_songs_title ON public.songs USING btree (title);

CREATE INDEX idx_songs_video_storage_path ON public.songs USING btree (video_storage_path) WHERE (video_storage_path IS NOT NULL);

CREATE INDEX idx_songs_video_url ON public.songs USING btree (video_url) WHERE (video_url IS NOT NULL);

CREATE UNIQUE INDEX profiles_clerk_user_id_unique ON public.profiles USING btree (clerk_user_id);

CREATE INDEX secret_codes_admin_id_idx ON public.secret_codes USING btree (admin_id);

CREATE INDEX secret_codes_email_idx ON public.secret_codes USING btree (lower(admin_email));

CREATE INDEX playlist_items_user_id_idx ON public.playlist_items USING btree (user_id);

CREATE INDEX playlists_user_id_idx ON public.playlists USING btree (user_id);

alter table "public"."admin_activity" add constraint "admin_activity_pkey" PRIMARY KEY using index "admin_activity_pkey";

alter table "public"."admin_requests" add constraint "admin_requests_email_key" UNIQUE using index "admin_requests_email_key";

alter table "public"."playlist_items" add constraint "playlist_items_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE not valid;

alter table "public"."playlist_items" validate constraint "playlist_items_user_id_fkey";

alter table "public"."playlists" add constraint "playlists_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE not valid;

alter table "public"."playlists" validate constraint "playlists_user_id_fkey";

alter table "public"."admin" add constraint "admin_approved_by_fkey" FOREIGN KEY (approved_by) REFERENCES public.admin(id) ON DELETE SET NULL not valid;

alter table "public"."admin" validate constraint "admin_approved_by_fkey";

alter table "public"."admin" add constraint "admin_rejected_by_fkey" FOREIGN KEY (rejected_by) REFERENCES public.admin(id) ON DELETE SET NULL not valid;

alter table "public"."admin" validate constraint "admin_rejected_by_fkey";

alter table "public"."admin_accounts" add constraint "admin_accounts_approved_by_fkey" FOREIGN KEY (approved_by) REFERENCES auth.users(id) not valid;

alter table "public"."admin_accounts" validate constraint "admin_accounts_approved_by_fkey";

alter table "public"."admin_accounts" add constraint "admin_accounts_role_check" CHECK ((role = ANY (ARRAY['user'::text, 'admin'::text]))) not valid;

alter table "public"."admin_accounts" validate constraint "admin_accounts_role_check";

alter table "public"."admin_activity_log" add constraint "admin_activity_log_admin_id_fkey" FOREIGN KEY (admin_id) REFERENCES public.admin_accounts(id) ON DELETE CASCADE not valid;

alter table "public"."admin_activity_log" validate constraint "admin_activity_log_admin_id_fkey";

alter table "public"."admin_logs" add constraint "admin_logs_admin_id_fkey" FOREIGN KEY (admin_id) REFERENCES public.admin_accounts(id) ON DELETE SET NULL not valid;

alter table "public"."admin_logs" validate constraint "admin_logs_admin_id_fkey";

alter table "public"."admin_notifications" add constraint "admin_notifications_admin_id_fkey" FOREIGN KEY (admin_id) REFERENCES public.admin_accounts(id) ON DELETE CASCADE not valid;

alter table "public"."admin_notifications" validate constraint "admin_notifications_admin_id_fkey";

alter table "public"."admin_performance_stats" add constraint "admin_performance_stats_admin_id_fkey" FOREIGN KEY (admin_id) REFERENCES public.admin_accounts(id) ON DELETE CASCADE not valid;

alter table "public"."admin_performance_stats" validate constraint "admin_performance_stats_admin_id_fkey";

alter table "public"."admin_profiles" add constraint "admin_profiles_admin_id_fkey" FOREIGN KEY (admin_id) REFERENCES public.admin_accounts(id) ON DELETE CASCADE not valid;

alter table "public"."admin_profiles" validate constraint "admin_profiles_admin_id_fkey";

alter table "public"."admin_security_log" add constraint "admin_security_log_admin_id_fkey" FOREIGN KEY (admin_id) REFERENCES public.admin_accounts(id) ON DELETE CASCADE not valid;

alter table "public"."admin_security_log" validate constraint "admin_security_log_admin_id_fkey";

alter table "public"."album_songs" add constraint "album_songs_album_id_fkey" FOREIGN KEY (album_id) REFERENCES public.albums(id) ON DELETE CASCADE not valid;

alter table "public"."album_songs" validate constraint "album_songs_album_id_fkey";

alter table "public"."album_songs" add constraint "album_songs_song_id_fkey" FOREIGN KEY (song_id) REFERENCES public.songs(id) ON DELETE CASCADE not valid;

alter table "public"."album_songs" validate constraint "album_songs_song_id_fkey";

alter table "public"."albums" add constraint "albums_artist_id_fkey" FOREIGN KEY (artist_id) REFERENCES public.artists(id) ON DELETE SET NULL not valid;

alter table "public"."albums" validate constraint "albums_artist_id_fkey";

alter table "public"."categories" add constraint "categories_parent_id_fkey" FOREIGN KEY (parent_id) REFERENCES public.categories(id) ON DELETE CASCADE not valid;

alter table "public"."categories" validate constraint "categories_parent_id_fkey";

alter table "public"."device_sessions" add constraint "device_sessions_current_song_id_fkey" FOREIGN KEY (current_song_id) REFERENCES public.songs(id) ON DELETE SET NULL not valid;

alter table "public"."device_sessions" validate constraint "device_sessions_current_song_id_fkey";

alter table "public"."download_history" add constraint "download_history_song_id_fkey" FOREIGN KEY (song_id) REFERENCES public.songs(id) ON DELETE CASCADE not valid;

alter table "public"."download_history" validate constraint "download_history_song_id_fkey";

alter table "public"."email_history" add constraint "email_history_template_id_fkey" FOREIGN KEY (template_id) REFERENCES public.email_templates(id) ON DELETE SET NULL not valid;

alter table "public"."email_history" validate constraint "email_history_template_id_fkey";

alter table "public"."explore_section_songs" add constraint "explore_section_songs_section_id_fkey" FOREIGN KEY (section_id) REFERENCES public.explore_sections(id) ON DELETE CASCADE not valid;

alter table "public"."explore_section_songs" validate constraint "explore_section_songs_section_id_fkey";

alter table "public"."explore_section_songs" add constraint "explore_section_songs_song_id_fkey" FOREIGN KEY (song_id) REFERENCES public.songs(id) ON DELETE CASCADE not valid;

alter table "public"."explore_section_songs" validate constraint "explore_section_songs_song_id_fkey";

alter table "public"."explore_section_songs" add constraint "explore_section_songs_video_id_fkey" FOREIGN KEY (video_id) REFERENCES public.video_songs(id) ON DELETE CASCADE not valid;

alter table "public"."explore_section_songs" validate constraint "explore_section_songs_video_id_fkey";

alter table "public"."favorites" add constraint "favorites_song_id_fkey" FOREIGN KEY (song_id) REFERENCES public.songs(id) ON DELETE CASCADE not valid;

alter table "public"."favorites" validate constraint "favorites_song_id_fkey";

alter table "public"."favorites" add constraint "favorites_video_id_fkey" FOREIGN KEY (video_id) REFERENCES public.video_songs(id) ON DELETE CASCADE not valid;

alter table "public"."favorites" validate constraint "favorites_video_id_fkey";

alter table "public"."feature_request_votes" add constraint "feature_request_votes_request_id_fkey" FOREIGN KEY (request_id) REFERENCES public.feature_requests(id) ON DELETE CASCADE not valid;

alter table "public"."feature_request_votes" validate constraint "feature_request_votes_request_id_fkey";

alter table "public"."history" add constraint "history_song_id_fkey" FOREIGN KEY (song_id) REFERENCES public.songs(id) ON DELETE CASCADE not valid;

alter table "public"."history" validate constraint "history_song_id_fkey";

alter table "public"."history" add constraint "history_video_id_fkey" FOREIGN KEY (video_id) REFERENCES public.video_songs(id) ON DELETE CASCADE not valid;

alter table "public"."history" validate constraint "history_video_id_fkey";

alter table "public"."jam_participants" add constraint "jam_participants_jam_id_fkey" FOREIGN KEY (jam_id) REFERENCES public.jam_sessions(id) ON DELETE CASCADE not valid;

alter table "public"."jam_participants" validate constraint "jam_participants_jam_id_fkey";

alter table "public"."jam_playback_state" add constraint "jam_playback_state_current_song_id_fkey" FOREIGN KEY (current_song_id) REFERENCES public.songs(id) ON DELETE SET NULL not valid;

alter table "public"."jam_playback_state" validate constraint "jam_playback_state_current_song_id_fkey";

alter table "public"."jam_playback_state" add constraint "jam_playback_state_jam_id_fkey" FOREIGN KEY (jam_id) REFERENCES public.jam_sessions(id) ON DELETE CASCADE not valid;

alter table "public"."jam_playback_state" validate constraint "jam_playback_state_jam_id_fkey";

alter table "public"."jam_queue" add constraint "jam_queue_jam_id_fkey" FOREIGN KEY (jam_id) REFERENCES public.jam_sessions(id) ON DELETE CASCADE not valid;

alter table "public"."jam_queue" validate constraint "jam_queue_jam_id_fkey";

alter table "public"."jam_queue" add constraint "jam_queue_song_id_fkey" FOREIGN KEY (song_id) REFERENCES public.songs(id) ON DELETE CASCADE not valid;

alter table "public"."jam_queue" validate constraint "jam_queue_song_id_fkey";

alter table "public"."likes" add constraint "likes_song_id_fkey" FOREIGN KEY (song_id) REFERENCES public.songs(id) ON DELETE CASCADE not valid;

alter table "public"."likes" validate constraint "likes_song_id_fkey";

alter table "public"."likes" add constraint "likes_video_id_fkey" FOREIGN KEY (video_id) REFERENCES public.video_songs(id) ON DELETE CASCADE not valid;

alter table "public"."likes" validate constraint "likes_video_id_fkey";

alter table "public"."login_activity" add constraint "fk_login_activity_terminated_by" FOREIGN KEY (terminated_by) REFERENCES public.admin_accounts(supabase_user_id) ON DELETE SET NULL not valid;

alter table "public"."login_activity" validate constraint "fk_login_activity_terminated_by";

alter table "public"."movie_songs" add constraint "movie_songs_movie_id_fkey" FOREIGN KEY (movie_id) REFERENCES public.movies(id) ON DELETE CASCADE not valid;

alter table "public"."movie_songs" validate constraint "movie_songs_movie_id_fkey";

alter table "public"."movie_songs" add constraint "movie_songs_song_id_fkey" FOREIGN KEY (song_id) REFERENCES public.songs(id) ON DELETE CASCADE not valid;

alter table "public"."movie_songs" validate constraint "movie_songs_song_id_fkey";

alter table "public"."password_reset_tokens" add constraint "password_reset_tokens_admin_id_fkey" FOREIGN KEY (admin_id) REFERENCES public.admin_accounts(id) ON DELETE CASCADE not valid;

alter table "public"."password_reset_tokens" validate constraint "password_reset_tokens_admin_id_fkey";

alter table "public"."playlist_items" add constraint "playlist_items_playlist_id_fkey" FOREIGN KEY (playlist_id) REFERENCES public.playlists(id) ON DELETE CASCADE not valid;

alter table "public"."playlist_items" validate constraint "playlist_items_playlist_id_fkey";

alter table "public"."playlist_items" add constraint "playlist_items_song_id_fkey" FOREIGN KEY (song_id) REFERENCES public.songs(id) ON DELETE CASCADE not valid;

alter table "public"."playlist_items" validate constraint "playlist_items_song_id_fkey";

alter table "public"."playlist_items" add constraint "playlist_items_video_id_fkey" FOREIGN KEY (video_id) REFERENCES public.video_songs(id) ON DELETE CASCADE not valid;

alter table "public"."playlist_items" validate constraint "playlist_items_video_id_fkey";

alter table "public"."playlist_songs" add constraint "playlist_songs_playlist_id_fkey" FOREIGN KEY (playlist_id) REFERENCES public.playlists(id) ON DELETE CASCADE not valid;

alter table "public"."playlist_songs" validate constraint "playlist_songs_playlist_id_fkey";

alter table "public"."playlist_songs" add constraint "playlist_songs_song_id_fkey" FOREIGN KEY (song_id) REFERENCES public.songs(id) ON DELETE CASCADE not valid;

alter table "public"."playlist_songs" validate constraint "playlist_songs_song_id_fkey";

alter table "public"."profiles" add constraint "profiles_role_check" CHECK ((role = ANY (ARRAY['user'::text, 'admin'::text]))) not valid;

alter table "public"."profiles" validate constraint "profiles_role_check";

alter table "public"."recently_played" add constraint "recently_played_song_id_fkey" FOREIGN KEY (song_id) REFERENCES public.songs(id) ON DELETE CASCADE not valid;

alter table "public"."recently_played" validate constraint "recently_played_song_id_fkey";

alter table "public"."recently_played" add constraint "recently_played_video_id_fkey" FOREIGN KEY (video_id) REFERENCES public.video_songs(id) ON DELETE CASCADE not valid;

alter table "public"."recently_played" validate constraint "recently_played_video_id_fkey";

alter table "public"."songs" add constraint "songs_album_id_fkey" FOREIGN KEY (album_id) REFERENCES public.albums(id) ON DELETE SET NULL not valid;

alter table "public"."songs" validate constraint "songs_album_id_fkey";

alter table "public"."songs" add constraint "songs_artist_id_new_fkey" FOREIGN KEY (artist_id) REFERENCES public.artists(id) ON DELETE SET NULL not valid;

alter table "public"."songs" validate constraint "songs_artist_id_new_fkey";

alter table "public"."songs" add constraint "songs_movie_id_fkey" FOREIGN KEY (movie_id) REFERENCES public.movies(id) ON DELETE SET NULL not valid;

alter table "public"."songs" validate constraint "songs_movie_id_fkey";

alter table "public"."support_attachments" add constraint "support_attachments_message_id_fkey" FOREIGN KEY (message_id) REFERENCES public.whatsapp_messages(id) ON DELETE CASCADE not valid;

alter table "public"."support_attachments" validate constraint "support_attachments_message_id_fkey";

alter table "public"."support_internal_notes" add constraint "support_internal_notes_ticket_id_fkey" FOREIGN KEY (ticket_id) REFERENCES public.support_tickets(id) ON DELETE CASCADE not valid;

alter table "public"."support_internal_notes" validate constraint "support_internal_notes_ticket_id_fkey";

alter table "public"."support_messages" add constraint "support_messages_ticket_id_fkey" FOREIGN KEY (ticket_id) REFERENCES public.support_tickets(id) ON DELETE CASCADE not valid;

alter table "public"."support_messages" validate constraint "support_messages_ticket_id_fkey";

alter table "public"."user_notifications" add constraint "user_notifications_notification_id_fkey" FOREIGN KEY (notification_id) REFERENCES public.notifications(id) ON DELETE SET NULL not valid;

alter table "public"."user_notifications" validate constraint "user_notifications_notification_id_fkey";

alter table "public"."whatsapp_messages" add constraint "whatsapp_messages_conversation_id_fkey" FOREIGN KEY (conversation_id) REFERENCES public.whatsapp_conversations(id) ON DELETE CASCADE not valid;

alter table "public"."whatsapp_messages" validate constraint "whatsapp_messages_conversation_id_fkey";

set check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.admin_update_user_presence_logout(p_clerk_user_id text, p_is_online boolean, p_logged_out_at timestamp with time zone, p_updated_at timestamp with time zone)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_updated boolean := false;
BEGIN
  IF p_clerk_user_id IS NULL OR btrim(p_clerk_user_id) = '' THEN
    RETURN false;
  END IF;

  UPDATE public.profiles
  SET
    is_online = COALESCE(p_is_online, false),
    last_seen = COALESCE(p_logged_out_at, p_updated_at, NOW()),
    updated_at = COALESCE(p_updated_at, NOW())
  WHERE clerk_user_id = p_clerk_user_id;

  IF FOUND THEN
    v_updated := true;
  END IF;

  RETURN v_updated;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.decrement_explore_section_song_count(p_section_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
begin
  update public.explore_sections
  set song_count = greatest(song_count - 1, 0),
      updated_at = now()
  where id = p_section_id;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.ensure_admin_request_secret_code()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'extensions'
AS $function$
begin
  if new.secret_code is null or btrim(new.secret_code) = '' then
    new.secret_code := upper(encode(gen_random_bytes(6), 'hex'));
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.increment_explore_section_song_count(p_section_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
begin
  update public.explore_sections
  set song_count = song_count + 1,
      updated_at = now()
  where id = p_section_id;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_accounts
    WHERE supabase_user_id = auth.uid()
      AND status = 'approved'
      AND account_status = 'active'
      AND role = 'admin'
  );
$function$
;

CREATE OR REPLACE FUNCTION public.prevent_admin_role_change()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    IF NEW.role <> OLD.role THEN
        RAISE EXCEPTION 'Role cannot be changed';
    END IF;

    IF NEW.approval_status <> OLD.approval_status THEN
        RAISE EXCEPTION 'Approval status cannot be changed';
    END IF;

    RETURN NEW;
END;
$function$
;

create or replace view "public"."active_albums" as  SELECT id,
    name,
    artist_id,
    artist_name,
    cover_url,
    release_date,
    description,
    created_at,
    updated_at,
    is_featured,
    is_trending,
    is_recommended,
    published,
    visibility,
    display_order,
    published_at,
    deleted_at,
    plays,
    tags,
    metadata
   FROM public.albums
  WHERE ((published = true) AND (deleted_at IS NULL))
  ORDER BY created_at DESC;


create or replace view "public"."active_announcements" as  SELECT id,
    title,
    content,
    type,
    icon,
    color,
    banner_url,
    banner_storage_path,
    link_url,
    link_text,
    target_audience,
    priority,
    status,
    start_date,
    end_date,
    created_by,
    created_by_name,
    view_count,
    click_count,
    created_at,
    updated_at
   FROM public.announcements
  WHERE ((status = 'active'::text) AND ((start_date IS NULL) OR (start_date <= now())) AND ((end_date IS NULL) OR (end_date > now())))
  ORDER BY priority DESC, created_at DESC;


create or replace view "public"."active_artists" as  SELECT id,
    name,
    photo_url,
    bio,
    country,
    genres,
    social_links,
    created_at,
    updated_at,
    verification_status,
    verification_requested_at,
    verified_by,
    verified_at,
    rejection_reason,
    plays,
    display_name,
    banner_url,
    photo_storage_path,
    banner_storage_path,
    is_verified,
    is_active,
    is_featured,
    is_trending,
    is_recommended,
    published,
    visibility,
    display_order,
    published_at,
    deleted_at,
    followers,
    metadata
   FROM public.artists
  WHERE ((published = true) AND (deleted_at IS NULL))
  ORDER BY created_at DESC;


create or replace view "public"."active_banners" as  SELECT id,
    title,
    subtitle,
    image,
    image_storage_path,
    button_text,
    button_link,
    priority,
    status,
    start_date,
    end_date,
    target_audience,
    created_at,
    updated_at
   FROM public.banners
  WHERE ((status = 'active'::text) AND ((start_date IS NULL) OR (start_date <= now())) AND ((end_date IS NULL) OR (end_date >= now())))
  ORDER BY priority, created_at DESC;


create or replace view "public"."active_categories" as  SELECT id,
    name,
    slug,
    description,
    icon,
    color,
    gradient_from,
    gradient_to,
    cover_url,
    cover_storage_path,
    parent_id,
    item_count,
    is_featured,
    priority,
    status,
    created_at,
    updated_at
   FROM public.categories
  WHERE (status = 'active'::text)
  ORDER BY priority, name;


create or replace view "public"."active_explore_sections" as  SELECT id,
    title,
    icon,
    color,
    banner,
    banner_storage_path,
    description,
    priority,
    status,
    song_count,
    created_at,
    updated_at
   FROM public.explore_sections
  WHERE (status = 'active'::text)
  ORDER BY priority, created_at DESC;


create or replace view "public"."active_featured_items" as  SELECT id,
    item_type,
    item_id,
    title,
    subtitle,
    cover_url,
    cover_storage_path,
    featured_by,
    featured_by_name,
    featured_at,
    expires_at,
    priority,
    status,
    created_at,
    updated_at
   FROM public.featured_items
  WHERE ((status = 'active'::text) AND ((expires_at IS NULL) OR (expires_at > now())))
  ORDER BY priority, featured_at DESC;


create or replace view "public"."active_genres" as  SELECT id,
    name,
    slug,
    description,
    icon,
    color,
    gradient_from,
    gradient_to,
    cover_url,
    cover_storage_path,
    song_count,
    is_featured,
    priority,
    status,
    created_at,
    updated_at
   FROM public.genres
  WHERE (status = 'active'::text)
  ORDER BY priority, name;


create or replace view "public"."active_homepage_sections" as  SELECT id,
    section_type,
    title,
    subtitle,
    content_config,
    priority,
    status,
    layout_config,
    created_at,
    updated_at
   FROM public.homepage_sections
  WHERE (status = 'active'::text)
  ORDER BY priority, created_at DESC;


create or replace view "public"."active_playlists" as  SELECT id,
    user_id,
    title,
    description,
    cover_url,
    visibility,
    created_at,
    updated_at,
    is_official,
    featured,
    followers,
    is_featured,
    is_trending,
    is_recommended,
    published,
    display_order,
    published_at,
    deleted_at,
    tags,
    metadata
   FROM public.playlists
  WHERE ((visibility = 'public'::text) AND (deleted_at IS NULL))
  ORDER BY created_at DESC;


create or replace view "public"."active_sessions" as  SELECT id,
    user_id,
    is_online,
    login_at,
    logout_at,
    last_seen,
    ip_address,
    device_type,
    browser,
    operating_system,
    country,
    city,
    session_duration
   FROM public.login_activity
  WHERE (is_online = true);


create or replace view "public"."active_songs" as  SELECT id,
    title,
    artist,
    album,
    genre,
    language,
    description,
    audio_url,
    video_url,
    image_url,
    duration,
    status,
    uploaded_by,
    approved_by,
    created_at,
    updated_at,
    release_date,
    thumbnail_url,
    tags,
    theme_color,
    video_storage_path,
    uploader_email,
    uploader_name,
    play_count,
    views,
    likes,
    downloads,
    is_featured,
    is_verified,
    featured,
    plays,
    mood,
    is_trending,
    is_recommended,
    published,
    visibility,
    display_order,
    published_at,
    deleted_at,
    metadata
   FROM public.songs
  WHERE ((status = 'active'::text) AND (published = true) AND (deleted_at IS NULL))
  ORDER BY created_at DESC;


create or replace view "public"."active_trending_items" as  SELECT id,
    item_type,
    item_id,
    title,
    subtitle,
    cover_url,
    cover_storage_path,
    play_count,
    like_count,
    trend_score,
    trend_direction,
    "position",
    priority,
    status,
    period_start,
    period_end,
    created_at,
    updated_at
   FROM public.trending_items
  WHERE (status = 'active'::text)
  ORDER BY trend_score DESC, "position";


create or replace view "public"."active_video_songs" as  SELECT id,
    title,
    artist,
    artist_id,
    album,
    genre,
    duration,
    thumbnail_url,
    video_url,
    thumbnail_storage_path,
    video_storage_path,
    lyrics,
    status,
    created_by,
    created_at,
    updated_at,
    is_featured,
    is_trending,
    is_recommended,
    published,
    visibility,
    display_order,
    published_at,
    deleted_at,
    plays,
    likes,
    tags,
    mood,
    language,
    metadata
   FROM public.video_songs
  WHERE ((status = 'active'::text) AND (published = true) AND (deleted_at IS NULL))
  ORDER BY created_at DESC;


CREATE OR REPLACE FUNCTION public.approve_admin_request(p_request_id uuid, p_supabase_user_id uuid, p_approved_by uuid)
 RETURNS TABLE(admin_account_id uuid, admin_code text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_request public.admin_requests%rowtype;
  v_admin_code text;
  v_account_id uuid;
  v_now timestamptz := now();
begin
  select * into v_request from public.admin_requests
  where id = p_request_id and status = 'pending'
  for update;

  if not found then
    raise exception 'Admin request is no longer pending';
  end if;

  if exists (select 1 from public.admin_accounts where supabase_user_id = p_supabase_user_id)
     or exists (select 1 from public.admin_accounts where lower(email) = lower(v_request.email)) then
    raise exception 'An admin account already exists for this request';
  end if;

  v_admin_code := public.next_admin_code();

  insert into public.admin_accounts (
    supabase_user_id, admin_id, full_name, email, role, admin_code, status,
    approved, rejected, account_status, password_hash, password_encrypted,
    phone, secret_code_hash, secret_code_expiry, secret_code_expires_at,
    secret_verified, secret_code_attempts, last_secret_code_sent_at,
    approved_at
  ) values (
    p_supabase_user_id,
    'ADM-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
    v_request.full_name, lower(v_request.email), v_request.role_requested,
    v_admin_code, 'approved', true, false, 'active',
    v_request.password_hash, v_request.password_encrypted,
    v_request.phone, null, null, null, false, 0, null,
    v_now
  ) returning id into v_account_id;

  update public.admin_requests
  set status = 'approved', supabase_user_id = p_supabase_user_id,
      approved_by = p_approved_by, approved_at = v_now,
      approval_token = null, approval_token_expires_at = null,
      password_encrypted = null, password_hash = null, updated_at = v_now
  where id = p_request_id;

  update public.admin
  set email = lower(v_request.email), full_name = v_request.full_name,
      role = case when v_request.role_requested = 'super_admin' then 'super_admin' else 'admin' end,
      approval_status = 'approved', approved_at = v_now, approved_by = p_approved_by,
      updated_at = v_now
  where supabase_user_id = p_supabase_user_id;

  if not found then
    insert into public.admin (supabase_user_id, email, full_name, role, approval_status, approved_at)
    values (p_supabase_user_id, lower(v_request.email), v_request.full_name,
      case when v_request.role_requested = 'super_admin' then 'super_admin' else 'admin' end,
      'approved', v_now);
  end if;

  insert into public.admin_audit_log (actor_user_id, target_user_id, action, email, detail)
  values (p_approved_by, p_supabase_user_id, 'approved', lower(v_request.email),
    jsonb_build_object('request_id', p_request_id, 'admin_account_id', v_account_id));
  insert into public.activity_logs (action, entity, entity_id, admin_email, details)
  values ('admin_approved', 'admin_accounts', v_account_id, lower(v_request.email),
    jsonb_build_object('request_id', p_request_id, 'supabase_user_id', p_supabase_user_id));

  return query select v_account_id, v_admin_code;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.get_popular_artists(p_limit integer DEFAULT 12)
 RETURNS TABLE(id uuid, name text, slug text, display_name text, photo_url text, bio text, country text, genres text[], followers integer, is_featured boolean, active_songs_count bigint, total_plays bigint, total_likes bigint, total_favorites bigint, total_follows bigint, popularity_score bigint)
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  RETURN QUERY
  WITH artist_base AS (
    SELECT a.id, a.name, a.slug, a.display_name, a.photo_url, a.bio, a.country, a.genres, a.followers, a.is_featured
    FROM public.artists a
    WHERE a.published = true AND a.is_active = true AND a.deleted_at IS NULL
  ),
  song_stats AS (
    SELECT s.artist_id, COUNT(*) AS song_count, COALESCE(SUM(s.plays), 0) AS total_plays
    FROM public.songs s
    WHERE s.published = true AND s.deleted_at IS NULL
    GROUP BY s.artist_id
  ),
  like_stats AS (
    SELECT s.artist_id, COUNT(*) AS total_likes
    FROM public.likes l
    JOIN public.songs s ON s.id = l.song_id
    WHERE s.published = true AND s.deleted_at IS NULL
    GROUP BY s.artist_id
  ),
  favorite_stats AS (
    SELECT s.artist_id, COUNT(*) AS total_favorites
    FROM public.favorites f
    JOIN public.songs s ON s.id = f.song_id
    WHERE s.published = true AND s.deleted_at IS NULL
    GROUP BY s.artist_id
  ),
  follow_stats AS (
    SELECT af.artist_id, COUNT(*) AS total_follows
    FROM public.artist_follows af
    GROUP BY af.artist_id
  ),
  history_stats AS (
    SELECT s.artist_id, COUNT(*) AS total_history_plays
    FROM public.history h
    JOIN public.songs s ON s.id = h.song_id
    WHERE s.published = true AND s.deleted_at IS NULL
    GROUP BY s.artist_id
  )
  SELECT
    ab.id,
    ab.name,
    ab.slug,
    ab.display_name,
    ab.photo_url,
    ab.bio,
    ab.country,
    ab.genres,
    ab.followers,
    ab.is_featured,
    COALESCE(ss.song_count, 0)::bigint AS active_songs_count,
    COALESCE(ss.total_plays, 0)::bigint AS total_plays,
    COALESCE(ls.total_likes, 0)::bigint AS total_likes,
    COALESCE(fs.total_favorites, 0)::bigint AS total_favorites,
    COALESCE(fos.total_follows, 0)::bigint AS total_follows,
    (
      COALESCE(ss.total_plays, 0) * 2
      + COALESCE(ls.total_likes, 0) * 3
      + COALESCE(fs.total_favorites, 0) * 3
      + COALESCE(fos.total_follows, 0) * 5
      + COALESCE(hs.total_history_plays, 0) * 1
      + COALESCE(ss.song_count, 0) * 2
    )::bigint AS popularity_score
  FROM artist_base ab
  LEFT JOIN song_stats ss ON ss.artist_id = ab.id
  LEFT JOIN like_stats ls ON ls.artist_id = ab.id
  LEFT JOIN favorite_stats fs ON fs.artist_id = ab.id
  LEFT JOIN follow_stats fos ON fos.artist_id = ab.id::text
  LEFT JOIN history_stats hs ON hs.artist_id = ab.id
  ORDER BY popularity_score DESC
  LIMIT p_limit;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.is_admin_user()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin
    WHERE supabase_user_id = auth.uid()
      AND role IN ('admin', 'super_admin')
      AND approval_status = 'approved'
  );
$function$
;

CREATE OR REPLACE FUNCTION public.is_super_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_accounts
    WHERE supabase_user_id = auth.uid()
      AND role = 'super_admin'
      AND account_status = 'active'
  );
$function$
;

CREATE OR REPLACE FUNCTION public.log_admin_event(p_action text, p_target_user_id uuid, p_email text, p_detail jsonb DEFAULT '{}'::jsonb, p_ip_address text DEFAULT NULL::text, p_user_agent text DEFAULT NULL::text, p_admin_id uuid DEFAULT NULL::uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_admin_id uuid;
  v_description text;
begin
  -- Legacy: admin_audit_log
  insert into public.admin_audit_log (target_user_id, action, email, detail, ip_address)
  values (p_target_user_id, p_action, lower(p_email), coalesce(p_detail, '{}'::jsonb), p_ip_address);

  -- Legacy: activity_logs
  insert into public.activity_logs (action, entity, admin_email, details, ip_address)
  values (p_action, 'admin_auth', lower(p_email), coalesce(p_detail, '{}'::jsonb), p_ip_address);

  -- Resolve admin_id if not provided
  v_admin_id := p_admin_id;
  if v_admin_id is null then
    select id into v_admin_id
    from public.admin_accounts
    where lower(email) = lower(p_email)
    limit 1;
  end if;

  -- Insert into admin_activity_log (the authoritative admin activity table)
  if v_admin_id is not null then
    v_description := coalesce(
      p_detail->>'description',
      p_detail->>'phase',
      p_detail->>'message',
      p_detail->>'reason',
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
$function$
;

create or replace view "public"."login_statistics" as  SELECT count(DISTINCT user_id) AS total_unique_users,
    count(DISTINCT country) AS total_countries,
    count(DISTINCT country_code) AS total_country_codes,
    count(DISTINCT city) AS total_cities,
    count(*) FILTER (WHERE (role = 'user'::text)) AS total_user_logins,
    count(*) FILTER (WHERE (role = 'admin'::text)) AS total_admin_logins,
    count(*) FILTER (WHERE (is_online = true)) AS current_online_users,
    count(*) FILTER (WHERE ((is_online = true) AND (role = 'admin'::text))) AS current_online_admins,
    count(*) FILTER (WHERE (is_online = false)) AS offline_users,
    count(*) FILTER (WHERE (device_type = 'desktop'::text)) AS desktop_logins,
    count(*) FILTER (WHERE (device_type = 'mobile'::text)) AS mobile_logins,
    count(*) FILTER (WHERE (device_type = 'tablet'::text)) AS tablet_logins,
    count(*) FILTER (WHERE (date(login_at) = CURRENT_DATE)) AS today_logins,
    count(*) FILTER (WHERE (login_at >= date_trunc('week'::text, (CURRENT_DATE)::timestamp with time zone))) AS this_week_logins,
    count(*) FILTER (WHERE (login_at >= date_trunc('month'::text, (CURRENT_DATE)::timestamp with time zone))) AS this_month_logins,
    avg(session_duration) FILTER (WHERE (session_duration IS NOT NULL)) AS avg_session_duration_seconds,
    count(*) FILTER (WHERE (is_suspicious = true)) AS suspicious_logins,
    count(*) FILTER (WHERE (is_vpn = true)) AS vpn_logins,
    ( SELECT login_activity_1.country
           FROM public.login_activity login_activity_1
          WHERE (login_activity_1.country IS NOT NULL)
          GROUP BY login_activity_1.country
          ORDER BY (count(*)) DESC
         LIMIT 1) AS most_active_country,
    ( SELECT login_activity_1.city
           FROM public.login_activity login_activity_1
          WHERE (login_activity_1.city IS NOT NULL)
          GROUP BY login_activity_1.city
          ORDER BY (count(*)) DESC
         LIMIT 1) AS most_active_city,
    ( SELECT max(peak.concurrent_count) AS max
           FROM ( SELECT count(*) AS concurrent_count
                   FROM public.login_activity login_activity_1
                  WHERE (login_activity_1.is_online = true)
                  GROUP BY (date_trunc('hour'::text, login_activity_1.login_at))) peak) AS peak_concurrent_users
   FROM public.login_activity;


CREATE OR REPLACE FUNCTION public.touch_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin
  new.updated_at = now();
  return new;
end;
$function$
;

grant delete on table "public"."activity_logs" to "anon";

grant insert on table "public"."activity_logs" to "anon";

grant select on table "public"."activity_logs" to "anon";

grant update on table "public"."activity_logs" to "anon";

grant delete on table "public"."activity_logs" to "authenticated";

grant insert on table "public"."activity_logs" to "authenticated";

grant select on table "public"."activity_logs" to "authenticated";

grant update on table "public"."activity_logs" to "authenticated";

grant delete on table "public"."activity_logs" to "service_role";

grant insert on table "public"."activity_logs" to "service_role";

grant select on table "public"."activity_logs" to "service_role";

grant update on table "public"."activity_logs" to "service_role";

grant delete on table "public"."admin" to "authenticated";

grant insert on table "public"."admin" to "authenticated";

grant select on table "public"."admin" to "authenticated";

grant update on table "public"."admin" to "authenticated";

grant delete on table "public"."admin" to "service_role";

grant insert on table "public"."admin" to "service_role";

grant select on table "public"."admin" to "service_role";

grant update on table "public"."admin" to "service_role";

grant delete on table "public"."admin_accounts" to "authenticated";

grant insert on table "public"."admin_accounts" to "authenticated";

grant select on table "public"."admin_accounts" to "authenticated";

grant update on table "public"."admin_accounts" to "authenticated";

grant delete on table "public"."admin_accounts" to "service_role";

grant insert on table "public"."admin_accounts" to "service_role";

grant select on table "public"."admin_accounts" to "service_role";

grant update on table "public"."admin_accounts" to "service_role";

grant delete on table "public"."admin_activity" to "authenticated";

grant insert on table "public"."admin_activity" to "authenticated";

grant references on table "public"."admin_activity" to "authenticated";

grant select on table "public"."admin_activity" to "authenticated";

grant trigger on table "public"."admin_activity" to "authenticated";

grant truncate on table "public"."admin_activity" to "authenticated";

grant update on table "public"."admin_activity" to "authenticated";

grant delete on table "public"."admin_activity" to "service_role";

grant insert on table "public"."admin_activity" to "service_role";

grant references on table "public"."admin_activity" to "service_role";

grant select on table "public"."admin_activity" to "service_role";

grant trigger on table "public"."admin_activity" to "service_role";

grant truncate on table "public"."admin_activity" to "service_role";

grant update on table "public"."admin_activity" to "service_role";

grant delete on table "public"."admin_activity_log" to "authenticated";

grant insert on table "public"."admin_activity_log" to "authenticated";

grant select on table "public"."admin_activity_log" to "authenticated";

grant update on table "public"."admin_activity_log" to "authenticated";

grant delete on table "public"."admin_activity_log" to "service_role";

grant insert on table "public"."admin_activity_log" to "service_role";

grant select on table "public"."admin_activity_log" to "service_role";

grant update on table "public"."admin_activity_log" to "service_role";

grant delete on table "public"."admin_audit_log" to "authenticated";

grant insert on table "public"."admin_audit_log" to "authenticated";

grant select on table "public"."admin_audit_log" to "authenticated";

grant update on table "public"."admin_audit_log" to "authenticated";

grant delete on table "public"."admin_audit_log" to "service_role";

grant insert on table "public"."admin_audit_log" to "service_role";

grant select on table "public"."admin_audit_log" to "service_role";

grant update on table "public"."admin_audit_log" to "service_role";

grant delete on table "public"."admin_logs" to "authenticated";

grant insert on table "public"."admin_logs" to "authenticated";

grant select on table "public"."admin_logs" to "authenticated";

grant update on table "public"."admin_logs" to "authenticated";

grant delete on table "public"."admin_logs" to "service_role";

grant insert on table "public"."admin_logs" to "service_role";

grant select on table "public"."admin_logs" to "service_role";

grant update on table "public"."admin_logs" to "service_role";

grant delete on table "public"."admin_notifications" to "authenticated";

grant insert on table "public"."admin_notifications" to "authenticated";

grant select on table "public"."admin_notifications" to "authenticated";

grant update on table "public"."admin_notifications" to "authenticated";

grant delete on table "public"."admin_notifications" to "service_role";

grant insert on table "public"."admin_notifications" to "service_role";

grant select on table "public"."admin_notifications" to "service_role";

grant update on table "public"."admin_notifications" to "service_role";

grant delete on table "public"."admin_performance_stats" to "authenticated";

grant insert on table "public"."admin_performance_stats" to "authenticated";

grant select on table "public"."admin_performance_stats" to "authenticated";

grant update on table "public"."admin_performance_stats" to "authenticated";

grant delete on table "public"."admin_performance_stats" to "service_role";

grant insert on table "public"."admin_performance_stats" to "service_role";

grant select on table "public"."admin_performance_stats" to "service_role";

grant update on table "public"."admin_performance_stats" to "service_role";

grant delete on table "public"."admin_profiles" to "authenticated";

grant insert on table "public"."admin_profiles" to "authenticated";

grant select on table "public"."admin_profiles" to "authenticated";

grant update on table "public"."admin_profiles" to "authenticated";

grant delete on table "public"."admin_profiles" to "service_role";

grant insert on table "public"."admin_profiles" to "service_role";

grant select on table "public"."admin_profiles" to "service_role";

grant update on table "public"."admin_profiles" to "service_role";

grant delete on table "public"."admin_requests" to "anon";

grant insert on table "public"."admin_requests" to "anon";

grant select on table "public"."admin_requests" to "anon";

grant update on table "public"."admin_requests" to "anon";

grant delete on table "public"."admin_requests" to "authenticated";

grant insert on table "public"."admin_requests" to "authenticated";

grant select on table "public"."admin_requests" to "authenticated";

grant update on table "public"."admin_requests" to "authenticated";

grant delete on table "public"."admin_requests" to "service_role";

grant insert on table "public"."admin_requests" to "service_role";

grant select on table "public"."admin_requests" to "service_role";

grant update on table "public"."admin_requests" to "service_role";

grant delete on table "public"."admin_security_log" to "authenticated";

grant insert on table "public"."admin_security_log" to "authenticated";

grant select on table "public"."admin_security_log" to "authenticated";

grant update on table "public"."admin_security_log" to "authenticated";

grant delete on table "public"."admin_security_log" to "service_role";

grant insert on table "public"."admin_security_log" to "service_role";

grant select on table "public"."admin_security_log" to "service_role";

grant update on table "public"."admin_security_log" to "service_role";

grant delete on table "public"."album_songs" to "authenticated";

grant insert on table "public"."album_songs" to "authenticated";

grant select on table "public"."album_songs" to "authenticated";

grant update on table "public"."album_songs" to "authenticated";

grant delete on table "public"."album_songs" to "service_role";

grant insert on table "public"."album_songs" to "service_role";

grant select on table "public"."album_songs" to "service_role";

grant update on table "public"."album_songs" to "service_role";

grant delete on table "public"."albums" to "anon";

grant insert on table "public"."albums" to "anon";

grant select on table "public"."albums" to "anon";

grant update on table "public"."albums" to "anon";

grant delete on table "public"."albums" to "authenticated";

grant insert on table "public"."albums" to "authenticated";

grant select on table "public"."albums" to "authenticated";

grant update on table "public"."albums" to "authenticated";

grant delete on table "public"."albums" to "service_role";

grant insert on table "public"."albums" to "service_role";

grant select on table "public"."albums" to "service_role";

grant update on table "public"."albums" to "service_role";

grant delete on table "public"."announcements" to "anon";

grant insert on table "public"."announcements" to "anon";

grant select on table "public"."announcements" to "anon";

grant update on table "public"."announcements" to "anon";

grant delete on table "public"."announcements" to "authenticated";

grant insert on table "public"."announcements" to "authenticated";

grant select on table "public"."announcements" to "authenticated";

grant update on table "public"."announcements" to "authenticated";

grant delete on table "public"."announcements" to "service_role";

grant insert on table "public"."announcements" to "service_role";

grant select on table "public"."announcements" to "service_role";

grant update on table "public"."announcements" to "service_role";

grant delete on table "public"."app_settings" to "anon";

grant insert on table "public"."app_settings" to "anon";

grant select on table "public"."app_settings" to "anon";

grant update on table "public"."app_settings" to "anon";

grant delete on table "public"."app_settings" to "authenticated";

grant insert on table "public"."app_settings" to "authenticated";

grant select on table "public"."app_settings" to "authenticated";

grant update on table "public"."app_settings" to "authenticated";

grant delete on table "public"."app_settings" to "service_role";

grant insert on table "public"."app_settings" to "service_role";

grant select on table "public"."app_settings" to "service_role";

grant update on table "public"."app_settings" to "service_role";

grant delete on table "public"."artist_follows" to "service_role";

grant insert on table "public"."artist_follows" to "service_role";

grant select on table "public"."artist_follows" to "service_role";

grant update on table "public"."artist_follows" to "service_role";

grant delete on table "public"."artists" to "anon";

grant insert on table "public"."artists" to "anon";

grant select on table "public"."artists" to "anon";

grant update on table "public"."artists" to "anon";

grant delete on table "public"."artists" to "authenticated";

grant insert on table "public"."artists" to "authenticated";

grant select on table "public"."artists" to "authenticated";

grant update on table "public"."artists" to "authenticated";

grant delete on table "public"."artists" to "service_role";

grant insert on table "public"."artists" to "service_role";

grant select on table "public"."artists" to "service_role";

grant update on table "public"."artists" to "service_role";

grant delete on table "public"."backups" to "authenticated";

grant insert on table "public"."backups" to "authenticated";

grant select on table "public"."backups" to "authenticated";

grant update on table "public"."backups" to "authenticated";

grant delete on table "public"."backups" to "service_role";

grant insert on table "public"."backups" to "service_role";

grant select on table "public"."backups" to "service_role";

grant update on table "public"."backups" to "service_role";

grant delete on table "public"."banners" to "anon";

grant insert on table "public"."banners" to "anon";

grant select on table "public"."banners" to "anon";

grant update on table "public"."banners" to "anon";

grant delete on table "public"."banners" to "authenticated";

grant insert on table "public"."banners" to "authenticated";

grant select on table "public"."banners" to "authenticated";

grant update on table "public"."banners" to "authenticated";

grant delete on table "public"."banners" to "service_role";

grant insert on table "public"."banners" to "service_role";

grant select on table "public"."banners" to "service_role";

grant update on table "public"."banners" to "service_role";

grant delete on table "public"."blocked_ips" to "authenticated";

grant insert on table "public"."blocked_ips" to "authenticated";

grant select on table "public"."blocked_ips" to "authenticated";

grant update on table "public"."blocked_ips" to "authenticated";

grant delete on table "public"."blocked_ips" to "service_role";

grant insert on table "public"."blocked_ips" to "service_role";

grant select on table "public"."blocked_ips" to "service_role";

grant update on table "public"."blocked_ips" to "service_role";

grant delete on table "public"."categories" to "anon";

grant insert on table "public"."categories" to "anon";

grant select on table "public"."categories" to "anon";

grant update on table "public"."categories" to "anon";

grant delete on table "public"."categories" to "authenticated";

grant insert on table "public"."categories" to "authenticated";

grant select on table "public"."categories" to "authenticated";

grant update on table "public"."categories" to "authenticated";

grant delete on table "public"."categories" to "service_role";

grant insert on table "public"."categories" to "service_role";

grant select on table "public"."categories" to "service_role";

grant update on table "public"."categories" to "service_role";

grant delete on table "public"."device_sessions" to "anon";

grant insert on table "public"."device_sessions" to "anon";

grant select on table "public"."device_sessions" to "anon";

grant update on table "public"."device_sessions" to "anon";

grant delete on table "public"."device_sessions" to "authenticated";

grant insert on table "public"."device_sessions" to "authenticated";

grant select on table "public"."device_sessions" to "authenticated";

grant update on table "public"."device_sessions" to "authenticated";

grant delete on table "public"."device_sessions" to "service_role";

grant insert on table "public"."device_sessions" to "service_role";

grant select on table "public"."device_sessions" to "service_role";

grant update on table "public"."device_sessions" to "service_role";

grant delete on table "public"."download_history" to "anon";

grant insert on table "public"."download_history" to "anon";

grant select on table "public"."download_history" to "anon";

grant update on table "public"."download_history" to "anon";

grant delete on table "public"."download_history" to "authenticated";

grant insert on table "public"."download_history" to "authenticated";

grant select on table "public"."download_history" to "authenticated";

grant update on table "public"."download_history" to "authenticated";

grant delete on table "public"."download_history" to "service_role";

grant insert on table "public"."download_history" to "service_role";

grant select on table "public"."download_history" to "service_role";

grant update on table "public"."download_history" to "service_role";

grant delete on table "public"."email_history" to "authenticated";

grant insert on table "public"."email_history" to "authenticated";

grant select on table "public"."email_history" to "authenticated";

grant update on table "public"."email_history" to "authenticated";

grant delete on table "public"."email_history" to "service_role";

grant insert on table "public"."email_history" to "service_role";

grant select on table "public"."email_history" to "service_role";

grant update on table "public"."email_history" to "service_role";

grant delete on table "public"."email_templates" to "authenticated";

grant insert on table "public"."email_templates" to "authenticated";

grant select on table "public"."email_templates" to "authenticated";

grant update on table "public"."email_templates" to "authenticated";

grant delete on table "public"."email_templates" to "service_role";

grant insert on table "public"."email_templates" to "service_role";

grant select on table "public"."email_templates" to "service_role";

grant update on table "public"."email_templates" to "service_role";

grant delete on table "public"."explore_section_songs" to "anon";

grant insert on table "public"."explore_section_songs" to "anon";

grant select on table "public"."explore_section_songs" to "anon";

grant update on table "public"."explore_section_songs" to "anon";

grant delete on table "public"."explore_section_songs" to "authenticated";

grant insert on table "public"."explore_section_songs" to "authenticated";

grant select on table "public"."explore_section_songs" to "authenticated";

grant update on table "public"."explore_section_songs" to "authenticated";

grant delete on table "public"."explore_section_songs" to "service_role";

grant insert on table "public"."explore_section_songs" to "service_role";

grant select on table "public"."explore_section_songs" to "service_role";

grant update on table "public"."explore_section_songs" to "service_role";

grant delete on table "public"."explore_sections" to "anon";

grant insert on table "public"."explore_sections" to "anon";

grant select on table "public"."explore_sections" to "anon";

grant update on table "public"."explore_sections" to "anon";

grant delete on table "public"."explore_sections" to "authenticated";

grant insert on table "public"."explore_sections" to "authenticated";

grant select on table "public"."explore_sections" to "authenticated";

grant update on table "public"."explore_sections" to "authenticated";

grant delete on table "public"."explore_sections" to "service_role";

grant insert on table "public"."explore_sections" to "service_role";

grant select on table "public"."explore_sections" to "service_role";

grant update on table "public"."explore_sections" to "service_role";

grant delete on table "public"."failed_logins" to "anon";

grant insert on table "public"."failed_logins" to "anon";

grant select on table "public"."failed_logins" to "anon";

grant update on table "public"."failed_logins" to "anon";

grant delete on table "public"."failed_logins" to "authenticated";

grant insert on table "public"."failed_logins" to "authenticated";

grant select on table "public"."failed_logins" to "authenticated";

grant update on table "public"."failed_logins" to "authenticated";

grant delete on table "public"."failed_logins" to "service_role";

grant insert on table "public"."failed_logins" to "service_role";

grant select on table "public"."failed_logins" to "service_role";

grant update on table "public"."failed_logins" to "service_role";

grant delete on table "public"."favorites" to "anon";

grant insert on table "public"."favorites" to "anon";

grant select on table "public"."favorites" to "anon";

grant update on table "public"."favorites" to "anon";

grant delete on table "public"."favorites" to "authenticated";

grant insert on table "public"."favorites" to "authenticated";

grant select on table "public"."favorites" to "authenticated";

grant update on table "public"."favorites" to "authenticated";

grant delete on table "public"."favorites" to "service_role";

grant insert on table "public"."favorites" to "service_role";

grant select on table "public"."favorites" to "service_role";

grant update on table "public"."favorites" to "service_role";

grant delete on table "public"."feature_request_votes" to "anon";

grant insert on table "public"."feature_request_votes" to "anon";

grant select on table "public"."feature_request_votes" to "anon";

grant update on table "public"."feature_request_votes" to "anon";

grant delete on table "public"."feature_request_votes" to "authenticated";

grant insert on table "public"."feature_request_votes" to "authenticated";

grant select on table "public"."feature_request_votes" to "authenticated";

grant update on table "public"."feature_request_votes" to "authenticated";

grant delete on table "public"."feature_request_votes" to "service_role";

grant insert on table "public"."feature_request_votes" to "service_role";

grant select on table "public"."feature_request_votes" to "service_role";

grant update on table "public"."feature_request_votes" to "service_role";

grant delete on table "public"."feature_requests" to "anon";

grant insert on table "public"."feature_requests" to "anon";

grant select on table "public"."feature_requests" to "anon";

grant update on table "public"."feature_requests" to "anon";

grant delete on table "public"."feature_requests" to "authenticated";

grant insert on table "public"."feature_requests" to "authenticated";

grant select on table "public"."feature_requests" to "authenticated";

grant update on table "public"."feature_requests" to "authenticated";

grant delete on table "public"."feature_requests" to "service_role";

grant insert on table "public"."feature_requests" to "service_role";

grant select on table "public"."feature_requests" to "service_role";

grant update on table "public"."feature_requests" to "service_role";

grant delete on table "public"."featured_items" to "anon";

grant insert on table "public"."featured_items" to "anon";

grant select on table "public"."featured_items" to "anon";

grant update on table "public"."featured_items" to "anon";

grant delete on table "public"."featured_items" to "authenticated";

grant insert on table "public"."featured_items" to "authenticated";

grant select on table "public"."featured_items" to "authenticated";

grant update on table "public"."featured_items" to "authenticated";

grant delete on table "public"."featured_items" to "service_role";

grant insert on table "public"."featured_items" to "service_role";

grant select on table "public"."featured_items" to "service_role";

grant update on table "public"."featured_items" to "service_role";

grant delete on table "public"."feedback" to "anon";

grant insert on table "public"."feedback" to "anon";

grant select on table "public"."feedback" to "anon";

grant update on table "public"."feedback" to "anon";

grant delete on table "public"."feedback" to "authenticated";

grant insert on table "public"."feedback" to "authenticated";

grant select on table "public"."feedback" to "authenticated";

grant update on table "public"."feedback" to "authenticated";

grant delete on table "public"."feedback" to "service_role";

grant insert on table "public"."feedback" to "service_role";

grant select on table "public"."feedback" to "service_role";

grant update on table "public"."feedback" to "service_role";

grant delete on table "public"."genres" to "anon";

grant insert on table "public"."genres" to "anon";

grant select on table "public"."genres" to "anon";

grant update on table "public"."genres" to "anon";

grant delete on table "public"."genres" to "authenticated";

grant insert on table "public"."genres" to "authenticated";

grant select on table "public"."genres" to "authenticated";

grant update on table "public"."genres" to "authenticated";

grant delete on table "public"."genres" to "service_role";

grant insert on table "public"."genres" to "service_role";

grant select on table "public"."genres" to "service_role";

grant update on table "public"."genres" to "service_role";

grant delete on table "public"."history" to "anon";

grant insert on table "public"."history" to "anon";

grant select on table "public"."history" to "anon";

grant update on table "public"."history" to "anon";

grant delete on table "public"."history" to "authenticated";

grant insert on table "public"."history" to "authenticated";

grant select on table "public"."history" to "authenticated";

grant update on table "public"."history" to "authenticated";

grant delete on table "public"."history" to "service_role";

grant insert on table "public"."history" to "service_role";

grant select on table "public"."history" to "service_role";

grant update on table "public"."history" to "service_role";

grant delete on table "public"."homepage_sections" to "anon";

grant insert on table "public"."homepage_sections" to "anon";

grant select on table "public"."homepage_sections" to "anon";

grant update on table "public"."homepage_sections" to "anon";

grant delete on table "public"."homepage_sections" to "authenticated";

grant insert on table "public"."homepage_sections" to "authenticated";

grant select on table "public"."homepage_sections" to "authenticated";

grant update on table "public"."homepage_sections" to "authenticated";

grant delete on table "public"."homepage_sections" to "service_role";

grant insert on table "public"."homepage_sections" to "service_role";

grant select on table "public"."homepage_sections" to "service_role";

grant update on table "public"."homepage_sections" to "service_role";

grant delete on table "public"."jam_participants" to "anon";

grant insert on table "public"."jam_participants" to "anon";

grant select on table "public"."jam_participants" to "anon";

grant update on table "public"."jam_participants" to "anon";

grant delete on table "public"."jam_participants" to "authenticated";

grant insert on table "public"."jam_participants" to "authenticated";

grant select on table "public"."jam_participants" to "authenticated";

grant update on table "public"."jam_participants" to "authenticated";

grant delete on table "public"."jam_participants" to "service_role";

grant insert on table "public"."jam_participants" to "service_role";

grant select on table "public"."jam_participants" to "service_role";

grant update on table "public"."jam_participants" to "service_role";

grant delete on table "public"."jam_playback_state" to "anon";

grant insert on table "public"."jam_playback_state" to "anon";

grant select on table "public"."jam_playback_state" to "anon";

grant update on table "public"."jam_playback_state" to "anon";

grant delete on table "public"."jam_playback_state" to "authenticated";

grant insert on table "public"."jam_playback_state" to "authenticated";

grant select on table "public"."jam_playback_state" to "authenticated";

grant update on table "public"."jam_playback_state" to "authenticated";

grant delete on table "public"."jam_playback_state" to "service_role";

grant insert on table "public"."jam_playback_state" to "service_role";

grant select on table "public"."jam_playback_state" to "service_role";

grant update on table "public"."jam_playback_state" to "service_role";

grant delete on table "public"."jam_queue" to "anon";

grant insert on table "public"."jam_queue" to "anon";

grant select on table "public"."jam_queue" to "anon";

grant update on table "public"."jam_queue" to "anon";

grant delete on table "public"."jam_queue" to "authenticated";

grant insert on table "public"."jam_queue" to "authenticated";

grant select on table "public"."jam_queue" to "authenticated";

grant update on table "public"."jam_queue" to "authenticated";

grant delete on table "public"."jam_queue" to "service_role";

grant insert on table "public"."jam_queue" to "service_role";

grant select on table "public"."jam_queue" to "service_role";

grant update on table "public"."jam_queue" to "service_role";

grant delete on table "public"."jam_sessions" to "anon";

grant insert on table "public"."jam_sessions" to "anon";

grant select on table "public"."jam_sessions" to "anon";

grant update on table "public"."jam_sessions" to "anon";

grant delete on table "public"."jam_sessions" to "authenticated";

grant insert on table "public"."jam_sessions" to "authenticated";

grant select on table "public"."jam_sessions" to "authenticated";

grant update on table "public"."jam_sessions" to "authenticated";

grant delete on table "public"."jam_sessions" to "service_role";

grant insert on table "public"."jam_sessions" to "service_role";

grant select on table "public"."jam_sessions" to "service_role";

grant update on table "public"."jam_sessions" to "service_role";

grant delete on table "public"."likes" to "anon";

grant insert on table "public"."likes" to "anon";

grant select on table "public"."likes" to "anon";

grant update on table "public"."likes" to "anon";

grant delete on table "public"."likes" to "authenticated";

grant insert on table "public"."likes" to "authenticated";

grant select on table "public"."likes" to "authenticated";

grant update on table "public"."likes" to "authenticated";

grant delete on table "public"."likes" to "service_role";

grant insert on table "public"."likes" to "service_role";

grant select on table "public"."likes" to "service_role";

grant update on table "public"."likes" to "service_role";

grant delete on table "public"."login_activity" to "anon";

grant insert on table "public"."login_activity" to "anon";

grant select on table "public"."login_activity" to "anon";

grant update on table "public"."login_activity" to "anon";

grant delete on table "public"."login_activity" to "authenticated";

grant insert on table "public"."login_activity" to "authenticated";

grant select on table "public"."login_activity" to "authenticated";

grant update on table "public"."login_activity" to "authenticated";

grant delete on table "public"."login_activity" to "service_role";

grant insert on table "public"."login_activity" to "service_role";

grant select on table "public"."login_activity" to "service_role";

grant update on table "public"."login_activity" to "service_role";

grant delete on table "public"."login_history" to "authenticated";

grant insert on table "public"."login_history" to "authenticated";

grant select on table "public"."login_history" to "authenticated";

grant update on table "public"."login_history" to "authenticated";

grant delete on table "public"."login_history" to "service_role";

grant insert on table "public"."login_history" to "service_role";

grant select on table "public"."login_history" to "service_role";

grant update on table "public"."login_history" to "service_role";

grant delete on table "public"."moderation_queue" to "anon";

grant insert on table "public"."moderation_queue" to "anon";

grant select on table "public"."moderation_queue" to "anon";

grant update on table "public"."moderation_queue" to "anon";

grant delete on table "public"."moderation_queue" to "authenticated";

grant insert on table "public"."moderation_queue" to "authenticated";

grant select on table "public"."moderation_queue" to "authenticated";

grant update on table "public"."moderation_queue" to "authenticated";

grant delete on table "public"."moderation_queue" to "service_role";

grant insert on table "public"."moderation_queue" to "service_role";

grant select on table "public"."moderation_queue" to "service_role";

grant update on table "public"."moderation_queue" to "service_role";

grant delete on table "public"."movie_songs" to "anon";

grant insert on table "public"."movie_songs" to "anon";

grant select on table "public"."movie_songs" to "anon";

grant update on table "public"."movie_songs" to "anon";

grant delete on table "public"."movie_songs" to "authenticated";

grant insert on table "public"."movie_songs" to "authenticated";

grant select on table "public"."movie_songs" to "authenticated";

grant update on table "public"."movie_songs" to "authenticated";

grant delete on table "public"."movie_songs" to "service_role";

grant insert on table "public"."movie_songs" to "service_role";

grant select on table "public"."movie_songs" to "service_role";

grant update on table "public"."movie_songs" to "service_role";

grant delete on table "public"."movies" to "anon";

grant insert on table "public"."movies" to "anon";

grant select on table "public"."movies" to "anon";

grant update on table "public"."movies" to "anon";

grant delete on table "public"."movies" to "authenticated";

grant insert on table "public"."movies" to "authenticated";

grant select on table "public"."movies" to "authenticated";

grant update on table "public"."movies" to "authenticated";

grant delete on table "public"."movies" to "service_role";

grant insert on table "public"."movies" to "service_role";

grant select on table "public"."movies" to "service_role";

grant update on table "public"."movies" to "service_role";

grant delete on table "public"."notifications" to "anon";

grant insert on table "public"."notifications" to "anon";

grant select on table "public"."notifications" to "anon";

grant update on table "public"."notifications" to "anon";

grant delete on table "public"."notifications" to "authenticated";

grant insert on table "public"."notifications" to "authenticated";

grant select on table "public"."notifications" to "authenticated";

grant update on table "public"."notifications" to "authenticated";

grant delete on table "public"."notifications" to "service_role";

grant insert on table "public"."notifications" to "service_role";

grant select on table "public"."notifications" to "service_role";

grant update on table "public"."notifications" to "service_role";

grant delete on table "public"."password_reset_tokens" to "authenticated";

grant insert on table "public"."password_reset_tokens" to "authenticated";

grant select on table "public"."password_reset_tokens" to "authenticated";

grant update on table "public"."password_reset_tokens" to "authenticated";

grant delete on table "public"."password_reset_tokens" to "service_role";

grant insert on table "public"."password_reset_tokens" to "service_role";

grant select on table "public"."password_reset_tokens" to "service_role";

grant update on table "public"."password_reset_tokens" to "service_role";

grant delete on table "public"."playlist_items" to "anon";

grant insert on table "public"."playlist_items" to "anon";

grant select on table "public"."playlist_items" to "anon";

grant update on table "public"."playlist_items" to "anon";

grant delete on table "public"."playlist_items" to "authenticated";

grant insert on table "public"."playlist_items" to "authenticated";

grant select on table "public"."playlist_items" to "authenticated";

grant update on table "public"."playlist_items" to "authenticated";

grant delete on table "public"."playlist_items" to "service_role";

grant insert on table "public"."playlist_items" to "service_role";

grant select on table "public"."playlist_items" to "service_role";

grant update on table "public"."playlist_items" to "service_role";

grant delete on table "public"."playlist_songs" to "anon";

grant insert on table "public"."playlist_songs" to "anon";

grant select on table "public"."playlist_songs" to "anon";

grant update on table "public"."playlist_songs" to "anon";

grant delete on table "public"."playlist_songs" to "authenticated";

grant insert on table "public"."playlist_songs" to "authenticated";

grant select on table "public"."playlist_songs" to "authenticated";

grant update on table "public"."playlist_songs" to "authenticated";

grant delete on table "public"."playlist_songs" to "service_role";

grant insert on table "public"."playlist_songs" to "service_role";

grant select on table "public"."playlist_songs" to "service_role";

grant update on table "public"."playlist_songs" to "service_role";

grant delete on table "public"."playlists" to "anon";

grant insert on table "public"."playlists" to "anon";

grant select on table "public"."playlists" to "anon";

grant update on table "public"."playlists" to "anon";

grant delete on table "public"."playlists" to "authenticated";

grant insert on table "public"."playlists" to "authenticated";

grant select on table "public"."playlists" to "authenticated";

grant update on table "public"."playlists" to "authenticated";

grant delete on table "public"."playlists" to "service_role";

grant insert on table "public"."playlists" to "service_role";

grant select on table "public"."playlists" to "service_role";

grant update on table "public"."playlists" to "service_role";

grant delete on table "public"."profiles" to "anon";

grant insert on table "public"."profiles" to "anon";

grant select on table "public"."profiles" to "anon";

grant update on table "public"."profiles" to "anon";

grant delete on table "public"."profiles" to "authenticated";

grant insert on table "public"."profiles" to "authenticated";

grant select on table "public"."profiles" to "authenticated";

grant update on table "public"."profiles" to "authenticated";

grant delete on table "public"."profiles" to "service_role";

grant insert on table "public"."profiles" to "service_role";

grant select on table "public"."profiles" to "service_role";

grant update on table "public"."profiles" to "service_role";

grant delete on table "public"."recently_played" to "anon";

grant insert on table "public"."recently_played" to "anon";

grant select on table "public"."recently_played" to "anon";

grant update on table "public"."recently_played" to "anon";

grant delete on table "public"."recently_played" to "authenticated";

grant insert on table "public"."recently_played" to "authenticated";

grant select on table "public"."recently_played" to "authenticated";

grant update on table "public"."recently_played" to "authenticated";

grant delete on table "public"."recently_played" to "service_role";

grant insert on table "public"."recently_played" to "service_role";

grant select on table "public"."recently_played" to "service_role";

grant update on table "public"."recently_played" to "service_role";

grant delete on table "public"."reports" to "anon";

grant insert on table "public"."reports" to "anon";

grant select on table "public"."reports" to "anon";

grant update on table "public"."reports" to "anon";

grant delete on table "public"."reports" to "authenticated";

grant insert on table "public"."reports" to "authenticated";

grant select on table "public"."reports" to "authenticated";

grant update on table "public"."reports" to "authenticated";

grant delete on table "public"."reports" to "service_role";

grant insert on table "public"."reports" to "service_role";

grant select on table "public"."reports" to "service_role";

grant update on table "public"."reports" to "service_role";

grant delete on table "public"."roles" to "anon";

grant insert on table "public"."roles" to "anon";

grant select on table "public"."roles" to "anon";

grant update on table "public"."roles" to "anon";

grant delete on table "public"."roles" to "authenticated";

grant insert on table "public"."roles" to "authenticated";

grant select on table "public"."roles" to "authenticated";

grant update on table "public"."roles" to "authenticated";

grant delete on table "public"."roles" to "service_role";

grant insert on table "public"."roles" to "service_role";

grant select on table "public"."roles" to "service_role";

grant update on table "public"."roles" to "service_role";

grant delete on table "public"."secret_codes" to "authenticated";

grant insert on table "public"."secret_codes" to "authenticated";

grant select on table "public"."secret_codes" to "authenticated";

grant update on table "public"."secret_codes" to "authenticated";

grant delete on table "public"."secret_codes" to "service_role";

grant insert on table "public"."secret_codes" to "service_role";

grant select on table "public"."secret_codes" to "service_role";

grant update on table "public"."secret_codes" to "service_role";

grant delete on table "public"."songs" to "anon";

grant insert on table "public"."songs" to "anon";

grant select on table "public"."songs" to "anon";

grant update on table "public"."songs" to "anon";

grant delete on table "public"."songs" to "authenticated";

grant insert on table "public"."songs" to "authenticated";

grant select on table "public"."songs" to "authenticated";

grant update on table "public"."songs" to "authenticated";

grant delete on table "public"."songs" to "service_role";

grant insert on table "public"."songs" to "service_role";

grant select on table "public"."songs" to "service_role";

grant update on table "public"."songs" to "service_role";

grant delete on table "public"."storage_files" to "anon";

grant insert on table "public"."storage_files" to "anon";

grant select on table "public"."storage_files" to "anon";

grant update on table "public"."storage_files" to "anon";

grant delete on table "public"."storage_files" to "authenticated";

grant insert on table "public"."storage_files" to "authenticated";

grant select on table "public"."storage_files" to "authenticated";

grant update on table "public"."storage_files" to "authenticated";

grant delete on table "public"."storage_files" to "service_role";

grant insert on table "public"."storage_files" to "service_role";

grant select on table "public"."storage_files" to "service_role";

grant update on table "public"."storage_files" to "service_role";

grant delete on table "public"."storage_stats" to "anon";

grant insert on table "public"."storage_stats" to "anon";

grant select on table "public"."storage_stats" to "anon";

grant update on table "public"."storage_stats" to "anon";

grant delete on table "public"."storage_stats" to "authenticated";

grant insert on table "public"."storage_stats" to "authenticated";

grant select on table "public"."storage_stats" to "authenticated";

grant update on table "public"."storage_stats" to "authenticated";

grant delete on table "public"."storage_stats" to "service_role";

grant insert on table "public"."storage_stats" to "service_role";

grant select on table "public"."storage_stats" to "service_role";

grant update on table "public"."storage_stats" to "service_role";

grant delete on table "public"."support_attachments" to "anon";

grant insert on table "public"."support_attachments" to "anon";

grant select on table "public"."support_attachments" to "anon";

grant update on table "public"."support_attachments" to "anon";

grant delete on table "public"."support_attachments" to "authenticated";

grant insert on table "public"."support_attachments" to "authenticated";

grant select on table "public"."support_attachments" to "authenticated";

grant update on table "public"."support_attachments" to "authenticated";

grant delete on table "public"."support_attachments" to "service_role";

grant insert on table "public"."support_attachments" to "service_role";

grant select on table "public"."support_attachments" to "service_role";

grant update on table "public"."support_attachments" to "service_role";

grant delete on table "public"."support_internal_notes" to "anon";

grant insert on table "public"."support_internal_notes" to "anon";

grant select on table "public"."support_internal_notes" to "anon";

grant update on table "public"."support_internal_notes" to "anon";

grant delete on table "public"."support_internal_notes" to "authenticated";

grant insert on table "public"."support_internal_notes" to "authenticated";

grant select on table "public"."support_internal_notes" to "authenticated";

grant update on table "public"."support_internal_notes" to "authenticated";

grant delete on table "public"."support_internal_notes" to "service_role";

grant insert on table "public"."support_internal_notes" to "service_role";

grant select on table "public"."support_internal_notes" to "service_role";

grant update on table "public"."support_internal_notes" to "service_role";

grant delete on table "public"."support_messages" to "anon";

grant insert on table "public"."support_messages" to "anon";

grant select on table "public"."support_messages" to "anon";

grant update on table "public"."support_messages" to "anon";

grant delete on table "public"."support_messages" to "authenticated";

grant insert on table "public"."support_messages" to "authenticated";

grant select on table "public"."support_messages" to "authenticated";

grant update on table "public"."support_messages" to "authenticated";

grant delete on table "public"."support_messages" to "service_role";

grant insert on table "public"."support_messages" to "service_role";

grant select on table "public"."support_messages" to "service_role";

grant update on table "public"."support_messages" to "service_role";

grant delete on table "public"."support_tickets" to "anon";

grant insert on table "public"."support_tickets" to "anon";

grant select on table "public"."support_tickets" to "anon";

grant update on table "public"."support_tickets" to "anon";

grant delete on table "public"."support_tickets" to "authenticated";

grant insert on table "public"."support_tickets" to "authenticated";

grant select on table "public"."support_tickets" to "authenticated";

grant update on table "public"."support_tickets" to "authenticated";

grant delete on table "public"."support_tickets" to "service_role";

grant insert on table "public"."support_tickets" to "service_role";

grant select on table "public"."support_tickets" to "service_role";

grant update on table "public"."support_tickets" to "service_role";

grant delete on table "public"."trending_items" to "anon";

grant insert on table "public"."trending_items" to "anon";

grant select on table "public"."trending_items" to "anon";

grant update on table "public"."trending_items" to "anon";

grant delete on table "public"."trending_items" to "authenticated";

grant insert on table "public"."trending_items" to "authenticated";

grant select on table "public"."trending_items" to "authenticated";

grant update on table "public"."trending_items" to "authenticated";

grant delete on table "public"."trending_items" to "service_role";

grant insert on table "public"."trending_items" to "service_role";

grant select on table "public"."trending_items" to "service_role";

grant update on table "public"."trending_items" to "service_role";

grant delete on table "public"."user_notifications" to "anon";

grant insert on table "public"."user_notifications" to "anon";

grant select on table "public"."user_notifications" to "anon";

grant update on table "public"."user_notifications" to "anon";

grant delete on table "public"."user_notifications" to "authenticated";

grant insert on table "public"."user_notifications" to "authenticated";

grant select on table "public"."user_notifications" to "authenticated";

grant update on table "public"."user_notifications" to "authenticated";

grant delete on table "public"."user_notifications" to "service_role";

grant insert on table "public"."user_notifications" to "service_role";

grant select on table "public"."user_notifications" to "service_role";

grant update on table "public"."user_notifications" to "service_role";

grant delete on table "public"."user_player_settings" to "anon";

grant insert on table "public"."user_player_settings" to "anon";

grant select on table "public"."user_player_settings" to "anon";

grant update on table "public"."user_player_settings" to "anon";

grant delete on table "public"."user_player_settings" to "authenticated";

grant insert on table "public"."user_player_settings" to "authenticated";

grant select on table "public"."user_player_settings" to "authenticated";

grant update on table "public"."user_player_settings" to "authenticated";

grant delete on table "public"."user_player_settings" to "service_role";

grant insert on table "public"."user_player_settings" to "service_role";

grant select on table "public"."user_player_settings" to "service_role";

grant update on table "public"."user_player_settings" to "service_role";

grant delete on table "public"."user_presence" to "anon";

grant insert on table "public"."user_presence" to "anon";

grant select on table "public"."user_presence" to "anon";

grant update on table "public"."user_presence" to "anon";

grant delete on table "public"."user_presence" to "authenticated";

grant insert on table "public"."user_presence" to "authenticated";

grant select on table "public"."user_presence" to "authenticated";

grant update on table "public"."user_presence" to "authenticated";

grant delete on table "public"."user_presence" to "service_role";

grant insert on table "public"."user_presence" to "service_role";

grant select on table "public"."user_presence" to "service_role";

grant update on table "public"."user_presence" to "service_role";

grant delete on table "public"."user_sessions" to "anon";

grant insert on table "public"."user_sessions" to "anon";

grant select on table "public"."user_sessions" to "anon";

grant update on table "public"."user_sessions" to "anon";

grant delete on table "public"."user_sessions" to "authenticated";

grant insert on table "public"."user_sessions" to "authenticated";

grant select on table "public"."user_sessions" to "authenticated";

grant update on table "public"."user_sessions" to "authenticated";

grant delete on table "public"."user_sessions" to "service_role";

grant insert on table "public"."user_sessions" to "service_role";

grant select on table "public"."user_sessions" to "service_role";

grant update on table "public"."user_sessions" to "service_role";

grant delete on table "public"."video_songs" to "anon";

grant insert on table "public"."video_songs" to "anon";

grant select on table "public"."video_songs" to "anon";

grant update on table "public"."video_songs" to "anon";

grant delete on table "public"."video_songs" to "authenticated";

grant insert on table "public"."video_songs" to "authenticated";

grant select on table "public"."video_songs" to "authenticated";

grant update on table "public"."video_songs" to "authenticated";

grant delete on table "public"."video_songs" to "service_role";

grant insert on table "public"."video_songs" to "service_role";

grant select on table "public"."video_songs" to "service_role";

grant update on table "public"."video_songs" to "service_role";

grant delete on table "public"."whatsapp_conversations" to "anon";

grant insert on table "public"."whatsapp_conversations" to "anon";

grant select on table "public"."whatsapp_conversations" to "anon";

grant update on table "public"."whatsapp_conversations" to "anon";

grant delete on table "public"."whatsapp_conversations" to "authenticated";

grant insert on table "public"."whatsapp_conversations" to "authenticated";

grant select on table "public"."whatsapp_conversations" to "authenticated";

grant update on table "public"."whatsapp_conversations" to "authenticated";

grant delete on table "public"."whatsapp_conversations" to "service_role";

grant insert on table "public"."whatsapp_conversations" to "service_role";

grant select on table "public"."whatsapp_conversations" to "service_role";

grant update on table "public"."whatsapp_conversations" to "service_role";

grant delete on table "public"."whatsapp_messages" to "anon";

grant insert on table "public"."whatsapp_messages" to "anon";

grant select on table "public"."whatsapp_messages" to "anon";

grant update on table "public"."whatsapp_messages" to "anon";

grant delete on table "public"."whatsapp_messages" to "authenticated";

grant insert on table "public"."whatsapp_messages" to "authenticated";

grant select on table "public"."whatsapp_messages" to "authenticated";

grant update on table "public"."whatsapp_messages" to "authenticated";

grant delete on table "public"."whatsapp_messages" to "service_role";

grant insert on table "public"."whatsapp_messages" to "service_role";

grant select on table "public"."whatsapp_messages" to "service_role";

grant update on table "public"."whatsapp_messages" to "service_role";

grant delete on table "public"."whatsapp_templates" to "anon";

grant insert on table "public"."whatsapp_templates" to "anon";

grant select on table "public"."whatsapp_templates" to "anon";

grant update on table "public"."whatsapp_templates" to "anon";

grant delete on table "public"."whatsapp_templates" to "authenticated";

grant insert on table "public"."whatsapp_templates" to "authenticated";

grant select on table "public"."whatsapp_templates" to "authenticated";

grant update on table "public"."whatsapp_templates" to "authenticated";

grant delete on table "public"."whatsapp_templates" to "service_role";

grant insert on table "public"."whatsapp_templates" to "service_role";

grant select on table "public"."whatsapp_templates" to "service_role";

grant update on table "public"."whatsapp_templates" to "service_role";


  create policy "admins_can_view_activity_logs"
  on "public"."activity_logs"
  as permissive
  for select
  to authenticated
using (public.is_admin());



  create policy "admin_accounts_insert_own"
  on "public"."admin_accounts"
  as permissive
  for insert
  to authenticated
with check ((( SELECT auth.uid() AS uid) = supabase_user_id));



  create policy "admin_accounts_read_own"
  on "public"."admin_accounts"
  as permissive
  for select
  to authenticated
using ((( SELECT auth.uid() AS uid) = supabase_user_id));



  create policy "admin_accounts_update_own"
  on "public"."admin_accounts"
  as permissive
  for update
  to authenticated
using ((( SELECT auth.uid() AS uid) = supabase_user_id))
with check ((( SELECT auth.uid() AS uid) = supabase_user_id));



  create policy "admins_can_view_admin_activity"
  on "public"."admin_activity"
  as permissive
  for select
  to authenticated
using (public.is_admin());



  create policy "admins_can_view_admin_activity_log"
  on "public"."admin_activity_log"
  as permissive
  for select
  to authenticated
using (public.is_admin());



  create policy "admins_can_view_admin_audit_log"
  on "public"."admin_audit_log"
  as permissive
  for select
  to authenticated
using (public.is_admin());



  create policy "admin_logs_admin_read"
  on "public"."admin_logs"
  as permissive
  for select
  to authenticated
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts a
  WHERE ((a.supabase_user_id = auth.uid()) AND (a.role = ANY (ARRAY['admin'::text, 'super_admin'::text])) AND (COALESCE(a.status, 'approved'::text) = 'approved'::text)))));



  create policy "admins_can_view_admin_notifications"
  on "public"."admin_notifications"
  as permissive
  for select
  to authenticated
using (public.is_admin());



  create policy "admins_can_manage_own_profile"
  on "public"."admin_profiles"
  as permissive
  for all
  to authenticated
using (((admin_id = auth.uid()) OR public.is_admin()))
with check (((admin_id = auth.uid()) OR public.is_admin()));



  create policy "admin_requests_admin_read"
  on "public"."admin_requests"
  as permissive
  for select
  to authenticated
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts a
  WHERE ((a.supabase_user_id = auth.uid()) AND (a.role = ANY (ARRAY['admin'::text, 'super_admin'::text])) AND (COALESCE(a.status, 'approved'::text) = 'approved'::text)))));



  create policy "admin_requests_admin_update"
  on "public"."admin_requests"
  as permissive
  for update
  to authenticated
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts a
  WHERE ((a.supabase_user_id = auth.uid()) AND (a.role = ANY (ARRAY['admin'::text, 'super_admin'::text])) AND (COALESCE(a.status, 'approved'::text) = 'approved'::text)))))
with check (true);



  create policy "admin_requests_anon_insert"
  on "public"."admin_requests"
  as permissive
  for insert
  to anon, authenticated
with check (true);



  create policy "admin_requests_own_read"
  on "public"."admin_requests"
  as permissive
  for select
  to authenticated
using ((auth.uid() = supabase_user_id));



  create policy "admins_can_view_admin_security_log"
  on "public"."admin_security_log"
  as permissive
  for select
  to authenticated
using (public.is_admin());



  create policy "admins_can_manage_albums"
  on "public"."albums"
  as permissive
  for all
  to authenticated
using (public.is_admin())
with check (public.is_admin());



  create policy "admins_can_manage_app_settings"
  on "public"."app_settings"
  as permissive
  for all
  to authenticated
using (public.is_admin())
with check (public.is_admin());



  create policy "users_can_manage_artist_follows"
  on "public"."artist_follows"
  as permissive
  for all
  to authenticated
using (((user_id = (auth.uid())::text) OR public.is_admin()))
with check (((user_id = (auth.uid())::text) OR public.is_admin()));



  create policy "artists_select_all"
  on "public"."artists"
  as permissive
  for select
  to public
using (true);



  create policy "admins_can_manage_backups"
  on "public"."backups"
  as permissive
  for all
  to authenticated
using (public.is_admin())
with check (public.is_admin());



  create policy "backups_admin_read"
  on "public"."backups"
  as permissive
  for select
  to authenticated
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts a
  WHERE ((a.supabase_user_id = auth.uid()) AND (a.role = ANY (ARRAY['admin'::text, 'super_admin'::text])) AND (COALESCE(a.status, 'approved'::text) = 'approved'::text)))));



  create policy "admins_can_manage_banners"
  on "public"."banners"
  as permissive
  for all
  to authenticated
using (public.is_admin())
with check (public.is_admin());



  create policy "admins_can_manage_blocked_ips"
  on "public"."blocked_ips"
  as permissive
  for all
  to authenticated
using (public.is_admin())
with check (public.is_admin());



  create policy "blocked_ips_admin_read"
  on "public"."blocked_ips"
  as permissive
  for select
  to authenticated
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts a
  WHERE ((a.supabase_user_id = auth.uid()) AND (a.role = ANY (ARRAY['admin'::text, 'super_admin'::text])) AND (COALESCE(a.status, 'approved'::text) = 'approved'::text)))));



  create policy "super_admins_can_delete_blocked_ips"
  on "public"."blocked_ips"
  as permissive
  for delete
  to authenticated
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts a
  WHERE ((a.supabase_user_id = auth.uid()) AND (a.role = 'super_admin'::text) AND (COALESCE(a.status, 'approved'::text) = 'approved'::text)))));



  create policy "super_admins_can_insert_blocked_ips"
  on "public"."blocked_ips"
  as permissive
  for insert
  to authenticated
with check ((EXISTS ( SELECT 1
   FROM public.admin_accounts a
  WHERE ((a.supabase_user_id = auth.uid()) AND (a.role = 'super_admin'::text) AND (COALESCE(a.status, 'approved'::text) = 'approved'::text)))));



  create policy "super_admins_can_update_blocked_ips"
  on "public"."blocked_ips"
  as permissive
  for update
  to authenticated
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts a
  WHERE ((a.supabase_user_id = auth.uid()) AND (a.role = 'super_admin'::text) AND (COALESCE(a.status, 'approved'::text) = 'approved'::text)))))
with check ((EXISTS ( SELECT 1
   FROM public.admin_accounts a
  WHERE ((a.supabase_user_id = auth.uid()) AND (a.role = 'super_admin'::text) AND (COALESCE(a.status, 'approved'::text) = 'approved'::text)))));



  create policy "admins_can_manage_explore_section_songs"
  on "public"."explore_section_songs"
  as permissive
  for all
  to authenticated
using (public.is_admin())
with check (public.is_admin());



  create policy "admins_can_manage_explore_sections"
  on "public"."explore_sections"
  as permissive
  for all
  to authenticated
using (public.is_admin())
with check (public.is_admin());



  create policy "users_can_manage_favorites"
  on "public"."favorites"
  as permissive
  for all
  to authenticated
using (((user_id = auth.uid()) OR public.is_admin()))
with check (((user_id = auth.uid()) OR public.is_admin()));



  create policy "users_can_manage_feedback"
  on "public"."feedback"
  as permissive
  for all
  to authenticated
using (((user_id = (auth.uid())::text) OR public.is_admin()))
with check (((user_id = (auth.uid())::text) OR public.is_admin()));



  create policy "users_can_manage_history"
  on "public"."history"
  as permissive
  for all
  to authenticated
using (((user_id = auth.uid()) OR public.is_admin()))
with check (((user_id = auth.uid()) OR public.is_admin()));



  create policy "admins_can_manage_homepage_sections"
  on "public"."homepage_sections"
  as permissive
  for all
  to authenticated
using (public.is_admin())
with check (public.is_admin());



  create policy "users_can_manage_likes"
  on "public"."likes"
  as permissive
  for all
  to authenticated
using (((user_id = auth.uid()) OR public.is_admin()))
with check (((user_id = auth.uid()) OR public.is_admin()));



  create policy "admins_can_manage_movie_songs"
  on "public"."movie_songs"
  as permissive
  for all
  to authenticated
using (public.is_admin())
with check (public.is_admin());



  create policy "admins_can_manage_movies"
  on "public"."movies"
  as permissive
  for all
  to authenticated
using (public.is_admin())
with check (public.is_admin());



  create policy "admins_can_view_notifications"
  on "public"."notifications"
  as permissive
  for select
  to authenticated
using (public.is_admin());



  create policy "admins_can_delete_playlist_songs"
  on "public"."playlist_songs"
  as permissive
  for delete
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "admins_can_insert_playlist_songs"
  on "public"."playlist_songs"
  as permissive
  for insert
  to public
with check ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "admins_can_update_playlist_songs"
  on "public"."playlist_songs"
  as permissive
  for update
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "admins_can_view_all_playlist_songs"
  on "public"."playlist_songs"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "public_can_view_playlist_songs"
  on "public"."playlist_songs"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.playlists
  WHERE ((playlists.id = playlist_songs.playlist_id) AND (playlists.published = true) AND (playlists.is_active = true) AND (playlists.deleted_at IS NULL)))));



  create policy "users_can_delete_playlist_songs"
  on "public"."playlist_songs"
  as permissive
  for delete
  to authenticated
using ((public.is_admin() OR (EXISTS ( SELECT 1
   FROM public.playlists p
  WHERE ((p.id = playlist_songs.playlist_id) AND (p.user_id = auth.uid()))))));



  create policy "users_can_insert_playlist_songs"
  on "public"."playlist_songs"
  as permissive
  for insert
  to authenticated
with check ((public.is_admin() OR (EXISTS ( SELECT 1
   FROM public.playlists p
  WHERE ((p.id = playlist_songs.playlist_id) AND (p.user_id = auth.uid()))))));



  create policy "users_can_view_own_playlist_songs"
  on "public"."playlist_songs"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.playlists
  WHERE ((playlists.id = playlist_songs.playlist_id) AND (playlists.user_id = auth.uid())))));



  create policy "users_can_view_playlist_songs"
  on "public"."playlist_songs"
  as permissive
  for select
  to authenticated
using ((public.is_admin() OR (EXISTS ( SELECT 1
   FROM public.playlists p
  WHERE ((p.id = playlist_songs.playlist_id) AND ((p.user_id = auth.uid()) OR (p.visibility = 'public'::text)))))));



  create policy "admins_can_delete_playlists"
  on "public"."playlists"
  as permissive
  for delete
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "admins_can_insert_playlists"
  on "public"."playlists"
  as permissive
  for insert
  to public
with check ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "admins_can_update_playlists"
  on "public"."playlists"
  as permissive
  for update
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "admins_can_view_all_playlists"
  on "public"."playlists"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "public_can_view_published_playlists"
  on "public"."playlists"
  as permissive
  for select
  to public
using (((published = true) AND (is_active = true) AND (deleted_at IS NULL)));



  create policy "users_can_delete_own_playlists"
  on "public"."playlists"
  as permissive
  for delete
  to authenticated
using (((user_id = auth.uid()) OR public.is_admin()));



  create policy "users_can_insert_playlists"
  on "public"."playlists"
  as permissive
  for insert
  to authenticated
with check (((user_id = auth.uid()) OR public.is_admin()));



  create policy "users_can_update_own_playlists"
  on "public"."playlists"
  as permissive
  for update
  to authenticated
using (((user_id = auth.uid()) OR public.is_admin()))
with check (((user_id = auth.uid()) OR public.is_admin()));



  create policy "users_can_view_own_playlists"
  on "public"."playlists"
  as permissive
  for select
  to public
using (((user_id = auth.uid()) AND (deleted_at IS NULL)));



  create policy "users_can_view_playlists"
  on "public"."playlists"
  as permissive
  for select
  to authenticated
using (((user_id = auth.uid()) OR (visibility = 'public'::text) OR public.is_admin()));



  create policy "Users can insert own profile"
  on "public"."profiles"
  as permissive
  for insert
  to public
with check ((auth.uid() = id));



  create policy "Users can read own profile"
  on "public"."profiles"
  as permissive
  for select
  to public
using ((auth.uid() = id));



  create policy "Users can update own profile"
  on "public"."profiles"
  as permissive
  for update
  to public
using ((auth.uid() = id));



  create policy "users_can_manage_recently_played"
  on "public"."recently_played"
  as permissive
  for all
  to authenticated
using (((user_id = auth.uid()) OR public.is_admin()))
with check (((user_id = auth.uid()) OR public.is_admin()));



  create policy "admins_can_manage_reports"
  on "public"."reports"
  as permissive
  for all
  to authenticated
using (public.is_admin())
with check (public.is_admin());



  create policy "Authenticated users can delete songs"
  on "public"."songs"
  as permissive
  for delete
  to authenticated
using (true);



  create policy "Authenticated users can update songs"
  on "public"."songs"
  as permissive
  for update
  to authenticated
using (true)
with check (true);



  create policy "Authenticated users can upload songs"
  on "public"."songs"
  as permissive
  for insert
  to authenticated
with check (true);



  create policy "Public can read active songs"
  on "public"."songs"
  as permissive
  for select
  to anon, authenticated
using ((status = 'active'::text));



  create policy "admins_can_manage_video_songs"
  on "public"."video_songs"
  as permissive
  for all
  to authenticated
using (public.is_admin())
with check (public.is_admin());



  create policy "admins_can_view_all_activity_logs"
  on "public"."activity_logs"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "admin_select_admin_all"
  on "public"."admin"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin caller
  WHERE ((caller.supabase_user_id = auth.uid()) AND (caller.role = 'admin'::text) AND (caller.approval_status = 'approved'::text)))));



  create policy "admins_can_update_admin_accounts"
  on "public"."admin_accounts"
  as permissive
  for update
  to authenticated
using (((supabase_user_id = auth.uid()) OR public.is_admin()))
with check (((supabase_user_id = auth.uid()) OR public.is_admin()));



  create policy "admins_can_view_all_admin_accounts"
  on "public"."admin_accounts"
  as permissive
  for select
  to authenticated
using (((supabase_user_id = auth.uid()) OR public.is_admin()));



  create policy "super_admins_can_delete_admin_accounts"
  on "public"."admin_accounts"
  as permissive
  for delete
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin
  WHERE ((admin.supabase_user_id = auth.uid()) AND (admin.role = 'super_admin'::text) AND (admin.approval_status = 'approved'::text)))));



  create policy "admin_activity_log_select_own"
  on "public"."admin_activity_log"
  as permissive
  for select
  to public
using ((admin_id = ( SELECT admin_accounts.id
   FROM public.admin_accounts
  WHERE (admin_accounts.email = (( SELECT users.email
           FROM auth.users
          WHERE (users.id = auth.uid())))::text))));



  create policy "admins_can_view_admin_logs"
  on "public"."admin_logs"
  as permissive
  for select
  to authenticated
using (public.is_admin());



  create policy "admin_notifications_select_own"
  on "public"."admin_notifications"
  as permissive
  for select
  to public
using ((admin_id = ( SELECT admin_accounts.id
   FROM public.admin_accounts
  WHERE (admin_accounts.email = (( SELECT users.email
           FROM auth.users
          WHERE (users.id = auth.uid())))::text))));



  create policy "admin_notifications_update_own"
  on "public"."admin_notifications"
  as permissive
  for update
  to public
using ((admin_id = ( SELECT admin_accounts.id
   FROM public.admin_accounts
  WHERE (admin_accounts.email = (( SELECT users.email
           FROM auth.users
          WHERE (users.id = auth.uid())))::text))));



  create policy "admin_performance_stats_select_own"
  on "public"."admin_performance_stats"
  as permissive
  for select
  to public
using ((admin_id = ( SELECT admin_accounts.id
   FROM public.admin_accounts
  WHERE (admin_accounts.email = (( SELECT users.email
           FROM auth.users
          WHERE (users.id = auth.uid())))::text))));



  create policy "admin_profiles_insert_own"
  on "public"."admin_profiles"
  as permissive
  for insert
  to public
with check ((admin_id = ( SELECT admin_accounts.id
   FROM public.admin_accounts
  WHERE (admin_accounts.email = (( SELECT users.email
           FROM auth.users
          WHERE (users.id = auth.uid())))::text))));



  create policy "admin_profiles_select_own"
  on "public"."admin_profiles"
  as permissive
  for select
  to public
using ((admin_id = ( SELECT admin_accounts.id
   FROM public.admin_accounts
  WHERE (admin_accounts.email = (( SELECT users.email
           FROM auth.users
          WHERE (users.id = auth.uid())))::text))));



  create policy "admin_profiles_update_own"
  on "public"."admin_profiles"
  as permissive
  for update
  to public
using ((admin_id = ( SELECT admin_accounts.id
   FROM public.admin_accounts
  WHERE (admin_accounts.email = (( SELECT users.email
           FROM auth.users
          WHERE (users.id = auth.uid())))::text))))
with check ((admin_id = ( SELECT admin_accounts.id
   FROM public.admin_accounts
  WHERE (admin_accounts.email = (( SELECT users.email
           FROM auth.users
          WHERE (users.id = auth.uid())))::text))));



  create policy "admin_security_log_select_own"
  on "public"."admin_security_log"
  as permissive
  for select
  to public
using ((admin_id = ( SELECT admin_accounts.id
   FROM public.admin_accounts
  WHERE (admin_accounts.email = (( SELECT users.email
           FROM auth.users
          WHERE (users.id = auth.uid())))::text))));



  create policy "super_admins_can_delete_app_settings"
  on "public"."app_settings"
  as permissive
  for delete
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE ((admin_accounts.id = ( SELECT admin_accounts_1.id
           FROM public.admin_accounts admin_accounts_1
          WHERE (admin_accounts_1.supabase_user_id = auth.uid()))) AND (admin_accounts.role = 'super_admin'::text)))));



  create policy "super_admins_can_insert_app_settings"
  on "public"."app_settings"
  as permissive
  for insert
  to public
with check ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE ((admin_accounts.id = ( SELECT admin_accounts_1.id
           FROM public.admin_accounts admin_accounts_1
          WHERE (admin_accounts_1.supabase_user_id = auth.uid()))) AND (admin_accounts.role = 'super_admin'::text)))));



  create policy "super_admins_can_update_app_settings"
  on "public"."app_settings"
  as permissive
  for update
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE ((admin_accounts.id = ( SELECT admin_accounts_1.id
           FROM public.admin_accounts admin_accounts_1
          WHERE (admin_accounts_1.supabase_user_id = auth.uid()))) AND (admin_accounts.role = 'super_admin'::text)))));



  create policy "admins_can_delete_artists"
  on "public"."artists"
  as permissive
  for delete
  to authenticated
using (public.is_admin());



  create policy "admins_can_insert_artists"
  on "public"."artists"
  as permissive
  for insert
  to authenticated
with check (public.is_admin());



  create policy "admins_can_update_artists"
  on "public"."artists"
  as permissive
  for update
  to authenticated
using (public.is_admin())
with check (public.is_admin());



  create policy "admins_can_view_all_artists"
  on "public"."artists"
  as permissive
  for select
  to authenticated
using ((public.is_admin() OR (verification_status = 'verified'::text)));



  create policy "artists_delete_admin"
  on "public"."artists"
  as permissive
  for delete
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE ((admin_accounts.email = (auth.jwt() ->> 'email'::text)) AND (admin_accounts.role = 'admin'::text)))));



  create policy "artists_insert_admin"
  on "public"."artists"
  as permissive
  for insert
  to public
with check ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE ((admin_accounts.email = (auth.jwt() ->> 'email'::text)) AND (admin_accounts.role = 'admin'::text)))));



  create policy "artists_update_admin"
  on "public"."artists"
  as permissive
  for update
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE ((admin_accounts.email = (auth.jwt() ->> 'email'::text)) AND (admin_accounts.role = 'admin'::text)))));



  create policy "super_admins_can_delete_backups"
  on "public"."backups"
  as permissive
  for delete
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE ((admin_accounts.id = ( SELECT admin_accounts_1.id
           FROM public.admin_accounts admin_accounts_1
          WHERE (admin_accounts_1.supabase_user_id = auth.uid()))) AND (admin_accounts.role = 'super_admin'::text)))));



  create policy "super_admins_can_insert_backups"
  on "public"."backups"
  as permissive
  for insert
  to public
with check ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE ((admin_accounts.id = ( SELECT admin_accounts_1.id
           FROM public.admin_accounts admin_accounts_1
          WHERE (admin_accounts_1.supabase_user_id = auth.uid()))) AND (admin_accounts.role = 'super_admin'::text)))));



  create policy "super_admins_can_update_backups"
  on "public"."backups"
  as permissive
  for update
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE ((admin_accounts.id = ( SELECT admin_accounts_1.id
           FROM public.admin_accounts admin_accounts_1
          WHERE (admin_accounts_1.supabase_user_id = auth.uid()))) AND (admin_accounts.role = 'super_admin'::text)))));



  create policy "frv_delete_admin"
  on "public"."feature_request_votes"
  as permissive
  for delete
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "frv_select_admin"
  on "public"."feature_request_votes"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "feature_requests_select_admin"
  on "public"."feature_requests"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "feature_requests_update_admin"
  on "public"."feature_requests"
  as permissive
  for update
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "feedback_select_admin"
  on "public"."feedback"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "jam_participants_select_own"
  on "public"."jam_participants"
  as permissive
  for select
  to public
using (((auth.uid() = user_id) OR (EXISTS ( SELECT 1
   FROM public.jam_sessions
  WHERE ((jam_sessions.id = jam_participants.jam_id) AND (jam_sessions.host_user_id = auth.uid()))))));



  create policy "jam_playback_state_select_participants"
  on "public"."jam_playback_state"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.jam_participants
  WHERE ((jam_participants.jam_id = jam_playback_state.jam_id) AND (jam_participants.user_id = auth.uid())))));



  create policy "jam_playback_state_update_participants"
  on "public"."jam_playback_state"
  as permissive
  for update
  to public
using ((EXISTS ( SELECT 1
   FROM public.jam_participants
  WHERE ((jam_participants.jam_id = jam_playback_state.jam_id) AND (jam_participants.user_id = auth.uid())))));



  create policy "jam_queue_delete_host"
  on "public"."jam_queue"
  as permissive
  for delete
  to public
using (((EXISTS ( SELECT 1
   FROM public.jam_sessions
  WHERE ((jam_sessions.id = jam_queue.jam_id) AND (jam_sessions.host_user_id = auth.uid())))) OR (added_by = auth.uid())));



  create policy "jam_queue_insert_participants"
  on "public"."jam_queue"
  as permissive
  for insert
  to public
with check ((EXISTS ( SELECT 1
   FROM public.jam_participants
  WHERE ((jam_participants.jam_id = jam_queue.jam_id) AND (jam_participants.user_id = auth.uid())))));



  create policy "jam_queue_select_participants"
  on "public"."jam_queue"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.jam_participants
  WHERE ((jam_participants.jam_id = jam_queue.jam_id) AND (jam_participants.user_id = auth.uid())))));



  create policy "jam_queue_update_host"
  on "public"."jam_queue"
  as permissive
  for update
  to public
using ((EXISTS ( SELECT 1
   FROM public.jam_sessions
  WHERE ((jam_sessions.id = jam_queue.jam_id) AND (jam_sessions.host_user_id = auth.uid())))));



  create policy "Allow admins to read all login activity"
  on "public"."login_activity"
  as permissive
  for select
  to authenticated
using ((EXISTS ( SELECT 1
   FROM public.admin
  WHERE ((admin.supabase_user_id = auth.uid()) AND (admin.role = 'admin'::text) AND (admin.approval_status = 'approved'::text)))));



  create policy "admins_can_delete_movie_songs"
  on "public"."movie_songs"
  as permissive
  for delete
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "admins_can_insert_movie_songs"
  on "public"."movie_songs"
  as permissive
  for insert
  to public
with check ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "admins_can_update_movie_songs"
  on "public"."movie_songs"
  as permissive
  for update
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "admins_can_view_all_movie_songs"
  on "public"."movie_songs"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "movie_songs_select_published"
  on "public"."movie_songs"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.movies
  WHERE ((movies.id = movie_songs.movie_id) AND (movies.published = true) AND (movies.is_active = true)))));



  create policy "admins_can_delete_movies"
  on "public"."movies"
  as permissive
  for delete
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "admins_can_insert_movies"
  on "public"."movies"
  as permissive
  for insert
  to public
with check ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "admins_can_update_movies"
  on "public"."movies"
  as permissive
  for update
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "admins_can_view_all_movies"
  on "public"."movies"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "admins_can_view_all_notifications"
  on "public"."notifications"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "playlist_items_delete_own"
  on "public"."playlist_items"
  as permissive
  for delete
  to public
using ((EXISTS ( SELECT 1
   FROM public.playlists
  WHERE ((playlists.id = playlist_items.playlist_id) AND (playlists.user_id = auth.uid())))));



  create policy "playlist_items_insert_own"
  on "public"."playlist_items"
  as permissive
  for insert
  to public
with check (((auth.uid() = user_id) AND (EXISTS ( SELECT 1
   FROM public.playlists
  WHERE ((playlists.id = playlist_items.playlist_id) AND (playlists.user_id = auth.uid()))))));



  create policy "playlist_items_select_own"
  on "public"."playlist_items"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.playlists
  WHERE ((playlists.id = playlist_items.playlist_id) AND (playlists.user_id = auth.uid())))));



  create policy "playlist_songs_delete_own"
  on "public"."playlist_songs"
  as permissive
  for delete
  to public
using ((EXISTS ( SELECT 1
   FROM public.playlists
  WHERE ((playlists.id = playlist_songs.playlist_id) AND (playlists.user_id = auth.uid())))));



  create policy "playlist_songs_insert_own"
  on "public"."playlist_songs"
  as permissive
  for insert
  to public
with check ((EXISTS ( SELECT 1
   FROM public.playlists
  WHERE ((playlists.id = playlist_songs.playlist_id) AND (playlists.user_id = auth.uid())))));



  create policy "playlist_songs_select_own"
  on "public"."playlist_songs"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.playlists
  WHERE ((playlists.id = playlist_songs.playlist_id) AND (playlists.user_id = auth.uid())))));



  create policy "admins_can_update_profiles"
  on "public"."profiles"
  as permissive
  for update
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "admins_can_view_all_profiles"
  on "public"."profiles"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "profiles_select_admin"
  on "public"."profiles"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE ((admin_accounts.email = profiles.email) AND (admin_accounts.status = 'approved'::text) AND (admin_accounts.role = 'admin'::text)))));



  create policy "users_can_update_own_profile"
  on "public"."profiles"
  as permissive
  for update
  to authenticated
using (((id = auth.uid()) OR public.is_admin()))
with check (((id = auth.uid()) OR public.is_admin()));



  create policy "users_can_view_own_profile"
  on "public"."profiles"
  as permissive
  for select
  to authenticated
using (((id = auth.uid()) OR public.is_admin()));



  create policy "super_admins_can_delete_roles"
  on "public"."roles"
  as permissive
  for delete
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE ((admin_accounts.id = ( SELECT admin_accounts_1.id
           FROM public.admin_accounts admin_accounts_1
          WHERE (admin_accounts_1.supabase_user_id = auth.uid()))) AND (admin_accounts.role = 'super_admin'::text)))));



  create policy "super_admins_can_insert_roles"
  on "public"."roles"
  as permissive
  for insert
  to public
with check ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE ((admin_accounts.id = ( SELECT admin_accounts_1.id
           FROM public.admin_accounts admin_accounts_1
          WHERE (admin_accounts_1.supabase_user_id = auth.uid()))) AND (admin_accounts.role = 'super_admin'::text)))));



  create policy "super_admins_can_update_roles"
  on "public"."roles"
  as permissive
  for update
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE ((admin_accounts.id = ( SELECT admin_accounts_1.id
           FROM public.admin_accounts admin_accounts_1
          WHERE (admin_accounts_1.supabase_user_id = auth.uid()))) AND (admin_accounts.role = 'super_admin'::text)))));



  create policy "admins_can_delete_songs"
  on "public"."songs"
  as permissive
  for delete
  to authenticated
using (public.is_admin());



  create policy "admins_can_insert_songs"
  on "public"."songs"
  as permissive
  for insert
  to authenticated
with check (public.is_admin());



  create policy "admins_can_update_songs"
  on "public"."songs"
  as permissive
  for update
  to authenticated
using (public.is_admin())
with check (public.is_admin());



  create policy "admins_can_view_all_songs"
  on "public"."songs"
  as permissive
  for select
  to authenticated
using ((public.is_admin() OR (status = 'active'::text)));



  create policy "sin_delete_admin"
  on "public"."support_internal_notes"
  as permissive
  for delete
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "sin_insert_admin"
  on "public"."support_internal_notes"
  as permissive
  for insert
  to public
with check ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "sin_select_admin"
  on "public"."support_internal_notes"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "sin_update_admin"
  on "public"."support_internal_notes"
  as permissive
  for update
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "support_messages_insert_admin"
  on "public"."support_messages"
  as permissive
  for insert
  to public
with check (((sender_type = 'admin'::text) AND (EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid())))));



  create policy "support_messages_insert_user"
  on "public"."support_messages"
  as permissive
  for insert
  to public
with check (((sender_type = 'user'::text) AND (sender_id = (auth.uid())::text) AND (EXISTS ( SELECT 1
   FROM public.support_tickets
  WHERE ((support_tickets.id = support_messages.ticket_id) AND (support_tickets.user_id = (auth.uid())::text) AND (support_tickets.status <> 'Closed'::text))))));



  create policy "support_messages_select_admin"
  on "public"."support_messages"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "support_messages_select_own_ticket"
  on "public"."support_messages"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.support_tickets
  WHERE ((support_tickets.id = support_messages.ticket_id) AND (support_tickets.user_id = (auth.uid())::text)))));



  create policy "support_tickets_select_admin"
  on "public"."support_tickets"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "support_tickets_update_admin"
  on "public"."support_tickets"
  as permissive
  for update
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "Admins can read all presence"
  on "public"."user_presence"
  as permissive
  for select
  to authenticated
using ((EXISTS ( SELECT 1
   FROM public.admin
  WHERE ((admin.supabase_user_id = auth.uid()) AND (admin.role = 'admin'::text) AND (admin.approval_status = 'approved'::text)))));



  create policy "admins_can_delete_sessions"
  on "public"."user_sessions"
  as permissive
  for delete
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "admins_can_view_all_sessions"
  on "public"."user_sessions"
  as permissive
  for select
  to public
using ((EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE (admin_accounts.supabase_user_id = auth.uid()))));



  create policy "users_can_view_own_sessions"
  on "public"."user_sessions"
  as permissive
  for select
  to authenticated
using (public.is_admin());


CREATE TRIGGER admin_requests_ensure_secret_code BEFORE INSERT ON public.admin_requests FOR EACH ROW EXECUTE FUNCTION public.ensure_admin_request_secret_code();

CREATE TRIGGER admin_protect_privileges BEFORE UPDATE ON public.admin FOR EACH ROW EXECUTE FUNCTION public.prevent_admin_privilege_changes();

CREATE TRIGGER admin_touch_updated_at BEFORE UPDATE ON public.admin FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER trigger_sync_login_activity_presence AFTER UPDATE OF is_online ON public.admin FOR EACH ROW EXECUTE FUNCTION public.sync_login_activity_presence();

CREATE TRIGGER admin_accounts_protect_approved_by BEFORE UPDATE ON public.admin_accounts FOR EACH ROW EXECUTE FUNCTION public.prevent_null_approved_by();

CREATE TRIGGER admin_accounts_revoke_token BEFORE UPDATE ON public.admin_accounts FOR EACH ROW EXECUTE FUNCTION public.revoke_admin_approval_token();

CREATE TRIGGER admin_accounts_touch_updated_at BEFORE UPDATE ON public.admin_accounts FOR EACH ROW EXECUTE FUNCTION public.touch_admin_accounts_updated_at();

CREATE TRIGGER admin_performance_stats_touch_updated_at BEFORE UPDATE ON public.admin_performance_stats FOR EACH ROW EXECUTE FUNCTION public.touch_admin_profiles_updated_at();

CREATE TRIGGER admin_profiles_auto_completion BEFORE INSERT OR UPDATE ON public.admin_profiles FOR EACH ROW EXECUTE FUNCTION public.auto_calculate_profile_completion();

CREATE TRIGGER admin_profiles_touch_updated_at BEFORE UPDATE ON public.admin_profiles FOR EACH ROW EXECUTE FUNCTION public.touch_admin_profiles_updated_at();

CREATE TRIGGER admin_requests_protect_approved_by BEFORE UPDATE ON public.admin_requests FOR EACH ROW EXECUTE FUNCTION public.prevent_null_approved_by();

CREATE TRIGGER admin_requests_revoke_token BEFORE UPDATE ON public.admin_requests FOR EACH ROW EXECUTE FUNCTION public.revoke_admin_request_token();

CREATE TRIGGER admin_requests_touch_updated_at BEFORE UPDATE ON public.admin_requests FOR EACH ROW EXECUTE FUNCTION public.touch_admin_requests_updated_at();

CREATE TRIGGER album_songs_touch_updated_at BEFORE UPDATE ON public.album_songs FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER albums_touch_updated_at BEFORE UPDATE ON public.albums FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER announcements_touch_updated_at BEFORE UPDATE ON public.announcements FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER app_settings_touch_updated_at BEFORE UPDATE ON public.app_settings FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER artists_touch_updated_at BEFORE UPDATE ON public.artists FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER banners_touch_updated_at BEFORE UPDATE ON public.banners FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER categories_touch_updated_at BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER device_sessions_touch_updated_at BEFORE UPDATE ON public.device_sessions FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER download_history_touch_updated_at BEFORE UPDATE ON public.download_history FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER trigger_increment_song_downloads AFTER INSERT ON public.download_history FOR EACH ROW EXECUTE FUNCTION public.increment_song_downloads();

CREATE TRIGGER email_templates_touch_updated_at BEFORE UPDATE ON public.email_templates FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER explore_sections_touch_updated_at BEFORE UPDATE ON public.explore_sections FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER feature_requests_updated_at BEFORE UPDATE ON public.feature_requests FOR EACH ROW EXECUTE FUNCTION public.update_feature_requests_updated_at();

CREATE TRIGGER featured_items_touch_updated_at BEFORE UPDATE ON public.featured_items FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER genres_touch_updated_at BEFORE UPDATE ON public.genres FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER homepage_sections_touch_updated_at BEFORE UPDATE ON public.homepage_sections FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER jam_sessions_touch_updated_at BEFORE UPDATE ON public.jam_sessions FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER trigger_detect_impossible_travel BEFORE INSERT OR UPDATE ON public.login_activity FOR EACH ROW EXECUTE FUNCTION public.detect_impossible_travel();

CREATE TRIGGER trigger_sync_admin_presence AFTER UPDATE OF is_online, last_seen ON public.login_activity FOR EACH ROW EXECUTE FUNCTION public.sync_admin_presence();

CREATE TRIGGER trigger_sync_profiles_presence AFTER UPDATE OF is_online, last_seen ON public.login_activity FOR EACH ROW EXECUTE FUNCTION public.sync_profiles_presence();

CREATE TRIGGER trigger_update_login_activity_updated_at BEFORE UPDATE ON public.login_activity FOR EACH ROW EXECUTE FUNCTION public.update_login_activity_updated_at();

CREATE TRIGGER movies_touch_updated_at BEFORE UPDATE ON public.movies FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER notifications_touch_updated_at BEFORE UPDATE ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER playlists_touch_updated_at BEFORE UPDATE ON public.playlists FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER profiles_touch_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER reports_touch_updated_at BEFORE UPDATE ON public.reports FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER songs_touch_updated_at BEFORE UPDATE ON public.songs FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER support_tickets_updated_at BEFORE UPDATE ON public.support_tickets FOR EACH ROW EXECUTE FUNCTION public.update_support_tickets_updated_at();

CREATE TRIGGER trending_items_touch_updated_at BEFORE UPDATE ON public.trending_items FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER user_notifications_touch_updated_at BEFORE UPDATE ON public.user_notifications FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER user_player_settings_touch_updated_at BEFORE UPDATE ON public.user_player_settings FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER trigger_update_user_presence_updated_at BEFORE UPDATE ON public.user_presence FOR EACH ROW EXECUTE FUNCTION public.update_user_presence_updated_at();

CREATE TRIGGER video_songs_touch_updated_at BEFORE UPDATE ON public.video_songs FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER whatsapp_conversations_touch_updated_at BEFORE UPDATE ON public.whatsapp_conversations FOR EACH ROW EXECUTE FUNCTION public.whatsapp_touch_updated_at();

CREATE TRIGGER whatsapp_messages_touch_updated_at BEFORE UPDATE ON public.whatsapp_messages FOR EACH ROW EXECUTE FUNCTION public.whatsapp_touch_updated_at();

CREATE TRIGGER whatsapp_templates_touch_updated_at BEFORE UPDATE ON public.whatsapp_templates FOR EACH ROW EXECUTE FUNCTION public.whatsapp_touch_updated_at();

drop trigger if exists "on_auth_user_created" on "auth"."users";

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

drop policy "artists_storage_delete_admin" on "storage"."objects";

drop policy "artists_storage_insert_admin" on "storage"."objects";

drop policy "artists_storage_update_admin" on "storage"."objects";


  create policy "artists_storage_delete_admin"
  on "storage"."objects"
  as permissive
  for delete
  to public
using (((bucket_id = 'artists'::text) AND (EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE ((admin_accounts.email = (auth.jwt() ->> 'email'::text)) AND (admin_accounts.role = 'admin'::text))))));



  create policy "artists_storage_insert_admin"
  on "storage"."objects"
  as permissive
  for insert
  to public
with check (((bucket_id = 'artists'::text) AND (EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE ((admin_accounts.email = (auth.jwt() ->> 'email'::text)) AND (admin_accounts.role = 'admin'::text))))));



  create policy "artists_storage_update_admin"
  on "storage"."objects"
  as permissive
  for update
  to public
using (((bucket_id = 'artists'::text) AND (EXISTS ( SELECT 1
   FROM public.admin_accounts
  WHERE ((admin_accounts.email = (auth.jwt() ->> 'email'::text)) AND (admin_accounts.role = 'admin'::text))))));



