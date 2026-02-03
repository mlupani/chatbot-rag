import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Necesario para que pdf-parse funcione correctamente en API routes
  serverExternalPackages: ['pdf-parse'],
};

export default nextConfig;
