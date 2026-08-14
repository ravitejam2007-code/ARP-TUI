# Deployment Guide — ARPCODE

> **Project**: ARPCODE — Terminal AI Assistant  
> **Version**: 1.0.0  
> **Date**: 2026-06-12  
> **Status**: Draft

---

## 1. Overview

This document describes how to build, package, and distribute ARPCODE across all supported platforms (macOS, Windows, Linux). It covers local development setup, CI/CD pipeline configuration, binary compilation, and package manager distribution.

---

## 2. Development Environment Setup

### 2.1 Prerequisites

| Requirement | Version | Installation |
|-------------|---------|--------------|
| Node.js | >= 20.0.0 | [nodejs.org](https://nodejs.org) or `nvm` |
| npm | >= 10.0.0 | Bundled with Node.js |
| Git | >= 2.40.0 | [git-scm.com](https://git-scm.com) |
| Python | >= 3.10 | Required for `node-gyp` native builds |
| C++ Compiler | — | Platform-specific (see below) |

### 2.2 Platform-Specific Setup

#### macOS

```bash
# Install Xcode Command Line Tools
xcode-select --install

# Install Homebrew (optional but recommended)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Node.js via Homebrew
brew install node

# Verify installation
node --version  # v20.x.x
npm --version   # 10.x.x
```

#### Windows

```powershell
# Install Node.js via Chocolatey
choco install nodejs

# Or download from nodejs.org

# Install Visual Studio Build Tools (for native modules)
# Download from: https://visualstudio.microsoft.com/visual-cpp-build-tools/
# Select: "Desktop development with C++"

# Verify installation
node --version
npm --version
```

#### Linux (Ubuntu/Debian)

```bash
# Install Node.js via NodeSource
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install build essentials
sudo apt-get install -y build-essential git

# Verify installation
node --version
npm --version
```

#### Linux (Arch)

```bash
# Install from official repos
sudo pacman -S nodejs npm git base-devel

# Verify installation
node --version
npm --version
```

### 2.3 Repository Setup

```bash
# Clone the repository
git clone https://github.com/yourusername/arppcode.git
cd arppcode

# Install dependencies
npm install

# Setup development environment
npm run setup

# Run in development mode
npm run dev

# Run tests
npm test

# Build for production
npm run build
```

---

## 3. Build System

### 3.1 Build Pipeline

```
Source (TypeScript .ts)
    │
    ▼
TypeScript Compiler (tsc)
    │
    ▼
Type Definitions (.d.ts) + JS Output
    │
    ▼
esbuild (Bundle + Minify)
    │
    ▼
Single JS Bundle (dist/index.js)
    │
    ▼
pkg / nexe (Binary Compilation)
    │
    ▼
Platform Binaries
```

### 3.2 Build Commands

```bash
# Development build (fast, unminified)
npm run build:dev

# Production build (optimized, minified)
npm run build:prod

# Build with source maps
npm run build:sourcemap

# Clean build artifacts
npm run clean

# Type check only
npm run typecheck

# Lint check
npm run lint

# Full CI build
npm run ci
```

### 3.3 Build Configuration

#### `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "jsx": "react-jsx"
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "**/*.test.ts"]
}
```

#### `esbuild.config.js`

```javascript
import { build } from 'esbuild';

await build({
  entryPoints: ['src/cli.ts'],
  bundle: true,
  platform: 'node',
  target: 'node20',
  outfile: 'dist/index.js',
  format: 'esm',
  minify: true,
  sourcemap: true,
  external: [
    // Native modules that shouldn't be bundled
    'node-llama-cpp',
    'tree-sitter',
    // Optional dependencies
    'keytar',
  ],
  define: {
    'process.env.NODE_ENV': '"production"',
  },
});
```

---

## 4. Binary Compilation

### 4.1 Using `pkg` (Recommended)

```bash
# Install pkg globally
npm install -g pkg

# Build for all platforms
pkg dist/index.js   --targets node20-linux-x64,node20-macos-x64,node20-macos-arm64,node20-win-x64   --output bin/arppcode

