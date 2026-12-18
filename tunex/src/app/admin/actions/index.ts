"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { uploadToCloudinary } from "@/lib/cloudinary/upload";
import { uploadAudioFile, uploadCoverFile, uploadVideoFile, uploadVideoThumbnailFile, deleteFile } from "@/lib/songs/storage.server";
import { validateVideoFile } from "@/lib/songs/storage";
import { logSupabaseError } from "@/lib/supabase/error-handler";

import { getSongVideoSources as getSongVideoSources_impl, createSongVideoSource as createSongVideoSource_impl, updateSongVideoSource as updateSongVideoSource_impl, deleteSongVideoSource as deleteSongVideoSource_impl, setDefaultSongVideoSource as setDefaultSongVideoSource_impl } from './songs';
import { getReports as getReports_impl } from './admin-pages';
import { getModerationQueue as getModerationQueue_impl } from './admin-pages';
import { approveReport as approveReport_impl } from './admin-pages';
import { rejectReport as rejectReport_impl } from './admin-pages';
import { approveModerationItem as approveModerationItem_impl } from './admin-pages';
import { rejectModerationItem as rejectModerationItem_impl } from './admin-pages';
import { getEmailTemplates as getEmailTemplates_impl } from './admin-pages';
import { getEmailHistory as getEmailHistory_impl } from './admin-pages';
import { sendEmail as sendEmail_impl } from './admin-pages';
import { getNotifications as getNotifications_impl } from './admin-pages';
import { sendNotification as sendNotification_impl } from './admin-pages';
import { getStorageStats as getStorageStats_impl } from './admin-pages';
import { cleanupStorage as cleanupStorage_impl } from './admin-pages';
import { getLoginHistory as getLoginHistory_impl } from './admin-pages';
import { getFailedLogins as getFailedLogins_impl } from './admin-pages';
import { getSecretCodes as getSecretCodes_impl } from './admin-pages';
import { getRolePermissions as getRolePermissions_impl } from './admin-pages';
import { getApiKeys as getApiKeys_impl } from './admin-pages';
import { createApiKey as createApiKey_impl } from './admin-pages';
import { revokeApiKey as revokeApiKey_impl } from './admin-pages';
import { backupDatabase as backupDatabase_impl } from './admin-pages';
import { approveAdminWithSecretCode as approveAdminWithSecretCode_impl } from './admin-pages';
import { rejectAdminWithEmail as rejectAdminWithEmail_impl } from './admin-pages';
import { regenerateSecretCode as regenerateSecretCode_impl } from './admin-pages';
import { getAdminActivity as getAdminActivity_impl } from './admin-pages';
import { updateSong as updateSong_impl } from './admin-pages';
import { getSongStats as getSongStats_impl } from './admin-pages';
import { verifyArtist as verifyArtist_impl } from './admin-pages';
import { getArtistAnalytics as getArtistAnalytics_impl } from './admin-pages';
import { updateArtist as updateArtist_impl } from './admin-pages';
import { addSongToAlbum as addSongToAlbum_impl } from './admin-pages';
import { removeSongFromAlbum as removeSongFromAlbum_impl } from './admin-pages';
import { updateAlbum as updateAlbum_impl } from './admin-pages';
import { getCalendarEvents as getCalendarEvents_impl } from './calendar';
import { getActiveCalendarEvents as getActiveCalendarEvents_impl } from './calendar';
import { getUpcomingCalendarEvents as getUpcomingCalendarEvents_impl } from './calendar';
import { getCompanyWorkStatus as getCompanyWorkStatus_impl } from "@/lib/calendar-utils";
import { createCalendarEvent as createCalendarEvent_impl } from './calendar';
import { updateCalendarEvent as updateCalendarEvent_impl } from './calendar';
import { deleteCalendarEvent as deleteCalendarEvent_impl } from './calendar';
import { getAlbumSongs as getAlbumSongs_impl } from './admin-pages';
import { createOfficialPlaylist as createOfficialPlaylist_impl } from './admin-pages';
import { updatePlaylist as updatePlaylist_impl } from './admin-pages';
import { addSongToPlaylist as addSongToPlaylist_impl } from './admin-pages';
import { removeSongFromPlaylist as removeSongFromPlaylist_impl } from './admin-pages';
import { deletePlaylistById as deletePlaylistById_impl } from './admin-pages';
import { getPlaylistSongs as getPlaylistSongs_impl } from './admin-pages';
import { getAlbums as getAlbums_impl } from './albums';
import { getAlbumById as getAlbumById_impl } from './albums';
import { createAlbum as createAlbum_impl } from './albums';
import { deleteAlbum as deleteAlbum_impl } from './albums';
import { softDeleteAlbum as softDeleteAlbum_impl } from './albums';
import { restoreAlbum as restoreAlbum_impl } from './albums';
import { bulkFeatureAlbums as bulkFeatureAlbums_impl } from './albums';
import { bulkTrendingAlbums as bulkTrendingAlbums_impl } from './albums';
import { bulkRecommendedAlbums as bulkRecommendedAlbums_impl } from './albums';
import { bulkPublishAlbums as bulkPublishAlbums_impl } from './albums';
import { setAlbumVisibility as setAlbumVisibility_impl } from './albums';
import { setAlbumDisplayOrder as setAlbumDisplayOrder_impl } from './albums';
import { getAlbumArtists as getAlbumArtists_impl } from './albums';
import { getAnalyticsStreams as getAnalyticsStreams_impl } from './analytics';
import { getAnalyticsTopSongs as getAnalyticsTopSongs_impl } from './analytics';
import { getAnalyticsTopArtists as getAnalyticsTopArtists_impl } from './analytics';
import { getAnalyticsDeviceStats as getAnalyticsDeviceStats_impl } from './analytics';
import { getAnalyticsCountries as getAnalyticsCountries_impl } from './analytics';
import { getAnalyticsActiveUsers as getAnalyticsActiveUsers_impl } from './analytics';
import { getAnnouncements as getAnnouncements_impl } from './announcements';
import { getAnnouncementById as getAnnouncementById_impl } from './announcements';
import { createAnnouncement as createAnnouncement_impl } from './announcements';
import { updateAnnouncement as updateAnnouncement_impl } from './announcements';
import { deleteAnnouncement as deleteAnnouncement_impl } from './announcements';
import { toggleAnnouncementStatus as toggleAnnouncementStatus_impl } from './announcements';
import { incrementAnnouncementViews as incrementAnnouncementViews_impl } from './announcements';
import { incrementAnnouncementClicks as incrementAnnouncementClicks_impl } from './announcements';
import { updateScheduledAnnouncements as updateScheduledAnnouncements_impl } from './announcements';
import { getActiveAnnouncements as getActiveAnnouncements_impl } from './announcements';
import { getAnnouncementStats as getAnnouncementStats_impl } from './announcements';
import { getArtists as getArtists_impl } from './artists';
import { getArtistById as getArtistById_impl } from './artists';
import { createArtist as createArtist_impl } from './artists';
import { deleteArtist as deleteArtist_impl } from './artists';
import { softDeleteArtist as softDeleteArtist_impl } from './artists';
import { restoreArtist as restoreArtist_impl } from './artists';
import { bulkFeatureArtists as bulkFeatureArtists_impl } from './artists';
import { bulkTrendingArtists as bulkTrendingArtists_impl } from './artists';
import { bulkRecommendedArtists as bulkRecommendedArtists_impl } from './artists';
import { bulkPublishArtists as bulkPublishArtists_impl } from './artists';
import { setArtistVisibility as setArtistVisibility_impl } from './artists';
import { setArtistDisplayOrder as setArtistDisplayOrder_impl } from './artists';
import { rejectArtist as rejectArtist_impl } from './artists';
import { requestVerification as requestVerification_impl } from './artists';
import { bulkVerifyArtists as bulkVerifyArtists_impl } from './artists';
import { bulkRejectArtists as bulkRejectArtists_impl } from './artists';
import { getArtistStats as getArtistStats_impl } from './artists';
import { getArtistGenres as getArtistGenres_impl } from './artists';
import { getArtistCountries as getArtistCountries_impl } from './artists';
import { getAuditLogs as getAuditLogs_impl } from './audit-logs';
import { getAuditLogById as getAuditLogById_impl } from './audit-logs';
import { getAuditLogStats as getAuditLogStats_impl } from './audit-logs';
import { getAdmins as getAdmins_impl } from './audit-logs';
import { getActions as getActions_impl } from './audit-logs';
import { getTables as getTables_impl } from './audit-logs';
import { exportAuditLogs as exportAuditLogs_impl } from './audit-logs';
import { deleteAuditLogsBeforeDate as deleteAuditLogsBeforeDate_impl } from './audit-logs';
import { getBanners as getBanners_impl } from './banners';
import { getBannerById as getBannerById_impl } from './banners';
import { createBanner as createBanner_impl } from './banners';
import { updateBanner as updateBanner_impl } from './banners';
import { deleteBanner as deleteBanner_impl } from './banners';
import { toggleBannerStatus as toggleBannerStatus_impl } from './banners';
import { incrementBannerClicks as incrementBannerClicks_impl } from './banners';
import { incrementBannerImpressions as incrementBannerImpressions_impl } from './banners';
import { updateScheduledBanners as updateScheduledBanners_impl } from './banners';
import { getActiveBanners as getActiveBanners_impl } from './banners';
import { getBannerStats as getBannerStats_impl } from './banners';
import { getCategories as getCategories_impl } from './categories';
import { getCategoryById as getCategoryById_impl } from './categories';
import { getCategoryBySlug as getCategoryBySlug_impl } from './categories';
import { createCategory as createCategory_impl } from './categories';
import { updateCategory as updateCategory_impl } from './categories';
import { deleteCategory as deleteCategory_impl } from './categories';
import { bulkFeatureCategories as bulkFeatureCategories_impl } from './categories';
import { bulkUpdateCategoryStatus as bulkUpdateCategoryStatus_impl } from './categories';
import { setCategoryPriority as setCategoryPriority_impl } from './categories';
import { getSubCategories as getSubCategories_impl } from './categories';
import { getTopLevelCategories as getTopLevelCategories_impl } from './categories';
import { incrementCategoryItemCount as incrementCategoryItemCount_impl } from './categories';
import { decrementCategoryItemCount as decrementCategoryItemCount_impl } from './categories';
import { getDashboardCounts as getDashboardCounts_impl } from './dashboard';
import { getDashboardCharts as getDashboardCharts_impl } from './dashboard';
import { getRecentActivity as getRecentActivity_impl } from './dashboard';
import { getActivityLogs as getActivityLogs_impl } from './admin-pages';
import { getRecentUsers as getRecentUsers_impl } from './dashboard';
import { getSystemHealth as getSystemHealth_impl } from './dashboard';
import { getAllDownloads as getAllDownloads_impl } from './downloads';
import { getAdminDownloadStats as getAdminDownloadStats_impl } from './downloads';
import { getDownloadActivityForAdmin as getDownloadActivityForAdmin_impl } from './downloads';
import { getExploreSections as getExploreSections_impl } from './explore';
import { getExploreSectionById as getExploreSectionById_impl } from './explore';
import { createExploreSection as createExploreSection_impl } from './explore';
import { updateExploreSection as updateExploreSection_impl } from './explore';
import { deleteExploreSection as deleteExploreSection_impl } from './explore';
import { reorderExploreSections as reorderExploreSections_impl } from './explore';
import { toggleExploreSectionStatus as toggleExploreSectionStatus_impl } from './explore';
import { getActiveExploreSections as getActiveExploreSections_impl } from './explore';
import { addSongToExploreSection as addSongToExploreSection_impl } from './explore';
import { removeSongFromExploreSection as removeSongFromExploreSection_impl } from './explore';
import { getExploreSectionSongs as getExploreSectionSongs_impl } from './explore';
import { addVideoToExploreSection as addVideoToExploreSection_impl } from './explore';
import { reorderExploreSectionSongs as reorderExploreSectionSongs_impl } from './explore';

