import { useEffect, useRef } from 'react';

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Keep it',
  confirmVariant = 'danger',
  busy = false,
  error = '',
  onConfirm,
  onClose,
}) {
  const cancelButtonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    cancelButtonRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e) {
      if (e.key === 'Escape' && !busy) {
        onClose();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, busy, onClose]);

  if (!open) return null;

  const confirmStyle =
    confirmVariant === 'danger'
      ? 'bg-[#C82828] text-white hover:bg-[#a61d1d]'
      : 'bg-[#111111] text-white hover:bg-[#2a2a2a]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/60 p-4 backdrop-blur-xs"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-desc"
        className="w-full max-w-md rounded-[28px] border-2 border-[#111111] bg-[#F4F4F0] p-6 text-[#111111] shadow-xl"
      >
        <h2
          id="confirm-dialog-title"
          className="font-display text-2xl font-extrabold leading-tight"
        >
          {title}
        </h2>
        <p
          id="confirm-dialog-desc"
          className="mt-2.5 text-sm font-medium leading-relaxed text-[#444444]"
        >
          {description}
        </p>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-2xl border-2 border-[#C82828] bg-[#FFE4E6] px-4 py-2.5 text-xs font-bold text-[#4C0519]"
          >
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            ref={cancelButtonRef}
            type="button"
            disabled={busy}
            onClick={onClose}
            className="min-h-[44px] cursor-pointer rounded-full border-2 border-[#111111]/20 bg-white px-5 py-2 text-sm font-extrabold text-[#111111] transition-colors hover:border-[#111111] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`min-h-[44px] cursor-pointer rounded-full px-5 py-2 text-sm font-extrabold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${confirmStyle}`}
          >
            {busy ? 'Cancelling...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}