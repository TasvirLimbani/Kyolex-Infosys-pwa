// Created vs completed tasks per day, one pair of bars for each day.
export default function BarChart({ title, data }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.created, d.completed]));
  const bar = (n, kind) => (
    <span className="bar-col">
      <small>{n || ''}</small>
      <i className={kind} style={{ height: `${Math.max(3, (n / max) * 100)}px` }} />
    </span>
  );
  return (
    <figure className="chart">
      <figcaption className="card-head">
        <h3>{title}</h3>
        <span className="legend">
        <span><i className="dot created" /> Created</span>
        <span><i className="dot completed" /> Completed</span>
        </span>
      </figcaption>
      <div className="bars">
        {data.map((d, i) => {
          const day = new Date(d.date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short' });
          return (
            <div key={d.date} className="bar-day" style={{ '--i': i }} role="img" title={`${d.created} created, ${d.completed} completed`}
              aria-label={`${day}: ${d.created} created, ${d.completed} completed`}>
              <span className="bar-pair">{bar(d.created, 'created')}{bar(d.completed, 'completed')}</span>
              {day}
            </div>
          );
        })}
      </div>
    </figure>
  );
}
