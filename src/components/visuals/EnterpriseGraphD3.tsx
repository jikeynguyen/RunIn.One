import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { ArrowUpRight, Move, RotateCcw } from 'lucide-react';
import { MemoryDiamondGlyph } from '../brand/BrandIcons';
import type { RoleId, TabId } from '../../types';

type NodeGroup = 'core' | 'source' | 'agent' | 'role';

interface GraphNode extends d3.SimulationNodeDatum {
  id: string;
  label: string;
  sub: string;
  group: NodeGroup;
  radius: number;
  metric: string;
  detail: string;
  ctaLabel: string;
  ctaTab?: TabId;
  ctaRole?: RoleId;
}

interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  source: string | GraphNode;
  target: string | GraphNode;
  label: string;
  strength?: number;
}

const INITIAL_NODES: GraphNode[] = [
  // Core Center
  {
    id: 'core',
    label: 'RunIn.One Core',
    sub: 'Data Hub 1.240 SKU',
    group: 'core',
    radius: 38,
    metric: '6/6 kết nối · <5ms',
    detail: 'Lõi trung tâm trên NocoBase (Apache-2.0): hợp nhất dữ liệu 1 chiều từ 6 hệ thống, lưu bảng Master SKU 1.240 mã, phân quyền RBAC và Trí nhớ doanh nghiệp.',
    ctaLabel: 'Xem Integration Hub',
    ctaTab: 'integration',
  },
  // 6 Existing Source Systems
  {
    id: 'bidding-sys',
    label: 'Đấu thầu',
    sub: 'PDF / Scan 38tr',
    group: 'source',
    radius: 24,
    metric: '14 gói mở',
    detail: 'Tự động kéo hồ sơ mời thầu, chạy Layout-aware OCR cả trang scan để bóc tách yêu cầu kỹ thuật và điều khoản pháp lý.',
    ctaLabel: 'Mở Trợ lý Đấu thầu',
    ctaTab: 'workspace',
  },
  {
    id: 'eshop',
    label: 'eShop',
    sub: 'Kho & Đơn hàng',
    group: 'source',
    radius: 26,
    metric: '1.240 SKU Live',
    detail: 'Nguồn dữ liệu sự thật cho tồn kho thực tế và đơn hàng. Đồng bộ realtime để AI Đấu thầu và Sales Zalo không bao giờ báo nhầm mã hết hàng.',
    ctaLabel: 'Mở Kho 1.240 SKU',
    ctaTab: 'catalog',
  },
  {
    id: 'misa',
    label: 'MISA AMIS',
    sub: 'Giá vốn & HĐĐT',
    group: 'source',
    radius: 26,
    metric: '3.845 chứng từ',
    detail: 'Cung cấp giá vốn bình quân, công nợ và đối soát tự động eShop ↔ MISA. Phát hành hóa đơn điện tử 1 click qua MISA Open API.',
    ctaLabel: 'Mở Kế toán MISA',
    ctaRole: 'accounting',
  },
  {
    id: 'zalo',
    label: 'Zalo OA',
    sub: 'Tư vấn CSKH',
    group: 'source',
    radius: 23,
    metric: 'Official API',
    detail: 'Kết nối qua Zalo OA Official API (không đụng Zalo cá nhân), giúp AI Copilot tra kho & soạn báo giá cho khách trong 60 giây.',
    ctaLabel: 'Mở Zalo Copilot',
    ctaRole: 'sales',
  },
  {
    id: 'hrm',
    label: 'OneOffice HRM',
    sub: '68 Nhân sự',
    group: 'source',
    radius: 22,
    metric: '5 phòng ban',
    detail: 'Đồng bộ cơ cấu tổ chức, tự động cấp/thu hồi phân quyền RBAC và gắn KPI doanh số, chấm công về báo cáo Ban Giám đốc.',
    ctaLabel: 'Mở Không gian AI',
    ctaTab: 'workspace',
  },
  {
    id: 'docs',
    label: 'Kho Tài liệu',
    sub: 'CO/CQ & HĐ',
    group: 'source',
    radius: 23,
    metric: '512 tài liệu',
    detail: 'Lập chỉ mục RAG (pgvector) cho Hồ sơ năng lực, Hợp đồng tương tự và CO/CQ — mọi câu trả lời đều gắn trích dẫn trang gốc.',
    ctaLabel: 'Mở Kho Tài liệu RAG',
    ctaTab: 'knowledge',
  },
  // 3 AI Agents
  {
    id: 'agent-bid',
    label: 'AI Đấu thầu',
    sub: 'GraphRAG + Rule',
    group: 'agent',
    radius: 25,
    metric: '1,5 ngày → 20p',
    detail: 'Đối chiếu 1.240 SKU dưới 5ms, phát hiện mã thiếu tồn kho / sai thông số, đề xuất mã thay thế và tự xuất bảng chào giá.',
    ctaLabel: 'Mở Không gian Đấu thầu',
    ctaRole: 'bidding',
  },
  {
    id: 'agent-sales',
    label: 'AI Kinh doanh',
    sub: 'Zalo Copilot',
    group: 'agent',
    radius: 24,
    metric: 'Phản hồi 60s',
    detail: 'Tự đọc tin nhắn Zalo OA, nhận diện mã hàng, kiểm tra quy định chiết khấu và đẩy đơn nháp sang eShop.',
    ctaLabel: 'Mở Không gian Sales',
    ctaRole: 'sales',
  },
  {
    id: 'agent-exec',
    label: 'AI Điều hành',
    sub: 'Báo cáo 08:00',
    group: 'agent',
    radius: 25,
    metric: '0% Hallucination',
    detail: 'Chủ động gửi bản tin 08:00 sáng, phát hiện đơn lệch MISA, cảnh báo tồn kho thấp và trả lời câu hỏi Sếp có dẫn chiếu nguồn.',
    ctaLabel: 'Mở Dashboard CEO',
    ctaRole: 'ceo',
  },
  // 4 Human Roles (HITL)
  {
    id: 'role-ceo',
    label: 'Ban Giám đốc',
    sub: 'Duyệt 1 click',
    group: 'role',
    radius: 24,
    metric: 'HITL Approval',
    detail: 'Xem toàn cảnh 6 hệ thống trên 1 giao diện, phê duyệt phương án thầu & chiết khấu kèm biên lợi nhuận thực và giao việc tự động.',
    ctaLabel: 'Mở góc nhìn CEO',
    ctaRole: 'ceo',
  },
  {
    id: 'role-staff',
    label: '3 Phòng ban',
    sub: 'Đấu thầu·Sales·KT',
    group: 'role',
    radius: 23,
    metric: 'RBAC Chặt chẽ',
    detail: 'Mỗi phòng ban làm việc đúng trong thẩm quyền dữ liệu của mình (Sales không thấy giá vốn MISA), nhận việc tự động sau khi Sếp duyệt.',
    ctaLabel: 'Xem 1 Ngày làm việc',
    ctaTab: 'workday',
  },
];

