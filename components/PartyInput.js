'use client';
import { useRef, useState } from 'react';
import { initialsOf } from '@/lib/constants';
import useDismiss from './useDismiss';

const digits = (s) => String(s).replace(/\D/g, '');

// Parties whose name or phone number contains the typed text, names starting with it first.
function matchesFor(parties, text) {
  const q = text.trim().toLowerCase();
  if (!q) return [];
  const d = digits(q);
  const starts = (p) => (p.name.toLowerCase().startsWith(q) ? 0 : 1);
  return parties
    .filter((p) => p.name.toLowerCase().includes(q) || (d.length > 2 && digits(p.number).includes(d)))
    .sort((a, b) => starts(a) - starts(b))
    .slice(0, 6);
}

function Marked({ name, text }) {
  const q = text.trim();
  const at = name.toLowerCase().indexOf(q.toLowerCase());
  if (at < 0) return name;
  return <>{name.slice(0, at)}<mark>{name.slice(at, at + q.length)}</mark>{name.slice(at + q.length)}</>;
}

// Party name field that suggests earlier parties with their number. onPick gets the chosen party.
export default function PartyInput({ value, parties, onType, onPick }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef(null);
  const pop = useDismiss(open, () => setOpen(false));
  const found = open ? matchesFor(parties, value) : [];

  function pick(p) {
    onPick(p);
    setOpen(false);
    input.current?.blur(); // puts the phone keyboard away so the filled number is visible
  }
  function onKeyDown(e) {
    if (!found.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => (e.key === 'ArrowDown' ? (a + 1) % found.length : (a <= 0 ? found.length : a) - 1));
    } else if (e.key === 'Enter' && found[active]) {
      e.preventDefault();
      pick(found[active]);
    }
  }

  return (
    <div className="party-input" {...pop}>
      <input ref={input} id="party-name" value={value} placeholder="Type a name or phone number" required autoComplete="off"
        role="combobox" aria-autocomplete="list" aria-expanded={found.length > 0} aria-controls="party-options"
        aria-activedescendant={found[active] ? `party-option-${active}` : undefined}
        onChange={(e) => { onType(e.target.value); setOpen(true); setActive(-1); }}
        onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onKeyDown={onKeyDown} />
      {found.length > 0 && (
        // keep the field focused while a suggestion is being tapped
        <div className="party-list" id="party-options" role="listbox" aria-label="Earlier parties" onMouseDown={(e) => e.preventDefault()}>
          {found.map((p, i) => (
            <div key={p.id} id={`party-option-${i}`} role="option" aria-selected={i === active}
              className={`party-option ${i === active ? 'on' : ''}`} style={{ '--i': i }} onClick={() => pick(p)}>
              <span className="avatar avatar-dark">{initialsOf(p.name)}</span>
              <span className="party-option-text"><strong><Marked name={p.name} text={value} /></strong><small>{p.number}</small></span>
              <small>{p.totalTasks} {p.totalTasks === 1 ? 'task' : 'tasks'}</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
