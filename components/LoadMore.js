'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Skeleton from './Skeleton';

export const PAGE = 15;

// How many rows of a list are on screen. Starts at 15 again whenever `view` (the filters) changes.
export function usePaged(view = '') {
  const [at, setAt] = useState({ view, shown: PAGE });
  const shown = at.view === view ? at.shown : PAGE;
  const more = useCallback(() => setAt({ view, shown: shown + PAGE }), [view, shown]);
  return [shown, more];
}

// Under a list: when it scrolls into view, grey shimmering cards turn into the next 15 rows.
// all (from useAllTasks): once every row is on screen, older months are fetched as well.
export default function LoadMore({ count, shown, onMore, all, one = 'task', many = 'tasks' }) {
  const ref = useRef(null);
  const waiting = shown < count; // rows that are here but not on screen yet
  const fetching = !waiting && all && !all.done;
  const { tasks, error, loadMore } = all || {};

  useEffect(() => {
    if (!waiting && (!fetching || error)) return;
    let timer;
    const seen = new IntersectionObserver((changes) => {
      // a busy phone reports several changes together, the newest one last
      if (!changes[changes.length - 1].isIntersecting) return;
      if (fetching) loadMore();
      else timer ||= setTimeout(onMore, 350);
    }, { rootMargin: fetching ? '600px' : '60px' });
    seen.observe(ref.current);
    return () => { seen.disconnect(); clearTimeout(timer); };
  }, [waiting, fetching, error, tasks, loadMore, onMore]); // after each step look again: the end of the list may still be on screen

  if (fetching && error) return <p className="form-error load-error">{error} <button className="link-btn" onClick={() => loadMore()}>Try again</button></p>;
  if (waiting || fetching) return <div ref={ref}><Skeleton rows={count ? 3 : 4} label={`Loading ${many}`} /></div>;
  return count > PAGE || (all && count > 0) ? <p className="list-end">That is all: {count} {count === 1 ? one : many}</p> : null;
}
