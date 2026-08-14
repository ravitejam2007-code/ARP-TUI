# Security Policy

## Security Principles

ARPCODE is built with privacy and security as core design principles:
1. **Local-First Execution**: Local LLM providers (Ollama) keep all code and prompt data entirely on your machine.
2. **Sandbox Protection**: All file read/write operations enforce project root path-traversal safeguards (`safePath`).
3. **Execution Confirmation**: Dangerous shell commands require explicit interactive user confirmation before execution.
4. **Secret Scrubbing**: API keys, tokens, and authorization headers are encrypted at rest using AES-256-GCM and redacted from logs.

---

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 1.1.x   | :white_check_mark: |
| 1.0.x   | :x:                |

---

## Reporting Vulnerabilities

If you discover a security vulnerability in ARPCODE, please do **NOT** open a public issue.

Instead, please email security reports to `security@arpcode.dev` or submit a private report via GitHub Security Advisories.

### What to Include
- Detailed steps to reproduce the vulnerability.
- Proof-of-concept payload or script.
- Affected OS platform and Node.js version.

We will acknowledge receipt within 24 hours and provide regular status updates until fixed.
