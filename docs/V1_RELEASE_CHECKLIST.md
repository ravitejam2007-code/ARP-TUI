# ARPCODE TUI v1.0.0 — Release Checklist

This release checklist tracks the official release process for **ARPCODE TUI v1.0.0**.

> [!IMPORTANT]
> **Strict Gate Policy**: Checklist items must NOT be marked complete until all corresponding commands have been executed and passed cleanly without errors.

---

## 1. Metadata & Repository Identifiers

- [x] `package.json` package name is `arp-code` and version is `1.0.0`.
- [x] Repository URLs match official repository (`https://github.com/ravitejam2007-code/ARP-TUI`).
- [x] Executable binaries defined in `package.json`: `arpcode`, `arp-code`, and `arp-tui`.
- [x] License set to `MIT` and author set to `ARPCODE Contributors`.

## 2. Code Cleanliness & Placeholder Audit

- [x] Zero `your-username/arp-code` placeholders in tracked files.
- [x] Audit `TODO`, `FIXME`, and `PLACEHOLDER` tags across codebase.
- [x] No temporary debug statements or scratch files committed.

## 3. Quality Gates (Typecheck, Lint, Test, Build)

- [x] **Typecheck**: `npm run typecheck` passes with zero TypeScript errors.
- [x] **Linting**: `npm run lint` passes with zero ESLint errors/warnings.
- [x] **Test Suite**: `npm test` passes 100% of unit/integration test suites (39 files, 124 tests).
- [x] **Build**: `npm run build` compiles clean bundle to `dist/`.

## 4. Dependency & Vulnerability Audit

- [x] `npm audit` production audit reports 0 vulnerabilities (`npm audit --omit=dev`).
- [x] `package-lock.json` up to date and in sync with `package.json`.

## 5. Dist Asset Verification

- [x] Production build artifact `dist/index.js` exists and is non-empty (2.36 MB).
- [x] Entry point is executable (`#!/usr/bin/env node` present).
- [x] Source maps and bundled assets created correctly.

## 6. Secrets & Environment Scrubbing

- [x] No API keys, credentials, or private secrets in source control.
- [x] `.env` and `.env.local` excluded from repository and package.
- [x] `SECURITY.md` guidelines enforced across all components.

## 7. Packaging Allowlist

- [x] `package.json` `files` array specifies explicit allowlist (`dist`, `LICENSE`, `README.md`, `CHANGELOG.md`, `ROADMAP.md`).
- [x] Tests (`tests/`), source TS (`src/`), `.github/`, and dev configuration excluded from published tarball.

## 8. Tarball Dry-Run & Full Build Inspection

- [x] `npm pack --dry-run` output verified for unexpected files or missing assets (7 files total).
- [x] Tarball package size is within expected bounds (1.4 MB packed, 6.2 MB unpacked).

## 9. Clean Environment Installation Test

- [x] `npm pack` generates valid tarball (`arp-code-1.0.0.tgz`).
- [x] `npm install -g ./arp-code-1.0.0.tgz` completes cleanly without installation errors.

## 10. CLI Smoke Test & Runtime Verification

- [x] `arp-tui --help` displays expected help output and available commands.
- [x] `arp-tui --version` outputs `ARPCODE TUI v1.0.0`.
- [x] `arp-code --help` binary alias functions correctly.
- [x] `arpcode --help` binary alias functions correctly.
- [x] `arp-tui` TUI application launches and renders correctly.

## 11. Documentation & Release Notes Alignment

- [x] `docs/releases/v1.0.0.md` created with comprehensive release notes.
- [x] `README.md` installation instructions verified and updated.
- [x] `CONTRIBUTING.md` and `docs/development.md` verified.
- [x] `CHANGELOG.md` updated with v1.0.0 entry.

## 12. Tagging, Commit, & Release Push Sequence

- [x] `git status` clean.
- [x] `git diff --check` passes with no whitespace errors.
- [x] `git log -1` verified.
- [x] Release commit created: `git commit -m "chore: prepare v1.0.0 release"`.
- [x] Git tag created: `git tag -a v1.0.0 -m "Release v1.0.0"`.
- [x] Pushed main branch and release tag: `git push origin main && git push origin v1.0.0`.
