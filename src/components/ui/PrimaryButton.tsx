import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface PrimaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  busy?: boolean;
}

/** Renders a consistent blue action button with a disabled loading state. */
export function PrimaryButton({ children, busy = false, className = '', ...props }: PrimaryButtonProps) {
  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary/90 focus:outline-none focus:ring-4 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      disabled={busy || props.disabled}
      {...props}
    >
      {busy ? 'Please wait…' : children}
    </button>
  );
}
