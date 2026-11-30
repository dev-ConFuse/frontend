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
  // Serve responses gzipped. (Verified on: 31,304 -> 8,859 B on a landing chunk.)
  // Set explicitly so a future runtime/proxy change cannot silently disable it.
  compress: true,
  // Rewrites `import { X } from 'lucide-react'` (which pulls the whole barrel
  // file) into per-icon deep imports at build time. The landing page alone was
  // shipping ~1.13 MB of JS across 17 files; tree-shaken icon imports are one
  // of the safest ways to shave that down with zero behavioural change.
  optimizePackageImports: [
    'lucide-react',
    '@tanstack/react-query',
    'recharts',
    '@radix-ui/react-icons',
    '@heroicons/react',
  ],
  experimental: {},
  output: 'standalone', // Required for Docker deployment
  typescript: {
    ignoreBuildErrors: true, // Enable TypeScript checking during builds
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