import { getFeaturedItems as getFeaturedItems_impl } from './featured-trending';
import { getFeaturedItemById as getFeaturedItemById_impl } from './featured-trending';
import { createFeaturedItem as createFeaturedItem_impl } from './featured-trending';
import { updateFeaturedItem as updateFeaturedItem_impl } from './featured-trending';
import { deleteFeaturedItem as deleteFeaturedItem_impl } from './featured-trending';
import { updateExpiredFeaturedItems as updateExpiredFeaturedItems_impl } from './featured-trending';
import { getActiveFeaturedItems as getActiveFeaturedItems_impl } from './featured-trending';
import { getTrendingItems as getTrendingItems_impl } from './featured-trending';
import { getTrendingItemById as getTrendingItemById_impl } from './featured-trending';
import { createTrendingItem as createTrendingItem_impl } from './featured-trending';
import { updateTrendingItem as updateTrendingItem_impl } from './featured-trending';
import { deleteTrendingItem as deleteTrendingItem_impl } from './featured-trending';
import { getActiveTrendingItems as getActiveTrendingItems_impl } from './featured-trending';
import { recalculateTrendingScores as recalculateTrendingScores_impl } from './featured-trending';
import { bulkUpdateFeaturedStatus as bulkUpdateFeaturedStatus_impl } from './featured-trending';
import { bulkUpdateTrendingStatus as bulkUpdateTrendingStatus_impl } from './featured-trending';
import { getGenres as getGenres_impl } from './genres';
import { getGenreById as getGenreById_impl } from './genres';
import { getGenreBySlug as getGenreBySlug_impl } from './genres';
import { createGenre as createGenre_impl } from './genres';
import { updateGenre as updateGenre_impl } from './genres';
import { deleteGenre as deleteGenre_impl } from './genres';
import { bulkFeatureGenres as bulkFeatureGenres_impl } from './genres';
import { bulkUpdateGenreStatus as bulkUpdateGenreStatus_impl } from './genres';
import { setGenrePriority as setGenrePriority_impl } from './genres';
import { incrementGenreSongCount as incrementGenreSongCount_impl } from './genres';
import { decrementGenreSongCount as decrementGenreSongCount_impl } from './genres';
import { getHomepageSections as getHomepageSections_impl } from './homepage';
import { getHomepageSectionById as getHomepageSectionById_impl } from './homepage';
import { createHomepageSection as createHomepageSection_impl } from './homepage';
import { updateHomepageSection as updateHomepageSection_impl } from './homepage';
import { deleteHomepageSection as deleteHomepageSection_impl } from './homepage';
import { reorderHomepageSections as reorderHomepageSections_impl } from './homepage';
import { toggleHomepageSectionStatus as toggleHomepageSectionStatus_impl } from './homepage';
import { updateSectionContent as updateSectionContent_impl } from './homepage';
import { getActiveHomepageSections as getActiveHomepageSections_impl } from './homepage';
import { getMovieBySlug as getMovieBySlug_impl } from './movies';
import { getMovieById as getMovieById_impl } from './movies';
import { getMovieSongs as getMovieSongs_impl } from './movies';
import { createMovie as createMovie_impl } from './movies';
import { updateMovie as updateMovie_impl } from './movies';
import { deleteMovie as deleteMovie_impl } from './movies';
import { deleteMovieSong as deleteMovieSong_impl } from './movies';
import { updateMovieSong as updateMovieSong_impl } from './movies';
import { createMovieSong as createMovieSong_impl } from './movies';
import { updateMovieSongForm as updateMovieSongForm_impl } from './movies';
import { getNotificationById as getNotificationById_impl } from './notifications';
import { createNotification as createNotification_impl } from './notifications';
import { updateNotification as updateNotification_impl } from './notifications';
import { deleteNotification as deleteNotification_impl } from './notifications';
import { getNotificationStats as getNotificationStats_impl } from './notifications';
import { getUserSegments as getUserSegments_impl } from './notifications';
import { getPlaylists as getPlaylists_impl } from './playlists';
import { getPlaylistById as getPlaylistById_impl } from './playlists';
import { getPlaylistBySlug as getPlaylistBySlug_impl } from './playlists';
import { createPlaylist as createPlaylist_impl } from './playlists';
import { deletePlaylist as deletePlaylist_impl } from './playlists';
import { togglePlaylistFeatured as togglePlaylistFeatured_impl } from './playlists';
import { duplicatePlaylist as duplicatePlaylist_impl } from './playlists';
import { reorderPlaylistItems as reorderPlaylistItems_impl } from './playlists';
import { softDeletePlaylist as softDeletePlaylist_impl } from './playlists';
import { getAdminPlaylistSongs as getAdminPlaylistSongs_impl } from './playlists';
import { addSongToAdminPlaylist as addSongToAdminPlaylist_impl } from './playlists';
import { removeSongFromAdminPlaylist as removeSongFromAdminPlaylist_impl } from './playlists';
import { reorderAdminPlaylistSongs as reorderAdminPlaylistSongs_impl } from './playlists';
import { togglePlaylistPublished as togglePlaylistPublished_impl } from './playlists';
import { togglePlaylistActive as togglePlaylistActive_impl } from './playlists';
import { restorePlaylist as restorePlaylist_impl } from './playlists';
import { bulkFeaturePlaylists as bulkFeaturePlaylists_impl } from './playlists';
import { bulkTrendingPlaylists as bulkTrendingPlaylists_impl } from './playlists';
import { bulkRecommendedPlaylists as bulkRecommendedPlaylists_impl } from './playlists';
import { setPlaylistVisibility as setPlaylistVisibility_impl } from './playlists';
import { setPlaylistDisplayOrder as setPlaylistDisplayOrder_impl } from './playlists';
import { searchAvailableSongs as searchAvailableSongs_impl } from './playlists';
import { isSongInPlaylist as isSongInPlaylist_impl } from './playlists';
import { getReportById as getReportById_impl } from './reports';
import { updateReportStatus as updateReportStatus_impl } from './reports';
import { deleteReport as deleteReport_impl } from './reports';
import { bulkUpdateReportStatus as bulkUpdateReportStatus_impl } from './reports';
import { getReportStats as getReportStats_impl } from './reports';
import { getReportedItem as getReportedItem_impl } from './reports';
import { getBlockedIPs as getBlockedIPs_impl } from './security';
import { blockIP as blockIP_impl } from './security';
import { unblockIP as unblockIP_impl } from './security';
import { getSecretAttempts as getSecretAttempts_impl } from './security';
import { getUserSessions as getUserSessions_impl } from './security';
import { terminateSession as terminateSession_impl } from './security';
import { terminateAllUserSessions as terminateAllUserSessions_impl } from './security';
import { getSecurityStats as getSecurityStats_impl } from './security';
import { clearFailedLogins as clearFailedLogins_impl } from './security';
import { clearSecretAttempts as clearSecretAttempts_impl } from './security';
import { getSongs as getSongs_impl } from './songs';
import { getSongById as getSongById_impl } from './songs';
import { createSong as createSong_impl } from './songs';
import { createSongWithFormData as createSongWithFormData_impl } from './songs';
import { resolveManualArtists } from '@/lib/songs/repository';
import { deleteSong as deleteSong_impl } from './songs';
import { softDeleteSong as softDeleteSong_impl } from './songs';
import { restoreSong as restoreSong_impl } from './songs';
import { bulkDeleteSongs as bulkDeleteSongs_impl } from './songs';
import { bulkUpdateSongStatus as bulkUpdateSongStatus_impl } from './songs';
import { bulkFeatureSongs as bulkFeatureSongs_impl } from './songs';
import { bulkTrendingSongs as bulkTrendingSongs_impl } from './songs';
import { bulkRecommendedSongs as bulkRecommendedSongs_impl } from './songs';
import { bulkPublishSongs as bulkPublishSongs_impl } from './songs';
import { archiveSong as archiveSong_impl } from './songs';
import { publishSong as publishSong_impl } from './songs';
import { schedulePublish as schedulePublish_impl } from './songs';
import { setSongVisibility as setSongVisibility_impl } from './songs';
import { setSongDisplayOrder as setSongDisplayOrder_impl } from './songs';
import { getLanguages as getLanguages_impl } from './songs';
import { getMoods as getMoods_impl } from './songs';
import { incrementSongPlays as incrementSongPlays_impl } from './songs';
import { getStorageFiles as getStorageFiles_impl } from './storage';
import { deleteStorageFile as deleteStorageFile_impl } from './storage';
import { deleteUnusedFiles as deleteUnusedFiles_impl } from './storage';
import { deleteBrokenFiles as deleteBrokenFiles_impl } from './storage';
import { cleanupOrphanFiles as cleanupOrphanFiles_impl } from './storage';
import { getUsers as getUsers_impl } from './users';
import { getUserById as getUserById_impl } from './users';
import { banUser as banUser_impl } from './users';
import { suspendUser as suspendUser_impl } from './users';
import { unbanUser as unbanUser_impl } from './users';
import { unsuspendUser as unsuspendUser_impl } from './users';
import { deleteUser as deleteUser_impl } from './users';
import { getUserHistory as getUserHistory_impl } from './users';
import { getUserLikes as getUserLikes_impl } from './users';
import { getUserPlaylists as getUserPlaylists_impl } from './users';
import { getUserStats as getUserStats_impl } from './users';
import { getVideos as getVideos_impl } from './videos';
import { getVideoById as getVideoById_impl } from './videos';
import { createVideo as createVideo_impl } from './videos';
import { updateVideo as updateVideo_impl } from './videos';
import { deleteVideo as deleteVideo_impl } from './videos';
import { softDeleteVideo as softDeleteVideo_impl } from './videos';
import { restoreVideo as restoreVideo_impl } from './videos';
import { bulkFeatureVideos as bulkFeatureVideos_impl } from './videos';
import { bulkTrendingVideos as bulkTrendingVideos_impl } from './videos';
import { bulkRecommendedVideos as bulkRecommendedVideos_impl } from './videos';
import { bulkPublishVideos as bulkPublishVideos_impl } from './videos';
import { setVideoVisibility as setVideoVisibility_impl } from './videos';
import { setVideoDisplayOrder as setVideoDisplayOrder_impl } from './videos';
import { getVideoGenres as getVideoGenres_impl } from './videos';
import { incrementVideoPlays as incrementVideoPlays_impl } from './videos';
import type { Song } from './songs';
import type { VideoSong } from './videos';
export type { Song, CreateSongJsonPayload } from './songs';
export type { VideoSong } from './videos';

