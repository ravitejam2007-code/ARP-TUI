import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Box, Text } from 'ink';
import { CrashDiagnostics } from '../utils/crash-diagnostics.js';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public override state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    CrashDiagnostics.createReport(error, 'APPLICATION_ERROR');
    void errorInfo;
  }

  public override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <Box flexDirection="column" borderStyle="single" borderColor="red" padding={1} margin={1}>
          <Text bold color="red">
            ⚠️ Application Error Caught by Boundary
          </Text>
          <Text color="gray">
            {this.state.error?.message || 'An unexpected error occurred.'}
          </Text>
          <Box marginTop={1}>
            <Text color="yellow">
              Press Ctrl+C to exit or run /clear to reset state.
            </Text>
          </Box>
        </Box>
      );
    }

    return this.props.children;
  }
}
