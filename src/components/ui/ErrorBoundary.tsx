import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from './Button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Blanket Run ErrorBoundary caught:', error, info.componentStack);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-[var(--canvas)] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-[var(--surface)] border border-[var(--border)] rounded-[10px] p-6 space-y-4">
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-[6px] bg-[var(--danger-tint)] text-[var(--danger)] flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="space-y-1 min-w-0">
                <h1 className="font-display text-lg font-semibold text-[var(--ink)]">
                  The dispatch board paused
                </h1>
                <p className="text-sm text-[var(--ink-secondary)] leading-relaxed break-words">
                  {this.state.message}
                </p>
              </div>
            </div>
            <div className="pt-2 flex items-center justify-end gap-2">
              <Button variant="primary" onClick={this.handleRetry}>
                Retry
              </Button>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