export async function getActivityLogs(...args: Parameters<typeof getActivityLogs_impl>) {
  return getActivityLogs_impl(...args);
}

export async function getReports(...args: Parameters<typeof getReports_impl>) {
  return getReports_impl(...args);
}

export async function getModerationQueue(...args: Parameters<typeof getModerationQueue_impl>) {
  return getModerationQueue_impl(...args);
}

export async function approveReport(...args: Parameters<typeof approveReport_impl>) {
  return approveReport_impl(...args);
}

export async function rejectReport(...args: Parameters<typeof rejectReport_impl>) {
  return rejectReport_impl(...args);
}

export async function approveModerationItem(...args: Parameters<typeof approveModerationItem_impl>) {
  return approveModerationItem_impl(...args);
}

export async function rejectModerationItem(...args: Parameters<typeof rejectModerationItem_impl>) {
  return rejectModerationItem_impl(...args);
}

export async function getEmailTemplates(...args: Parameters<typeof getEmailTemplates_impl>) {
  return getEmailTemplates_impl(...args);
}

export async function getEmailHistory(...args: Parameters<typeof getEmailHistory_impl>) {
  return getEmailHistory_impl(...args);
}

export async function sendEmail(...args: Parameters<typeof sendEmail_impl>) {
  return sendEmail_impl(...args);
}

export async function getNotifications(...args: Parameters<typeof getNotifications_impl>) {
  return getNotifications_impl(...args);
}

export async function sendNotification(...args: Parameters<typeof sendNotification_impl>) {
  return sendNotification_impl(...args);
}

export async function getStorageStats(...args: Parameters<typeof getStorageStats_impl>) {
  return getStorageStats_impl(...args);
}

export async function cleanupStorage(...args: Parameters<typeof cleanupStorage_impl>) {
  return cleanupStorage_impl(...args);
}

export async function getLoginHistory(...args: Parameters<typeof getLoginHistory_impl>) {
  return getLoginHistory_impl(...args);
}

export async function getFailedLogins(...args: Parameters<typeof getFailedLogins_impl>) {
  return getFailedLogins_impl(...args);
}

export async function getSecretCodes(...args: Parameters<typeof getSecretCodes_impl>) {
  return getSecretCodes_impl(...args);
}

export async function getRolePermissions(...args: Parameters<typeof getRolePermissions_impl>) {
  return getRolePermissions_impl(...args);
}

export async function getApiKeys(...args: Parameters<typeof getApiKeys_impl>) {
  return getApiKeys_impl(...args);
}

export async function createApiKey(...args: Parameters<typeof createApiKey_impl>) {
  return createApiKey_impl(...args);
}

export async function revokeApiKey(...args: Parameters<typeof revokeApiKey_impl>) {
  return revokeApiKey_impl(...args);
}

export async function backupDatabase(...args: Parameters<typeof backupDatabase_impl>) {
  return backupDatabase_impl(...args);
}

export async function approveAdminWithSecretCode(...args: Parameters<typeof approveAdminWithSecretCode_impl>) {
  return approveAdminWithSecretCode_impl(...args);
}

export async function rejectAdminWithEmail(...args: Parameters<typeof rejectAdminWithEmail_impl>) {
  return rejectAdminWithEmail_impl(...args);
}

export async function regenerateSecretCode(...args: Parameters<typeof regenerateSecretCode_impl>) {
  return regenerateSecretCode_impl(...args);
}

export async function getAdminActivity(...args: Parameters<typeof getAdminActivity_impl>) {
  return getAdminActivity_impl(...args);
}

export async function updateSong(...args: Parameters<typeof updateSong_impl>) {
  return updateSong_impl(...args);
}

export async function getSongStats(...args: Parameters<typeof getSongStats_impl>) {
  return getSongStats_impl(...args);
}

export async function verifyArtist(...args: Parameters<typeof verifyArtist_impl>) {
  return verifyArtist_impl(...args);
}

export async function getArtistAnalytics(...args: Parameters<typeof getArtistAnalytics_impl>) {
  return getArtistAnalytics_impl(...args);
}

export async function updateArtist(...args: Parameters<typeof updateArtist_impl>) {
  return updateArtist_impl(...args);
}

export async function addSongToAlbum(...args: Parameters<typeof addSongToAlbum_impl>) {
  return addSongToAlbum_impl(...args);
}

export async function removeSongFromAlbum(...args: Parameters<typeof removeSongFromAlbum_impl>) {
  return removeSongFromAlbum_impl(...args);
}

export async function updateAlbum(...args: Parameters<typeof updateAlbum_impl>) {
  return updateAlbum_impl(...args);
}

export async function getAlbumSongs(...args: Parameters<typeof getAlbumSongs_impl>) {
  return getAlbumSongs_impl(...args);
}

export async function createOfficialPlaylist(...args: Parameters<typeof createOfficialPlaylist_impl>) {
  return createOfficialPlaylist_impl(...args);
}

export async function updatePlaylist(...args: Parameters<typeof updatePlaylist_impl>) {
  return updatePlaylist_impl(...args);
}

export async function addSongToPlaylist(...args: Parameters<typeof addSongToPlaylist_impl>) {
  return addSongToPlaylist_impl(...args);
}

export async function removeSongFromPlaylist(...args: Parameters<typeof removeSongFromPlaylist_impl>) {
  return removeSongFromPlaylist_impl(...args);
}

export async function deletePlaylistById(...args: Parameters<typeof deletePlaylistById_impl>) {
  return deletePlaylistById_impl(...args);
}

export async function getPlaylistSongs(...args: Parameters<typeof getPlaylistSongs_impl>) {
  return getPlaylistSongs_impl(...args);
}

export async function getAlbums(...args: Parameters<typeof getAlbums_impl>) {
  return getAlbums_impl(...args);
}

export async function getAlbumById(...args: Parameters<typeof getAlbumById_impl>) {
  return getAlbumById_impl(...args);
}