# Build for specific platform
pkg dist/index.js --targets node20-macos-arm64 --output bin/arppcode-macos-arm64
```

#### Platform Targets

| Platform | Target String | Output |
|----------|--------------|--------|
| macOS Intel | `node20-macos-x64` | `arppcode-macos-x64` |
| macOS Apple Silicon | `node20-macos-arm64` | `arppcode-macos-arm64` |
| Linux x64 | `node20-linux-x64` | `arppcode-linux-x64` |
| Linux ARM64 | `node20-linux-arm64` | `arppcode-linux-arm64` |
| Windows x64 | `node20-win-x64` | `arppcode-win-x64.exe` |

### 4.2 Using `nexe` (Alternative)

```bash
# Install nexe
npm install -g nexe

# Build for macOS
nexe dist/index.js -t macos-x64-20.0.0 -o bin/arppcode-macos

# Build for Linux
nexe dist/index.js -t linux-x64-20.0.0 -o bin/arppcode-linux

# Build for Windows
nexe dist/index.js -t windows-x64-20.0.0 -o bin/arppcode-win.exe
```

### 4.3 Binary Testing

```bash
# Test each binary on clean environment
./bin/arppcode-macos-arm64 --version
./bin/arppcode-macos-arm64 --help

# Test in Docker (Linux)
docker run -it --rm -v $(pwd)/bin:/bin ubuntu:22.04 /bin/arppcode-linux-x64 --version

# Test on Windows VM
.\bin\arppcode-win-x64.exe --version
```

### 4.4 Binary Signing (macOS)

```bash
# Sign macOS binary
codesign --sign "Developer ID Application: Your Name"   --force   --options runtime   --entitlements entitlements.plist   bin/arppcode-macos-arm64

# Notarize (for distribution outside App Store)
xcrun notarytool submit bin/arppcode-macos-arm64   --apple-id "your@email.com"   --team-id "YOUR_TEAM_ID"   --wait
```

### 4.5 Binary Signing (Windows)

```powershell
# Sign Windows binary using signtool
signtool sign /f certificate.pfx /p password /tr http://timestamp.digicert.com /td sha256 /fd sha256 bin/arppcode-win-x64.exe
```

---

## 5. Package Manager Distribution

### 5.1 npm Registry

#### Publishing

```bash
# Login to npm (one-time)
npm login

# Version bump (patch/minor/major)
npm version patch

# Publish
npm publish

# Publish with access public (for scoped packages)
npm publish --access public
```

#### `package.json` Configuration

```json
{
  "name": "arppcode",
  "version": "1.0.0",
  "description": "Terminal AI Assistant",
  "main": "dist/index.js",
  "bin": {
    "arppcode": "dist/cli.js"
  },
  "files": [
    "dist",
    "README.md",
    "LICENSE"
  ],
  "engines": {
    "node": ">=20.0.0"
  },
  "scripts": {
    "build": "npm run clean && npm run typecheck && esbuild",
    "dev": "tsx watch src/cli.ts",
    "test": "vitest",
    "prepublishOnly": "npm run build"
  },
  "keywords": [
    "ai",
    "terminal",
    "cli",
    "assistant",
    "coding",
    "llm"
  ],
  "license": "MIT",
  "repository": {
    "type": "git",
    "url": "https://github.com/yourusername/arppcode.git"
  }
}
```

### 5.2 Homebrew (macOS & Linux)

#### Formula Creation

Create `Formula/arppcode.rb`:

```ruby
class NineteensCode < Formula
  desc "Terminal AI Assistant"
  homepage "https://github.com/yourusername/arppcode"
  url "https://github.com/yourusername/arppcode/archive/v1.0.0.tar.gz"
  sha256 "SHA256_HASH_OF_SOURCE"
  license "MIT"

  depends_on "node"

  def install
    system "npm", "install", *Language::Node.std_npm_install_args(libexec)
    bin.install_symlink Dir["#{libexec}/bin/*"]
  end

  test do
    assert_match "1.0.0", shell_output("#{bin}/arppcode --version")
  end
end
```

#### Tap Setup

```bash
# Create tap repository
git clone https://github.com/yourusername/homebrew-arppcode.git

