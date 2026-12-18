"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminEditMoviePage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/admin/movie-songs");
  }, [router]);

  return null;
}
