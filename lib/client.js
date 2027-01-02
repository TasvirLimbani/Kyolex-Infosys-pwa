'use client';
import { checkConnection, whenOnline } from './connection';

const WAIT = 4000; // a reply that takes longer than this gets the internet checked

// fetch that knows about the internet. Reading waits for the internet and goes on by itself.
// Saving is never repeated: the first try may have reached the server.
export async function request(url, opts = {}, lost = 'The internet connection was lost. Check if the change was saved before you try again.') {
  const reading = !opts.method || opts.method === 'GET';
  for (let tries = 1; ; ) {
    const late = setTimeout(checkConnection, WAIT);
    try {
      const res = await fetch(url, opts);
      const text = await res.text();
      let data = {};
      try { data = JSON.parse(text); } catch {}
      return { res, data };
    } catch {
      clearTimeout(late);
      const internet = await checkConnection();
      if (!reading) throw new Error(lost);
      if (internet === 'off') await whenOnline();
      else if (++tries > 3) throw new Error('Could not reach the server. Try again.');
    } finally {
      clearTimeout(late);
    }
  }
}

// request for client pages. On 401 it clears the cookie and sends the user to /login.
export async function api(url, opts = {}) {
  const { res, data } = await request(url, {
    ...opts,
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    body: opts.body && typeof opts.body !== 'string' ? JSON.stringify(opts.body) : opts.body,
  });
  if (res.status === 401) {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
    throw new Error('Session expired');
  }
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}