# Add formula
cp Formula/arppcode.rb homebrew-arppcode/Formula/

# Push to tap
cd homebrew-arppcode
git add .
git commit -m "Add arppcode v1.0.0"
git push

# Users can now install
brew tap yourusername/arppcode
brew install arppcode
```

#### Binary Formula (Faster Install)

```ruby
class NineteensCode < Formula
  desc "Terminal AI Assistant"
  homepage "https://github.com/yourusername/arppcode"
  version "1.0.0"

  if OS.mac? && Hardware::CPU.arm?
    url "https://github.com/yourusername/arppcode/releases/download/v1.0.0/arppcode-macos-arm64"
    sha256 "SHA256_HASH"
  elsif OS.mac? && Hardware::CPU.intel?
    url "https://github.com/yourusername/arppcode/releases/download/v1.0.0/arppcode-macos-x64"
    sha256 "SHA256_HASH"
  elsif OS.linux? && Hardware::CPU.intel?
    url "https://github.com/yourusername/arppcode/releases/download/v1.0.0/arppcode-linux-x64"
    sha256 "SHA256_HASH"
  end

  def install
    bin.install "arppcode-#{OS.kernel_name.downcase}-#{Hardware::CPU.arch}" => "arppcode"
  end
end
```

### 5.3 Chocolatey (Windows)

#### Package Creation

Create `chocolatey/arppcode.nuspec`:

```xml
<?xml version="1.0"?>
<package>
  <metadata>
    <id>ARP-CODE</id>
    <version>1.0.0</version>
    <title>ARP-CODE</title>
    <authors>Your Name</authors>
    <owners>Your Name</owners>
    <licenseUrl>https://github.com/yourusername/arppcode/blob/main/LICENSE</licenseUrl>
    <projectUrl>https://github.com/yourusername/arppcode</projectUrl>
    <requireLicenseAcceptance>false</requireLicenseAcceptance>
    <description>Terminal AI Assistant</description>
    <tags>ai terminal cli assistant coding llm</tags>
  </metadata>
  <files>
    <file src="tools\**" target="tools" />
  </files>
</package>
```

Create `chocolatey/tools/chocolateyinstall.ps1`:

```powershell
$ErrorActionPreference = 'Stop'

$url64 = 'https://github.com/yourusername/arppcode/releases/download/v1.0.0/arppcode-win-x64.exe'
$checksum64 = 'SHA256_HASH'

$installDir = "$(Split-Path -Parent $MyInvocation.MyCommand.Definition)"
$exePath = Join-Path $installDir 'arppcode.exe'

$packageArgs = @{
  packageName    = 'arppcode'
  fileFullPath   = $exePath
  url64bit       = $url64
  checksum64     = $checksum64
  checksumType64 = 'sha256'
}

Get-ChocolateyWebFile @packageArgs
```

#### Publishing

```powershell
# Install Chocolatey CLI
choco install chocolatey

# Pack the package
choco pack chocolatey/arppcode.nuspec

# Test locally
choco install arppcode -source .\chocolatey

# Push to Chocolatey Community Repository
choco push arppcode.1.0.0.nupkg --source https://push.chocolatey.org/ --api-key YOUR_API_KEY
```

### 5.4 Scoop (Windows)

#### Manifest Creation

Create `scoop/arppcode.json`:

```json
{
  "version": "1.0.0",
  "description": "Terminal AI Assistant",
  "homepage": "https://github.com/yourusername/arppcode",
  "license": "MIT",
  "architecture": {
    "64bit": {
      "url": "https://github.com/yourusername/arppcode/releases/download/v1.0.0/arppcode-win-x64.exe",
      "hash": "sha256:HASH"
    }
  },
  "bin": "arppcode-win-x64.exe",
  "checkver": {
    "github": "https://github.com/yourusername/arppcode"
  },
  "autoupdate": {
    "architecture": {
      "64bit": {
        "url": "https://github.com/yourusername/arppcode/releases/download/v$version/arppcode-win-x64.exe"
      }
    }
  }
}
```

#### Bucket Setup

```bash
# Create Scoop bucket repository
git clone https://github.com/yourusername/scoop-arppcode.git

