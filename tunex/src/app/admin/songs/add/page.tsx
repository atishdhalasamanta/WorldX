"use client";

import SongForm from "@/components/admin/SongForm";

export default function AdminAddSongPage() {
  return (
    <SongForm
      mode="create"
      redirectPath="/admin/songs"
    />
  );
}
