'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';
import { money, prettyDate } from '@/lib/constants';
import TaskRow from '@/components/TaskRow';
import Hero, { MoneyFigure } from '@/components/Hero';
import Icon from '@/components/Icon';
import Skeleton from '@/components/Skeleton';

export default function PartyDetailPage({ params }) {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  // the party name is the id in the URL
  let name = params.id;
  try { name = decodeURIComponent(params.id); } catch {}

  const load = useCallback(() => {
    api(`/api/parties/${encodeURIComponent(name)}`).then(setData).catch((e) => setError(e.message));
  }, [name]);
  useEffect(load, [load]);

  if (error) return (
    <div className="page">
      <Link href="/reports" className="back-link"><Icon name="back" size={18} /> Reports</Link>
      <p className="form-error">{error}</p>
    </div>
  );
  if (!data) return <div className="page"><Skeleton hero label="Loading party" /></div>;

  const { party, summary, tasks } = data;

  return (
    <div className="page">
      <Hero>
        <Link href="/reports" className="back-link"><Icon name="back" size={18} /> Reports</Link>
        <div className="party-head">
          <h2>{party.name}</h2>
          {party.number && <a className="call-btn" href={`tel:${party.number}`}><Icon name="phone" size={16} /> {party.number}</a>}
        </div>
        <MoneyFigure label="Collected" collected={summary.collected} total={summary.totalAmount}
          foot={`${money(summary.outstanding)} outstanding of ${money(summary.totalAmount)} billed`} />
      </Hero>

      <div className="month-head">
        <h3>{summary.totalTasks} {summary.totalTasks === 1 ? 'task' : 'tasks'}</h3>
        {summary.lastDate && <span className="muted">Last on {prettyDate(summary.lastDate)}</span>}
      </div>
      {tasks.length === 0 ? (
        <div className="empty-block"><p>No tasks for this party yet.</p></div>
      ) : (
        <div className="task-list">
          {tasks.map((t, i) => <TaskRow key={t.id} task={t} index={i} onClick={() => router.push(`/tasks?task=${t.id}`)} />)}
        </div>
      )}
    </div>
  );
}
