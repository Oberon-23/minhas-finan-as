/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { staleTimes: { dynamic: 60, static: 300 }, serverActions: { bodySizeLimit: "6mb" } },
};

export default nextConfig;
