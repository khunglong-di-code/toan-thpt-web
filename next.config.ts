import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite (database chạy tại máy khi không có DATABASE_URL) cần chạy ngoài bundler
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
