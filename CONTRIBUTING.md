# Contributing to ARPCODE

Thank you for your interest in contributing to ARPCODE! This guide outlines our development environment, coding standards, pull request workflow, and testing requirements.

---

## 🚀 Quick Start & Development Setup

### Prerequisites
- Node.js >= 20.0.0
- npm >= 10.0.0

### Setup
```bash
# Clone repository
git clone https://github.com/ravitejam2007-code/ARP-TUI.git
cd ARP-TUI

# Install dependencies deterministically
npm ci

# Run in development mode
npm run dev

# Run test suite
npm test

# Typecheck and lint
npm run typecheck
npm run lint
```

---

## 📐 Code Style & Guidelines

1. **TypeScript Strict Mode**: No `any` types unless strictly necessary and documented.
2. **Phase 0 Safety Guarantees**: Never bypass or weaken path-traversal safeguards (`safePath`), execution confirmation prompts (`confirmation.ts`), or security sanitizers (`sanitizeCommand`).
3. **Phase 1 Architecture**: Follow existing dispatcher, provider factory, tool manager, and Zustand state conventions.
4. **Phase 2 Reliability**: Standardize errors using `AppError` subclasses and central `normalizeError()`.

---

## 🧪 Testing Requirements

All PRs must include relevant unit/integration tests and pass all quality gates:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

---

## 🔀 Pull Request Process

1. Create a feature branch from `main`: `git checkout -b feature/my-feature`.
2. Ensure code passes all local verification scripts.
3. Commit with concise messages (e.g. `feat: add AST snippet context extraction`).
4. Submit a Pull Request targeting `main`. CI will automatically run all quality gates.

---

## 🔒 Security Reporting

For security vulnerabilities, please refer to our [Security Policy](SECURITY.md). Never publicly expose secrets or vulnerabilities in GitHub Issues.