const INITIAL_LINKS: GraphLink[] = [
  { source: 'bidding-sys', target: 'core', label: 'OCR PDF' },
  { source: 'eshop', target: 'core', label: '1.240 SKU Live' },
  { source: 'misa', target: 'core', label: 'Giá vốn & Sổ' },
  { source: 'zalo', target: 'core', label: 'Webhook OA' },
  { source: 'hrm', target: 'core', label: 'RBAC & KPI' },
  { source: 'docs', target: 'core', label: 'RAG Chunks' },
  { source: 'core', target: 'agent-bid', label: 'GraphRAG' },
  { source: 'core', target: 'agent-sales', label: 'Live Stock' },
  { source: 'core', target: 'agent-exec', label: '6-System Sync' },
  { source: 'agent-bid', target: 'role-ceo', label: 'Trình duyệt HITL' },
  { source: 'agent-exec', target: 'role-ceo', label: 'Bản tin 08:00' },
  { source: 'agent-sales', target: 'role-staff', label: 'Báo giá Zalo' },
  { source: 'agent-bid', target: 'role-staff', label: 'Bảng chào giá' },
  { source: 'role-ceo', target: 'role-staff', label: 'Giao việc 1 click' },
];

const GROUP_COLORS: Record<NodeGroup, { fill: string; stroke: string; text: string; badge: string; label: string }> = {
  core: {
    fill: '#193c83',
    stroke: '#38bdf8',
    text: '#ffffff',
    badge: 'bg-[#193c83] text-white',
    label: 'Lõi RunIn.One',
  },
  source: {
    fill: '#ffffff',
    stroke: '#193c83',
    text: '#1d2d42',
    badge: 'bg-[#edf3fc] text-[#193c83] border border-[#dce5f0]',
    label: '6 Phần mềm hiện hữu',
  },
  agent: {
    fill: '#244ccb',
    stroke: '#93c5fd',
    text: '#ffffff',
    badge: 'bg-[#244ccb] text-white',
    label: '3 Tác nhân AI',
  },
  role: {
    fill: '#059669',
    stroke: '#a7f3d0',
    text: '#ffffff',
    badge: 'bg-emerald-600 text-white',
    label: 'Con người (HITL)',
  },
};