# Add manifest
cp scoop/arppcode.json scoop-arppcode/bucket/

# Push
cd scoop-arppcode
git add .
git commit -m "Add arppcode v1.0.0"
git push

# Users can install
scoop bucket add arppcode https://github.com/yourusername/scoop-arppcode
scoop install arppcode
```

### 5.5 Arch Linux (AUR)

#### PKGBUILD

Create `aur/PKGBUILD`:

```bash
# Maintainer: Your Name <your@email.com>
pkgname=arppcode
pkgver=1.0.0
pkgrel=1
pkgdesc="Terminal AI Assistant"
arch=('x86_64' 'aarch64')
url="https://github.com/yourusername/arppcode"
license=('MIT')
depends=('nodejs>=20')
source=("$pkgname-$pkgver.tar.gz::https://github.com/yourusername/arppcode/archive/v$pkgver.tar.gz")
sha256sums=('SHA256_HASH')

build() {
  cd "$pkgname-$pkgver"
  npm install
  npm run build
}

package() {
  cd "$pkgname-$pkgver"
  npm install -g --prefix "$pkgdir/usr" .
  install -Dm644 LICENSE "$pkgdir/usr/share/licenses/$pkgname/LICENSE"
}
```

#### Publishing to AUR

```bash
# Clone AUR repository
ssh aur@aur.archlinux.org clone arppcode

# Or use helper
paru -P  # Publish with paru

# Users can install
yay -S arppcode
# or
paru -S arppcode
```

### 5.6 Snap (Linux)

#### `snap/snapcraft.yaml`

```yaml
name: arppcode
version: '1.0.0'
summary: Terminal AI Assistant
description: |
  ARPCODE is an open-source terminal AI assistant
  that helps you write, refactor, and understand code.

grade: stable
confinement: classic
base: core22

parts:
  arppcode:
    plugin: npm
    source: .
    npm-include-node: true
    npm-node-version: "20.0.0"
    override-build: |
      npm install
      npm run build
      cp -r dist $SNAPCRAFT_PART_INSTALL/
      cp -r node_modules $SNAPCRAFT_PART_INSTALL/

apps:
  arppcode:
    command: node $SNAP/dist/cli.js
    plugs:
      - home
      - removable-media
      - network
```

#### Publishing

```bash
# Install snapcraft
sudo snap install snapcraft --classic

# Build
snapcraft

# Test locally
sudo snap install arppcode_1.0.0_amd64.snap --dangerous --classic

# Push to Snap Store
snapcraft login
snapcraft upload arppcode_1.0.0_amd64.snap --release=stable
```

### 5.7 AppImage (Linux)

```bash
# Using appimage-builder
# Create appimage-builder.yml
```

```yaml
version: 1
AppDir:
  path: ./AppDir
  app_info:
    id: com.yourusername.arppcode
    name: arppcode
    icon: icon
    version: 1.0.0
    exec: bin/arppcode
  files:
    include:
      - dist
      - node_modules
  runtime:
    env:
      PATH: '${APPDIR}/usr/bin:${PATH}'
AppImage:
  arch: x86_64
  update-information: 'gh-releases-zsync|yourusername|arppcode|latest|arppcode-*x86_64.AppImage.zsync'
```

```bash
# Build
appimage-builder --recipe appimage-builder.yml

# Result: arppcode-1.0.0-x86_64.AppImage
```

### 5.8 Docker

#### `Dockerfile`

```dockerfile
FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy built app
COPY dist ./dist

# Create config directory
RUN mkdir -p /root/.arppcode

# Set entrypoint
ENTRYPOINT ["node", "dist/cli.js"]
```

#### Build & Push

```bash
# Build
docker build -t arppcode:1.0.0 .

# Tag
docker tag arppcode:1.0.0 yourusername/arppcode:1.0.0
docker tag arppcode:1.0.0 yourusername/arppcode:latest

# Push
docker push yourusername/arppcode:1.0.0
docker push yourusername/arppcode:latest

# Run
docker run -it --rm -v $(pwd):/workspace -w /workspace yourusername/arppcode
```

---

## 6. CI/CD Pipeline

### 6.1 GitHub Actions Workflow

Create `.github/workflows/release.yml`:

```yaml
name: Release

