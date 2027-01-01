'use client';
import { useState } from 'react';
import { monthStr, prettyMonth } from '@/lib/constants';
import Icon from './Icon';
import useDismiss from './useDismiss';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Month dropdown drawn by the app: <input type="month"> does not exist in every browser.
// value: '2027-01', or '' for all months (only when allowAll is set).
export default function MonthPicker({ value, onChange, allowAll = false }) {
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(0);
  const pop = useDismiss(open, () => setOpen(false));

  function toggle() {
    setYear(Number((value || monthStr()).slice(0, 4)));
    setOpen((o) => !o);
  }
  function pick(m) {
    setOpen(false);
    onChange(m);
  }

  return (
    <div className="month-pick" {...pop}>
      <button type="button" className={`chip month-btn ${value && allowAll ? 'chip-on' : ''}`} onClick={toggle} aria-expanded={open} aria-haspopup="dialog">
        <span>{value ? (allowAll ? `${MONTHS[Number(value.slice(5)) - 1]} ${value.slice(0, 4)}` : prettyMonth(value)) : 'Month'}</span>
        <Icon name="down" size={16} />
      </button>
      {open && (
        <div className="month-pop" role="dialog" aria-label="Pick a month">
          <div className="month-year">
            <button type="button" className="icon-btn" onClick={() => setYear(year - 1)} aria-label="Previous year"><Icon name="left" size={18} /></button>
            <strong>{year}</strong>
            <button type="button" className="icon-btn" onClick={() => setYear(year + 1)} aria-label="Next year"><Icon name="right" size={18} /></button>
          </div>
          <div className="month-grid">
            {MONTHS.map((label, i) => {
              const m = `${year}-${String(i + 1).padStart(2, '0')}`;
              return (
                <button type="button" key={m} className={`${m === value ? 'on' : ''} ${m === monthStr() ? 'now' : ''}`}
                  aria-pressed={m === value} onClick={() => pick(m)}>{label}</button>
              );
            })}
          </div>
          {allowAll && value && <button type="button" className="month-all" onClick={() => pick('')}>All months</button>}
        </div>
      )}
    </div>
  );
}
