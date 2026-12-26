import { useEffect, useId, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface BottomSheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  cancelLabel?: string;
  confirmLabel?: string;
  onConfirm?: () => void;
  confirmDisabled?: boolean;
  resizable?: boolean;
  initialDetent?: 'medium' | 'large';
  children: ReactNode;
}

const DISMISS_THRESHOLD = 90;
const EXPAND_THRESHOLD = -50;

export function BottomSheet({
  open,
  title,
  onClose,
  cancelLabel = 'Hủy',
  confirmLabel,
  onConfirm,
  confirmDisabled = false,
  resizable = true,
  initialDetent = 'medium',
  children,
}: BottomSheetProps) {
  const titleId = useId();
  const [detent, setDetent] = useState<'medium' | 'large'>(initialDetent);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragStartRef = useRef<{ pointerId: number; startY: number } | null>(null);
  const didMoveRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    setDetent(initialDetent);
    setDragY(0);
    setIsDragging(false);
  }, [open, initialDetent]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  function handleHandlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest('.sheet-nav-btn')) return;
    dragStartRef.current = { pointerId: e.pointerId, startY: e.clientY };
    didMoveRef.current = false;
  }

  function handleHandlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const start = dragStartRef.current;
    if (!start || e.pointerId !== start.pointerId) return;
    const dy = e.clientY - start.startY;
    if (!didMoveRef.current && Math.abs(dy) > 6) {
      didMoveRef.current = true;
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    if (!didMoveRef.current) return;
    if (dy > 0) {
      setDragY(dy);
    } else if (resizable && detent === 'medium') {
      // Allow slight upward resistance drag toward large detent
      setDragY(Math.max(-90, dy * 0.65));
    } else {
      setDragY(Math.max(-24, dy * 0.25));
    }
  }

  function handleHandlePointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    const start = dragStartRef.current;
    if (!start || e.pointerId !== start.pointerId) return;
    dragStartRef.current = null;
    if (didMoveRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    setIsDragging(false);

    if (!didMoveRef.current) {
      setDragY(0);
      return;
    }

    if (dragY >= DISMISS_THRESHOLD) {
      setDragY(0);
      onClose();
    } else if (resizable && detent === 'medium' && dragY <= EXPAND_THRESHOLD) {
      setDetent('large');
      setDragY(0);
    } else if (resizable && detent === 'large' && dragY >= 52) {
      setDetent('medium');
      setDragY(0);
    } else {
      setDragY(0);
    }
  }

  function handleToggleDetent() {
    if (!resizable) return;
    setDetent((prev) => (prev === 'medium' ? 'large' : 'medium'));
  }

  const sheetClass = [
    'sheet-panel',
    resizable ? (detent === 'large' ? 'is-large' : 'is-medium') : '',
    isDragging ? 'is-dragging' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return createPortal(
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <div
        className={sheetClass}
        style={dragY !== 0 ? { transform: `translateY(${dragY}px)` } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="sheet-drag-zone"
          onPointerDown={handleHandlePointerDown}
          onPointerMove={handleHandlePointerMove}
          onPointerUp={handleHandlePointerUp}
          onPointerCancel={handleHandlePointerUp}
        >
          {resizable && (
            <button
              type="button"
              className="sheet-grabber-btn"
              onClick={handleToggleDetent}
              aria-label={
                detent === 'medium'
                  ? 'Mở rộng bảng lên kích thước lớn'
                  : 'Thu gọn bảng về kích thước vừa'
              }
            >
              <span className="sheet-grabber" aria-hidden="true" />
            </button>
          )}

          <div className="sheet-header sheet-header--triple">
            <button
              type="button"
              className="btn btn--plain sheet-nav-btn sheet-nav-btn--leading"
              onClick={onClose}
            >
              {cancelLabel}
            </button>
            <h2 id={titleId} className="sheet-title sheet-title--center">
              {title}
            </h2>
            {confirmLabel && onConfirm ? (
              <button
                type="button"
                className="btn btn--plain sheet-nav-btn sheet-nav-btn--trailing"
                onClick={onConfirm}
                disabled={confirmDisabled}
              >
                {confirmLabel}
              </button>
            ) : (
              <span className="sheet-nav-spacer" aria-hidden="true" />
            )}
          </div>
        </div>

        <div className="sheet-body">{children}</div>
      </div>
    </div>,
    document.body
  );
}
