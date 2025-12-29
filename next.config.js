/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable static export for Capacitor mobile builds
  // Uncomment the line below when building for mobile
  // output: 'export',
  
  images: {
    // Required for static export
    unoptimized: true,
  },
  
  // Ensure trailing slashes for Capacitor compatibility
  trailingSlash: true,
  
  experimental: {
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
};

module.exports = nextConfig;
