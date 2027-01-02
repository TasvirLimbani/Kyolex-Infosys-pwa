'use client';
import { useCallback, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/client';
import { monthStr } from '@/lib/constants';
import { recall, remember } from '@/lib/store';

const STEP = 3; // months fetched together
const GAP = 24; // this many months in a row without a task means there is nothing older
const KEEP = 7 * 86400000; // look that far back again after a week

// '2027-01', -1 -> '2026-12'
function shift(month, by) {
  const n = Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - 1 + by;
  return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;
}
const tasksOf = (month) => api(`/api/tasks?month=${month}`).then((d) => d.tasks);

// Every task, newest month first, a few months at a time. Asking the API for all months at once
// returns only part of the tasks, while the list of a single month is complete.
// That partial list is still used to know from which month to which month to look.
// name: remember under this name where the tasks begin, so the empty months before it are not asked for every time.
export default function useAllTasks(name = '') {
  const [byMonth, setByMonth] = useState({});
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const at = useRef({ next: '', oldest: '', first: '', end: '', empty: 0, busy: false, done: false });

  const loadMore = useCallback(async (step = STEP) => {
    const s = at.current;
    if (s.busy || s.done) return;
    s.busy = true;
    setError('');
    try {
      const now = monthStr();
      const first = !s.next;
      if (first && name) {
        const saved = recall(name);
        if (saved?.month <= now && Date.now() - saved.at < KEEP) s.end = saved.month;
      }
      const months = Array.from({ length: s.empty >= STEP ? STEP * 2 : step }, (_, i) => shift(s.next || now, -i))
        .filter((m, i) => !i || !s.end || m >= s.end);
      const [known, ...lists] = await Promise.all([first ? api('/api/tasks').then((d) => d.tasks).catch(() => []) : [], ...months.map(tasksOf)]);
      const found = Object.fromEntries(months.map((m, i) => [m, lists[i]]));
      if (first) {
        // ignore broken dates such as 0000-00-00
        const dates = known.map((t) => String(t.date).slice(0, 7)).filter((m) => m >= '2015-01' && m <= shift(now, 12)).sort();
        s.oldest = dates[0] < now ? dates[0] : now;
        const later = [];
        for (let m = dates[dates.length - 1] || now; m > now; m = shift(m, -1)) later.push(m);
        (await Promise.all(later.map(tasksOf))).forEach((list, i) => { found[later[i]] = list; });
      }
      months.forEach((m) => {
        s.empty = found[m].length ? 0 : s.empty + 1;
        if (found[m].length) s.first = m;
      });
      s.next = shift(months[months.length - 1], -1);
      s.done = s.next < s.oldest && (s.empty >= GAP || Boolean(s.end && s.next < s.end));
      if (s.done && !s.end && s.first && name) remember(name, { month: s.first, at: Date.now() });
      setByMonth((b) => ({ ...b, ...found }));
      setStarted(true);
      setDone(s.done);
    } catch (e) {
      setError(e.message);
    } finally {
      s.busy = false;
    }
  }, [name]);

  // After a task was added, changed or deleted: read the months it can be in again.
  const refresh = useCallback(async (...tasks) => {
    const changed = tasks.filter(Boolean);
    const months = Object.keys(byMonth).filter((m) =>
      m === monthStr() || changed.some((t) => String(t.date).startsWith(m) || byMonth[m].some((x) => x.id === t.id)));
    try {
      const lists = await Promise.all(months.map(tasksOf));
      setByMonth((b) => ({ ...b, ...Object.fromEntries(months.map((m, i) => [m, lists[i]])) }));
    } catch (e) {
      setError(e.message);
    }
  }, [byMonth]);

  const tasks = useMemo(() => {
    if (!started) return null;
    const byId = new Map(Object.values(byMonth).flat().map((t) => [t.id, t]));
    return [...byId.values()].sort((a, b) => b.id - a.id);
  }, [byMonth, started]);

  return { tasks, done, error, loadMore, refresh };
}
