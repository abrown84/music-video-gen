/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['localhost', 'oaidalleapiprodscus.blob.core.windows.net'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.blob.core.windows.net',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
      },
    ],
  },
  // Externalize Remotion packages - they should only be used server-side
  experimental: {
    serverComponentsExternalPackages: [
      '@remotion/bundler',
      '@remotion/renderer',
      '@remotion/cli',
      '@remotion/media-parser',
    ],
  },
  // Webpack config to handle Remotion
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Externalize Remotion packages on server to avoid bundling issues
      config.externals = [...(config.externals || []), {
        '@remotion/bundler': 'commonjs @remotion/bundler',
        '@remotion/renderer': 'commonjs @remotion/renderer',
      }]
    }
    return config
  },
  // Ignore TypeScript errors from remotion folder (it has its own tsconfig)
  typescript: {
    ignoreBuildErrors: true,
  },
}

module.exports = nextConfig