export async function createAlbum(formData: FormData) {
  try {
    const name = formData.get("name") as string;
    const artistId = formData.get("artistId") as string;
    const artistName = formData.get("artistName") as string;
    const releaseDate = formData.get("releaseDate") as string;
    const description = formData.get("description") as string;
    const coverFile = formData.get("coverFile") as File | null;

    if (!name) {
      return { success: false, error: "Album name is required" };
    }

    let coverUrl = "";
    let coverPublicId: string | null = null;

    if (coverFile) {
      try {
        const result = await uploadToCloudinary({
          file: coverFile,
          folder: "tunex/albums",
          publicId: `tunex/albums/${crypto.randomUUID()}`,
          resourceType: "image",
        });
        coverUrl = result.url;
        coverPublicId = result.publicId;
      } catch (error) {
        console.error("[albums] upload error:", error);
        return { success: false, error: "Failed to upload album cover" };
      }
    }

    const result = await createAlbum_impl({
      name,
      artist_id: artistId,
      artist_name: artistName,
      release_date: releaseDate,
      description,
      cover_url: coverUrl || undefined,
      cover_public_id: coverPublicId || undefined,
    });

    return { success: true, data: result };
  } catch (error) {
    console.error("Failed to create album:", error);
    return { success: false, error: "Failed to create album" };
  }
}

export async function deleteAlbum(id: string) {
  try {
    await deleteAlbum_impl(id);
    return { success: true };
  } catch (error) {
    console.error("Failed to delete album:", error);
    return { success: false, error: "Failed to delete album" };
  }
}

export async function softDeleteAlbum(...args: Parameters<typeof softDeleteAlbum_impl>) {
  return softDeleteAlbum_impl(...args);
}

export async function restoreAlbum(...args: Parameters<typeof restoreAlbum_impl>) {
  return restoreAlbum_impl(...args);
}

export async function bulkFeatureAlbums(...args: Parameters<typeof bulkFeatureAlbums_impl>) {
  return bulkFeatureAlbums_impl(...args);
}

export async function bulkTrendingAlbums(...args: Parameters<typeof bulkTrendingAlbums_impl>) {
  return bulkTrendingAlbums_impl(...args);
}

export async function bulkRecommendedAlbums(...args: Parameters<typeof bulkRecommendedAlbums_impl>) {
  return bulkRecommendedAlbums_impl(...args);
}

export async function bulkPublishAlbums(...args: Parameters<typeof bulkPublishAlbums_impl>) {
  return bulkPublishAlbums_impl(...args);
}

export async function setAlbumVisibility(...args: Parameters<typeof setAlbumVisibility_impl>) {
  return setAlbumVisibility_impl(...args);
}

export async function setAlbumDisplayOrder(...args: Parameters<typeof setAlbumDisplayOrder_impl>) {
  return setAlbumDisplayOrder_impl(...args);
}

export async function getAlbumArtists(...args: Parameters<typeof getAlbumArtists_impl>) {
  return getAlbumArtists_impl(...args);
}

export async function getAnalyticsStreams(...args: Parameters<typeof getAnalyticsStreams_impl>) {
  return getAnalyticsStreams_impl(...args);
}

export async function getAnalyticsTopSongs(...args: Parameters<typeof getAnalyticsTopSongs_impl>) {
  return getAnalyticsTopSongs_impl(...args);
}

export async function getAnalyticsTopArtists(...args: Parameters<typeof getAnalyticsTopArtists_impl>) {
  return getAnalyticsTopArtists_impl(...args);
}

export async function getAnalyticsDeviceStats(...args: Parameters<typeof getAnalyticsDeviceStats_impl>) {
  return getAnalyticsDeviceStats_impl(...args);
}

export async function getAnalyticsCountries(...args: Parameters<typeof getAnalyticsCountries_impl>) {
  return getAnalyticsCountries_impl(...args);
}

export async function getAnalyticsActiveUsers(...args: Parameters<typeof getAnalyticsActiveUsers_impl>) {
  return getAnalyticsActiveUsers_impl(...args);
}

export async function getAnnouncements(...args: Parameters<typeof getAnnouncements_impl>) {
  return getAnnouncements_impl(...args);
}

export async function getAnnouncementById(...args: Parameters<typeof getAnnouncementById_impl>) {
  return getAnnouncementById_impl(...args);
}

export async function createAnnouncement(...args: Parameters<typeof createAnnouncement_impl>) {
  return createAnnouncement_impl(...args);
}

export async function updateAnnouncement(...args: Parameters<typeof updateAnnouncement_impl>) {
  return updateAnnouncement_impl(...args);
}

export async function deleteAnnouncement(...args: Parameters<typeof deleteAnnouncement_impl>) {
  return deleteAnnouncement_impl(...args);
}

export async function toggleAnnouncementStatus(...args: Parameters<typeof toggleAnnouncementStatus_impl>) {
  return toggleAnnouncementStatus_impl(...args);
}

export async function incrementAnnouncementViews(...args: Parameters<typeof incrementAnnouncementViews_impl>) {
  return incrementAnnouncementViews_impl(...args);
}

export async function incrementAnnouncementClicks(...args: Parameters<typeof incrementAnnouncementClicks_impl>) {
  return incrementAnnouncementClicks_impl(...args);
}

export async function updateScheduledAnnouncements(...args: Parameters<typeof updateScheduledAnnouncements_impl>) {
  return updateScheduledAnnouncements_impl(...args);
}

export async function getActiveAnnouncements(...args: Parameters<typeof getActiveAnnouncements_impl>) {
  return getActiveAnnouncements_impl(...args);
}

export async function getAnnouncementStats(...args: Parameters<typeof getAnnouncementStats_impl>) {
  return getAnnouncementStats_impl(...args);
}

export async function getArtists(...args: Parameters<typeof getArtists_impl>) {
  return getArtists_impl(...args);
}

export async function getArtistById(...args: Parameters<typeof getArtistById_impl>) {
  return getArtistById_impl(...args);
}

export async function createArtist(...args: Parameters<typeof createArtist_impl>) {
  return createArtist_impl(...args);
}

export async function deleteArtist(...args: Parameters<typeof deleteArtist_impl>) {
  return deleteArtist_impl(...args);
}

export async function softDeleteArtist(...args: Parameters<typeof softDeleteArtist_impl>) {
  return softDeleteArtist_impl(...args);
}

export async function restoreArtist(...args: Parameters<typeof restoreArtist_impl>) {
  return restoreArtist_impl(...args);
}

export async function bulkFeatureArtists(...args: Parameters<typeof bulkFeatureArtists_impl>) {
  return bulkFeatureArtists_impl(...args);
}

export async function bulkTrendingArtists(...args: Parameters<typeof bulkTrendingArtists_impl>) {
  return bulkTrendingArtists_impl(...args);
}

export async function bulkRecommendedArtists(...args: Parameters<typeof bulkRecommendedArtists_impl>) {
  return bulkRecommendedArtists_impl(...args);
}

export async function bulkPublishArtists(...args: Parameters<typeof bulkPublishArtists_impl>) {
  return bulkPublishArtists_impl(...args);
}

export async function setArtistVisibility(...args: Parameters<typeof setArtistVisibility_impl>) {
  return setArtistVisibility_impl(...args);
}

export async function setArtistDisplayOrder(...args: Parameters<typeof setArtistDisplayOrder_impl>) {
  return setArtistDisplayOrder_impl(...args);
}

export async function rejectArtist(...args: Parameters<typeof rejectArtist_impl>) {
  return rejectArtist_impl(...args);
}

export async function requestVerification(...args: Parameters<typeof requestVerification_impl>) {
  return requestVerification_impl(...args);
}

export async function bulkVerifyArtists(...args: Parameters<typeof bulkVerifyArtists_impl>) {
  return bulkVerifyArtists_impl(...args);
}

export async function bulkRejectArtists(...args: Parameters<typeof bulkRejectArtists_impl>) {
  return bulkRejectArtists_impl(...args);
}

export async function getArtistStats(...args: Parameters<typeof getArtistStats_impl>) {
  return getArtistStats_impl(...args);
}

export async function getArtistGenres(...args: Parameters<typeof getArtistGenres_impl>) {
  return getArtistGenres_impl(...args);
}

export async function getArtistCountries(...args: Parameters<typeof getArtistCountries_impl>) {
  return getArtistCountries_impl(...args);
}

export async function getAuditLogs(...args: Parameters<typeof getAuditLogs_impl>) {
  return getAuditLogs_impl(...args);
}

export async function getAuditLogById(...args: Parameters<typeof getAuditLogById_impl>) {
  return getAuditLogById_impl(...args);
}

export async function getAuditLogStats(...args: Parameters<typeof getAuditLogStats_impl>) {
  return getAuditLogStats_impl(...args);
}

export async function getAdmins(...args: Parameters<typeof getAdmins_impl>) {
  return getAdmins_impl(...args);
}

export async function getActions(...args: Parameters<typeof getActions_impl>) {
  return getActions_impl(...args);
}

export async function getTables(...args: Parameters<typeof getTables_impl>) {
  return getTables_impl(...args);
}

export async function exportAuditLogs(...args: Parameters<typeof exportAuditLogs_impl>) {
  return exportAuditLogs_impl(...args);
}

export async function deleteAuditLogsBeforeDate(...args: Parameters<typeof deleteAuditLogsBeforeDate_impl>) {
  return deleteAuditLogsBeforeDate_impl(...args);
}

export async function getBanners(...args: Parameters<typeof getBanners_impl>) {
  return getBanners_impl(...args);
}

export async function getBannerById(...args: Parameters<typeof getBannerById_impl>) {
  return getBannerById_impl(...args);
}

