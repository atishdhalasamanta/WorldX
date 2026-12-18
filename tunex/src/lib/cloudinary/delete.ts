import "server-only";

import { deleteFromCloudinary } from "./upload";

export async function cleanupCloudinaryAssets(publicIds: (string | null | undefined)[]): Promise<void> {
  const validIds = publicIds.filter((id): id is string => Boolean(id && id.trim()));
  if (validIds.length === 0) return;

  await Promise.allSettled(
    validIds.map((id) =>
      deleteFromCloudinary(id).catch((error) => {
        console.error(`[cloudinary] failed to delete asset ${id}:`, error);
      })
    )
  );
}
