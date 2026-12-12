import React from 'react';

interface PhoneFrameProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  accent?: string;
  className?: string;
  avatarLabel?: string;
}

/** Light, realistic phone mockup used across scenes. */
export const PhoneFrame: React.FC<PhoneFrameProps> = ({
  children,
  title,
  subtitle,
  accent = '#0068ff',
  className = '',
  avatarLabel,
}) => (
  <div
    className={`relative w-[300px] h-[580px] rounded-[44px] bg-[#0f172a] p-[10px] shadow-[0_30px_60px_-20px_rgba(25,60,131,0.35)] shrink-0 ${className}`}
  >
    <div className="relative h-full w-full rounded-[36px] bg-white overflow-hidden flex flex-col">
      {/* Status bar + notch */}
      <div className="h-9 px-6 flex items-center justify-between text-[12px] font-semibold text-[#0f172a] shrink-0">
        <span>08:12</span>
        <span className="absolute left-1/2 -translate-x-1/2 top-2 h-6 w-24 rounded-full bg-[#0f172a]" />
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-4 rounded-[3px] border border-[#0f172a] relative">
            <span className="absolute inset-[1.5px] right-[4px] bg-[#0f172a] rounded-[1px]" />
          </span>
        </span>
      </div>

      {title && (
        <div className="px-4 py-2.5 flex items-center gap-2.5 border-b border-[#eef2f7] shrink-0" style={{ backgroundColor: accent }}>
          <span className="h-8 w-8 rounded-full bg-white/25 text-white text-[12px] font-bold flex items-center justify-center shrink-0">
            {avatarLabel ?? title.slice(0, 1)}
          </span>
          <div className="min-w-0 leading-tight">
            <div className="text-[14px] font-semibold text-white truncate">{title}</div>
            {subtitle && <div className="text-[11px] text-white/80 truncate">{subtitle}</div>}
          </div>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-hidden">{children}</div>
    </div>
  </div>
);
