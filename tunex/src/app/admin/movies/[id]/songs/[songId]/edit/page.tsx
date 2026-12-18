"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function OldEditMovieSongRedirect() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const songId = params.songId as string;

  useEffect(() => {
    router.replace(`/admin/movie-songs/${id}/${songId}/edit`);
  }, [id, songId, router]);

  return null;
}