on:
  push:
    tags:
      - 'v*'

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test
      - run: npm run build

  build-binaries:
    needs: test
    strategy:
      matrix:
        include:
          - os: macos-latest
            target: node20-macos-x64
            artifact: arppcode-macos-x64
          - os: macos-latest
            target: node20-macos-arm64
            artifact: arppcode-macos-arm64
          - os: ubuntu-latest
            target: node20-linux-x64
            artifact: arppcode-linux-x64
          - os: windows-latest
            target: node20-win-x64
            artifact: arppcode-win-x64.exe
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run build
      - run: npm install -g pkg
      - run: pkg dist/index.js --targets ${{ matrix.target }} --output ${{ matrix.artifact }}
      - uses: actions/upload-artifact@v4
        with:
          name: ${{ matrix.artifact }}
          path: ${{ matrix.artifact }}

  release:
    needs: build-binaries
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/download-artifact@v4
        with:
          path: artifacts
      - name: Create Release
        uses: softprops/action-gh-release@v1
        with:
          files: artifacts/**/*
          generate_release_notes: true
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}

  publish-npm:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          registry-url: 'https://registry.npmjs.org'
      - run: npm ci
      - run: npm run build
      - run: npm publish --access public
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

### 6.2 Release Checklist

Before creating a release:

- [ ] All tests passing
- [ ] Version bumped in `package.json`
- [ ] `CHANGELOG.md` updated
- [ ] `README.md` updated with latest features
- [ ] Documentation site updated (if applicable)
- [ ] Security audit complete
- [ ] Binaries tested on clean VMs
- [ ] Package manager manifests updated

### 6.3 Automated Version Bumping

```bash
# Using semantic-release
npm install -D semantic-release

# Add to package.json
{
  "scripts": {
    "semantic-release": "semantic-release"
  }
}
```

Create `.releaserc.json`:

```json
{
  "branches": ["main"],
  "plugins": [
    "@semantic-release/commit-analyzer",
    "@semantic-release/release-notes-generator",
    "@semantic-release/changelog",
    "@semantic-release/npm",
    "@semantic-release/github",
    [
      "@semantic-release/git",
      {
        "assets": ["CHANGELOG.md", "package.json"],
        "message": "chore(release): ${nextRelease.version} [skip ci]

${nextRelease.notes}"
      }
    ]
  ]
}
```

---

## 7. Installation Verification

### 7.1 Post-Install Tests

Create `scripts/verify-install.js`:

