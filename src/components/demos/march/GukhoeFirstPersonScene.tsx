import { useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import NationalAssembly from './NationalAssembly';
import PlazaGround from './PlazaGround';
import MarchingCrowd from './MarchingCrowd';
import RoadSign from './RoadSign';
import StageScreen from './StageScreen';
import CityBus from './CityBus';
import StreetProps from './StreetProps';
import Snowfall from './Snowfall';
import FirstPersonWalker, { type FirstPersonVirtualInput } from './FirstPersonWalker';
import FirstPersonControlsOverlay from './FirstPersonControlsOverlay';

/**
 * 참여자 1인칭 시점 국회대로 데모
 * - PC: 방향키(↑↓←→) / WASD + 마우스 드래그
 * - 모바일: 좌측 하단 가상 조이스틱 + 우측 하단 자동 걷기 + 화면 드래그 시선
 */
export default function GukhoeFirstPersonScene() {
  const [marching, setMarching] = useState(false);
  const [snowEnabled, setSnowEnabled] = useState(false);
  const [resetToken, setResetToken] = useState(0);
  const virtualInputRef = useRef<FirstPersonVirtualInput>({
    forward: 0,
    strafe: 0,
    autoWalk: false,
  });

  return (
    <div className="relative h-full w-full">
      <Canvas
        shadows
        camera={{ fov: 56, near: 0.1, far: 320, position: [4.2, 1.62, 18.5] }}
        dpr={[1, 2]}
        gl={{ antialias: true }}
      >
        <color attach="background" args={['#dde3ea']} />
        <fog attach="fog" args={['#dde3ea', 52, 160]} />

        <Environment resolution={128} frames={1}>
          <Lightformer
            form="rect"
            intensity={1.8}
            color="#f4f8ff"
            position={[0, 12, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[40, 40, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#dce5f0"
            position={[15, 4, 15]}
            rotation={[0, -Math.PI / 4, 0]}
            scale={[20, 10, 1]}
          />
          <Lightformer
            form="rect"
            intensity={0.9}
            color="#cbd5e1"
            position={[-15, 5, -10]}
            rotation={[0, Math.PI / 3, 0]}
            scale={[20, 10, 1]}
          />
        </Environment>

        <hemisphereLight args={['#f4f7fb', '#8c929a', 1.45]} />
        <directionalLight
          position={[18, 42, 32]}
          intensity={1.15}
          color="#fffdf8"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-55}
          shadow-camera-right={55}
          shadow-camera-top={55}
          shadow-camera-bottom={-55}
          shadow-camera-near={5}
          shadow-camera-far={160}
        />

        <PlazaGround />
        <NationalAssembly position={[0, 0, -58]} />
        <RoadSign position={[4.2, 0, -24]} />
        <StageScreen position={[3.2, 0, -27]} />
        <CityBus moving={marching} />
        <StreetProps />
        <MarchingCrowd marching={marching} />
        {snowEnabled && <Snowfall count={2800} />}

        <FirstPersonWalker resetToken={resetToken} virtualInputRef={virtualInputRef} />
      </Canvas>

      {/* 상단 컨트롤 HUD */}
      <div className="pointer-events-auto absolute top-3 left-3 flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-500/35 bg-slate-900/75 p-1.5 text-xs text-slate-100 backdrop-blur-md">
        <button
          type="button"
          onClick={() => setResetToken((v) => v + 1)}
          className="rounded-md px-2.5 py-1 text-slate-200 transition hover:bg-slate-700/70"
        >
          위치 초기화
        </button>

        <span className="mx-0.5 h-4 w-px bg-slate-600" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setMarching((v) => !v)}
          className={`rounded-md px-2.5 py-1 transition ${
            marching
              ? 'bg-emerald-500/25 font-medium text-emerald-200'
              : 'text-slate-200 hover:bg-slate-700/70'
          }`}
        >
          {marching ? '애니메이션 ON' : '애니메이션 OFF'}
        </button>

        <button
          type="button"
          onClick={() => setSnowEnabled((v) => !v)}
          className={`rounded-md px-2.5 py-1 transition ${
            snowEnabled
              ? 'bg-sky-500/25 font-medium text-sky-200'
              : 'text-slate-200 hover:bg-slate-700/70'
          }`}
        >
          {snowEnabled ? '눈 ON' : '눈 OFF'}
        </button>
      </div>

      {/* 모바일 가상 조이스틱 + 자동 걷기 + 조작 안내 */}
      <FirstPersonControlsOverlay virtualInputRef={virtualInputRef} theme="slate" />
    </div>
  );
}
