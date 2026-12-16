import type { ReactNode } from 'react';

interface PageHeadingProps {
  title: string;
  description: string;
  action?: ReactNode;
}

/** Displays a page title, short description, and optional primary action. */
export function PageHeading({ title, description, action }: PageHeadingProps) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-primary">Mint Stories</p>
        <h1 className="text-3xl font-bold tracking-tight text-ink">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/70">{description}</p>
      </div>
      {action}
    </div>
  );
}
