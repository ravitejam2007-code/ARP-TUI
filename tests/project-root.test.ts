import { describe, it, expect } from 'vitest';
import { ProjectRootService } from '../src/core/project-root.js';
import path from 'path';

describe('ProjectRootService Unit Tests', () => {
  it('returns process.cwd by default', () => {
    const root = ProjectRootService.getRoot();
    expect(root).toBe(path.resolve(process.cwd()));
  });

  it('updates and validates root directory correctly', () => {
    const original = ProjectRootService.getRoot();
    const newRoot = path.resolve(original, 'src');
    
    ProjectRootService.setRoot(newRoot);
    expect(ProjectRootService.getRoot()).toBe(newRoot);

    expect(ProjectRootService.isInsideRoot('components/App.tsx')).toBe(true);
    expect(ProjectRootService.isInsideRoot('../../etc/passwd')).toBe(false);

    // Restore root
    ProjectRootService.setRoot(original);
  });
});
