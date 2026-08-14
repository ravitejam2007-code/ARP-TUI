import { resolve, relative, isAbsolute } from 'path';

let activeProjectRoot: string = resolve(process.cwd());

export class ProjectRootService {
  public static getRoot(): string {
    return activeProjectRoot;
  }

  public static setRoot(newRoot: string): string {
    const resolved = resolve(newRoot);
    activeProjectRoot = resolved;
    return activeProjectRoot;
  }

  public static validateRoot(targetPath: string): boolean {
    try {
      const resolved = resolve(targetPath);
      return resolved === activeProjectRoot || this.isInsideRoot(resolved);
    } catch {
      return false;
    }
  }

  public static isInsideRoot(inputPath: string): boolean {
    const absoluteRoot = resolve(activeProjectRoot);
    const resolved = resolve(absoluteRoot, inputPath);
    const rel = relative(absoluteRoot, resolved);
    return !rel.startsWith('..') && !isAbsolute(rel);
  }
}

export function getProjectRoot(): string {
  return ProjectRootService.getRoot();
}

export function setProjectRoot(newRoot: string): void {
  ProjectRootService.setRoot(newRoot);
}
