import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["postgres"],
  // Slub Music moved to music.slub.cc (2026-11-29); old links keep working.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "music.mattmurphy.ca" }],
        destination: "https://music.slub.cc/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
