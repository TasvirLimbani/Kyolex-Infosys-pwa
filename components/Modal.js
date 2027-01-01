'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon';

export default function Modal({ title, kicker, onClose, children, wide }) {
  const [closing, setClosing] = useState(false);
  const sheet = useRef(null);
  const timer = useRef(null);
  const latest = useRef(onClose);
  latest.current = onClose;

  // play the closing animation, then let the page remove the modal
  const close = useCallback(() => {
    if (timer.current) return;
    setClosing(true);
    timer.current = setTimeout(() => latest.current(), 180);
  }, []);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      clearTimeout(timer.current);
      timer.current = null;
    };
  }, [close]);

  // phones: pull the sheet down by its header to close it
  const from = useRef(null);
  const pulled = (e) => Math.max(0, e.clientY - from.current);
  function onPointerDown(e) {
    if (e.pointerType !== 'touch' || e.target.closest('button')) return;
    from.current = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e) {
    if (from.current !== null) sheet.current.style.translate = `0 ${pulled(e)}px`;
  }
  function onPointerEnd(e) {
    if (from.current === null) return;
    const far = e.type === 'pointerup' && pulled(e) > 90;
    from.current = null;
    if (far) close();
    else sheet.current.style.translate = '';
  }

  // Rendered on <body> so the page's own layout and animations can never clip or offset it.
  return createPortal(
    <div className={`modal-backdrop ${closing ? 'closing' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} ref={sheet} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd}>
          <div>
            {kicker && <p className="muted">{kicker}</p>}
            <h2>{title}</h2>
          </div>
          <button className="icon-btn" onClick={close} aria-label="Close"><Icon name="x" /></button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>,
    document.body
  );
}