export async function createBanner(...args: Parameters<typeof createBanner_impl>) {
  return createBanner_impl(...args);
}

export async function updateBanner(...args: Parameters<typeof updateBanner_impl>) {
  return updateBanner_impl(...args);
}

export async function deleteBanner(...args: Parameters<typeof deleteBanner_impl>) {
  return deleteBanner_impl(...args);
}

export async function toggleBannerStatus(...args: Parameters<typeof toggleBannerStatus_impl>) {
  return toggleBannerStatus_impl(...args);
}

export async function incrementBannerClicks(...args: Parameters<typeof incrementBannerClicks_impl>) {
  return incrementBannerClicks_impl(...args);
}

export async function incrementBannerImpressions(...args: Parameters<typeof incrementBannerImpressions_impl>) {
  return incrementBannerImpressions_impl(...args);
}

export async function updateScheduledBanners(...args: Parameters<typeof updateScheduledBanners_impl>) {
  return updateScheduledBanners_impl(...args);
}

export async function getActiveBanners(...args: Parameters<typeof getActiveBanners_impl>) {
  return getActiveBanners_impl(...args);
}

export async function getBannerStats(...args: Parameters<typeof getBannerStats_impl>) {
  return getBannerStats_impl(...args);
}

export async function getCategories(...args: Parameters<typeof getCategories_impl>) {
  return getCategories_impl(...args);
}

export async function getCategoryById(...args: Parameters<typeof getCategoryById_impl>) {
  return getCategoryById_impl(...args);
}

export async function getCategoryBySlug(...args: Parameters<typeof getCategoryBySlug_impl>) {
  return getCategoryBySlug_impl(...args);
}

export async function createCategory(...args: Parameters<typeof createCategory_impl>) {
  return createCategory_impl(...args);
}

export async function updateCategory(...args: Parameters<typeof updateCategory_impl>) {
  return updateCategory_impl(...args);
}

export async function deleteCategory(...args: Parameters<typeof deleteCategory_impl>) {
  return deleteCategory_impl(...args);
}

export async function bulkFeatureCategories(...args: Parameters<typeof bulkFeatureCategories_impl>) {
  return bulkFeatureCategories_impl(...args);
}

export async function bulkUpdateCategoryStatus(...args: Parameters<typeof bulkUpdateCategoryStatus_impl>) {
  return bulkUpdateCategoryStatus_impl(...args);
}

export async function setCategoryPriority(...args: Parameters<typeof setCategoryPriority_impl>) {
  return setCategoryPriority_impl(...args);
}

export async function getSubCategories(...args: Parameters<typeof getSubCategories_impl>) {
  return getSubCategories_impl(...args);
}

export async function getTopLevelCategories(...args: Parameters<typeof getTopLevelCategories_impl>) {
  return getTopLevelCategories_impl(...args);
}

export async function incrementCategoryItemCount(...args: Parameters<typeof incrementCategoryItemCount_impl>) {
  return incrementCategoryItemCount_impl(...args);
}

export async function decrementCategoryItemCount(...args: Parameters<typeof decrementCategoryItemCount_impl>) {
  return decrementCategoryItemCount_impl(...args);
}

export async function getDashboardCounts(...args: Parameters<typeof getDashboardCounts_impl>) {
  return getDashboardCounts_impl(...args);
}

export async function getDashboardCharts(...args: Parameters<typeof getDashboardCharts_impl>) {
  return getDashboardCharts_impl(...args);
}

export async function getRecentActivity(...args: Parameters<typeof getRecentActivity_impl>) {
  return getRecentActivity_impl(...args);
}

export async function getRecentUsers(...args: Parameters<typeof getRecentUsers_impl>) {
  return getRecentUsers_impl(...args);
}

export async function getSystemHealth(...args: Parameters<typeof getSystemHealth_impl>) {
  return getSystemHealth_impl(...args);
}

export async function getAllDownloads(...args: Parameters<typeof getAllDownloads_impl>) {
  return getAllDownloads_impl(...args);
}

export async function getAdminDownloadStats(...args: Parameters<typeof getAdminDownloadStats_impl>) {
  return getAdminDownloadStats_impl(...args);
}

export async function getDownloadActivityForAdmin(...args: Parameters<typeof getDownloadActivityForAdmin_impl>) {
  return getDownloadActivityForAdmin_impl(...args);
}

export async function getExploreSections(...args: Parameters<typeof getExploreSections_impl>) {
  return getExploreSections_impl(...args);
}

export async function getExploreSectionById(...args: Parameters<typeof getExploreSectionById_impl>) {
  return getExploreSectionById_impl(...args);
}

export async function createExploreSection(...args: Parameters<typeof createExploreSection_impl>) {
  return createExploreSection_impl(...args);
}

export async function updateExploreSection(...args: Parameters<typeof updateExploreSection_impl>) {
  return updateExploreSection_impl(...args);
}

export async function deleteExploreSection(...args: Parameters<typeof deleteExploreSection_impl>) {
  return deleteExploreSection_impl(...args);
}

export async function reorderExploreSections(...args: Parameters<typeof reorderExploreSections_impl>) {
  return reorderExploreSections_impl(...args);
}

export async function toggleExploreSectionStatus(...args: Parameters<typeof toggleExploreSectionStatus_impl>) {
  return toggleExploreSectionStatus_impl(...args);
}

export async function getActiveExploreSections(...args: Parameters<typeof getActiveExploreSections_impl>) {
  return getActiveExploreSections_impl(...args);
}

export async function addSongToExploreSection(...args: Parameters<typeof addSongToExploreSection_impl>) {
  return addSongToExploreSection_impl(...args);
}

export async function removeSongFromExploreSection(...args: Parameters<typeof removeSongFromExploreSection_impl>) {
  return removeSongFromExploreSection_impl(...args);
}

export async function getExploreSectionSongs(...args: Parameters<typeof getExploreSectionSongs_impl>) {
  return getExploreSectionSongs_impl(...args);
}

export async function addVideoToExploreSection(...args: Parameters<typeof addVideoToExploreSection_impl>) {
  return addVideoToExploreSection_impl(...args);
}

export async function reorderExploreSectionSongs(...args: Parameters<typeof reorderExploreSectionSongs_impl>) {
  return reorderExploreSectionSongs_impl(...args);
}



export async function getFeaturedItems(...args: Parameters<typeof getFeaturedItems_impl>) {
  return getFeaturedItems_impl(...args);
}

export async function getFeaturedItemById(...args: Parameters<typeof getFeaturedItemById_impl>) {
  return getFeaturedItemById_impl(...args);
}

export async function createFeaturedItem(...args: Parameters<typeof createFeaturedItem_impl>) {
  return createFeaturedItem_impl(...args);
}

export async function updateFeaturedItem(...args: Parameters<typeof updateFeaturedItem_impl>) {
  return updateFeaturedItem_impl(...args);
}

export async function deleteFeaturedItem(...args: Parameters<typeof deleteFeaturedItem_impl>) {
  return deleteFeaturedItem_impl(...args);
}

export async function updateExpiredFeaturedItems(...args: Parameters<typeof updateExpiredFeaturedItems_impl>) {
  return updateExpiredFeaturedItems_impl(...args);
}

export async function getActiveFeaturedItems(...args: Parameters<typeof getActiveFeaturedItems_impl>) {
  return getActiveFeaturedItems_impl(...args);
}

export async function getTrendingItems(...args: Parameters<typeof getTrendingItems_impl>) {
  return getTrendingItems_impl(...args);
}

export async function getTrendingItemById(...args: Parameters<typeof getTrendingItemById_impl>) {
  return getTrendingItemById_impl(...args);
}

export async function createTrendingItem(...args: Parameters<typeof createTrendingItem_impl>) {
  return createTrendingItem_impl(...args);
}

export async function updateTrendingItem(...args: Parameters<typeof updateTrendingItem_impl>) {
  return updateTrendingItem_impl(...args);
}

export async function deleteTrendingItem(...args: Parameters<typeof deleteTrendingItem_impl>) {
  return deleteTrendingItem_impl(...args);
}

export async function getActiveTrendingItems(...args: Parameters<typeof getActiveTrendingItems_impl>) {
  return getActiveTrendingItems_impl(...args);
}

export async function recalculateTrendingScores(...args: Parameters<typeof recalculateTrendingScores_impl>) {
  return recalculateTrendingScores_impl(...args);
}

export async function bulkUpdateFeaturedStatus(...args: Parameters<typeof bulkUpdateFeaturedStatus_impl>) {
  return bulkUpdateFeaturedStatus_impl(...args);
}

export async function bulkUpdateTrendingStatus(...args: Parameters<typeof bulkUpdateTrendingStatus_impl>) {
  return bulkUpdateTrendingStatus_impl(...args);
}

export async function getGenres(...args: Parameters<typeof getGenres_impl>) {
  return getGenres_impl(...args);
}

export async function getGenreById(...args: Parameters<typeof getGenreById_impl>) {
  return getGenreById_impl(...args);
}

export async function getGenreBySlug(...args: Parameters<typeof getGenreBySlug_impl>) {
  return getGenreBySlug_impl(...args);
}

export async function createGenre(formData: FormData) {
  try {
    const name = formData.get("name") as string;
    if (!name) {
      return { success: false, error: "Genre name is required" };
    }
    const result = await createGenre_impl({ name });
    return { success: true, data: result };
  } catch (error) {
    console.error("Failed to create genre:", error);
    return { success: false, error: "Failed to create genre" };
  }
}

