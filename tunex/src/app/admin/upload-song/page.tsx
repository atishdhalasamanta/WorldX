"use client";

import SongForm from "@/components/admin/SongForm";

export default function UploadSongPage() {
  return (
    <SongForm
      mode="create"
      redirectPath="/admin/songs"
    />
  );
}
