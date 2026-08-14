import path from 'path';

export class DependencyGraph {
  private importsMap: Map<string, Set<string>> = new Map();
  private dependentsMap: Map<string, Set<string>> = new Map();

  private normalizeFilePath(filePath: string): string {
    const norm = filePath.replace(/\\/g, '/').toLowerCase();
    return norm.replace(/\.(ts|js|tsx|jsx)$/, '');
  }

  public addFileDependencies(file: string, rawImports: string[]): void {
    const normalizedFile = this.normalizeFilePath(file);
    const resolvedImports = new Set<string>();

    for (const raw of rawImports) {
      if (raw.startsWith('.')) {
        const resolved = this.normalizeFilePath(path.normalize(path.join(path.dirname(file), raw)));
        resolvedImports.add(resolved);

        const deps = this.dependentsMap.get(resolved) || new Set();
        deps.add(normalizedFile);
        this.dependentsMap.set(resolved, deps);
      }
    }

    this.importsMap.set(normalizedFile, resolvedImports);
  }

  public getDependencies(file: string): string[] {
    const norm = this.normalizeFilePath(file);
    const deps = this.importsMap.get(norm);
    return deps ? Array.from(deps) : [];
  }

  public getDependents(file: string): string[] {
    const norm = this.normalizeFilePath(file);
    const dependents = this.dependentsMap.get(norm);
    return dependents ? Array.from(dependents) : [];
  }

  public getImpactedFiles(file: string, depth = 2): string[] {
    const impacted = new Set<string>();
    const queue: Array<{ file: string; currentDepth: number }> = [{ file: this.normalizeFilePath(file), currentDepth: 0 }];

    while (queue.length > 0) {
      const item = queue.shift()!;
      if (item.currentDepth >= depth) continue;

      const direct = this.getDependents(item.file);
      for (const dep of direct) {
        if (!impacted.has(dep)) {
          impacted.add(dep);
          queue.push({ file: dep, currentDepth: item.currentDepth + 1 });
        }
      }
    }

    return Array.from(impacted);
  }

  public clear(): void {
    this.importsMap.clear();
    this.dependentsMap.clear();
  }
}
