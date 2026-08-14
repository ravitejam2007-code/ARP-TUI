# Development Guide — ARPCODE

This guide covers local development workflows, debugging, testing, and CI expectations for ARPCODE contributors.

---

## 🛠️ Local Environment & Build Pipeline

```bash
# Clone repository
git clone https://github.com/ravitejam2007-code/ARP-TUI.git
cd ARP-TUI

# Install dependencies (reproducible npm ci)
npm ci

# Run development build watcher
npm run dev

# Run full Vitest suite
npm test

# Typecheck with TypeScript
npm run typecheck

# Lint with ESLint
npm run lint

# Compile production bundle
npm run build
```

---

## 🐞 Debugging & Diagnostics

Enable verbose debug logging and stack trace output by passing `--debug`:

```bash
npx tsx src/cli.ts --debug
```

Or by setting the environment variable:

```bash
LOG_LEVEL=DEBUG npx tsx src/cli.ts
```

---

## 🧪 Quality Gates & CI

Every Pull Request must pass all 5 release quality gates before merge:
1. **Typecheck**: `npm run typecheck`
2. **Lint**: `npm run lint`
3. **Unit & Integration Tests**: `npm test`
4. **Production Build**: `npm run build`
5. **Build Artifact Verification**: `test -f dist/index.js`
