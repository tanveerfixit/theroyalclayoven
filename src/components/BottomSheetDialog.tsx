import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface BottomSheetDialogProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: string;
  headerBadge?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Native <dialog> modal styled as a thumb-friendly bottom sheet on mobile
 * (24px top corners, sticky footer CTA, 90dvh max height) and a centered 16px-radius
 * modal on desktop. Follows modern-web-guidance `dialog` and `prevent-page-scroll-under-modal-dialog`.
 */
export const BottomSheetDialog: React.FC<BottomSheetDialogProps> = ({
  open,
  onClose,
  titleId,
  eyebrow,
  title,
  subtitle,
  headerBadge,
  footer,
  children,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Native close event sync + Safari fallback for `closedby="any"` light-dismiss
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      dialog.returnValue = '';
      onCloseRef.current();
    };

    dialog.addEventListener('close', handleNativeClose);

    // Light-dismiss fallback for browsers without <dialog closedby="any"> (e.g. Safari)
    let cleanupBackdrop: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e) && dialog.open) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      cleanupBackdrop = () => {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleNativeClose);
      cleanupBackdrop?.();
    };
  }, []);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="sheet-dialog bg-white text-brand-dark shadow-2xl border border-brand-dark/[0.08] p-0 m-0 sm:m-auto mt-auto mb-0 w-full max-w-none sm:max-w-lg rounded-t-3xl sm:rounded-2xl max-h-[92dvh] sm:max-h-[88dvh] overflow-hidden"
    >
      {/* Mobile Drag Handle */}
      <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
        <span className="w-10 h-1 rounded-full bg-brand-dark/15" />
      </div>

      {/* Sticky Header */}
      <div className="flex items-start justify-between gap-3 px-4 sm:px-6 pt-2.5 sm:pt-5 pb-3.5 border-b border-brand-dark/[0.08] shrink-0">
        <div className="min-w-0 space-y-1">
          {eyebrow && (
            <span className="text-[11px] font-bold text-brand-accent uppercase tracking-wider block">
              {eyebrow}
            </span>
          )}
          <h1 id={titleId} className="text-lg sm:text-xl font-bold text-brand-dark leading-snug flex items-center gap-2 flex-wrap">
            <span>{title}</span>
            {headerBadge}
          </h1>
          {subtitle && (
            <p className="text-xs sm:text-sm text-brand-muted leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="text-brand-muted hover:text-brand-dark p-2 rounded-full bg-brand-dark/[0.04] hover:bg-brand-dark/[0.08] transition-colors shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 space-y-4">
        {children}
      </div>

      {/* Sticky Thumb-Zone Footer */}
      {footer && (
        <div className="shrink-0 border-t border-brand-dark/[0.08] bg-white px-4 sm:px-6 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
          {footer}
        </div>
      )}
    </dialog>
  );
};
