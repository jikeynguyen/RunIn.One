import React, { useEffect, useRef, useState } from 'react';

/** Counts from 0 to `target` over `durationMs` whenever `runKey` changes. */
export const useTicker = (target: number, durationMs: number, runKey: unknown, active = true) => {
  const [value, setValue] = useState(active ? 0 : target);
  useEffect(() => {
    if (!active) {
      setValue(target);
      return;
    }
    setValue(0);
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      setValue(Math.round(target * p));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runKey, active, target, durationMs]);
  return value;
};

/** Smoothly tweens a number toward `target`. */
export const useTween = (target: number, durationMs = 900) => {
  const [value, setValue] = useState(target);
  const fromRef = useRef(target);
  useEffect(() => {
    const from = fromRef.current;
    if (from === target) return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = from + (target - from) * eased;
      setValue(v);
      fromRef.current = v;
      if (p < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);
  return value;
};

/** Reveal elements one-by-one after mount / key change. Returns count revealed. */
export const useStagger = (count: number, intervalMs: number, runKey: unknown, active = true) => {
  const [n, setN] = useState(active ? 0 : count);
  useEffect(() => {
    if (!active) {
      setN(count);
      return;
    }
    setN(0);
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setN(i);
      if (i >= count) window.clearInterval(id);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [count, intervalMs, runKey, active]);
  return n;
};

export const FeatureCode: React.FC<{ code: string; active?: boolean }> = ({ code, active = true }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded-md font-mono text-[12px] font-bold tracking-wide border transition-colors ${
      active ? 'bg-[#e8f0ff] text-[#244ccb] border-[#c8d8fb]' : 'bg-white text-[#8da5c4] border-[#dce5f0]'
    }`}
  >
    {code}
  </span>
);
