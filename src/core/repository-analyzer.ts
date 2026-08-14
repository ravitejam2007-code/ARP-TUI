import fs from 'fs';
import path from 'path';
import { getProjectRoot } from './project-root.js';
import { execa } from 'execa';

export interface RepositoryProfile {
  root: string;
  languages: string[];
  frameworks: string[];
  packageManager: string;
  entryPoints: string[];
  testFrameworks: string[];
  buildSystem: string;
  configFiles: string[];
  gitStatus: 'clean' | 'modified' | 'untracked' | 'unknown';
}

export class RepositoryAnalyzer {
  private static cachedProfile: { profile: RepositoryProfile; timestamp: number } | null = null;
  private static CACHE_TTL_MS = 10000; // 10 seconds cache

  public static async analyzeRepository(rootPath?: string): Promise<RepositoryProfile> {
    const root = rootPath || getProjectRoot();

    if (
      this.cachedProfile &&
      this.cachedProfile.profile.root === root &&
      Date.now() - this.cachedProfile.timestamp < this.CACHE_TTL_MS
    ) {
      return { ...this.cachedProfile.profile };
    }

    const languages = new Set<string>();
    const frameworks = new Set<string>();
    const testFrameworks = new Set<string>();
    const entryPoints: string[] = [];
    const configFiles: string[] = [];
    let packageManager = 'npm';
    let buildSystem = 'unknown';

    // Package manager lockfile detection
    if (fs.existsSync(path.join(root, 'pnpm-lock.yaml'))) packageManager = 'pnpm';
    else if (fs.existsSync(path.join(root, 'yarn.lock'))) packageManager = 'yarn';
    else if (fs.existsSync(path.join(root, 'bun.lockb'))) packageManager = 'bun';
    else if (fs.existsSync(path.join(root, 'package-lock.json'))) packageManager = 'npm';

    // Config files detection
    const potentialConfigs = [
      'package.json',
      'tsconfig.json',
      'eslint.config.js',
      '.eslintrc',
      '.eslintrc.json',
      'esbuild.config.js',
      'vite.config.ts',
      'vitest.config.ts',
      'next.config.js',
      'tailwind.config.js',
      'pyproject.toml',
      'Cargo.toml',
      'go.mod',
    ];

    for (const cfg of potentialConfigs) {
      if (fs.existsSync(path.join(root, cfg))) {
        configFiles.push(cfg);
      }
    }

    // Inspect package.json if present
    const pkgPath = path.join(root, 'package.json');
    if (fs.existsSync(pkgPath)) {
      languages.add('JavaScript');
      try {
        const raw = fs.readFileSync(pkgPath, 'utf-8');
        const pkg = JSON.parse(raw);
        const allDeps = {
          ...(pkg.dependencies || {}),
          ...(pkg.devDependencies || {}),
        };

        if (allDeps['typescript'] || fs.existsSync(path.join(root, 'tsconfig.json'))) {
          languages.add('TypeScript');
        }
        if (allDeps['react'] || allDeps['react-dom']) frameworks.add('React');
        if (allDeps['next']) frameworks.add('Next.js');
        if (allDeps['vue']) frameworks.add('Vue');
        if (allDeps['express']) frameworks.add('Express');
        if (allDeps['ink']) frameworks.add('Ink (Terminal UI)');
        if (allDeps['tailwindcss']) frameworks.add('Tailwind CSS');

        if (allDeps['vitest']) testFrameworks.add('Vitest');
        if (allDeps['jest']) testFrameworks.add('Jest');
        if (allDeps['mocha']) testFrameworks.add('Mocha');

        if (allDeps['esbuild'] || fs.existsSync(path.join(root, 'esbuild.config.js'))) buildSystem = 'esbuild';
        else if (allDeps['vite']) buildSystem = 'Vite';
        else if (allDeps['webpack']) buildSystem = 'Webpack';
        else if (languages.has('TypeScript')) buildSystem = 'tsc';

        if (pkg.main && fs.existsSync(path.join(root, pkg.main))) {
          entryPoints.push(pkg.main);
        }
      } catch {
        // Fallthrough if parsing fails
      }
    }

    // Search common entry points if empty
    const commonEntries = [
      'src/cli.ts',
      'src/index.ts',
      'src/main.ts',
      'src/index.js',
      'index.js',
      'src/app.ts',
      'main.py',
      'main.go',
    ];

    for (const entry of commonEntries) {
      if (fs.existsSync(path.join(root, entry)) && !entryPoints.includes(entry)) {
        entryPoints.push(entry);
      }
    }

    // Check git status
    let gitStatus: 'clean' | 'modified' | 'untracked' | 'unknown' = 'unknown';
    try {
      const res = await execa('git', ['status', '--porcelain'], { cwd: root, timeout: 3000 });
      if (res.stdout.trim() === '') {
        gitStatus = 'clean';
      } else {
        gitStatus = res.stdout.includes('??') ? 'untracked' : 'modified';
      }
    } catch {
      gitStatus = 'unknown';
    }

    const profile: RepositoryProfile = {
      root,
      languages: Array.from(languages),
      frameworks: Array.from(frameworks),
      packageManager,
      entryPoints,
      testFrameworks: Array.from(testFrameworks),
      buildSystem,
      configFiles,
      gitStatus,
    };

    this.cachedProfile = { profile, timestamp: Date.now() };
    return profile;
  }

  public static clearCache(): void {
    this.cachedProfile = null;
  }
}
