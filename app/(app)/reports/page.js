'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/client';
import { money, prettyDate } from '@/lib/constants';
import Hero, { MoneyFigure } from '@/components/Hero';
import Icon from '@/components/Icon';
import Skeleton from '@/components/Skeleton';

export default function ReportsPage() {
  const [data, setData] = useState(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api('/api/parties').then(setData).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const rows = (data?.parties || []).filter((p) =>
    (p.name + ' ' + p.number).toLowerCase().includes(q.trim().toLowerCase())
  );

  return (
    <div className="page">
      <Hero>
        {data && (
          <MoneyFigure label={`Collected from ${data.parties.length} ${data.parties.length === 1 ? 'party' : 'parties'}`}
            collected={data.totals.collected} total={data.totals.totalAmount}
            foot={`${money(data.totals.outstanding)} outstanding of ${money(data.totals.totalAmount)} billed`} />
        )}
        <div className="search">
          <Icon name="search" size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search party or phone" aria-label="Search parties" />
        </div>
      </Hero>

      {error && <p className="form-error">{error}</p>}
      {!data ? (
        !error && <Skeleton label="Loading report" />
      ) : rows.length === 0 ? (
        <div className="empty-block">
          <p>{data.parties.length ? 'No party matches your search.' : 'No parties yet. A party appears here when you add a task for it.'}</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Party</th><th>Phone</th><th className="num">Tasks</th><th className="num">Billed</th>
                <th className="num">Collected</th><th className="num">Outstanding</th><th>Last task</th><th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {rows.map((p, i) => (
                <tr key={p.id} style={{ '--i': Math.min(i, 8) }}>
                  <td className="cell-title"><Link href={`/reports/${encodeURIComponent(p.id)}`} className="party-link">{p.name}</Link></td>
                  <td data-label="Phone"><a className="tel-link" href={`tel:${p.number}`}>{p.number}</a></td>
                  <td className="num" data-label="Tasks">{p.totalTasks}</td>
                  <td className="num" data-label="Billed">{money(p.totalAmount)}</td>
                  <td className="num pos" data-label="Collected">{money(p.collected)}</td>
                  <td className="num warn" data-label="Outstanding">{money(p.outstanding)}</td>
                  <td data-label="Last task">{p.lastDate ? prettyDate(p.lastDate) : '–'}</td>
                  <td className="row-actions">
                    <Link className="icon-btn" href={`/reports/${encodeURIComponent(p.id)}`} aria-label={`Open ${p.name}`}><Icon name="eye" size={18} /></Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
