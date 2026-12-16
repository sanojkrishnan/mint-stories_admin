import type { ReactNode } from 'react';

interface InlineNoticeProps {
  children: ReactNode;
}

/** Shows an accessible inline notice using the brand color palette. */
export function InlineNotice({ children }: InlineNoticeProps) {
  return (
    <div role="alert" className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-ink">
      {children}
    </div>
  );
}
