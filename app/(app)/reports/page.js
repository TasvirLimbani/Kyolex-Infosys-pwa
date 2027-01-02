'use client';
import { useState } from 'react';
import Link from 'next/link';
import { money, initialsOf, shortDate } from '@/lib/constants';
import CountUp from '@/components/CountUp';
import Hero, { MoneyFigure } from '@/components/Hero';
import Icon from '@/components/Icon';
import LoadMore, { PAGE, usePaged } from '@/components/LoadMore';
import Skeleton from '@/components/Skeleton';
import useParties from '@/components/useParties';

const sum = (list, key) => list.reduce((s, p) => s + p[key], 0);
const tasksText = (n) => `${n} ${n === 1 ? 'task' : 'tasks'}`;

// The money part is only there for parties that have an amount.
function PartyCard({ party: p, index }) {
  return (
    <article className="party-card" style={{ '--i': Math.min(index, 8) }}>
      <span className="avatar avatar-dark">{initialsOf(p.name)}</span>
      <div className="party-main">
        <h3><Link href={`/reports/${encodeURIComponent(p.id)}`} className="party-link">{p.name}</Link></h3>
        <p className="task-meta">{tasksText(p.totalTasks)}{p.lastDate && `, last on ${shortDate(p.lastDate)}`}</p>
      </div>
      {p.number && (
        <a className="call-round" href={`tel:${p.number.replace(/[^\d+]/g, '')}`} aria-label={`Call ${p.name}`} title={`Call ${p.number}`}><Icon name="phone" size={18} /></a>
      )}
      {p.totalAmount > 0 && (
        <div className="party-money">
          <div className="party-meter"><span style={{ width: `${Math.min(100, (p.collected / p.totalAmount) * 100)}%` }} /></div>
          <p><span><b className="pos">{money(p.collected)}</b> collected</span><span><b className="warn">{money(p.outstanding)}</b> to collect</span></p>
        </div>
      )}
    </article>
  );
}

export default function ReportsPage() {
  const { parties, complete, all } = useParties();
  const [q, setQ] = useState('');
  const [shown, showMore] = usePaged(q);

  const list = parties || [];
  const billed = sum(list, 'totalAmount');
  const rows = list.filter((p) =>
    (p.name + ' ' + p.number).toLowerCase().includes(q.trim().toLowerCase())
  );

  return (
    <div className="page">
      {/* the figures blink softly until every party is in */}
      <Hero className={complete ? '' : 'checking'}>
        {parties && (billed > 0 ? (
          <MoneyFigure label={`Collected from ${list.length} ${list.length === 1 ? 'party' : 'parties'}`}
            collected={sum(list, 'collected')} total={billed}
            foot={`${money(sum(list, 'outstanding'))} outstanding of ${money(billed)} billed`} />
        ) : (
          <div className="figure">
            <p className="hero-label">{list.length === 1 ? 'Party' : 'Parties'}</p>
            <p className="hero-value"><CountUp value={list.length} /></p>
            <p className="hero-label">{tasksText(sum(list, 'totalTasks'))} in total</p>
          </div>
        ))}
        <div className="search">
          <Icon name="search" size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search party or phone" aria-label="Search parties" />
        </div>
      </Hero>

      {!parties ? (
        <Skeleton label="Loading report" />
      ) : rows.length === 0 && complete ? (
        <div className="empty-block">
          <p>{list.length ? 'No party matches your search.' : 'No parties yet. A party appears here when you add a task for it.'}</p>
        </div>
      ) : (
        <>
          <div className="party-cards">
            {rows.slice(0, shown).map((p, i) => <PartyCard key={p.id} party={p} index={i % PAGE} />)}
          </div>
          <LoadMore count={rows.length} shown={shown} onMore={showMore} all={all} one="party" many="parties" />
        </>
      )}
    </div>
  );
}
