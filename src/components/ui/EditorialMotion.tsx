import React, { useEffect, useState } from 'react';
import { MemoryDiamondGlyph } from '../brand/BrandIcons';

const RUNES = ['◇', '◈', '▪', '◆', '▫'];

interface RuneRevealTextProps {
  text: string;
  className?: string;
  showGlyph?: boolean;
}

/**
 * Signature RunIn.One Kinetic Text Reveal
 * Decodes geometric diamond glyphs into sharp editorial text on mount & on click.
 */
export const RuneRevealText: React.FC<RuneRevealTextProps> = ({
  text,
  className = '',
  showGlyph = true,
}) => {
  const [revealedCount, setRevealedCount] = useState<number>(0);
  const [tick, setTick] = useState<number>(0);
  const [runId, setRunId] = useState<number>(0);

  useEffect(() => {
    setRevealedCount(0);
    let current = 0;
    const stepMs = Math.max(18, Math.min(34, Math.floor(650 / Math.max(1, text.length))));
    const timer = setInterval(() => {
      current += 1;
      setRevealedCount(current);
      setTick((t) => t + 1);
      if (current >= text.length) {
        clearInterval(timer);
      }
    }, stepMs);
    return () => clearInterval(timer);
  }, [text, runId]);

  const isDecoding = revealedCount < text.length;

  const rendered = text
    .split('')
    .map((ch, idx) => {
      if (ch === ' ' || idx < revealedCount) return ch;
      if (idx < revealedCount + 3) {
        return RUNES[(idx + tick) % RUNES.length];
      }
      return '\u00A0';
    })
    .join('');

  return (
    <button
      type="button"
      onClick={() => setRunId((r) => r + 1)}
      title="Bấm để xem lại hiệu ứng giải mã tri thức"
      className={`inline-flex items-baseline gap-2 text-left cursor-pointer group focus:outline-none ${className}`}
    >
      <span className="border-b border-current/30 group-hover:border-current transition-colors pb-0.5">
        {rendered}
      </span>
      {showGlyph && (
        <MemoryDiamondGlyph
          className={`h-4 w-4 sm:h-5 sm:w-5 shrink-0 self-center transition-transform duration-300 group-hover:rotate-45 ${
            isDecoding ? 'ri-rune-cursor opacity-100' : 'opacity-80'
          }`}
        />
      )}
    </button>
  );
};

interface AnimatedCounterProps {
  target: number;
  suffix?: string;
  prefix?: string;
  durationMs?: number;
}

/**
 * Smooth ease-out numerical counter for hero metrics
 */
export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  target,
  suffix = '',
  prefix = '',
  durationMs = 900,
}) => {
  const [value, setValue] = useState<number>(0);

  useEffect(() => {
    let start: number | null = null;
    let rafId = 0;

    const step = (ts: number) => {
      if (start === null) start = ts;
      const elapsed = ts - start;
      const t = Math.min(1, elapsed / durationMs);
      // cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return (
    <span>
      {prefix}
      {value.toLocaleString('vi-VN')}
      {suffix}
    </span>
  );
};
