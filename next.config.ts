import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Database drivers run on the server only; don't bundle them.
  serverExternalPackages: ['pg', '@electric-sql/pglite'],
  poweredByHeader: false,
  // Don't let `next dev` write an AGENTS.md file into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
