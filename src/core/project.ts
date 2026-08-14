import fs from 'fs/promises';
import path from 'path';

export interface ProjectProfile {
  name: string;
  type: 'node' | 'python' | 'rust' | 'go' | 'java' | 'unknown';
  framework?: string;
  language: string;
  dependencies: string[];
  buildSystem?: string;
  testRunner?: string;
  linter?: string;
  formatter?: string;
  entryPoints: string[];
}

interface PackageJson {
  name?: string;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

async function safeReadJson<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function listFiles(rootDir: string): Promise<string[]> {
  const entries: string[] = [];
  const stack = [rootDir];

  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) continue;

    const dirEntries = await fs.readdir(current, { withFileTypes: true });
    for (const entry of dirEntries) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist') continue;
        stack.push(fullPath);
      } else if (entry.isFile()) {
        entries.push(fullPath);
      }
    }
  }

  return entries;
}

export async function analyzeProject(rootDir: string): Promise<ProjectProfile> {
  const packageJson = await safeReadJson<PackageJson>(path.join(rootDir, 'package.json'));
  const pyproject = await safeReadJson<Record<string, unknown>>(path.join(rootDir, 'pyproject.json'));
  const goMod = await fs.readFile(path.join(rootDir, 'go.mod'), 'utf-8').catch(() => '');
  const cargoToml = await fs.readFile(path.join(rootDir, 'Cargo.toml'), 'utf-8').catch(() => '');
  const pomXml = await fs.readFile(path.join(rootDir, 'pom.xml'), 'utf-8').catch(() => '');

  const files = await listFiles(rootDir);
  const entryPoints = files.filter(file => /(^|\/)src\/(index|main|cli|app)\.(ts|tsx|js|jsx|py|rs|go)$/.test(file));

  let type: ProjectProfile['type'] = 'unknown';
  let language = 'unknown';
  let framework: string | undefined;
  let buildSystem: string | undefined;
  let testRunner: string | undefined;
  let linter: string | undefined;
  let formatter: string | undefined;

  if (packageJson) {
    type = 'node';
    language = 'TypeScript/JavaScript';
    buildSystem = 'npm';
    testRunner = packageJson.scripts?.test ? 'npm test' : undefined;
    linter = packageJson.scripts?.lint ? 'npm run lint' : undefined;
    formatter = packageJson.scripts?.format ? 'npm run format' : undefined;
    const deps = Object.keys({
      ...(packageJson.dependencies || {}),
      ...(packageJson.devDependencies || {}),
    });

    if (deps.includes('react') || deps.includes('@vitejs/plugin-react')) {
      framework = 'React';
    }
    if (deps.includes('next')) {
      framework = 'Next.js';
    }
    if (deps.includes('express')) {
      framework = 'Express';
    }
  } else if (pyproject) {
    type = 'python';
    language = 'Python';
    buildSystem = 'pip';
  } else if (goMod) {
    type = 'go';
    language = 'Go';
    buildSystem = 'go';
  } else if (cargoToml) {
    type = 'rust';
    language = 'Rust';
    buildSystem = 'cargo';
  } else if (pomXml) {
    type = 'java';
    language = 'Java';
    buildSystem = 'maven';
  }

  const dependencies = packageJson
    ? Object.keys({
        ...(packageJson.dependencies || {}),
        ...(packageJson.devDependencies || {}),
      })
    : [];

  return {
    name: path.basename(rootDir),
    type,
    framework,
    language,
    dependencies,
    buildSystem,
    testRunner,
    linter,
    formatter,
    entryPoints,
  };
}

export function generateAgentsMd(profile: ProjectProfile): string {
  const lines = [
    '# AGENTS.md',
    '',
    `- Project: ${profile.name}`,
    `- Type: ${profile.type}`,
    `- Language: ${profile.language}`,
    profile.framework ? `- Framework: ${profile.framework}` : '',
    profile.buildSystem ? `- Build System: ${profile.buildSystem}` : '',
    profile.testRunner ? `- Test Runner: ${profile.testRunner}` : '',
    '',
    '## Overview',
    '',
    `This project appears to be a ${profile.language} project with ${profile.type} conventions.`,
    '',
    '## Important Files',
    '',
    ...profile.entryPoints.map(file => `- ${file}`),
    '',
    '## Commands',
    '',
    profile.buildSystem ? `- Build: ${profile.buildSystem}` : '',
    profile.testRunner ? `- Test: ${profile.testRunner}` : '',
    profile.linter ? `- Lint: ${profile.linter}` : '',
    profile.formatter ? `- Format: ${profile.formatter}` : '',
    '',
    '## Notes',
    '',
    '- Prefer small, explicit changes.',
    '- Keep the project consistent with existing naming and structure.',
    '- Verify with the relevant build/test commands before finishing.',
    '',
  ];

  return lines.filter(line => line !== '').join('\n');
}
