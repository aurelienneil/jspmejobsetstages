import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
   eslint: {
    ignoreDuringBuilds: true,
  },
   typescript: {
    ignoreBuildErrors: true, // <-- Permet de compiler même avec des erreurs TS
  },
  images: {
    domains: ['source.unsplash.com','via.placeholder.com', 'www.youtube.com','firebasestorage.googleapis.com'], //   Autoriser Unsplash et YouTube
  } 
};

export default nextConfig;
