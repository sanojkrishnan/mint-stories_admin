import { useEffect, useRef, type ReactNode } from 'react';
import { InlineNotice } from './InlineNotice';
import { PrimaryButton } from './PrimaryButton';

interface DialogProps {
  title: string;
  children: ReactNode;
  busy: boolean;
  onDismiss: () => void;
}

/** Opens a native modal with keyboard focus contained inside the page. */
export function CatalogueDialog({ title, children, busy, onDismiss }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  // Restore focus to the opener on unmount.
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    // Close the modal during cleanup.
    return () => element.close();
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby="dialog-title"
      // Allow Escape only when a request is not pending.
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onDismiss();
      }}
      className="m-auto w-[min(28rem,92vw)] rounded-2xl bg-white p-6 text-ink backdrop:bg-ink/40">
      <h2 id="dialog-title" className="mb-5 text-xl font-bold">{title}</h2>
      {children}
    </dialog>
  );
}

/** Requires explicit confirmation before deleting a named catalogue record. */
export function DeleteDialog({ name, error, onConfirm, ...props }: Omit<DialogProps, 'title' | 'children'> & {
  name: string;
  error?: string;
  onConfirm: () => void;
}) {
  return (
    <CatalogueDialog {...props} title="Confirm deletion">
      <p className="mb-4 wrap-anywhere">Delete <strong>{name}</strong>? This cannot be undone.</p>
      {error && <InlineNotice>{error}</InlineNotice>}
      <div className="mt-6 flex justify-end gap-3">
        <button className="secondary" disabled={props.busy} onClick={props.onDismiss}>Cancel</button>
        <PrimaryButton busy={props.busy} onClick={onConfirm}>Delete</PrimaryButton>
      </div>
    </CatalogueDialog>
  );
}
