/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  output: "standalone",
  // Custom Webpack configuration to handle SVGs and externals
  webpack(config) {
    const fileLoaderRule = config.module.rules.find((rule) => rule.test?.test?.(".svg"));
    config.module.rules.push(
      { ...fileLoaderRule, test: /\.svg$/i, resourceQuery: /url/ },
      {
        test: /\.svg$/i,
        issuer: fileLoaderRule.issuer,
        resourceQuery: { not: [...fileLoaderRule.resourceQuery.not, /url/] },
        use: ["@svgr/webpack"],
      },
    );
    fileLoaderRule.exclude = /\.svg$/i;
    config.externals = config.externals || [];
    config.externals.push({ canvas: "commonjs canvas", "pdfjs-dist/build/pdf": "commonjs pdfjs-dist/build/pdf" });
    return config;
  },
  async rewrites() {
    return [
      { source: "/favicon.ico", destination: "/placeholder-logo.svg" },
      { source: "/apple-touch-icon.png", destination: "/placeholder-logo.png" },
    ];
  },
};

export default nextConfig;
