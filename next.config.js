/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  poweredByHeader: false,

  // The Pages Router SSR path for styled-components (still used by ~5 components:
  // notifications.tsx, theme-switcher.tsx, notification.tsx, google-button.tsx) is
  // _document.tsx's manual ServerStyleSheet. This flag is the missing piece that
  // makes styled-components' own SWC transform (displayName, minified class names,
  // css prop) actually run — previously the app also carried a *second*,
  // App-Router-shaped SSR registry (src/lib/registry.tsx, using
  // useServerInsertedHTML) wrapping the whole tree for no reason, since Pages
  // Router never calls that hook. It has been removed; this is the correct config
  // for the approach _document.tsx already uses.
  compiler: {
    styledComponents: true,
  },

  i18n: {
    locales: ["en", "ar"],
    defaultLocale: "en",
    localeDetection: false,
  },

  images: {
    // Off (2026-12-08): the Vercel project ran out of image-optimization quota and
    // every /_next/image request answered 402 OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED,
    // so any size not already cached (e.g. the 2048/3840 homepage banner on large
    // screens) rendered as a broken image. Unoptimized, <Image> loads the original
    // straight from its host. The cost is no resizing/WebP: phones get full files.
    // Remove this line to turn optimization back on once the plan allows it.
    unoptimized: true,

    // Still enforced while optimized; kept accurate for when it is switched back on.
    // If a supplier ever serves images from a new host, add it here or next/image
    // will refuse it with a 400 rather than silently loading it.
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "admin.bechaalanyconnect.com" },
      // Local backends, in development only: in production these would let anyone ask
      // the image optimizer to fetch any port on the server's own loopback.
      ...(process.env.NODE_ENV === "development"
        ? [
            { protocol: "http", hostname: "localhost" },
            { protocol: "https", hostname: "bechaalany-connect-backend.test" },
            { protocol: "http", hostname: "127.0.0.1" },
          ]
        : []),
      // Supplier-hosted category artwork (Yassen serves absolute image URLs).
      { protocol: "https", hostname: "yassen-card.com" },
      { protocol: "https", hostname: "**.yassen-card.com" },
    ],
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Reset and verification links carry a secret in the path.
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
    ];
  },

  env: {
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_DISABLE_VERCEL_TOOLBAR: "1",
  },

  // Simplified webpack configuration
  webpack: (config) => {
    config.module = {
      ...config.module,
      rules: [
        ...(config.module?.rules || []),
        {
          test: /\.m?js/,
          resolve: {
            fullySpecified: false,
          },
        },
      ],
    };
    return config;
  },

  // Keep only stable experimental features
  experimental: {
    scrollRestoration: true,
  },

  typescript: {
    ignoreBuildErrors: false,
  },

  eslint: {
    ignoreDuringBuilds: false,
  },
}

module.exports = nextConfig
