import type { NextConfig } from "next";

// Allow next/image for this project's Supabase Storage host (also covers custom domains / local stack).
const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;
const sbLocal = !!sbUrl && ["localhost", "127.0.0.1"].includes(sbUrl.hostname);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
      ...(sbUrl
        ? [{ protocol: sbUrl.protocol.replace(":", "") as "http" | "https", hostname: sbUrl.hostname, port: sbUrl.port, pathname: "/storage/v1/object/public/**" }]
        : []),
    ],
    // only for the local Supabase stack in development/tests
    dangerouslyAllowLocalIP: sbLocal,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
