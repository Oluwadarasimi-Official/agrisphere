/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      // Agri Academy removed for now (Boss, 30 Dec 2026); DB data kept.
      { source: "/academy", destination: "/", permanent: false },
      { source: "/academy/:path*", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
