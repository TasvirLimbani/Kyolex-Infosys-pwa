// Grey cards shown while a list loads.
export default function Skeleton({ rows = 4, hero = false, label = 'Loading' }) {
  return (
    <div className="skeleton" role="status" aria-label={label}>
      {hero && <div className="hero sk-hero"><i /><i /><i /></div>}
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="sk-card" style={{ '--i': i }}><i /><i /><i /></div>
      ))}
    </div>
  );
}
