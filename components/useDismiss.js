'use client';
import { useEffect, useRef } from 'react';

// Closes a popover on a tap outside or on Escape (without also closing the modal around it).
// Spread the returned props on the popover's wrapper.
export default function useDismiss(open, close) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e) => !ref.current?.contains(e.target) && close();
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  });
  function onKeyDown(e) {
    if (e.key !== 'Escape' || !open) return;
    e.nativeEvent.stopImmediatePropagation();
    e.stopPropagation();
    close();
  }
  return { ref, onKeyDown };
}
