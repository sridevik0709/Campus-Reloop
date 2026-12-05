import React, { useEffect, useRef } from 'react';

/**
 * Accessible native <dialog> confirmation modal following Modern Web Guidance:
 * - No redundant role="dialog" or aria-modal
 * - Focus returns automatically to invoker on close
 * - Reset returnValue cleanly on close
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const val = dialog.returnValue;
    dialog.returnValue = '';
    if (val === 'confirm') {
      onConfirm?.();
    } else {
      onCancel?.();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="cr-dialog"
      aria-labelledby="confirm-dialog-title"
      onClose={handleClose}
      onCancel={(e) => {
        e.preventDefault();
        onCancel?.();
      }}
    >
      <div className="dialog-body">
        <h1 id="confirm-dialog-title" style={{ fontSize: '1.25rem' }}>
          {title}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>{message}</p>
        <form method="dialog" style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginBlockStart: '0.5rem' }}>
          <button type="submit" value="cancel" className="btn btn-ghost" autoFocus>
            {cancelLabel}
          </button>
          <button
            type="submit"
            value="confirm"
            className={`btn ${destructive ? 'btn-danger' : 'btn-primary'}`}
          >
            {confirmLabel}
          </button>
        </form>
      </div>
    </dialog>
  );
}
