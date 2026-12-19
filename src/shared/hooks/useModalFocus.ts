'use client';

import { useEffect, useRef } from 'react';

const openPanels: HTMLElement[] = [];
const focusableSelector = 'a[href], button, input, select, textarea, [tabindex]';

export function useModalFocus(open: boolean, onClose: () => void) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;

    const trigger = document.activeElement;
    panel.inert = false;
    openPanels.push(panel);

    const isTopPanel = () => openPanels.at(-1) === panel;
    const focusInitial = () => {
      const target = panel.querySelector<HTMLElement>('[data-modal-initial-focus]') ?? panel;
      target.focus({ preventScroll: true });
    };

    const handleFocus = (event: FocusEvent) => {
      if (isTopPanel() && event.target instanceof Node && !panel.contains(event.target)) {
        focusInitial();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTopPanel() || event.defaultPrevented) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
        return;
      }

      if (event.key !== 'Tab') return;
      const controls = Array.from(panel.querySelectorAll<HTMLElement>(focusableSelector))
        .filter(control => control.tabIndex >= 0 && !control.matches(':disabled') &&
          control.getClientRects().length > 0 && getComputedStyle(control).visibility === 'visible');
      const first = controls[0];
      const last = controls.at(-1);
      const active = document.activeElement;
      const outsideTabOrder = !controls.some(control => control === active);

      if (outsideTabOrder || active === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last ?? panel : first ?? panel).focus();
      }
    };

    document.addEventListener('focusin', handleFocus);
    document.addEventListener('keydown', handleKeyDown);
    focusInitial();

    return () => {
      document.removeEventListener('focusin', handleFocus);
      document.removeEventListener('keydown', handleKeyDown);
      const wasTopPanel = isTopPanel();
      openPanels.splice(openPanels.indexOf(panel), 1);
      panel.inert = true;
      if (wasTopPanel && trigger instanceof HTMLElement && trigger.isConnected) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, [open]);

  return panelRef;
}
