import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  StickyNote,
  X,
} from 'lucide-react';
import { DualClock } from '../components/scenes/DualClock';
import { Scene01Chaos } from '../components/scenes/Scene01Chaos';
import { Scene02ZaloOa } from '../components/scenes/Scene02ZaloOa';
import { Scene03ZaloPersonal } from '../components/scenes/Scene03ZaloPersonal';
import { Scene04Tender } from '../components/scenes/Scene04Tender';
import { Scene05CatchError } from '../components/scenes/Scene05CatchError';
import { Scene06BossApprove } from '../components/scenes/Scene06BossApprove';
import { Scene07Summary } from '../components/scenes/Scene07Summary';
import { PRESENTATION_SCENES } from '../data/presentationScript';

/** Smart reading/animation pacing per scene & step (ms at 1x speed). */
const getStepDurationMs = (sceneId: string, stepIdx: number): number => {
  if (sceneId === 'chaos' && stepIdx === 1) return 5600;
  if (sceneId === 'tender' && stepIdx === 1) return 5400;
  if (sceneId === 'catch' && stepIdx >= 1) return 5000;
  if (sceneId === 'approve' && stepIdx === 2) return 4800;
  if (sceneId === 'zalo-oa') return 3800;
  if (sceneId === 'zalo-personal' && stepIdx === 1) return 4600;
  return 4200;
};

