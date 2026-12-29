import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import type { FirstPersonVirtualInput } from './FirstPersonWalker';

interface FirstPersonControlsOverlayProps {
  virtualInputRef: MutableRefObject<FirstPersonVirtualInput>;
  theme?: 'slate' | 'warm';
}

const MAX_RADIUS = 38;

/**
 * 1인칭 걷기 모바일·터치 친화 오버레이
 * - 좌측 하단: 멀티터치 가상 조이스틱 (전·후·좌·우 이동)
 * - 우측 하단: 자동 걷기(Auto-Walk) 토글 버튼
 * - 중앙 하단: PC/모바일 반응형 조작 안내 배지
 */
export default function FirstPersonControlsOverlay({
  virtualInputRef,
  theme = 'slate',
}: FirstPersonControlsOverlayProps) {
  const padRef = useRef<HTMLDivElement>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [autoWalk, setAutoWalk] = useState(false);

  // 컴포넌트 언마운트 시 가상 입력 초기화
  useEffect(() => {
    return () => {
      virtualInputRef.current.forward = 0;
      virtualInputRef.current.strafe = 0;
      virtualInputRef.current.autoWalk = false;
    };
  }, [virtualInputRef]);

  const updateStick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }

    setKnob({ x: dx, y: dy });
    // 화면 위쪽(dy < 0)이 전진(+1), 오른쪽(dx > 0)이 우측 이동(+1)
    virtualInputRef.current.forward = -dy / MAX_RADIUS;
    virtualInputRef.current.strafe = dx / MAX_RADIUS;
  };

  const resetStick = () => {
    activePointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    virtualInputRef.current.forward = 0;
    virtualInputRef.current.strafe = 0;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (activePointerIdRef.current !== null) return;
    activePointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    resetStick();
  };

  const toggleAutoWalk = () => {
    setAutoWalk((prev) => {
      const next = !prev;
      virtualInputRef.current.autoWalk = next;
      return next;
    });
  };

  const surfaceCls =
    theme === 'warm'
      ? 'border-amber-900/30 bg-stone-900/75 text-stone-100'
      : 'border-slate-500/35 bg-slate-900/75 text-slate-100';

  return (
    <>
      {/* 좌측 하단: 가상 조이스틱 */}
      <div
        ref={padRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        aria-label="이동 조이스틱"
        className={`pointer-events-auto absolute bottom-4 left-4 z-20 flex h-28 w-28 touch-none select-none items-center justify-center rounded-full border backdrop-blur-md ${surfaceCls}`}
      >
        {/* 방향 가이드 표시 */}
        <span className="pointer-events-none absolute top-2 text-[10px] opacity-50">▲</span>
        <span className="pointer-events-none absolute bottom-2 text-[10px] opacity-50">▼</span>
        <span className="pointer-events-none absolute left-2.5 text-[10px] opacity-50">◀</span>
        <span className="pointer-events-none absolute right-2.5 text-[10px] opacity-50">▶</span>

        {/* 조이스틱 노브 */}
        <div
          className="pointer-events-none h-11 w-11 rounded-full border border-white/40 bg-white/30 shadow-md transition-transform duration-75"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>

      {/* 우측 하단: 자동 걷기 토글 버튼 */}
      <button
        type="button"
        onClick={toggleAutoWalk}
        onPointerDown={(e) => e.stopPropagation()}
        className={`pointer-events-auto absolute right-4 bottom-4 z-20 flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-medium backdrop-blur-md transition ${
          autoWalk
            ? 'border-emerald-400/50 bg-emerald-600/80 text-white shadow-lg'
            : `${surfaceCls} hover:bg-slate-800/85`
        }`}
      >
        <span
          className={`h-2 w-2 rounded-full ${
            autoWalk ? 'animate-pulse bg-emerald-200' : 'bg-slate-400'
          }`}
        />
        {autoWalk ? '자동 걷기 ON' : '자동 걷기 OFF'}
      </button>

      {/* 중앙 하단: 반응형 조작 안내 배지 */}
      <div
        className={`pointer-events-none absolute bottom-4 left-1/2 z-10 hidden -translate-x-1/2 rounded-full border px-4 py-1.5 font-mono text-[11px] whitespace-nowrap backdrop-blur-md sm:block ${surfaceCls}`}
      >
        조이스틱 · ↑↓/WASD 이동 · 드래그 시선 · 자동 걷기
      </div>
    </>
  );
}
