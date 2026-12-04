/** @type {import('next').NextConfig} */
const path = require('path');
const dotenv = require('dotenv');

// Load .map.env (non-secret) then .secret.env (secrets, overrides .map.env)
const mapEnv = dotenv.config({ path: path.resolve(__dirname, '.map.env') }).parsed || {};
const secretEnv = dotenv.config({ path: path.resolve(__dirname, '.secret.env') }).parsed || {};

// Merge process.env (including Docker build args / CI env), .map.env, and .secret.env
// .secret.env overrides .map.env, and explicit process.env overrides defaults
const combinedEnv = { ...mapEnv, ...secretEnv, ...process.env };

// Ensure NEXT_PUBLIC_* variables are populated on process.env so compile-time inlining works
for (const [key, value] of Object.entries(combinedEnv)) {
  if (value !== undefined && process.env[key] === undefined) {
    process.env[key] = value;
  }
}

const publicEnv = Object.keys(combinedEnv)
  .filter(key => key.startsWith('NEXT_PUBLIC_'))
  .reduce((acc, key) => {
    acc[key] = combinedEnv[key];
    return acc;
  }, {});

const nextConfig = {
  env: publicEnv,
  reactStrictMode: false,
  // Serve responses gzipped.
  compress: true,
  output: 'standalone', // Required for Docker deployment
  experimental: {
    turbopack: false, // Disable Turbopack for standalone output support
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'www.cursor.com' },
      { protocol: 'https', hostname: 'code.visualstudio.com' },
      { protocol: 'https', hostname: 'www.gstatic.com' },
      { protocol: 'https', hostname: 'www.trae.ai' },
      { protocol: 'https', hostname: 'github.githubassets.com' },
      { protocol: 'https', hostname: 'a0.awsstatic.com' },
      { protocol: 'https', hostname: 'cdn.oaistatic.com' },
      { protocol: 'https', hostname: 'www.deepseek.com' },
      { protocol: 'https', hostname: 'claude.ai' },
      { protocol: 'https', hostname: 'example.com' },
    ],
  },
}

module.exports = nextConfig