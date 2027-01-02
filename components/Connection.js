'use client';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { checkConnection, connectionState, onConnection } from '@/lib/connection';
import { Traces } from './Hero';
import Toast from './Toast';

function Signal({ size }) {
  return (
    <svg className="signal" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M8.5 16.1a5 5 0 017 0" />
      <path d="M5 12.6a10 10 0 0114 0" />
      <path d="M1.5 9a15 15 0 0121 0" />
      <circle cx="12" cy="19.5" r="1" fill="currentColor" />
    </svg>
  );
}

// A real <dialog>, so it lies over an open form and the form is still there, as typed, afterwards.
function OffScreen() {
  const ref = useRef(null);
  const [trying, setTrying] = useState(false);

  useEffect(() => {
    const el = ref.current;
    const open = () => { if (!el.open) el.showModal ? el.showModal() : el.setAttribute('open', ''); };
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation(); // must not close the form below
    };
    open();
    el.addEventListener('keydown', onKey);
    el.addEventListener('close', open); // the phone's back button closes dialogs
    return () => {
      el.removeEventListener('keydown', onKey);
      el.removeEventListener('close', open);
      if (el.open && el.close) el.close();
    };
  }, []);

  async function retry() {
    setTrying(true);
    // long enough to see that something was tried
    await Promise.all([checkConnection(), new Promise((done) => setTimeout(done, 700))]);
    setTrying(false);
  }

  return (
    <dialog className="off-screen" ref={ref} aria-labelledby="off-title" aria-describedby="off-text">
      <Traces />
      <Traces className="traces-flip" />
      <div className="off-body">
        <span className="off-mark"><Signal size={64} /></span>
        <h2 id="off-title">No internet connection</h2>
        <p id="off-text">Turn on mobile data or Wi-Fi. The app continues by itself when the internet is back.</p>
        <button className="btn btn-primary" onClick={retry} disabled={trying}>{trying ? 'Checking...' : 'Try again'}</button>
      </div>
    </dialog>
  );
}

// Full screen when the internet is off, a small message when it is slow.
export default function Connection() {
  const state = useSyncExternalStore(onConnection, connectionState, () => 'ok');
  const [toast, setToast] = useState(null);
  const hideToast = useCallback(() => setToast(null), []);
  const before = useRef(state);

  useEffect(() => {
    const check = () => { checkConnection(); };
    const onShow = () => { if (!document.hidden && connectionState() !== 'ok') check(); };
    window.addEventListener('offline', check);
    window.addEventListener('online', check);
    document.addEventListener('visibilitychange', onShow);
    navigator.connection?.addEventListener?.('change', check);
    if (!navigator.onLine) check();
    return () => {
      window.removeEventListener('offline', check);
      window.removeEventListener('online', check);
      document.removeEventListener('visibilitychange', onShow);
      navigator.connection?.removeEventListener?.('change', check);
    };
  }, []);

  useEffect(() => {
    if (before.current === 'off' && state !== 'off') setToast({ text: 'Back online' });
    before.current = state;
  }, [state]);

  return (
    <>
      {state === 'off' && <OffScreen />}
      <div className="slow-wrap" role="status">
        {state === 'slow' && <p className="slow-note"><Signal size={20} />Internet is slow, please wait</p>}
      </div>
      <Toast toast={toast} onDone={hideToast} />
    </>
  );
}
