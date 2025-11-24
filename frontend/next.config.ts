import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // Silence Next.js workspace root warning by pointing to repo root
  outputFileTracingRoot: path.join(__dirname, ".."),
};

export default nextConfig;
