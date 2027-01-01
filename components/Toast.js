'use client';
import { useEffect } from 'react';
import Icon from './Icon';

// Short "saved" message with a drawn tick. toast: { text } (a new object shows it again).
export default function Toast({ toast, onDone }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDone, 2400);
    return () => clearTimeout(t);
  }, [toast, onDone]);

  return (
    <div className="toast-wrap" role="status">
      {toast && <div className="toast"><span className="toast-tick"><Icon name="tick" size={18} /></span>{toast.text}</div>}
    </div>
  );
}
