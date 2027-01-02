'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';
import { money, prettyDate } from '@/lib/constants';
import TaskRow from '@/components/TaskRow';
import Hero, { MoneyFigure } from '@/components/Hero';
import Icon from '@/components/Icon';
import LoadMore, { PAGE, usePaged } from '@/components/LoadMore';
import Skeleton from '@/components/Skeleton';
import useAllTasks from '@/components/useAllTasks';
import { keptParty, partiesOf, partyKey } from '@/components/useParties';
import { useUser } from '@/components/UserContext';

export default function PartyDetailPage({ params }) {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [shown, showMore] = usePaged();
  const user = useUser();

  // the party name is the id in the URL
  let name = params.id;
  try { name = decodeURIComponent(params.id); } catch {}

  const load = useCallback(() => {
    api(`/api/parties/${encodeURIComponent(name)}`).then(setData).catch((e) => setError(e.message));
  }, [name]);
  useEffect(load, [load]);

  // The API may leave tasks out (it stops at 20, or the name was typed a little differently):
  // then look through all the tasks for the rest.
  const cut = Boolean(data) &&
    (data.tasks.length >= 20 || Math.max(data.summary.totalTasks, keptParty(name)?.totalTasks || 0) > data.tasks.length);
  const all = useAllTasks(`oldest-${user.id}`);
  useEffect(() => { if (cut && !all.done && !all.error) all.loadMore(6); }, [cut, all.tasks, all.done, all.error, all.loadMore]);
  const tasks = useMemo(() => {
    const more = (all.tasks || []).filter((t) => partyKey(t.partyName) === partyKey(name));
    return [...new Map([...(data?.tasks || []), ...more].map((t) => [t.id, t])).values()].sort((a, b) => b.id - a.id);
  }, [data, all.tasks, name]);

  if (error) return (
    <div className="page">
      <Link href="/reports" className="back-link"><Icon name="back" size={18} /> Reports</Link>
      <p className="form-error">{error}</p>
    </div>
  );
  if (!data) return <div className="page"><Skeleton hero label="Loading party" /></div>;

  const { party } = data;
  const summary = (cut && all.done && partiesOf(tasks).get(partyKey(name))) || data.summary;

  return (
    <div className="page">
      <Hero>
        <Link href="/reports" className="back-link"><Icon name="back" size={18} /> Reports</Link>
        <div className="party-head">
          <h2>{party.name}</h2>
          {party.number && <a className="call-btn" href={`tel:${party.number}`}><Icon name="phone" size={16} /> {party.number}</a>}
        </div>
        {summary.totalAmount > 0 && (
          <MoneyFigure label="Collected" collected={summary.collected} total={summary.totalAmount}
            foot={`${money(summary.outstanding)} outstanding of ${money(summary.totalAmount)} billed`} />
        )}
      </Hero>

      <div className="month-head">
        <h3>{summary.totalTasks} {summary.totalTasks === 1 ? 'task' : 'tasks'}</h3>
        {summary.lastDate && <span className="muted">Last on {prettyDate(summary.lastDate)}</span>}
      </div>
      {tasks.length === 0 ? (
        <div className="empty-block"><p>No tasks for this party yet.</p></div>
      ) : (
        <>
          <div className="task-list">
            {tasks.slice(0, shown).map((t, i) => <TaskRow key={t.id} task={t} index={i % PAGE} onClick={() => router.push(`/tasks?task=${t.id}`)} />)}
          </div>
          <LoadMore count={tasks.length} shown={shown} onMore={showMore} all={cut ? all : null} />
        </>
      )}
    </div>
  );
}
