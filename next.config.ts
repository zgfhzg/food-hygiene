import type { NextConfig } from 'next';
const config: NextConfig = {
  allowedDevOrigins: process.env.CODEX_PREVIEW_HOST ? [process.env.CODEX_PREVIEW_HOST] : [],
  outputFileTracingIncludes: {'/api/area-notices':['./public/prefectures.geojson']},
  devIndicators: false,
  poweredByHeader: false,
};
export default config;
