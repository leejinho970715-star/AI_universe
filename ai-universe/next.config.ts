import type { NextConfig } from 'next';
const config: NextConfig = { serverExternalPackages: ['@openai/agents', 'node:sqlite'], poweredByHeader: false, outputFileTracingIncludes: {'/api/*':['./AGENTS.md','./company/**/*.md','./agents/roles/*.md']} };
export default config;
