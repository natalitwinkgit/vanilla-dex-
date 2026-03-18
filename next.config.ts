import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/pokedex",
        destination: "/index.html",
      },
    ];
  },
};

export default nextConfig;
