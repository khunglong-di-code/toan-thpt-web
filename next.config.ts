import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite (database chạy tại máy khi không có DATABASE_URL) cần chạy ngoài bundler
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
