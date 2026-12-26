import { Component, Suspense, type ReactNode } from 'react';
import { LoadingState } from './LoadingState';

type Props = { children: ReactNode; label?: string };

// Keep the surrounding page usable if an individual section fails to render.
export class SectionBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  // Never expose exception details or private response data in the UI.
  static getDerivedStateFromError() {
    return { failed: true };
  }

  // Remount only the failed subtree on an explicit retry.
  render() {
    if (this.state.failed) return <ReadError message={'Could not display ' + (this.props.label || 'this page') + '.'}
      retry={() => this.setState({ failed: false })} />;
    return <Suspense fallback={<LoadingState />}>{this.props.children}</Suspense>;
  }
}

// Retry only the failed read. A write always needs an explicit form submission.
export function ReadError({ message, retry }: { message?: string; retry: () => void }) {
  return <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink/15 bg-white p-4 text-sm text-ink">
    <span>{message || 'Unable to load this section.'}</span>
    <button type="button" className="font-semibold text-primary underline" onClick={retry}>Retry</button>
  </div>;
}
