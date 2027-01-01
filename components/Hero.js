import CountUp from './CountUp';
import { money } from '@/lib/constants';

// Circuit lines from the logo, with a light running along them.
export function Traces({ className = '' }) {
  return (
    <svg className={`traces ${className}`} width="360" height="160" viewBox="0 0 360 160" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">
      <g className="trace-line">
        <path d="M360 24H322L292 54" /><circle cx="288" cy="58" r="6" />
        <path d="M360 84H318" /><circle cx="312" cy="84" r="6" />
        <path className="trace-low" d="M360 136H300L276 112H250" /><circle className="trace-low" cx="244" cy="112" r="6" />
      </g>
      <path className="trace-pulse" d="M360 24H322L292 54" />
      <path className="trace-pulse trace-low late" d="M360 136H300L276 112H250" />
    </svg>
  );
}

// Dark block at the top of every page.
export default function Hero({ children, lines = true, className = '' }) {
  return (
    <section className={`hero ${className}`}>
      {lines && <Traces />}
      {children}
    </section>
  );
}

// Big amount with a bar showing how much of the total is collected.
export function MoneyFigure({ label, collected, total, foot }) {
  const pct = total > 0 ? Math.min(100, Math.max(0, (collected / total) * 100)) : 0;
  return (
    <div className="figure">
      <p className="hero-label">{label}</p>
      <p className="hero-value"><CountUp value={collected} format={money} /></p>
      <div className="meter"><span style={{ width: `${pct}%` }} /></div>
      <p className="hero-label">{foot}</p>
    </div>
  );
}
