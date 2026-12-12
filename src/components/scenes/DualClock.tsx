import React from 'react';
import { useTween } from './sceneKit';

const fmtOld = (min: number) => {
  const total = Math.round(min);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const fmtNew = (min: number) => {
  const totalSec = Math.round(min * 60);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

/** Fixed bottom bar: two cumulative clocks running side by side. */
export const DualClock: React.FC<{ oldMin: number; newMin: number }> = ({ oldMin, newMin }) => {
  const o = useTween(oldMin, 1100);
  const n = useTween(newMin, 1100);
  const maxOld = 720;
  const oldPct = Math.min(100, (o / maxOld) * 100);
  const newPct = Math.min(100, (n / maxOld) * 100);
  const started = oldMin > 0;

  return (
    <div className={`grid grid-cols-2 gap-6 transition-opacity duration-500 ${started ? 'opacity-100' : 'opacity-40'}`}>
      <div className="flex items-center gap-4">
        <div className="shrink-0 w-36">
          <div className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#b4533a]">Cách cũ</div>
          <div className="font-mono text-[28px] font-bold leading-none text-[#b4533a] tabular-nums">
            {fmtOld(o)}
            <span className="text-[13px] font-semibold ml-1 text-[#c98a78]">giờ</span>
          </div>
        </div>
        <div className="flex-1 h-2.5 rounded-full bg-[#f3e4df] overflow-hidden">
          <div className="h-full rounded-full bg-[#d0694d]" style={{ width: `${oldPct}%` }} />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="shrink-0 w-40">
          <div className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#244ccb]">Với RunIn.One</div>
          <div className="font-mono text-[28px] font-bold leading-none text-[#193c83] tabular-nums">
            {fmtNew(n)}
            <span className="text-[13px] font-semibold ml-1 text-[#8da5c4]">phút</span>
          </div>
        </div>
        <div className="flex-1 h-2.5 rounded-full bg-[#e3ebf8] overflow-hidden">
          <div className="h-full rounded-full bg-[#244ccb]" style={{ width: `${Math.max(newPct, started ? 0.6 : 0)}%` }} />
        </div>
      </div>
    </div>
  );
};
