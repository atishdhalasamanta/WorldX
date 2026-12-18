"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function OldMovieSongsRedirect() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  useEffect(() => {
    router.replace(`/admin/movie-songs/${id}`);
  }, [id, router]);

  return null;
}
