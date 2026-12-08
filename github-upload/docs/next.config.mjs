/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  // Deep documentation links (/docs/quickstart, /docs/proxy, ...) open the Docs page,
  // which forwards to GitBook once its link is set in site.config.ts.
  async redirects() {
    return [{ source: '/docs/:path+', destination: '/docs', permanent: false }];
  },
};

export default config;
