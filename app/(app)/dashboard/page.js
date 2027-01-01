'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';
import { money, monthStr, todayStr, prettyMonth, prettyDate } from '@/lib/constants';
import BarChart from '@/components/BarChart';
import CountUp from '@/components/CountUp';
import Hero, { MoneyFigure } from '@/components/Hero';
import MonthPicker from '@/components/MonthPicker';
import Skeleton from '@/components/Skeleton';
import TaskRow from '@/components/TaskRow';
import { useUser } from '@/components/UserContext';

const SUMMARY = [
  { key: 'completed', label: 'Completed' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'pending', label: 'Pending' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function DashboardPage() {
  const user = useUser();
  const router = useRouter();
  const [month, setMonth] = useState(monthStr());
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true; // ignore a slow reply for a month that is no longer picked
    api(`/api/dashboard?today=${todayStr()}&month=${month}`)
      .then((d) => live && setData(d))
      .catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [month]);

  if (error) return <div className="page"><p className="form-error">{error}</p></div>;
  if (!data) return <div className="page"><Skeleton hero label="Loading overview" /></div>;

  const { stats, activity, monthly, recent } = data;

  return (
    <div className="page dash">
      <Hero>
        <p className="hero-hello">Hello, {user.name.split(' ')[0]}</p>
        <p className="hero-label">{prettyDate(todayStr())}</p>
        <MoneyFigure label="Total collected" collected={stats.totalCollected} total={stats.totalCollected + stats.outstanding}
          foot={`${money(stats.outstanding)} still to collect`} />
      </Hero>

      <section className="card pair">
        <div><b><CountUp value={stats.activeEmployees} /></b><span>Active employees</span></div>
        <div><b><CountUp value={stats.inProgress} /></b><span>Tasks in progress</span></div>
      </section>

      <section className="card month-card">
        <div className="card-head">
          <h3>{month === monthStr() ? 'This month' : prettyMonth(month)}</h3>
          <MonthPicker value={month} onChange={setMonth} />
        </div>
        <div className="triple">
          <div><b><CountUp value={monthly.total} /></b><span>Total tasks</span></div>
          <div className="tc-pending"><b><CountUp value={monthly.pending} /></b><span>Pending</span></div>
          <div className="tc-completed"><b><CountUp value={monthly.completed} /></b><span>Completed</span></div>
        </div>
        <div className="stack" aria-hidden="true">
          {SUMMARY.map((s) => <i key={s.key} className={`st-fill-${s.key}`} style={{ flexGrow: monthly[s.key] }} hidden={!monthly[s.key]} />)}
        </div>
        <ul className="month-rest">
          <li><i className="dot st-fill-in_progress" />In progress<b>{monthly.in_progress}</b></li>
          <li><i className="dot st-fill-cancelled" />Cancelled<b>{monthly.cancelled}</b></li>
        </ul>
      </section>

      <section className="card chart-card">
        {activity.length ? <BarChart title="Last 7 days" data={activity} /> : <p className="empty">No activity yet.</p>}
      </section>

      <section className="recent">
        <div className="month-head">
          <h3>Today&apos;s tasks</h3>
          <button className="link-btn" onClick={() => router.push('/tasks')}>View all tasks</button>
        </div>
        {recent.length === 0 ? (
          <div className="empty-block"><p>No tasks added today.</p></div>
        ) : (
          <div className="task-list">
            {recent.map((t, i) => <TaskRow key={t.id} task={t} index={i} onClick={() => router.push(`/tasks?task=${t.id}`)} />)}
          </div>
        )}
      </section>
    </div>
  );
}