export async function updateGenre(...args: Parameters<typeof updateGenre_impl>) {
  return updateGenre_impl(...args);
}

export async function deleteGenre(id: string) {
  try {
    await deleteGenre_impl(id);
    return { success: true };
  } catch (error) {
    console.error("Failed to delete genre:", error);
    return { success: false, error: "Failed to delete genre" };
  }
}

export async function bulkFeatureGenres(...args: Parameters<typeof bulkFeatureGenres_impl>) {
  return bulkFeatureGenres_impl(...args);
}

export async function bulkUpdateGenreStatus(...args: Parameters<typeof bulkUpdateGenreStatus_impl>) {
  return bulkUpdateGenreStatus_impl(...args);
}

export async function setGenrePriority(...args: Parameters<typeof setGenrePriority_impl>) {
  return setGenrePriority_impl(...args);
}

export async function incrementGenreSongCount(...args: Parameters<typeof incrementGenreSongCount_impl>) {
  return incrementGenreSongCount_impl(...args);
}

export async function decrementGenreSongCount(...args: Parameters<typeof decrementGenreSongCount_impl>) {
  return decrementGenreSongCount_impl(...args);
}

export async function getHomepageSections(...args: Parameters<typeof getHomepageSections_impl>) {
  return getHomepageSections_impl(...args);
}

export async function getHomepageSectionById(...args: Parameters<typeof getHomepageSectionById_impl>) {
  return getHomepageSectionById_impl(...args);
}

export async function createHomepageSection(...args: Parameters<typeof createHomepageSection_impl>) {
  return createHomepageSection_impl(...args);
}

export async function updateHomepageSection(...args: Parameters<typeof updateHomepageSection_impl>) {
  return updateHomepageSection_impl(...args);
}

export async function deleteHomepageSection(...args: Parameters<typeof deleteHomepageSection_impl>) {
  return deleteHomepageSection_impl(...args);
}

export async function reorderHomepageSections(...args: Parameters<typeof reorderHomepageSections_impl>) {
  return reorderHomepageSections_impl(...args);
}

export async function toggleHomepageSectionStatus(...args: Parameters<typeof toggleHomepageSectionStatus_impl>) {
  return toggleHomepageSectionStatus_impl(...args);
}

export async function updateSectionContent(...args: Parameters<typeof updateSectionContent_impl>) {
  return updateSectionContent_impl(...args);
}

export async function getActiveHomepageSections(...args: Parameters<typeof getActiveHomepageSections_impl>) {
  return getActiveHomepageSections_impl(...args);
}

export async function getMovieBySlug(...args: Parameters<typeof getMovieBySlug_impl>) {
  return getMovieBySlug_impl(...args);
}

export async function getMovieById(...args: Parameters<typeof getMovieById_impl>) {
  return getMovieById_impl(...args);
}

export async function getMovieSongs(...args: Parameters<typeof getMovieSongs_impl>) {
  return getMovieSongs_impl(...args);
}

export async function createMovie(...args: Parameters<typeof createMovie_impl>) {
  return createMovie_impl(...args);
}

export async function updateMovie(...args: Parameters<typeof updateMovie_impl>) {
  return updateMovie_impl(...args);
}

export async function deleteMovie(...args: Parameters<typeof deleteMovie_impl>) {
  return deleteMovie_impl(...args);
}

export async function deleteMovieSong(...args: Parameters<typeof deleteMovieSong_impl>) {
  return deleteMovieSong_impl(...args);
}

export async function updateMovieSong(...args: Parameters<typeof updateMovieSong_impl>) {
  return updateMovieSong_impl(...args);
}

export async function createMovieSong(...args: Parameters<typeof createMovieSong_impl>) {
  return createMovieSong_impl(...args);
}

export async function updateMovieSongForm(...args: Parameters<typeof updateMovieSongForm_impl>) {
  return updateMovieSongForm_impl(...args);
}

export async function getNotificationById(...args: Parameters<typeof getNotificationById_impl>) {
  return getNotificationById_impl(...args);
}

export async function createNotification(...args: Parameters<typeof createNotification_impl>) {
  return createNotification_impl(...args);
}

export async function updateNotification(...args: Parameters<typeof updateNotification_impl>) {
  return updateNotification_impl(...args);
}

export async function deleteNotification(...args: Parameters<typeof deleteNotification_impl>) {
  return deleteNotification_impl(...args);
}

export async function getNotificationStats(...args: Parameters<typeof getNotificationStats_impl>) {
  return getNotificationStats_impl(...args);
}

export async function getUserSegments(...args: Parameters<typeof getUserSegments_impl>) {
  return getUserSegments_impl(...args);
}

export async function getPlaylists(...args: Parameters<typeof getPlaylists_impl>) {
  return getPlaylists_impl(...args);
}

export async function getPlaylistById(...args: Parameters<typeof getPlaylistById_impl>) {
  return getPlaylistById_impl(...args);
}

export async function getPlaylistBySlug(...args: Parameters<typeof getPlaylistBySlug_impl>) {
  return getPlaylistBySlug_impl(...args);
}

export async function createPlaylist(...args: Parameters<typeof createPlaylist_impl>) {
  return createPlaylist_impl(...args);
}

export async function deletePlaylist(...args: Parameters<typeof deletePlaylist_impl>) {
  return deletePlaylist_impl(...args);
}

export async function togglePlaylistFeatured(...args: Parameters<typeof togglePlaylistFeatured_impl>) {
  return togglePlaylistFeatured_impl(...args);
}

export async function duplicatePlaylist(...args: Parameters<typeof duplicatePlaylist_impl>) {
  return duplicatePlaylist_impl(...args);
}

export async function reorderPlaylistItems(...args: Parameters<typeof reorderPlaylistItems_impl>) {
  return reorderPlaylistItems_impl(...args);
}

export async function softDeletePlaylist(...args: Parameters<typeof softDeletePlaylist_impl>) {
  return softDeletePlaylist_impl(...args);
}

export async function getAdminPlaylistSongs(...args: Parameters<typeof getAdminPlaylistSongs_impl>) {
  return getAdminPlaylistSongs_impl(...args);
}

export async function addSongToAdminPlaylist(...args: Parameters<typeof addSongToAdminPlaylist_impl>) {
  return addSongToAdminPlaylist_impl(...args);
}

export async function removeSongFromAdminPlaylist(...args: Parameters<typeof removeSongFromAdminPlaylist_impl>) {
  return removeSongFromAdminPlaylist_impl(...args);
}

export async function reorderAdminPlaylistSongs(...args: Parameters<typeof reorderAdminPlaylistSongs_impl>) {
  return reorderAdminPlaylistSongs_impl(...args);
}

export async function togglePlaylistPublished(...args: Parameters<typeof togglePlaylistPublished_impl>) {
  return togglePlaylistPublished_impl(...args);
}

export async function togglePlaylistActive(...args: Parameters<typeof togglePlaylistActive_impl>) {
  return togglePlaylistActive_impl(...args);
}

export async function restorePlaylist(...args: Parameters<typeof restorePlaylist_impl>) {
  return restorePlaylist_impl(...args);
}

export async function bulkFeaturePlaylists(...args: Parameters<typeof bulkFeaturePlaylists_impl>) {
  return bulkFeaturePlaylists_impl(...args);
}

export async function bulkTrendingPlaylists(...args: Parameters<typeof bulkTrendingPlaylists_impl>) {
  return bulkTrendingPlaylists_impl(...args);
}

export async function bulkRecommendedPlaylists(...args: Parameters<typeof bulkRecommendedPlaylists_impl>) {
  return bulkRecommendedPlaylists_impl(...args);
}

export async function setPlaylistVisibility(...args: Parameters<typeof setPlaylistVisibility_impl>) {
  return setPlaylistVisibility_impl(...args);
}

export async function setPlaylistDisplayOrder(...args: Parameters<typeof setPlaylistDisplayOrder_impl>) {
  return setPlaylistDisplayOrder_impl(...args);
}

export async function searchAvailableSongs(...args: Parameters<typeof searchAvailableSongs_impl>) {
  return searchAvailableSongs_impl(...args);
}

export async function isSongInPlaylist(...args: Parameters<typeof isSongInPlaylist_impl>) {
  return isSongInPlaylist_impl(...args);
}

export async function getReportById(...args: Parameters<typeof getReportById_impl>) {
  return getReportById_impl(...args);
}

export async function updateReportStatus(...args: Parameters<typeof updateReportStatus_impl>) {
  return updateReportStatus_impl(...args);
}

export async function deleteReport(...args: Parameters<typeof deleteReport_impl>) {
  return deleteReport_impl(...args);
}

export async function bulkUpdateReportStatus(...args: Parameters<typeof bulkUpdateReportStatus_impl>) {
  return bulkUpdateReportStatus_impl(...args);
}

export async function getReportStats(...args: Parameters<typeof getReportStats_impl>) {
  return getReportStats_impl(...args);
}

export async function getReportedItem(...args: Parameters<typeof getReportedItem_impl>) {
  return getReportedItem_impl(...args);
}

export async function getBlockedIPs(...args: Parameters<typeof getBlockedIPs_impl>) {
  return getBlockedIPs_impl(...args);
}

export async function blockIP(...args: Parameters<typeof blockIP_impl>) {
  return blockIP_impl(...args);
}

export async function unblockIP(...args: Parameters<typeof unblockIP_impl>) {
  return unblockIP_impl(...args);
}

export async function getSecretAttempts(...args: Parameters<typeof getSecretAttempts_impl>) {
  return getSecretAttempts_impl(...args);
}

