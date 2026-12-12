import React from 'react';

interface VirtualCursorProps {
  x: number; // 0..100%
  y: number; // 0..100%
  label: string;
  clicking: boolean;
}

export const VirtualCursor: React.FC<VirtualCursorProps> = ({ x, y, label, clicking }) => {
  return (
    <div
      className="pointer-events-none absolute z-30 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
      style={{ left: `${x}%`, top: `${y}%` }}
      aria-hidden="true"
    >
      {/* Click Ripple Ring */}
      {clicking && (
        <span className="absolute -left-3 -top-3 h-7 w-7 rounded-full border-2 border-[#244ccb] bg-[#244ccb]/20 animate-ping" />
      )}

      {/* Crisp Vector Pointer */}
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        className={`drop-shadow-[0_4px_8px_rgba(11,19,43,0.32)] transition-transform duration-150 ${
          clicking ? 'scale-90' : 'scale-100'
        }`}
      >
        <path
          d="M4 3L19.5 11.2L12.4 13.1L9.6 20L4 3Z"
          fill="#193C83"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>

      {/* Role Tag attached to cursor */}
      <div className="ml-4 -mt-1 inline-flex items-center px-2 py-0.5 rounded-md bg-[#193c83] text-white text-[10px] font-bold shadow-md whitespace-nowrap border border-white/25">
        {label}
      </div>
    </div>
  );
};
