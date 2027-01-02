'use client';

// How good the internet is right now: 'ok', 'slow' or 'off'.
// navigator.onLine alone is not enough (Wi-Fi without internet counts as online), so a tiny file is fetched.
const SLOW = 1500; // ms for the tiny file; normally well under 300
const GIVE_UP = 10000;

let state = 'ok';
let running = null;
let timer = null;
const listeners = new Set();

export const connectionState = () => state;
export function onConnection(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function set(next) {
  clearTimeout(timer);
  // keep looking until it is good again
  if (next !== 'ok') timer = setTimeout(checkConnection, next === 'off' ? 3000 : 5000);
  if (next === state) return;
  state = next;
  listeners.forEach((fn) => fn());
}

async function measure() {
  const stop = new AbortController();
  const limit = setTimeout(() => stop.abort(), GIVE_UP);
  const start = performance.now();
  try {
    await fetch(`/manifest.json?t=${Date.now()}`, { method: 'HEAD', cache: 'no-store', signal: stop.signal });
    const weak = /2g/.test(navigator.connection?.effectiveType || '');
    return weak || performance.now() - start > SLOW ? 'slow' : 'ok';
  } catch {
    return 'off';
  } finally {
    clearTimeout(limit);
  }
}

// Measures the internet now and returns the new state.
export function checkConnection() {
  running ||= (async () => {
    let next = await measure();
    // one failed try can be a short drop, so look twice unless the phone itself says it is offline
    if (next === 'off' && state !== 'off' && navigator.onLine) {
      await new Promise((done) => setTimeout(done, 1000));
      next = await measure();
    }
    running = null;
    set(next);
    return next;
  })();
  return running;
}

// Resolves as soon as there is internet.
export const whenOnline = () =>
  new Promise((done) => {
    if (state !== 'off') return done();
    const stop = onConnection(() => {
      if (state === 'off') return;
      stop();
      done();
    });
  });
