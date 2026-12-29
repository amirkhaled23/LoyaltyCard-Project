import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
  },
  experimental: {
    /**
     * Going back to a tab you were just on should show what was there, not ask
     * the server again. The router still refreshes after a save and on a hard
     * reload, so this only removes the wait from moving between tabs.
     */
    staleTimes: {
      dynamic: 30,
      static: 300,
    },
  },
};

export default nextConfig;