```javascript
#!/usr/bin/env node
import { execSync } from 'child_process';
import { existsSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

const tests = [
  {
    name: 'Binary exists',
    test: () => {
      const result = execSync('arppcode --version', { encoding: 'utf8' });
      return result.includes('1.0.0');
    }
  },
  {
    name: 'Config directory created',
    test: () => existsSync(join(homedir(), '.arppcode'))
  },
  {
    name: 'Help command works',
    test: () => {
      const result = execSync('arppcode --help', { encoding: 'utf8' });
      return result.includes('Usage');
    }
  },
  {
    name: 'TUI launches',
    test: () => {
      // Launch and immediately quit
      execSync('echo "/quit" | arppcode', { encoding: 'utf8', timeout: 5000 });
      return true;
    }
  }
];

console.log('Running installation verification...
');

let passed = 0;
let failed = 0;

for (const test of tests) {
  try {
    const result = test.test();
    if (result) {
      console.log(`✅ ${test.name}`);
      passed++;
    } else {
      console.log(`❌ ${test.name}`);
      failed++;
    }
  } catch (error) {
    console.log(`❌ ${test.name}: ${error.message}`);
    failed++;
  }
}

console.log(`
${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
```

### 7.2 Health Check Command

```bash
arppcode --doctor
```

Output:

```
ARPCODE Health Check
======================

✅ Node.js version: v20.11.0
✅ Config directory: /Users/you/.arppcode
✅ Config file: valid
✅ Provider: Ollama (connected)
✅ Model: llama3.1 (available)
✅ Git: installed (v2.43.0)
✅ Terminal: iTerm2 (truecolor support)
⚠️  Memory: 1.2GB used (recommended: < 2GB)

All checks passed! You're ready to code.
```

---

## 8. Update System

### 8.1 Self-Update Check

```bash
arppcode --update-check
```

Implementation:

```typescript
// Check latest version from npm registry
const response = await fetch('https://registry.npmjs.org/arppcode/latest');
const data = await response.json();
const latest = data.version;
const current = process.env.npm_package_version;

if (semver.gt(latest, current)) {
  console.log(`Update available: ${current} → ${latest}`);
  console.log('Run: npm install -g arppcode@latest');
}
```

### 8.2 Auto-Update (Optional)

```bash
# Check on startup (once per day)
arppcode --auto-update
```

---

## 9. Rollback Plan

### 9.1 Version Rollback

```bash
# Rollback npm package
npm install -g arppcode@0.9.0

# Rollback Homebrew
brew switch arppcode 0.9.0

# Rollback binary
curl -fsSL https://github.com/yourusername/arppcode/releases/download/v0.9.0/arppcode-macos-arm64 -o /usr/local/bin/arppcode
```

### 9.2 Emergency Hotfix

```bash
# Create hotfix branch
git checkout -b hotfix/v1.0.1 main

# Fix bug
git commit -am "fix: critical bug description"

# Tag and release
git tag v1.0.1
git push origin v1.0.1

# GitHub Actions will auto-build and release
```

---

## 10. Monitoring & Analytics

### 10.1 Error Tracking (Optional)

```typescript
// Sentry integration (opt-in)
if (config.telemetry !== false) {
  Sentry.init({
    dsn: 'YOUR_SENTRY_DSN',
    release: process.env.npm_package_version,
    environment: process.env.NODE_ENV,
    beforeSend: (event) => {
      // Strip sensitive data
      delete event.contexts?.os?.name;
      return event;
    }
  });
}
```

### 10.2 Usage Analytics (Optional)

```typescript
// PostHog integration (opt-in)
if (config.telemetry !== false) {
  posthog.capture('session_started', {
    provider: config.defaultProvider,
    platform: process.platform,
    terminal: process.env.TERM_PROGRAM
  });
}
```

---

## 11. Troubleshooting

### 11.1 Common Issues

| Issue | Cause | Solution |
|-------|-------|----------|
| `EACCES` on install | Permission denied | `sudo npm install -g arppcode` or fix npm permissions |
| `MODULE_NOT_FOUND` | Missing dependency | `npm install` or reinstall |
| TUI not rendering | Terminal incompatibility | Try different terminal (iTerm2, WezTerm) |
| Colors not showing | `NO_COLOR` set or limited terminal | Check `echo $TERM`, try `export TERM=xterm-256color` |
| Ollama not found | Service not running | `ollama serve` or `ollama start` |
| API key invalid | Wrong key or expired | Re-run `arppcode /connect` |
| Git undo fails | Dirty working tree | `git stash` then retry `/undo` |
| Binary won't run | Architecture mismatch | Download correct binary for your CPU |

### 11.2 Debug Mode

```bash
# Enable debug logging
DEBUG=arppcode:* arppcode

# Or
arppcode --debug

# Save debug log to file
arppcode --debug > arppcode-debug.log 2>&1
```

---

## 12. Security Considerations

### 12.1 Distribution Security

| Concern | Mitigation |
|---------|------------|
| Binary tampering | SHA256 checksums in release notes |
| Supply chain | Lockfile (`package-lock.json`) in repo |
| API key exposure | OS keychain storage, never in config |
| Man-in-the-middle | HTTPS only, certificate pinning optional |
| Malicious updates | Signed releases, checksum verification |

### 12.2 Runtime Security

| Concern | Mitigation |
|---------|------------|
| Path traversal | Resolve and validate all paths |
| Command injection | Whitelist commands, no shell eval |
| Code execution | Require confirmation, timeout limits |
| File access | Respect `.gitignore`, sandbox to project |
| Network | HTTPS only, no insecure protocols |

---

*Document Version: 1.0.0*  
*Last Updated: 2026-06-12*
