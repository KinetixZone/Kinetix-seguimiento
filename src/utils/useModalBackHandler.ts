import { useEffect, useRef } from 'react';

/**
 * Sincroniza el botón Atrás del navegador/Android y la tecla Escape con cualquier modal interno,
 * interceptando el evento antes de que cambie la pestaña principal detrás del modal.
 */
export function useModalBackHandler(isOpen: boolean, onClose: () => void): void {
  const isOpenRef = useRef(isOpen);
  const onCloseRef = useRef(onClose);
  const wasOpenRef = useRef(false);

  isOpenRef.current = isOpen;
  onCloseRef.current = onClose;

  useEffect(() => {
    if (isOpen && !wasOpenRef.current && typeof window !== 'undefined' && window.history?.pushState) {
      window.history.pushState({ kinetixInnerModal: true, ts: Date.now() }, '');
    }
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;

    const onPopState = (e: PopStateEvent) => {
      if (!isOpenRef.current) return;
      e.stopImmediatePropagation();
      onCloseRef.current();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpenRef.current) {
        e.stopImmediatePropagation();
        onCloseRef.current();
      }
    };

    window.addEventListener('popstate', onPopState, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('popstate', onPopState, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [isOpen]);
}
