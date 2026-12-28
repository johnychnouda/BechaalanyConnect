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
    // Our own server makes the small copies (src/utils/image-loader.ts), so this costs no
    // Vercel image quota: running out of it broke every picture on 2026-12-08. The widths
    // must be the ones the server offers (ResizedImage::WIDTHS in the backend).
    loader: "custom",
    loaderFile: "./src/utils/image-loader.ts",
    imageSizes: [96, 320, 480],
    deviceSizes: [640, 960, 1280, 1920],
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
