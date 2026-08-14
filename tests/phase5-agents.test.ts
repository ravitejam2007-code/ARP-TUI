import { describe, it, expect } from 'vitest';
import { AgentRoles } from '../src/core/agent-roles.js';

describe('Phase 5 — Specialized Agent Roles & Swarm Coordination', () => {
  it('should run Planner and return structured plan directive', async () => {
    const directive = await AgentRoles.runPlanner('Add user authentication', ['src/auth.ts']);

    expect(directive.task).toBe('Add user authentication');
    expect(directive.contextFiles).toContain('src/auth.ts');
  });

  it('should run Reviewer and return structured review report', async () => {
    const review = await AgentRoles.runReviewer(['src/auth.ts'], [
      { tool: 'write_file', success: true, data: 'File updated' },
    ]);

    expect(review.status).toBe('PASS');
    expect(review.testsRecommended.length).toBeGreaterThan(0);
  });

  it('should run Debugger and return targeted root cause diagnosis', async () => {
    const diagnosis = await AgentRoles.runDebugger(
      'TypeError: Cannot read properties of undefined',
      'at AuthService.login (src/auth/service.ts:42:15)'
    );

    expect(diagnosis.rootCause).toBeDefined();
    expect(diagnosis.affectedFiles.some(f => f.includes('src/auth/service.ts'))).toBe(true);
  });
});
