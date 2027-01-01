'use client';
import { useEffect, useRef, useState } from 'react';

// Number that counts up to its value, and on from there when the value changes.
export default function CountUp({ value, format = String }) {
  const to = Number(value) || 0;
  const at = useRef(0);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const from = at.current;
    const done = () => { at.current = to; setShown(to); };
    if (from === to || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
    const start = performance.now();
    let raf;
    const step = (now) => {
      const k = Math.max(0, (now - start) / 900);
      if (k >= 1) return done();
      at.current = Math.round(from + (to - from) * (1 - (1 - k) ** 3));
      setShown(at.current);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to]);

  return <>{format(shown)}</>;
}