export const EnterpriseGraphD3: React.FC<{
  onNavigate: (tab?: TabId, role?: RoleId) => void;
  variant?: 'light' | 'dark';
}> = ({ onNavigate, variant = 'light' }) => {
  const isDark = variant === 'dark';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode>(INITIAL_NODES[0]);
  const [filterGroup, setFilterGroup] = useState<NodeGroup | 'all'>('all');
  const [resetTick, setResetTick] = useState(0);

  useEffect(() => {
    const svgEl = svgRef.current;
    const containerEl = containerRef.current;
    if (!svgEl || !containerEl) return;

    const width = Math.max(520, containerEl.clientWidth || 720);
    const height = 430;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();
    svg.attr('viewBox', `0 0 ${width} ${height}`);

    // Clone data so D3 mutates fresh positions
    const nodes: GraphNode[] = INITIAL_NODES.map((n) => ({
      ...n,
      x: n.id === 'core' ? width / 2 : width / 2 + (Math.random() - 0.5) * 260,
      y: n.id === 'core' ? height / 2 : height / 2 + (Math.random() - 0.5) * 200,
    }));
    const links: GraphLink[] = INITIAL_LINKS.map((l) => ({ ...l }));

    // Subtle dot-grid background pattern
    const defs = svg.append('defs');
    const pattern = defs
      .append('pattern')
      .attr('id', 'd3DotGrid')
      .attr('width', 20)
      .attr('height', 20)
      .attr('patternUnits', 'userSpaceOnUse');
    pattern.append('circle').attr('cx', 2).attr('cy', 2).attr('r', 0.9).attr('fill', '#8da5c4').attr('fill-opacity', 0.35);

    svg.append('rect').attr('width', width).attr('height', height).attr('fill', 'url(#d3DotGrid)');

    const g = svg.append('g');

    // Adjacency map for neighbor highlighting
    const linkedByIndex = new Set<string>();
    links.forEach((l) => {
      linkedByIndex.add(`${l.source}|${l.target}`);
      linkedByIndex.add(`${l.target}|${l.source}`);
    });
    const isConnected = (a: string, b: string) => a === b || linkedByIndex.has(`${a}|${b}`);

    // Physics force simulation
    const simulation = d3
      .forceSimulation<GraphNode>(nodes)
      .force(
        'link',
        d3
          .forceLink<GraphNode, GraphLink>(links)
          .id((d) => d.id)
          .distance((d) => {
            const s = (d.source as GraphNode).id;
            const t = (d.target as GraphNode).id;
            return s === 'core' || t === 'core' ? 128 : 112;
          }),
      )
      .force('charge', d3.forceManyBody().strength(-420))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force(
        'collision',
        d3.forceCollide<GraphNode>().radius((d) => d.radius + 18),
      );

    // Draw links
    const linkGroup = g
      .append('g')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', '#b8cae2')
      .attr('stroke-width', 1.6)
      .attr('stroke-opacity', 0.85);

    // Draw edge labels (visible on hover)
    const linkLabels = g
      .append('g')
      .selectAll('text')
      .data(links)
      .join('text')
      .attr('font-size', 9.5)
      .attr('font-weight', 600)
      .attr('fill', '#193c83')
      .attr('text-anchor', 'middle')
      .attr('opacity', 0)
      .style('pointer-events', 'none')
      .text((d) => d.label);

    // Draw interactive draggable nodes
    const nodeGroup = g
      .append('g')
      .selectAll<SVGGElement, GraphNode>('g')
      .data(nodes)
      .join('g')
      .style('cursor', 'grab')
      .call(
        d3
          .drag<SVGGElement, GraphNode>()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on('drag', (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
          })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          }),
      );

    // Outer subtle halo ring for core
    nodeGroup
      .filter((d) => d.group === 'core')
      .append('circle')
      .attr('r', (d) => d.radius + 9)
      .attr('fill', '#193c83')
      .attr('fill-opacity', 0.1)
      .attr('stroke', '#244ccb')
      .attr('stroke-dasharray', '4 3')
      .attr('stroke-opacity', 0.45);

    // Main circle
    nodeGroup
      .append('circle')
      .attr('r', (d) => d.radius)
      .attr('fill', (d) => GROUP_COLORS[d.group].fill)
      .attr('stroke', (d) => GROUP_COLORS[d.group].stroke)
      .attr('stroke-width', (d) => (d.group === 'core' ? 2.4 : 1.8))
      .style('filter', 'drop-shadow(0 4px 10px rgba(25, 60, 131, 0.14))');

    // Primary label inside/below node
    nodeGroup
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', (d) => (d.group === 'core' ? '-0.15em' : '0.1em'))
      .attr('font-size', (d) => (d.group === 'core' ? 10.5 : 9.5))
      .attr('font-weight', 700)
      .attr('fill', (d) => GROUP_COLORS[d.group].text)
      .style('pointer-events', 'none')
      .text((d) => d.label);

    // Sub-label under core or small caption under regular nodes
    nodeGroup
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', (d) => (d.group === 'core' ? '1.25em' : d.radius + 13))
      .attr('font-size', 8.5)
      .attr('font-weight', 600)
      .attr('fill', (d) => (d.group === 'core' ? '#cad9ee' : isDark ? '#cbd5e1' : '#556579'))
      .style('pointer-events', 'none')
      .text((d) => d.sub);

    // Apply group filter visual dimming
    const applyOpacity = (hoveredId: string | null) => {
      nodeGroup.transition().duration(180).attr('opacity', (d) => {
        if (hoveredId) return isConnected(hoveredId, d.id) ? 1 : 0.22;
        if (filterGroup === 'all') return 1;
        return d.group === filterGroup || d.group === 'core' ? 1 : 0.22;
      });
      linkGroup
        .transition()
        .duration(180)
        .attr('stroke', (l) => {
          const s = (l.source as GraphNode).id;
          const t = (l.target as GraphNode).id;
          if (hoveredId && (s === hoveredId || t === hoveredId)) return '#244ccb';
          return '#b8cae2';
        })
        .attr('stroke-width', (l) => {
          const s = (l.source as GraphNode).id;
          const t = (l.target as GraphNode).id;
          return hoveredId && (s === hoveredId || t === hoveredId) ? 2.4 : 1.5;
        })
        .attr('stroke-opacity', (l) => {
          const s = (l.source as GraphNode).id;
          const t = (l.target as GraphNode).id;
          if (hoveredId) return s === hoveredId || t === hoveredId ? 1 : 0.12;
          return 0.75;
        });
      linkLabels.transition().duration(180).attr('opacity', (l) => {
        const s = (l.source as GraphNode).id;
        const t = (l.target as GraphNode).id;
        return hoveredId && (s === hoveredId || t === hoveredId) ? 1 : 0;
      });
    };

    applyOpacity(null);

    nodeGroup
      .on('mouseenter', (_, d) => applyOpacity(d.id))
      .on('mouseleave', () => applyOpacity(null))
      .on('click', (_, d) => setSelectedNode(d));

    simulation.on('tick', () => {
      // Keep nodes cleanly inside viewport bounds
      nodes.forEach((d) => {
        const pad = d.radius + 22;
        d.x = Math.max(pad, Math.min(width - pad, d.x ?? width / 2));
        d.y = Math.max(pad, Math.min(height - pad - 8, d.y ?? height / 2));
      });

      linkGroup
        .attr('x1', (d) => (d.source as GraphNode).x ?? 0)
        .attr('y1', (d) => (d.source as GraphNode).y ?? 0)
        .attr('x2', (d) => (d.target as GraphNode).x ?? 0)
        .attr('y2', (d) => (d.target as GraphNode).y ?? 0);

      linkLabels
        .attr('x', (d) => (((d.source as GraphNode).x ?? 0) + ((d.target as GraphNode).x ?? 0)) / 2)
        .attr('y', (d) => (((d.source as GraphNode).y ?? 0) + ((d.target as GraphNode).y ?? 0)) / 2 - 5);

      nodeGroup.attr('transform', (d) => `translate(${d.x ?? 0},${d.y ?? 0})`);
    });

    return () => {
      simulation.stop();
    };
  }, [filterGroup, resetTick, isDark]);

  return (
    <section
      className={`rounded-2xl p-5 lg:p-6 space-y-4 border ${
        isDark
          ? 'bg-[#0b1938]/85 border-white/15 text-white backdrop-blur-md'
          : 'ri-card text-[#1d2d42]'
      }`}
    >
      <div
        className={`flex flex-col lg:flex-row lg:items-end justify-between gap-3 pb-4 border-b ${
          isDark ? 'border-white/15' : 'border-[#dce5f0]'
        }`}
      >
        <div>
          <div
            className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] ${
              isDark ? 'text-sky-300' : 'text-[#193c83]'
            }`}
          >
            <MemoryDiamondGlyph className="h-3.5 w-3.5" />
            ĐỒ THỊ DOANH NGHIỆP TƯƠNG TÁC (ENTERPRISE GRAPH · D3.JS)
          </div>
          <h2 className={`text-lg font-bold tracking-[-0.025em] mt-1 ${isDark ? 'text-white' : 'text-[#193c83]'}`}>
            Toàn cảnh mạng lưới kết nối 6 Hệ thống ↔ 3 Tác nhân AI ↔ Con người
          </h2>
          <p className={`text-xs mt-0.5 flex items-center gap-1.5 ${isDark ? 'text-blue-200/80' : 'text-[#556579]'}`}>
            <Move className={`h-3.5 w-3.5 ${isDark ? 'text-sky-300' : 'text-[#244ccb]'}`} />
            Kéo-thả bất kỳ nút nào, rê chuột để soi luồng dữ liệu, hoặc bấm vào nút để xem chi tiết.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: 'source', label: '6 Phần mềm cũ' },
              { id: 'agent', label: '3 Tác nhân AI' },
              { id: 'role', label: 'Con người (HITL)' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setFilterGroup(f.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                filterGroup === f.id
                  ? isDark
                    ? 'bg-white text-[#0e234d]'
                    : 'bg-[#193c83] text-white'
                  : isDark
                    ? 'bg-white/10 text-blue-100 border border-white/15 hover:bg-white/15'
                    : 'bg-[#f5f7fb] text-[#556579] border border-[#dce5f0] hover:text-[#193c83]'
              }`}
            >
              {f.label}
            </button>
          ))}
          <button
            onClick={() => setResetTick((t) => t + 1)}
            className={`p-1.5 rounded-lg border cursor-pointer ${
              isDark
                ? 'bg-white/10 border-white/15 text-blue-100 hover:bg-white/20'
                : 'bg-[#f5f7fb] border-[#dce5f0] text-[#556579] hover:text-[#193c83]'
            }`}
            title="Sắp xếp lại đồ thị"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Interactive D3 Physics Canvas */}
        <div
          ref={containerRef}
          className={`lg:col-span-8 rounded-xl border overflow-hidden relative ${
            isDark ? 'bg-[#071226] border-white/15' : 'bg-[#f5f7fb] border-[#dce5f0]'
          }`}
        >
          <svg ref={svgRef} className="w-full h-[430px] block select-none" />
          {/* Legend overlay */}
          <div className="absolute bottom-2.5 left-2.5 flex flex-wrap gap-1.5 pointer-events-none">
            {(['core', 'source', 'agent', 'role'] as NodeGroup[]).map((grp) => (
              <span
                key={grp}
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-[10px] font-semibold backdrop-blur-xs ${
                  isDark
                    ? 'bg-[#0b1938]/90 border-white/15 text-blue-100'
                    : 'bg-white/90 border-[#dce5f0] text-[#1d2d42]'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full border"
                  style={{
                    backgroundColor: GROUP_COLORS[grp].fill,
                    borderColor: GROUP_COLORS[grp].stroke,
                  }}
                />
                {GROUP_COLORS[grp].label}
              </span>
            ))}
          </div>
        </div>

        {/* Right: Selected Node Inspector */}
        <div
          className={`lg:col-span-4 rounded-xl border p-5 flex flex-col justify-between space-y-4 ${
            isDark
              ? 'bg-white/[0.05] border-white/15 text-white'
              : 'bg-[#f5f7fb]/80 border-[#dce5f0] text-[#1d2d42]'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded ${GROUP_COLORS[selectedNode.group].badge}`}>
                {GROUP_COLORS[selectedNode.group].label}
              </span>
              <span className={`font-mono text-[11px] font-bold ${isDark ? 'text-sky-300' : 'text-[#193c83]'}`}>
                {selectedNode.metric}
              </span>
            </div>

            <div>
              <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-[#193c83]'}`}>{selectedNode.label}</h3>
              <div className={`text-xs font-medium ${isDark ? 'text-blue-200/80' : 'text-[#556579]'}`}>{selectedNode.sub}</div>
            </div>

            <p className={`text-xs leading-relaxed pt-2 border-t ${isDark ? 'text-blue-100/90 border-white/15' : 'text-[#1d2d42] border-[#dce5f0]'}`}>
              {selectedNode.detail}
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              onClick={() => onNavigate(selectedNode.ctaTab, selectedNode.ctaRole)}
              className={`ri-sheen-btn w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                isDark
                  ? 'bg-white text-[#0e234d] hover:bg-[#edf3fc]'
                  : 'bg-[#193c83] hover:bg-[#14316b] text-white'
              }`}
            >
              {selectedNode.ctaLabel}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <div className={`text-[10.5px] text-center ${isDark ? 'text-blue-200/70' : 'text-[#556579]'}`}>
              Bấm nút khác trên đồ thị bên trái để kiểm tra từng điểm kết nối
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
