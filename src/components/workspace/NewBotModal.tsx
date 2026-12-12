import React, { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Globe,
  Lock,
  Plug,
  ShieldCheck,
  X,
} from 'lucide-react';
import { EXTERNAL_AGENT_FRAMEWORKS, type WorkspaceBot } from '../../data/aiWorkspaceData';

interface NewBotModalProps {
  open: boolean;
  onClose: () => void;
  onCreateBot: (bot: WorkspaceBot) => void;
}

const SYSTEM_OPTIONS = ['MISA AMIS', 'eShop', 'Zalo OA', 'Cổng Đấu thầu', 'OneOffice', 'Kho tài liệu'];

export const NewBotModal: React.FC<NewBotModalProps> = ({ open, onClose, onCreateBot }) => {
  const [mode, setMode] = useState<'native' | 'external'>('native');
  const [name, setName] = useState('');
  const [instructions, setInstructions] = useState('');
  const [visibility, setVisibility] = useState<'Nội bộ phòng ban' | 'Toàn công ty'>('Nội bộ phòng ban');
  const [isolated, setIsolated] = useState(true);
  const [selectedSystems, setSelectedSystems] = useState<string[]>(['MISA AMIS', 'eShop']);
  const [framework, setFramework] = useState('langgraph');
  const [endpointUrl, setEndpointUrl] = useState('https://agents.internal.company/v1/ag-ui');

  if (!open) return null;

  const toggleSystem = (sys: string) => {
    setSelectedSystems((prev) =>
      prev.includes(sys) ? prev.filter((s) => s !== sys) : [...prev, sys],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || (mode === 'external' ? 'Agent Tùy chỉnh' : 'Trợ lý Mua hàng');
    const slug = cleanName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const newBot: WorkspaceBot = {
      id: 'general',
      handle: `@${slug || 'tro-ly-moi'}`,
      name: cleanName,
      role:
        instructions.trim().slice(0, 68) ||
        (mode === 'external'
          ? `Kết nối AG-UI (${framework})`
          : 'Tự động tra cứu & tổng hợp dữ liệu nghiệp vụ'),
      description: instructions.trim() || 'Trợ lý chuyên môn vận hành trên nền tảng RunIn.One.',
      orbFrom: mode === 'external' ? '#0f766e' : '#1d4ed8',
      orbTo: mode === 'external' ? '#14b8a6' : '#38bdf8',
      accentBg: 'bg-blue-50',
      accentText: 'text-[#193c83]',
      connectedSystems: selectedSystems.length > 0 ? selectedSystems : ['Kho tài liệu'],
      isolatedComputer: isolated,
      visibility,
      runtime: mode === 'external' ? `AG-UI · ${framework}` : 'RunIn.One Core · MCP',
      status: 'online',
    };

    onCreateBot(newBot);
    setName('');
    setInstructions('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a1836]/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-xl bg-white rounded-2xl border border-[#dce5f0] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#dce5f0] flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#193c83]">Tạo trợ lý AI mới</h3>
            <p className="text-xs text-[#556579] mt-0.5">
              Khởi tạo trợ lý mới hoặc kết nối Agent hiện có qua chuẩn AG-UI / MCP.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#556579] hover:text-[#1d2d42] hover:bg-[#f5f7fb] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 gap-2 p-1 bg-[#f5f7fb] rounded-xl border border-[#dce5f0]">
            <button
              type="button"
              onClick={() => setMode('native')}
              className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                mode === 'native'
                  ? 'bg-white text-[#193c83] shadow-xs border border-[#dce5f0]'
                  : 'text-[#556579] hover:text-[#193c83]'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              Trợ lý RunIn.One
            </button>
            <button
              type="button"
              onClick={() => setMode('external')}
              className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                mode === 'external'
                  ? 'bg-white text-[#193c83] shadow-xs border border-[#dce5f0]'
                  : 'text-[#556579] hover:text-[#193c83]'
              }`}
            >
              <Plug className="h-3.5 w-3.5" />
              Kết nối Agent có sẵn (AG-UI)
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#1d2d42] mb-1">Tên trợ lý</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={mode === 'external' ? 'VD: Agent Phân tích Giá vốn' : 'VD: Trợ lý Kiểm tra Công nợ'}
              className="w-full px-3 py-2 rounded-xl border border-[#dce5f0] text-xs text-[#1d2d42] focus:outline-none focus:border-[#244ccb]"
            />
          </div>

          {mode === 'native' ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#1d2d42] mb-1">
                  Nhiệm vụ &amp; Quy tắc vận hành
                </label>
                <textarea
                  rows={3}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Mô tả nghiệp vụ, dữ liệu được phép truy cập và điều kiện phải dừng lại hỏi người duyệt..."
                  className="w-full px-3 py-2 rounded-xl border border-[#dce5f0] text-xs text-[#1d2d42] focus:outline-none focus:border-[#244ccb] resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1d2d42] mb-1.5">
                  Phần mềm được phép kết nối
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {SYSTEM_OPTIONS.map((sys) => {
                    const active = selectedSystems.includes(sys);
                    return (
                      <button
                        key={sys}
                        type="button"
                        onClick={() => toggleSystem(sys)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer flex items-center gap-1 ${
                          active
                            ? 'bg-blue-50 border-[#244ccb] text-[#193c83]'
                            : 'bg-white border-[#dce5f0] text-[#556579] hover:border-[#8da5c4]'
                        }`}
                      >
                        {active && <CheckCircle2 className="h-3 w-3 text-[#244ccb]" />}
                        {sys}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#1d2d42] mb-1.5">
                  Nền tảng Agent của bạn
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {EXTERNAL_AGENT_FRAMEWORKS.map((fw) => (
                    <button
                      key={fw.id}
                      type="button"
                      onClick={() => setFramework(fw.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        framework === fw.id
                          ? 'bg-blue-50/80 border-[#244ccb] text-[#193c83]'
                          : 'bg-white border-[#dce5f0] text-[#1d2d42] hover:border-[#8da5c4]'
                      }`}
                    >
                      <div className="text-xs font-bold">{fw.name}</div>
                      <div className="text-[10px] text-[#556579] mt-0.5">{fw.tag}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1d2d42] mb-1">
                  AG-UI / HTTP Endpoint
                </label>
                <input
                  type="text"
                  value={endpointUrl}
                  onChange={(e) => setEndpointUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#dce5f0] font-mono text-xs text-[#1d2d42] focus:outline-none focus:border-[#244ccb]"
                />
              </div>
            </>
          )}

          {/* Visibility + Isolated Computer Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3 rounded-xl bg-[#f5f7fb] border border-[#dce5f0]">
              <div className="text-[11px] font-semibold text-[#1d2d42] mb-1.5">Phạm vi sử dụng</div>
              <div className="flex gap-1.5">
                {(['Nội bộ phòng ban', 'Toàn công ty'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setVisibility(v)}
                    className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-semibold cursor-pointer flex items-center justify-center gap-1 ${
                      visibility === v
                        ? 'bg-[#193c83] text-white'
                        : 'bg-white text-[#556579] border border-[#dce5f0]'
                    }`}
                  >
                    {v === 'Nội bộ phòng ban' ? <Lock className="h-2.5 w-2.5" /> : <Globe className="h-2.5 w-2.5" />}
                    <span>{v === 'Nội bộ phòng ban' ? 'Phòng ban' : 'Toàn Cty'}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#f5f7fb] border border-[#dce5f0] flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold text-[#1d2d42] flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Máy tính cô lập
                </div>
                <div className="text-[10px] text-[#556579] mt-0.5">
                  Cấp phiên trình duyệt &amp; terminal riêng
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsolated((prev) => !prev)}
                className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                  isolated ? 'bg-[#244ccb]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                    isolated ? 'left-5' : 'left-0.5'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#edf2f8]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#dce5f0] text-xs font-semibold text-[#556579] hover:text-[#1d2d42] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#193c83] hover:bg-[#14316b] text-white text-xs font-semibold cursor-pointer"
            >
              {mode === 'external' ? 'Kết nối Agent' : 'Khởi tạo Trợ lý'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
