import React from 'react';
import { CheckCircle2, Cpu, Lock, ShieldCheck } from 'lucide-react';
import type { DagNodeId } from '../../data/cinemaScenarios';

interface ScientificExecutionDagProps {
  activeNodes: DagNodeId[];
  latency: string;
  grounding: string;
  securityMode: string;
  beforeTime: string;
  afterTime: string;
}

interface NodeDef {
  id: DagNodeId;
  label: string;
  sub: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const NODES: NodeDef[] = [
  { id: 'input', label: '1. Đầu vào', sub: 'PDF / Chat / Webhook', x: 115, y: 14, w: 170, h: 40 },
  { id: 'router', label: '2. Intent & Privacy Router', sub: 'RBAC + On-Prem Guard', x: 115, y: 74, w: 170, h: 40 },
  { id: 'eshop', label: 'eShop API', sub: 'Tồn kho live', x: 16, y: 142, w: 112, h: 42 },
  { id: 'misa', label: 'MISA AMIS', sub: 'Giá vốn / Sổ', x: 144, y: 142, w: 112, h: 42 },
  { id: 'rag', label: 'GraphRAG', sub: '1.240 SKU / PDF', x: 272, y: 142, w: 112, h: 42 },
  { id: 'rule', label: '3. Rule Engine (<5ms)', sub: 'Kiểm chứng xác định', x: 115, y: 210, w: 170, h: 40 },
  { id: 'verifier', label: '4. Citation Verifier', sub: '0% bịa số liệu · Memory', x: 115, y: 270, w: 170, h: 40 },
  { id: 'hitl', label: '5. Phê duyệt HITL', sub: 'Con người xác nhận', x: 24, y: 332, w: 162, h: 40 },
  { id: 'dispatch', label: '6. Workflow Thực thi', sub: 'Giao việc / HĐĐT / Zalo', x: 214, y: 332, w: 162, h: 40 },
];

const EDGES: { id: string; from: DagNodeId; to: DagNodeId; d: string }[] = [
  { id: 'e1', from: 'input', to: 'router', d: 'M 200 54 L 200 74' },
  { id: 'e2', from: 'router', to: 'eshop', d: 'M 155 114 C 155 128, 72 126, 72 142' },
  { id: 'e3', from: 'router', to: 'misa', d: 'M 200 114 L 200 142' },
  { id: 'e4', from: 'router', to: 'rag', d: 'M 245 114 C 245 128, 328 126, 328 142' },
  { id: 'e5', from: 'eshop', to: 'rule', d: 'M 72 184 C 72 198, 155 196, 155 210' },
  { id: 'e6', from: 'misa', to: 'rule', d: 'M 200 184 L 200 210' },
  { id: 'e7', from: 'rag', to: 'rule', d: 'M 328 184 C 328 198, 245 196, 245 210' },
  { id: 'e8', from: 'rule', to: 'verifier', d: 'M 200 250 L 200 270' },
  { id: 'e9', from: 'verifier', to: 'hitl', d: 'M 165 310 C 165 322, 105 320, 105 332' },
  { id: 'e10', from: 'hitl', to: 'dispatch', d: 'M 186 352 L 214 352' },
];

export const ScientificExecutionDag: React.FC<ScientificExecutionDagProps> = ({
  activeNodes,
  latency,
  grounding,
  securityMode,
  beforeTime,
  afterTime,
}) => {
  const isNodeActive = (id: DagNodeId) => activeNodes.includes(id);

  return (
    <div className="bg-white rounded-xl border border-[#dce5f0] p-4 flex flex-col justify-between h-full space-y-3">
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#dce5f0]">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#193c83]">
            SƠ ĐỒ THỰC THI KHOA HỌC (EXECUTION DAG)
          </div>
          <div className="text-[11px] text-[#556579] mt-0.5">
            Hiển thị chính xác lớp nào đang xử lý dữ liệu theo từng bước
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#edf3fc] text-[#193c83] border border-[#dce5f0]">
          LIVE TRACE
        </span>
      </div>

      {/* SVG DAG Diagram */}
      <div className="bg-[#f5f7fb] rounded-xl border border-[#dce5f0] p-2.5">
        <svg viewBox="0 0 400 384" className="w-full h-auto max-h-[355px]" role="img" aria-label="Sơ đồ đồ thị thực thi khoa học">
          <defs>
            <pattern id="dagGrid" width="16" height="16" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="0.8" fill="#8da5c4" fillOpacity="0.35" />
            </pattern>
          </defs>
          <rect width="400" height="384" rx="8" fill="url(#dagGrid)" />

          {/* Edges + Animated Signals */}
          {EDGES.map((edge) => {
            const active = isNodeActive(edge.from) || isNodeActive(edge.to);
            const bothActive = isNodeActive(edge.from) && isNodeActive(edge.to);
            return (
              <g key={edge.id}>
                <path
                  id={edge.id}
                  d={edge.d}
                  fill="none"
                  stroke={bothActive ? '#244ccb' : active ? '#93c5fd' : '#cbd5e1'}
                  strokeWidth={bothActive ? 2.2 : 1.4}
                  strokeDasharray={bothActive ? undefined : '4 3'}
                />
                {bothActive && (
                  <circle r="3" fill="#193c83">
                    <animateMotion dur="1.2s" repeatCount="indefinite">
                      <mpath href={`#${edge.id}`} />
                    </animateMotion>
                  </circle>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {NODES.map((n) => {
            const active = isNodeActive(n.id);
            return (
              <g key={n.id}>
                <rect
                  x={n.x}
                  y={n.y}
                  width={n.w}
                  height={n.h}
                  rx="8"
                  fill={active ? '#193c83' : '#FFFFFF'}
                  stroke={active ? '#244ccb' : '#dce5f0'}
                  strokeWidth={active ? 1.8 : 1.2}
                  style={{ transition: 'all 260ms ease' }}
                />
                <text
                  x={n.x + n.w / 2}
                  y={n.y + 16}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill={active ? '#FFFFFF' : '#1d2d42'}
                >
                  {n.label}
                </text>
                <text
                  x={n.x + n.w / 2}
                  y={n.y + 30}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="500"
                  fill={active ? '#cad9ee' : '#64748b'}
                >
                  {n.sub}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Scientific Telemetry Readout */}
      <div className="grid grid-cols-3 gap-2">
        <div className="p-2.5 rounded-lg bg-[#f5f7fb] border border-[#dce5f0]">
          <div className="flex items-center gap-1 text-[10px] text-[#556579]">
            <Cpu className="h-3 w-3 text-[#193c83]" /> Độ trễ
          </div>
          <div className="text-[11px] font-mono font-bold text-[#193c83] mt-0.5 truncate">{latency}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200">
          <div className="flex items-center gap-1 text-[10px] text-emerald-700">
            <ShieldCheck className="h-3 w-3" /> Xác thực
          </div>
          <div className="text-[11px] font-mono font-bold text-emerald-800 mt-0.5 truncate">{grounding}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-[#edf3fc] border border-[#dce5f0]">
          <div className="flex items-center gap-1 text-[10px] text-[#193c83]">
            <Lock className="h-3 w-3" /> Bảo mật
          </div>
          <div className="text-[11px] font-mono font-bold text-[#193c83] mt-0.5 truncate">{securityMode}</div>
        </div>
      </div>

      {/* Bottom Time Comparison Strip */}
      <div className="px-3 py-2 rounded-lg bg-[#0e234d] text-white flex items-center justify-between text-[11px]">
        <span className="text-slate-300 line-through">{beforeTime}</span>
        <span className="inline-flex items-center gap-1 font-bold text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" /> {afterTime}
        </span>
      </div>
    </div>
  );
};