export async function getUserSessions(...args: Parameters<typeof getUserSessions_impl>) {
  return getUserSessions_impl(...args);
}

export async function terminateSession(...args: Parameters<typeof terminateSession_impl>) {
  return terminateSession_impl(...args);
}

export async function terminateAllUserSessions(...args: Parameters<typeof terminateAllUserSessions_impl>) {
  return terminateAllUserSessions_impl(...args);
}

export async function getSecurityStats(...args: Parameters<typeof getSecurityStats_impl>) {
  return getSecurityStats_impl(...args);
}

export async function clearFailedLogins(...args: Parameters<typeof clearFailedLogins_impl>) {
  return clearFailedLogins_impl(...args);
}

export async function clearSecretAttempts(...args: Parameters<typeof clearSecretAttempts_impl>) {
  return clearSecretAttempts_impl(...args);
}

export async function getSongs(...args: Parameters<typeof getSongs_impl>) {
  return getSongs_impl(...args);
}

export async function getSongById(...args: Parameters<typeof getSongById_impl>) {
  return getSongById_impl(...args);
}

export async function createSong(formData: FormData) {
  try {
    const title = formData.get("title") as string;
    const artist = formData.get("artist") as string;
    const artistId = formData.get("artist_id") as string;
    const artistIdsRaw = formData.get("artist_ids") as string | null;
    const manualArtistsRaw = formData.get("manual_artists") as string | null;
    const album = formData.get("album") as string;
    const genre = formData.get("genre") as string;
    const language = formData.get("language") as string;
    const duration = formData.get("duration") as string;
    const lyrics = formData.get("lyrics") as string;
    const releaseDate = formData.get("releaseDate") as string;
    const status = formData.get("status") as string;
    const audioFile = formData.get("audioFile") as File | null;
    const coverFile = formData.get("coverFile") as File | null;
    const videoFile = formData.get("videoFile") as File | null;

    if (!title) {
      return { success: false, error: "Song title is required" };
    }

    let artistIds: string[] = [];
    try {
      artistIds = artistIdsRaw ? JSON.parse(artistIdsRaw) : [];
    } catch {
      artistIds = [];
    }

    const manualNames = manualArtistsRaw
      ? JSON.parse(manualArtistsRaw)
      : [];

    const resolvedManualIds = await resolveManualArtists(
      Array.isArray(manualNames) ? manualNames : []
    );

    const combinedArtistIds = [
      ...new Set([
        ...(artistId ? [artistId] : []),
        ...artistIds,
        ...resolvedManualIds,
      ]),
    ];

    let audioUrl = "";
    let audioPublicId = "";
    let coverUrl = "";
    let coverPublicId = "";
    let videoUrl = "";
    let videoPublicId = "";

    if (audioFile) {
      const tempId = crypto.randomUUID();
      const uploadResult = await uploadAudioFile(audioFile, tempId);
      if (uploadResult.error) {
        return { success: false, error: uploadResult.error };
      }
      audioUrl = uploadResult.url || "";
      audioPublicId = uploadResult.publicId || "";
    }

    if (coverFile) {
      const tempId = crypto.randomUUID();
      const uploadResult = await uploadCoverFile(coverFile, tempId);
      if (uploadResult.error) {
        if (audioPublicId) await deleteFile("songs", audioPublicId).catch(() => {});
        return { success: false, error: uploadResult.error };
      }
      coverUrl = uploadResult.url || "";
      coverPublicId = uploadResult.publicId || "";
    }

    if (videoFile && videoFile.size > 0) {
      const validation = validateVideoFile(videoFile);
      if (validation) {
        if (audioPublicId) await deleteFile("songs", audioPublicId).catch(() => {});
        if (coverPublicId) await deleteFile("songs", coverPublicId).catch(() => {});
        return { success: false, error: validation };
      }
      const uploadResult = await uploadVideoFile(videoFile, crypto.randomUUID());
      if (uploadResult.error) {
        if (audioPublicId) await deleteFile("songs", audioPublicId).catch(() => {});
        if (coverPublicId) await deleteFile("songs", coverPublicId).catch(() => {});
        return { success: false, error: uploadResult.error };
      }
      videoUrl = uploadResult.url || "";
      videoPublicId = uploadResult.publicId || "";
    }

    const hasVideo = Boolean(videoUrl);

    const result = await createSong_impl({
      title,
      artist,
      artist_id: artistId,
      artist_ids: combinedArtistIds,
      album,
      genre,
      language,
      duration: duration ? parseInt(duration) : undefined,
      lyrics,
      release_date: releaseDate,
      status: status as Song["status"],
      audio_url: audioUrl || undefined,
      audio_public_id: audioPublicId || undefined,
      audio_storage_path: audioPublicId || undefined,
      thumbnail: coverUrl || undefined,
      thumbnail_storage_path: coverPublicId || undefined,
      cover_url: coverUrl || undefined,
      cover_public_id: coverPublicId || undefined,
      cover_storage_path: coverPublicId || undefined,
      video_url: videoUrl || undefined,
      video_public_id: videoPublicId || undefined,
      video_storage_path: videoPublicId || undefined,
      has_video: hasVideo,
    });

    if (result && result.id) {
      const videoQualitiesRaw = formData.get("videoQualities");
      if (videoQualitiesRaw && typeof videoQualitiesRaw === "string") {
        try {
          const videoQualities = JSON.parse(videoQualitiesRaw) as Array<{
            quality: string;
            video_url: string;
            cloudinary_public_id?: string | null;
            format?: string | null;
            width?: number | null;
            height?: number | null;
            bitrate?: number | null;
            is_default?: boolean;
          }>;

          for (const vq of videoQualities) {
            await createSongVideoSource_impl({
              song_id: result.id,
              quality: vq.quality,
              video_url: vq.video_url,
              cloudinary_public_id: vq.cloudinary_public_id || null,
              format: vq.format || null,
              width: vq.width || null,
              height: vq.height || null,
              bitrate: vq.bitrate || null,
              is_default: vq.is_default,
            });
          }
        } catch {
          console.error("Failed to parse video qualities");
        }
      }
    }

    return { success: true, data: result };
  } catch (error) {
    console.error("Failed to create song:", error);
    return { success: false, error: "Failed to create song" };
  }
}

export async function createSongWithFormData(...args: Parameters<typeof createSongWithFormData_impl>) {
  return createSongWithFormData_impl(...args);
}

export async function deleteSong(...args: Parameters<typeof deleteSong_impl>) {
  return softDeleteSong_impl(...args);
}

export async function restoreSong(...args: Parameters<typeof restoreSong_impl>) {
  return restoreSong_impl(...args);
}

export async function bulkDeleteSongs(...args: Parameters<typeof bulkDeleteSongs_impl>) {
  return bulkDeleteSongs_impl(...args);
}

export async function bulkUpdateSongStatus(...args: Parameters<typeof bulkUpdateSongStatus_impl>) {
  return bulkUpdateSongStatus_impl(...args);
}

export async function bulkFeatureSongs(...args: Parameters<typeof bulkFeatureSongs_impl>) {
  return bulkFeatureSongs_impl(...args);
}

export async function bulkTrendingSongs(...args: Parameters<typeof bulkTrendingSongs_impl>) {
  return bulkTrendingSongs_impl(...args);
}

export async function bulkRecommendedSongs(...args: Parameters<typeof bulkRecommendedSongs_impl>) {
  return bulkRecommendedSongs_impl(...args);
}

export async function bulkPublishSongs(...args: Parameters<typeof bulkPublishSongs_impl>) {
  return bulkPublishSongs_impl(...args);
}

export async function archiveSong(...args: Parameters<typeof archiveSong_impl>) {
  return archiveSong_impl(...args);
}

export async function publishSong(...args: Parameters<typeof publishSong_impl>) {
  return publishSong_impl(...args);
}

export async function schedulePublish(...args: Parameters<typeof schedulePublish_impl>) {
  return schedulePublish_impl(...args);
}

export async function setSongVisibility(...args: Parameters<typeof setSongVisibility_impl>) {
  return setSongVisibility_impl(...args);
}

export async function setSongDisplayOrder(...args: Parameters<typeof setSongDisplayOrder_impl>) {
  return setSongDisplayOrder_impl(...args);
}

export async function getLanguages(...args: Parameters<typeof getLanguages_impl>) {
  return getLanguages_impl(...args);
}

export async function getMoods(...args: Parameters<typeof getMoods_impl>) {
  return getMoods_impl(...args);
}

export async function incrementSongPlays(...args: Parameters<typeof incrementSongPlays_impl>) {
  return incrementSongPlays_impl(...args);
}

export async function getStorageFiles(...args: Parameters<typeof getStorageFiles_impl>) {
  return getStorageFiles_impl(...args);
}

export async function deleteStorageFile(...args: Parameters<typeof deleteStorageFile_impl>) {
  return deleteStorageFile_impl(...args);
}

export async function deleteUnusedFiles(...args: Parameters<typeof deleteUnusedFiles_impl>) {
  return deleteUnusedFiles_impl(...args);
}

export async function deleteBrokenFiles(...args: Parameters<typeof deleteBrokenFiles_impl>) {
  return deleteBrokenFiles_impl(...args);
}

export async function cleanupOrphanFiles(...args: Parameters<typeof cleanupOrphanFiles_impl>) {
  return cleanupOrphanFiles_impl(...args);
}

export async function getUsers(...args: Parameters<typeof getUsers_impl>) {
  return getUsers_impl(...args);
}

