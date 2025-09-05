#!/bin/bash

# Development entrypoint script for optimized Docker development

echo "🚀 Starting development environment..."

# Change to the sim app directory
cd /app/apps/sim

# Dependencies are now mounted from host, no need to install
echo "✅ Using host node_modules (mounted from host)"

# Create Next.js config to disable SWC for Alpine compatibility
echo "🔧 Configuring Next.js for Alpine Linux compatibility..."
cat > next.config.tmp.js << 'EOF'
const nextConfig = {
  swcMinify: false,
  experimental: {
    esmExternals: false,
    serverComponentsExternalPackages: []
  },
  compiler: {
    removeConsole: false
  }
}

module.exports = nextConfig
EOF

# Backup original config if it exists and use our config
if [ -f "next.config.js" ]; then
    mv next.config.js next.config.original.js
fi
mv next.config.tmp.js next.config.js

# Start the development server
echo "🔥 Starting Next.js development server..."
npm run dev:classic -- --hostname 0.0.0.0
