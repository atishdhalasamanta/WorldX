"use client";

import { useEffect } from "react";
import {
  applyPersonalizationToDocument,
  loadPersonalizationConfig,
} from "@/lib/theme/personalization";

export function PersonalizationProvider() {
  useEffect(() => {
    applyPersonalizationToDocument(loadPersonalizationConfig());
  }, []);
  return null;
}