export async function getUserById(...args: Parameters<typeof getUserById_impl>) {
  return getUserById_impl(...args);
}

export async function banUser(...args: Parameters<typeof banUser_impl>) {
  return banUser_impl(...args);
}

export async function suspendUser(...args: Parameters<typeof suspendUser_impl>) {
  return suspendUser_impl(...args);
}

export async function unbanUser(...args: Parameters<typeof unbanUser_impl>) {
  return unbanUser_impl(...args);
}

export async function unsuspendUser(...args: Parameters<typeof unsuspendUser_impl>) {
  return unsuspendUser_impl(...args);
}

export async function deleteUser(...args: Parameters<typeof deleteUser_impl>) {
  return deleteUser_impl(...args);
}

export async function getUserHistory(...args: Parameters<typeof getUserHistory_impl>) {
  return getUserHistory_impl(...args);
}

export async function getUserLikes(...args: Parameters<typeof getUserLikes_impl>) {
  return getUserLikes_impl(...args);
}

export async function getUserPlaylists(...args: Parameters<typeof getUserPlaylists_impl>) {
  return getUserPlaylists_impl(...args);
}

export async function getUserStats(...args: Parameters<typeof getUserStats_impl>) {
  return getUserStats_impl(...args);
}

export async function getVideos(...args: Parameters<typeof getVideos_impl>) {
  return getVideos_impl(...args);
}

export async function getVideoById(...args: Parameters<typeof getVideoById_impl>) {
  return getVideoById_impl(...args);
}

export async function createVideo(...args: Parameters<typeof createVideo_impl>) {
  return createVideo_impl(...args);
}

export async function updateVideo(...args: Parameters<typeof updateVideo_impl>) {
  return updateVideo_impl(...args);
}

export async function deleteVideo(...args: Parameters<typeof deleteVideo_impl>) {
  return deleteVideo_impl(...args);
}

export async function softDeleteVideo(...args: Parameters<typeof softDeleteVideo_impl>) {
  return softDeleteVideo_impl(...args);
}

export async function restoreVideo(...args: Parameters<typeof restoreVideo_impl>) {
  return restoreVideo_impl(...args);
}

export async function bulkFeatureVideos(...args: Parameters<typeof bulkFeatureVideos_impl>) {
  return bulkFeatureVideos_impl(...args);
}

export async function bulkTrendingVideos(...args: Parameters<typeof bulkTrendingVideos_impl>) {
  return bulkTrendingVideos_impl(...args);
}

export async function bulkRecommendedVideos(...args: Parameters<typeof bulkRecommendedVideos_impl>) {
  return bulkRecommendedVideos_impl(...args);
}

export async function bulkPublishVideos(...args: Parameters<typeof bulkPublishVideos_impl>) {
  return bulkPublishVideos_impl(...args);
}

export async function setVideoVisibility(...args: Parameters<typeof setVideoVisibility_impl>) {
  return setVideoVisibility_impl(...args);
}

export async function setVideoDisplayOrder(...args: Parameters<typeof setVideoDisplayOrder_impl>) {
  return setVideoDisplayOrder_impl(...args);
}

export async function getVideoGenres(...args: Parameters<typeof getVideoGenres_impl>) {
  return getVideoGenres_impl(...args);
}

export async function incrementVideoPlays(...args: Parameters<typeof incrementVideoPlays_impl>) {
  return incrementVideoPlays_impl(...args);
}

// ==============================
// MISSING FUNCTION ALIASES
// ==============================

import { getAllSongs as getAllSongs_impl } from '@/lib/songs/repository';

export async function getAllAdmins() {
  try {
    const { data, error } = await supabaseAdmin
      .from("admin_accounts")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    logSupabaseError({
      table: "admin_accounts",
      operation: "getAllAdmins",
      query: `select * order by created_at desc`,
      error,
    });
    return { success: false, error: "Failed to fetch admins" };
  }
}

export async function getAllAlbums() {
  try {
    const data = await getAlbums_impl();
    return { success: true, data };
  } catch (error) {
    console.error("Failed to fetch albums:", error);
    return { success: false, error: "Failed to fetch albums" };
  }
}

export async function getAllGenres() {
  try {
    const data = await getGenres_impl();
    return { success: true, data };
  } catch (error) {
    console.error("Failed to fetch genres:", error);
    return { success: false, error: "Failed to fetch genres" };
  }
}

export async function getAllVideoSongs() {
  try {
    const data = await getVideos_impl();
    return { success: true, data };
  } catch (error) {
    console.error("Failed to fetch video songs:", error);
    return { success: false, error: "Failed to fetch video songs" };
  }
}

export async function getAllSongs() {
  try {
    const data = await getAllSongs_impl();
    return { success: true, data: data as unknown as Song[] };
  } catch (error) {
    console.error("Failed to fetch songs:", error);
    return { success: false, error: "Failed to fetch songs" };
  }
}

export async function deleteVideoSong(id: string) {
  try {
    await deleteVideo_impl(id);
    return { success: true };
  } catch (error) {
    console.error("Failed to delete video song:", error);
    return { success: false, error: "Failed to delete video song" };
  }
}

export async function getUserListeningHistory(userId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("activity_logs")
      .select("*")
      .eq("entity_id", userId)
      .eq("action", "play")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    logSupabaseError({
      table: "activity_logs",
      operation: "getUserListeningHistory",
      query: `select * where entity_id = ${userId} and action = 'play' order by created_at desc limit 50`,
      error,
    });
    return { success: false, error: "Failed to fetch listening history" };
  }
}

export async function createVideoSong(formData: FormData) {
  try {
    const title = formData.get("title") as string;
    const artist = formData.get("artist") as string;
    const album = formData.get("album") as string;
    const genre = formData.get("genre") as string;
    const duration = formData.get("duration") as string;
    const lyrics = formData.get("lyrics") as string;
    const status = formData.get("status") as string;
    const thumbnailFile = formData.get("thumbnailFile") as File | null;
    const videoFile = formData.get("videoFile") as File | null;

    if (!title) {
      return { success: false, error: "Video song title is required" };
    }

    let thumbnailUrl = "";
    let thumbnailPublicId = "";
    let videoUrl = "";
    let videoPublicId = "";

    if (thumbnailFile) {
      const tempId = crypto.randomUUID();
      const uploadResult = await uploadVideoThumbnailFile(thumbnailFile, tempId);
      if (uploadResult.error) {
        return { success: false, error: uploadResult.error };
      }
      thumbnailUrl = uploadResult.url || "";
      thumbnailPublicId = uploadResult.publicId || "";
    }

    if (videoFile) {
      const tempId = crypto.randomUUID();
      const uploadResult = await uploadVideoFile(videoFile, tempId);
      if (uploadResult.error) {
        return { success: false, error: uploadResult.error };
      }
      videoUrl = uploadResult.url || "";
      videoPublicId = uploadResult.publicId || "";
    }

    const result = await createVideo_impl({
      title,
      artist,
      album,
      genre,
      duration: duration ? parseInt(duration) : undefined,
      thumbnail_url: thumbnailUrl || undefined,
      thumbnail_storage_path: thumbnailPublicId || undefined,
      video_url: videoUrl || undefined,
      video_storage_path: videoPublicId || undefined,
      lyrics,
      status: status as VideoSong["status"],
    });

    return { success: true, data: result };
  } catch (error) {
    console.error("Failed to create video song:", error);
    return { success: false, error: "Failed to create video song" };
  }
}

export async function getAllArtistsForSelect() {
  try {
    const data = await getArtists_impl();
    return { success: true, data: data || [] };
  } catch (error) {
    console.error("Failed to fetch artists:", error);
    return { success: false, error: "Failed to fetch artists" };
  }
}

export async function getCalendarEvents(...args: Parameters<typeof getCalendarEvents_impl>) {
  return getCalendarEvents_impl(...args);
}

export async function getActiveCalendarEvents(...args: Parameters<typeof getActiveCalendarEvents_impl>) {
  return getActiveCalendarEvents_impl(...args);
}

export async function getUpcomingCalendarEvents(...args: Parameters<typeof getUpcomingCalendarEvents_impl>) {
  return getUpcomingCalendarEvents_impl(...args);
}

export async function getCompanyWorkStatus(...args: Parameters<typeof getCompanyWorkStatus_impl>) {
  return getCompanyWorkStatus_impl(...args);
}

export async function createCalendarEvent(...args: Parameters<typeof createCalendarEvent_impl>) {
  return createCalendarEvent_impl(...args);
}

export async function updateCalendarEvent(...args: Parameters<typeof updateCalendarEvent_impl>) {
  return updateCalendarEvent_impl(...args);
}

export async function deleteCalendarEvent(...args: Parameters<typeof deleteCalendarEvent_impl>) {
  return deleteCalendarEvent_impl(...args);
}

export async function getSongVideoSources(...args: Parameters<typeof getSongVideoSources_impl>) {
  return getSongVideoSources_impl(...args);
}

export async function createSongVideoSource(...args: Parameters<typeof createSongVideoSource_impl>) {
  return createSongVideoSource_impl(...args);
}

export async function updateSongVideoSource(...args: Parameters<typeof updateSongVideoSource_impl>) {
  return updateSongVideoSource_impl(...args);
}

export async function deleteSongVideoSource(...args: Parameters<typeof deleteSongVideoSource_impl>) {
  return deleteSongVideoSource_impl(...args);
}

export async function setDefaultSongVideoSource(...args: Parameters<typeof setDefaultSongVideoSource_impl>) {
  return setDefaultSongVideoSource_impl(...args);
}