export const PresentationPage: React.FC = () => {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [navDir, setNavDir] = useState<'next' | 'prev'>('next');
  const [replayKey, setReplayKey] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [autoSpeed, setAutoSpeed] = useState<0.75 | 1 | 1.5>(1);

  const scene = PRESENTATION_SCENES[sceneIdx];
  const currentStep = scene.steps[stepIdx] ?? scene.steps[0];
  const isFirst = sceneIdx === 0 && stepIdx === 0;
  const isLast =
    sceneIdx === PRESENTATION_SCENES.length - 1 &&
    stepIdx === scene.steps.length - 1;

  const goNext = useCallback(() => {
    setNavDir('next');
    if (stepIdx < scene.steps.length - 1) {
      setStepIdx((s) => s + 1);
    } else if (sceneIdx < PRESENTATION_SCENES.length - 1) {
      setSceneIdx((i) => i + 1);
      setStepIdx(0);
    }
  }, [scene.steps.length, sceneIdx, stepIdx]);

  const goPrev = useCallback(() => {
    setNavDir('prev');
    if (stepIdx > 0) {
      setStepIdx((s) => s - 1);
    } else if (sceneIdx > 0) {
      const prevScene = PRESENTATION_SCENES[sceneIdx - 1];
      setSceneIdx((i) => i - 1);
      setStepIdx(prevScene.steps.length - 1);
    }
  }, [sceneIdx, stepIdx]);

  const jumpToScene = (idx: number) => {
    setNavDir(idx >= sceneIdx ? 'next' : 'prev');
    setSceneIdx(idx);
    setStepIdx(0);
    setReplayKey((k) => k + 1);
  };

  const replayScene = useCallback(() => {
    setStepIdx(0);
    setReplayKey((k) => k + 1);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const stepDurationMs = Math.round(getStepDurationMs(scene.id, stepIdx) / autoSpeed);

  const toggleAutoPlay = useCallback(() => {
    setAutoPlay((prev) => {
      if (!prev && isLast) {
        setNavDir('next');
        setSceneIdx(0);
        setStepIdx(0);
        setReplayKey((k) => k + 1);
      }
      return !prev;
    });
  }, [isLast]);

  const cycleSpeed = () => {
    setAutoSpeed((prev) => (prev === 1 ? 1.5 : prev === 1.5 ? 0.75 : 1));
  };

  useEffect(() => {
    if (!autoPlay) return;
    if (isLast) {
      setAutoPlay(false);
      return;
    }
    const timer = window.setTimeout(() => {
      goNext();
    }, stepDurationMs);
    return () => window.clearTimeout(timer);
  }, [autoPlay, isLast, stepDurationMs, goNext, sceneIdx, stepIdx, replayKey]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key.toLowerCase() === 'a') {
        e.preventDefault();
        toggleAutoPlay();
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setShowNotes((prev) => !prev);
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        replayScene();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, replayScene, toggleFullscreen, toggleAutoPlay]);

  const renderScene = () => {
    const key = `${scene.id}-${replayKey}`;
    switch (scene.id) {
      case 'chaos':
        return <Scene01Chaos key={key} step={stepIdx} />;
      case 'zalo-oa':
        return <Scene02ZaloOa key={key} step={stepIdx} />;
      case 'zalo-personal':
        return <Scene03ZaloPersonal key={key} step={stepIdx} />;
      case 'tender':
        return <Scene04Tender key={key} step={stepIdx} />;
      case 'catch':
        return <Scene05CatchError key={key} step={stepIdx} />;
      case 'approve':
        return <Scene06BossApprove key={key} step={stepIdx} />;
      case 'summary':
        return <Scene07Summary key={key} step={stepIdx} />;
      default:
        return null;
    }
  };

  return (
    <div className="relative h-[calc(100vh-4rem)] w-full bg-[#f5f7fb] flex flex-col overflow-hidden select-none">
      {/* Subtle architectural grid backdrop */}
      <div
        className="ri-blueprint-grid pointer-events-none absolute -right-24 -top-24 bottom-[-80px] w-[42%] opacity-35"
        aria-hidden="true"
      />

      {/* Top Scene Strip: 7 clickable scene dots + utility buttons */}
      <div className="relative z-10 px-6 lg:px-10 pt-3 pb-2 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {PRESENTATION_SCENES.map((sc, idx) => {
            const isCurrent = idx === sceneIdx;
            const isDone = idx < sceneIdx;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => jumpToScene(idx)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isCurrent
                    ? 'bg-[#193c83] text-white shadow-xs'
                    : isDone
                      ? 'bg-[#e6efff] text-[#193c83] hover:bg-[#d6e4fb]'
                      : 'bg-white/80 text-[#64748b] border border-[#dce5f0] hover:border-[#8da5c4] hover:text-[#193c83]'
                }`}
                title={`Cảnh ${sc.num}: ${sc.title}`}
              >
                <span className="font-mono text-[11px]">{sc.num}</span>
                {isCurrent && <span className="hidden sm:inline">{sc.kicker}</span>}
              </button>
            );
          })}
        </div>

        {/* Utility controls: Auto-play (A), Speed, Replay (R), Notes (N), Fullscreen (F) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleAutoPlay}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[12px] font-semibold cursor-pointer transition-all ${
              autoPlay
                ? 'bg-[#244ccb] border-[#244ccb] text-white shadow-xs'
                : 'bg-white/90 hover:bg-white border-[#dce5f0] text-[#193c83]'
            }`}
            title="Bật/tắt chế độ tự chạy mượt (A)"
          >
            {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{autoPlay ? 'Đang tự chạy' : 'Tự chạy'}</span>
            <kbd className={`hidden lg:inline text-[10px] font-mono ${autoPlay ? 'text-sky-200' : 'text-[#8da5c4]'}`}>
              A
            </kbd>
          </button>

          {autoPlay && (
            <button
              type="button"
              onClick={cycleSpeed}
              className="px-2 py-1.5 rounded-lg bg-[#edf3fc] hover:bg-[#dce8fb] border border-[#c8dcfb] text-[11px] font-mono font-bold text-[#193c83] cursor-pointer"
              title="Đổi tốc độ tự chạy"
            >
              {autoSpeed}x
            </button>
          )}

          <button
            type="button"
            onClick={replayScene}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/90 hover:bg-white border border-[#dce5f0] text-[12px] font-semibold text-[#556579] hover:text-[#193c83] cursor-pointer"
            title="Chạy lại cảnh này (R)"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Chạy lại</span>
            <kbd className="hidden lg:inline text-[10px] font-mono text-[#8da5c4]">R</kbd>
          </button>

          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[12px] font-semibold cursor-pointer transition-colors ${
              showNotes
                ? 'bg-[#193c83] border-[#193c83] text-white'
                : 'bg-white/90 hover:bg-white border-[#dce5f0] text-[#556579] hover:text-[#193c83]'
            }`}
            title="Bật/tắt lời thoại gợi ý (N)"
          >
            <StickyNote className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Lời thoại</span>
            <kbd className={`hidden lg:inline text-[10px] font-mono ${showNotes ? 'text-sky-200' : 'text-[#8da5c4]'}`}>
              N
            </kbd>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/90 hover:bg-white border border-[#dce5f0] text-[12px] font-semibold text-[#556579] hover:text-[#193c83] cursor-pointer"
            title="Toàn màn hình (F)"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <kbd className="hidden lg:inline text-[10px] font-mono text-[#8da5c4]">F</kbd>
          </button>
        </div>
      </div>

      {/* Scene Title & Step Caption */}
      <div className="relative z-10 px-6 lg:px-10 pt-2 pb-3 shrink-0 max-w-[1320px] w-full mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className="text-[12px] font-bold uppercase tracking-[0.16em] text-[#244ccb]">
              Cảnh {scene.num} / 07 · {scene.kicker}
            </div>
            <h1 className="text-[28px] sm:text-[34px] lg:text-[38px] font-bold tracking-[-0.03em] text-[#193c83] leading-tight mt-0.5">
              {scene.title}
            </h1>
          </div>

          {/* Step progress bars inside current scene */}
          <div className="flex items-center gap-1.5 pb-1 shrink-0">
            {scene.steps.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setStepIdx(i)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  i === stepIdx
                    ? 'w-8 bg-[#244ccb]'
                    : i < stepIdx
                      ? 'w-3 bg-[#8fb3f2]'
                      : 'w-3 bg-[#dce5f0] hover:bg-[#b8cae2]'
                }`}
                title={`Bước ${i + 1}`}
              />
            ))}
          </div>
        </div>

        <p key={`${scene.id}-cap-${stepIdx}`} className="ri-fade-up text-[18px] lg:text-[19px] text-[#556579] mt-1.5 max-w-4xl leading-snug">
          {currentStep.caption}
        </p>
      </div>

      {/* Main Stage */}
      <div className="relative z-10 flex-1 min-h-0 px-6 lg:px-10 py-2 overflow-y-auto">
        <div
          key={`${scene.id}-stage-${replayKey}`}
          className={`h-full ${navDir === 'next' ? 'ri-scene-next' : 'ri-scene-prev'}`}
        >
          {renderScene()}
        </div>
      </div>

      {/* Bottom Fixed Bar: Smooth Auto Progress + DualClock + Prev/Next Controls */}
      <div className="relative z-20 px-6 lg:px-10 py-3.5 bg-white/95 backdrop-blur-md border-t border-[#dce5f0] shrink-0">
        {autoPlay && !isLast && (
          <div className="absolute top-0 left-0 right-0 h-[3px] bg-[#edf2f8] overflow-hidden">
            <div
              key={`auto-${sceneIdx}-${stepIdx}-${autoSpeed}-${replayKey}`}
              className="ri-auto-progress h-full w-full bg-gradient-to-r from-[#193c83] via-[#244ccb] to-[#38bdf8]"
              style={{ animationDuration: `${stepDurationMs}ms` }}
            />
          </div>
        )}
        <div className="max-w-[1320px] mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <DualClock oldMin={currentStep.oldMin} newMin={currentStep.newMin} />
          </div>

          <div className="flex items-center gap-2.5 shrink-0 self-end lg:self-center">
            <button
              type="button"
              disabled={isFirst}
              onClick={goPrev}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#f5f7fb] hover:bg-[#edf3fc] border border-[#dce5f0] text-[14px] font-semibold text-[#1d2d42] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Lùi</span>
            </button>

            <button
              type="button"
              disabled={isLast}
              onClick={goNext}
              className="ri-sheen-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#193c83] hover:bg-[#14316b] disabled:opacity-40 text-white text-[15px] font-bold shadow-sm cursor-pointer disabled:cursor-not-allowed transition-colors"
            >
              <span>{isLast ? 'Hoàn tất' : 'Tiếp'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Presenter Speaker Notes Overlay (Toggle with N) */}
      {showNotes && (
        <div className="fixed bottom-24 left-6 z-40 max-w-md bg-[#0e234d]/95 text-white rounded-2xl border border-white/15 p-4 shadow-2xl backdrop-blur-md ri-fade-up">
          <div className="flex items-center justify-between gap-3 mb-1.5">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-sky-300">
              Ghi chú người trình bày · Cảnh {scene.num} · Bước {stepIdx + 1}/{scene.steps.length}
            </span>
            <button
              type="button"
              onClick={() => setShowNotes(false)}
              className="p-1 rounded-md text-blue-200 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="text-[13.5px] leading-relaxed text-blue-50">{currentStep.note}</p>
        </div>
      )}
    </div>
  );
};
