import React from 'react';
import type { RoleId } from '../../types';

interface WorkdayLiveStageProps {
  roleId: RoleId;
  progress: number; // 0 to 100 across 08:00 -> 17:30
  activeSlotIdx: number; // 0 to 3
  currentTimeLabel: string;
  beforeStatusTag: string;
  afterStatusTag: string;
  isPlaying: boolean;
}

const ROLE_NODES: Record<RoleId, [string, string, string, string]> = {
  bidding: ['PDF 38tr', 'eShop Kho', 'MISA Giá', 'Zalo Sếp'],
  ceo: ['MISA', 'eShop', 'Đấu thầu', 'OneOffice'],
  sales: ['Zalo OA', 'eShop', 'Bảng giá', 'Excel'],
  accounting: ['eShop Đơn', 'MISA Sổ', 'HĐĐT', 'HRM Công'],
};

export const WorkdayLiveStage: React.FC<WorkdayLiveStageProps> = ({
  roleId,
  progress,
  activeSlotIdx,
  currentTimeLabel,
  beforeStatusTag,
  afterStatusTag,
  isPlaying,
}) => {
  const nodes = ROLE_NODES[roleId];

  // Dynamic live metrics driven smoothly by progress (0..100)
  const manualSwitches = Math.round(4 + (progress / 100) * 38); // 4 -> 42 app switches
  const manualBacklog = Math.min(100, Math.round(22 + (progress / 100) * 66)); // backlog grows
  const manualCompleted = Math.max(1, Math.round((progress / 100) * 4));

  const aiCompleted = Math.max(1, Math.round(2 + (progress / 100) * 14)); // 2 -> 16 tasks done
  const aiSavedMins = Math.round((progress / 100) * 240); // up to 240 mins saved

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* LEFT STAGE: MANUAL CHAOS ANIMATION */}
      <div className="bg-white rounded-2xl border border-rose-200/80 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full bg-rose-500 ${isPlaying ? 'animate-ping' : ''}`} />
            <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
              Chưa có RunIn One
            </span>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
            {beforeStatusTag}
          </span>
        </div>

        <div className="bg-[#FFFDFD] rounded-xl border border-rose-100 p-2 overflow-hidden">
          <svg viewBox="0 0 460 220" className="w-full h-auto" role="img" aria-label="Mô phỏng bàn làm việc thủ công">
            <defs>
              <pattern id="gridManual" width="16" height="16" patternUnits="userSpaceOnUse">
                <circle cx="1.5" cy="1.5" r="0.8" fill="#FDA4AF" fillOpacity="0.45" />
              </pattern>
            </defs>
            <rect width="460" height="220" rx="8" fill="url(#gridManual)" />

            {/* Clock badge inside stage */}
            <rect x="12" y="10" width="66" height="22" rx="6" fill="#FFF1F2" stroke="#FECDD3" />
            <text x="45" y="24" textAnchor="middle" fontSize="10.5" fontWeight="700" fontFamily="monospace" fill="#BE123C">
              {currentTimeLabel}
            </text>

            {/* Bouncing chaotic paths between 4 apps & overloaded person */}
            <g stroke="#FDA4AF" strokeWidth="1.6" strokeDasharray="4 4" fill="none">
              <path id="man1" d="M 96 62 C 155 62, 160 112, 204 112" />
              <path id="man2" d="M 96 106 C 148 106, 165 112, 204 112" />
              <path id="man3" d="M 96 150 C 155 150, 160 118, 204 112" />
              <path id="man4" d="M 96 194 C 165 194, 165 122, 204 112" />
              {/* Ping-pong back and forth loop */}
              <path id="manLoop" d="M 274 112 C 310 75, 315 155, 274 112" stroke="#FB7185" />
            </g>

            {/* Animated red friction dots moving back & forth */}
            <circle r="3.5" fill="#E11D48">
              <animateMotion dur={isPlaying ? '1.8s' : '4s'} repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;0.5;1">
                <mpath href="#man1" />
              </animateMotion>
            </circle>
            <circle r="3.5" fill="#F97316">
              <animateMotion dur={isPlaying ? '2.1s' : '4.5s'} repeatCount="indefinite" begin="0.4s" keyPoints="0;1;0" keyTimes="0;0.5;1">
                <mpath href="#man2" />
              </animateMotion>
            </circle>
            <circle r="3.5" fill="#E11D48">
              <animateMotion dur={isPlaying ? '1.9s' : '4.2s'} repeatCount="indefinite" begin="0.8s" keyPoints="0;1;0" keyTimes="0;0.5;1">
                <mpath href="#man3" />
              </animateMotion>
            </circle>
            <circle r="3" fill="#FB7185">
              <animateMotion dur={isPlaying ? '1.6s' : '3.8s'} repeatCount="indefinite">
                <mpath href="#manLoop" />
              </animateMotion>
            </circle>

            {/* 4 Disconnected Apps on Left */}
            {nodes.map((lbl, idx) => {
              const y = 46 + idx * 44;
              const isHighlighted = idx === activeSlotIdx;
              return (
                <g key={lbl}>
                  <rect
                    x="12"
                    y={y}
                    width="84"
                    height="30"
                    rx="7"
                    fill={isHighlighted ? '#FFF1F2' : '#FFFFFF'}
                    stroke={isHighlighted ? '#E11D48' : '#E2E8F0'}
                    strokeWidth={isHighlighted ? 1.8 : 1.2}
                  />
                  <text x="54" y={y + 19} textAnchor="middle" fontSize="10" fontWeight="600" fill={isHighlighted ? '#9F1239' : '#475569'}>
                    {lbl}
                  </text>
                </g>
              );
            })}

            {/* Center: Overloaded Staff Node */}
            <rect x="200" y="76" width="76" height="72" rx="14" fill="#FFFFFF" stroke="#FB7185" strokeWidth="1.8" />
            <text x="238" y="106" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0F172A">
              Nhân sự
            </text>
            <text x="238" y="121" textAnchor="middle" fontSize="9" fontWeight="600" fill="#E11D48">
              Chuyển app tay
            </text>
            <text x="238" y="136" textAnchor="middle" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#9F1239">
              {manualSwitches} lần
            </text>

            {/* Right: Growing Backlog Pile Meter */}
            <rect x="336" y="34" width="110" height="164" rx="12" fill="#FFFFFF" stroke="#FECDD3" strokeWidth="1.3" />
            <text x="391" y="54" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#9F1239">
              Tồn đọng chờ xử lý
            </text>

            {/* Vertical bar container */}
            <rect x="366" y="66" width="50" height="92" rx="8" fill="#FFF1F2" stroke="#FECDD3" />
            {/* Growing red fill from bottom */}
            <rect
              x="368"
              y={66 + 90 - Math.round((manualBacklog / 100) * 88)}
              width="46"
              height={Math.round((manualBacklog / 100) * 88)}
              rx="6"
              fill="#F43F5E"
              style={{ transition: 'all 0.35s ease' }}
            />
            <text x="391" y="176" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#BE123C">
              {manualBacklog}% quá tải
            </text>
            <text x="391" y="190" textAnchor="middle" fontSize="9" fill="#64748B">
              Xong: {manualCompleted} việc
            </text>
          </svg>
        </div>

        {/* Live Counter Strip */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2 rounded-lg bg-rose-50/70 border border-rose-100">
            <div className="text-[10px] text-slate-500">Chuyển qua lại app</div>
            <div className="text-sm font-bold font-mono text-rose-700">{manualSwitches} lần</div>
          </div>
          <div className="p-2 rounded-lg bg-rose-50/70 border border-rose-100">
            <div className="text-[10px] text-slate-500">Việc hoàn tất</div>
            <div className="text-sm font-bold font-mono text-slate-800">{manualCompleted} đầu việc</div>
          </div>
          <div className="p-2 rounded-lg bg-rose-50/70 border border-rose-100">
            <div className="text-[10px] text-slate-500">Tồn đọng chờ</div>
            <div className="text-sm font-bold font-mono text-rose-700">{manualBacklog}%</div>
          </div>
        </div>
      </div>

      {/* RIGHT STAGE: RUNIN ONE AI HUB SMOOTH FLOW ANIMATION */}
      <div className="bg-white rounded-2xl border border-blue-200 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full bg-emerald-500 ${isPlaying ? 'animate-ping' : ''}`} />
            <span className="text-xs font-bold uppercase tracking-wider text-[#0B132B]">
              Có RunIn One AI Hub
            </span>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            {afterStatusTag}
          </span>
        </div>

        <div className="bg-[#F8FAFC] rounded-xl border border-blue-100 p-2 overflow-hidden">
          <svg viewBox="0 0 460 220" className="w-full h-auto" role="img" aria-label="Mô phỏng bàn làm việc có RunIn One AI Hub">
            <defs>
              <pattern id="gridAi" width="16" height="16" patternUnits="userSpaceOnUse">
                <circle cx="1.5" cy="1.5" r="0.8" fill="#93C5FD" fillOpacity="0.45" />
              </pattern>
            </defs>
            <rect width="460" height="220" rx="8" fill="url(#gridAi)" />

            {/* Clock badge inside stage */}
            <rect x="12" y="10" width="66" height="22" rx="6" fill="#EFF6FF" stroke="#BFDBFE" />
            <text x="45" y="24" textAnchor="middle" fontSize="10.5" fontWeight="700" fontFamily="monospace" fill="#1D4ED8">
              {currentTimeLabel}
            </text>

            {/* Smooth synchronized conduits */}
            <g stroke="#93C5FD" strokeWidth="1.8" fill="none">
              <path id="ai1" d="M 96 62 C 145 62, 160 104, 198 106" />
              <path id="ai2" d="M 96 106 C 145 106, 160 110, 198 110" />
              <path id="ai3" d="M 96 150 C 145 150, 160 116, 198 114" />
              <path id="ai4" d="M 96 194 C 145 194, 160 120, 198 118" />
              <path id="aiOut" d="M 284 112 L 336 112" stroke="#34D399" strokeWidth="2.4" />
            </g>

            {/* Smooth streaming packets into Hub and clean output */}
            <circle r="3.2" fill="#2563EB">
              <animateMotion dur={isPlaying ? '1.5s' : '3s'} repeatCount="indefinite">
                <mpath href="#ai1" />
              </animateMotion>
            </circle>
            <circle r="3.2" fill="#2563EB">
              <animateMotion dur={isPlaying ? '1.7s' : '3.2s'} repeatCount="indefinite" begin="0.3s">
                <mpath href="#ai2" />
              </animateMotion>
            </circle>
            <circle r="3.2" fill="#2563EB">
              <animateMotion dur={isPlaying ? '1.6s' : '3.1s'} repeatCount="indefinite" begin="0.6s">
                <mpath href="#ai3" />
              </animateMotion>
            </circle>
            <circle r="3.2" fill="#2563EB">
              <animateMotion dur={isPlaying ? '1.8s' : '3.4s'} repeatCount="indefinite" begin="0.9s">
                <mpath href="#ai4" />
              </animateMotion>
            </circle>
            <circle r="3.8" fill="#059669">
              <animateMotion dur={isPlaying ? '1.1s' : '2.2s'} repeatCount="indefinite">
                <mpath href="#aiOut" />
              </animateMotion>
            </circle>

            {/* 4 Connected Sources */}
            {nodes.map((lbl, idx) => {
              const y = 46 + idx * 44;
              return (
                <g key={lbl}>
                  <rect x="12" y={y} width="84" height="30" rx="7" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="1.2" />
                  <text x="54" y={y + 19} textAnchor="middle" fontSize="10" fontWeight="600" fill="#0F172A">
                    {lbl}
                  </text>
                </g>
              );
            })}

            {/* Center: RunIn One AI Hub */}
            <rect x="196" y="72" width="88" height="80" rx="14" fill="#0B132B" stroke="#38BDF8" strokeWidth="1.8" />
            <g transform="translate(226, 80) scale(0.68)">
              <path
                d="M11.5 29V11H21.2C24.8 11 27.6 13.6 27.6 16.9C27.6 20.2 24.8 22.8 21.2 22.8H16"
                stroke="#FFFFFF"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <path d="M21.2 22.8L28.5 29" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />
              <circle cx="16" cy="16.9" r="2.2" fill="#38BDF8" />
            </g>
            <text x="240" y="122" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">
              RUNIN ONE
            </text>
            <text x="240" y="137" textAnchor="middle" fontSize="8.5" fill="#6EE7B7">
              1 giao diện duy nhất
            </text>

            {/* Right: Auto-Completed Output Progress Meter */}
            <rect x="336" y="34" width="110" height="164" rx="12" fill="#FFFFFF" stroke="#A7F3D0" strokeWidth="1.3" />
            <text x="391" y="54" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#065F46">
              Tiến độ hoàn tất
            </text>

            <rect x="366" y="66" width="50" height="92" rx="8" fill="#ECFDF5" stroke="#A7F3D0" />
            <rect
              x="368"
              y={66 + 90 - Math.max(12, Math.round((progress / 100) * 88))}
              width="46"
              height={Math.max(12, Math.round((progress / 100) * 88))}
              rx="6"
              fill="#10B981"
              style={{ transition: 'all 0.35s ease' }}
            />
            <text x="391" y="176" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#047857">
              {aiCompleted} việc xong
            </text>
            <text x="391" y="190" textAnchor="middle" fontSize="9" fill="#059669">
              Tiết kiệm +{aiSavedMins}p
            </text>
          </svg>
        </div>

        {/* Live Counter Strip */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2 rounded-lg bg-blue-50/70 border border-blue-100">
            <div className="text-[10px] text-slate-500">Số màn hình dùng</div>
            <div className="text-sm font-bold font-mono text-[#1D4ED8]">1 duy nhất</div>
          </div>
          <div className="p-2 rounded-lg bg-emerald-50/70 border border-emerald-100">
            <div className="text-[10px] text-slate-500">Việc hoàn tất</div>
            <div className="text-sm font-bold font-mono text-emerald-700">{aiCompleted} đầu việc</div>
          </div>
          <div className="p-2 rounded-lg bg-emerald-50/70 border border-emerald-100">
            <div className="text-[10px] text-slate-500">Thời gian dư ra</div>
            <div className="text-sm font-bold font-mono text-emerald-700">+{aiSavedMins} phút</div>
          </div>
        </div>
      </div>
    </div>
  );
};
