import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
    ],
  },
  // Sharp needs to be external for Vercel serverless functions
  serverExternalPackages: ['sharp'],
};

export default nextConfig;
