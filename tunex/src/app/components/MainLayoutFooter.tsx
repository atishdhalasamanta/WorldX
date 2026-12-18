"use client";

import { usePathname } from "next/navigation";
import SiteFooter from "@/components/layout/SiteFooter";

const HIDDEN_PATHS = new Set(["/", "/profile"]);

export default function MainLayoutFooter() {
  const pathname = usePathname();

  if (HIDDEN_PATHS.has(pathname)) return null;

  return <SiteFooter />;
}
