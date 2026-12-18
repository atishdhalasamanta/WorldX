export type DownloadType = "audio" | "video";

export type DownloadStatus = "downloading" | "completed" | "failed" | "cancelled";

export type DownloadRecord = {
  id: string;
  user_id: string;
  song_id: string;
  download_type: DownloadType;
  file_url: string | null;
  file_name: string | null;
  file_size: number | null;
  status: DownloadStatus;
  created_at: string;
  songs?: {
    id: string;
    title: string;
    artist: string;
    album: string | null;
    cover_url: string | null;
    duration: number | null;
    video_url: string | null;
    has_video: boolean | null;
  };
};

export type DownloadStats = {
  totalDownloads: number;
  availableOffline: number;
  recentlyDownloaded: string | null;
};

export type DownloadFilter = "all" | "music" | "video" | "recent";

export type AdminDownloadStats = {
  totalDownloads: number;
  todayDownloads: number;
  weekDownloads: number;
  videoDownloads: number;
  mostDownloaded: {
    title: string;
    artist: string;
    count: number;
  }[];
};
