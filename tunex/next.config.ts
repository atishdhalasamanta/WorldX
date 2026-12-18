
import type { NextConfig } from "next";
import { REMOTE_IMAGE_HOSTS } from "./src/lib/image-hosts";

if (REMOTE_IMAGE_HOSTS.length > 50) {
  throw new Error(
    `REMOTE_IMAGE_HOSTS contains ${REMOTE_IMAGE_HOSTS.length} entries. ` +
      "Next.js allows a maximum of 50 remotePatterns."
  );
}

const nextConfig: NextConfig = {
  output: "standalone",

  experimental: {
    serverActions: {
      bodySizeLimit: "100mb",
    },
  },

  images: {
    remotePatterns: [...REMOTE_IMAGE_HOSTS],
    formats: ["image/avif", "image/webp"],
    qualities: [75, 95],
  },
};

export default nextConfig;
