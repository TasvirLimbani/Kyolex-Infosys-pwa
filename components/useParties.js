'use client';
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/client';
import useAllTasks from './useAllTasks';
import { useUser } from './UserContext';

// 'Om  traders ' and 'Om Traders' are the same party
export const partyKey = (name) => String(name).trim().replace(/\s+/g, ' ').toLowerCase();

// The figures of every party in these tasks (newest task first), as a Map by partyKey.
export function partiesOf(tasks) {
  const map = new Map();
  tasks.forEach((t) => {
    const key = partyKey(t.partyName);
    if (!key) return;
    if (!map.has(key)) map.set(key, { id: t.partyName, name: t.partyName.trim(), number: '', totalTasks: 0, totalAmount: 0, collected: 0, outstanding: 0, lastDate: '' });
    const p = map.get(key);
    p.number ||= t.partyNumber;
    p.totalTasks += 1;
    if (t.status !== 'cancelled') p.totalAmount += t.amount;
    if (t.status === 'completed') p.collected += t.amount;
    if (t.status === 'pending' || t.status === 'in_progress') p.outstanding += t.amount;
    if (t.date > p.lastDate) p.lastDate = t.date;
  });
  return map;
}

let kept = null; // the complete list, until the app is closed or the user signs out
export const keptParty = (name) => kept?.get(partyKey(name));

// Every party. The report of the API stops at 20 parties, so its list is completed from the tasks.
// quick: names and numbers are enough, so once the list was complete only the newest tasks are read again.
export default function useParties({ quick = false } = {}) {
  const user = useUser();
  const [report, setReport] = useState(null);
  const all = useAllTasks(`oldest-${user.id}`);
  const { tasks, done, error, loadMore } = all;

  useEffect(() => {
    api('/api/parties').then((d) => setReport(d.parties)).catch(() => setReport([]));
  }, []);
  useEffect(() => {
    if (done || error || (quick && kept && tasks)) return;
    loadMore(quick && kept ? 1 : 6);
  }, [quick, tasks, done, error, loadMore]);

  const parties = useMemo(() => {
    if (!report && !tasks && !kept) return null;
    const found = partiesOf(tasks || []);
    const listed = new Map((report || []).map((p) => [partyKey(p.name), p]));
    // while tasks are still coming in their figures are too low, so the other lists go first
    const map = done ? new Map([...listed, ...found]) : new Map([...found, ...(kept || []), ...listed]);
    if (done && report) kept = map;
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [report, tasks, done]);

  return { parties, complete: done || Boolean(quick && kept), all };
}
