import { useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Vector3 } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import NationalAssembly from './NationalAssembly';
import PlazaGround from './PlazaGround';
import MarchingCrowd from './MarchingCrowd';
import RoadSign from './RoadSign';
import StageScreen from './StageScreen';
import CityBus from './CityBus';
import StreetProps from './StreetProps';
import Snowfall from './Snowfall';

type CameraPresetId = 'photo' | 'wide' | 'aerial';

interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'photo', label: '사진 구도', position: [3.6, 4.4, 34], target: [2.2, 5.2, -32], fov: 30 },
  { id: 'wide', label: '측면 와이드', position: [30, 12, 26], target: [1.5, 5.5, -24], fov: 42 },
  { id: 'aerial', label: '항공 뷰', position: [8, 42, 46], target: [1.5, 2, -22], fov: 42 },
];

function CameraRig({
  preset,
  controlsRef,
}: {
  preset: CameraPreset;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  const initialized = useRef(false);

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      return;
    }
    camera.position.set(...preset.position);
    if ('fov' in camera) {
      camera.fov = preset.fov;
      camera.updateProjectionMatrix();
    }
    if (controlsRef.current) {
      controlsRef.current.target.copy(new Vector3(...preset.target));
      controlsRef.current.update();
    }
  }, [preset, camera, controlsRef]);

  return null;
}

/**
 * 실제 사진 기반 국회대로 행진/집회 3D 씬 (흐린 겨울 낮)
 * - 국회대로 대형 표지판, 무대 LED 스크린, 파란 간선버스(163), 노랑/검정 안전 펜스
 * - 우측 소나무 및 지하철 3번 출구 캐노피
 * - 400명 밀집 겨울 패딩 군중 (옵션: 행진 모션, 눈 효과)
 */
export default function SnowyMarchScene() {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [marching, setMarching] = useState(false);
  const [snowEnabled, setSnowEnabled] = useState(false);
  const [preset, setPreset] = useState<CameraPreset>(CAMERA_PRESETS[0]);

  return (
    <div className="relative h-full w-full">
      <Canvas
        shadows
        camera={{
          position: CAMERA_PRESETS[0].position,
          fov: CAMERA_PRESETS[0].fov,
          near: 0.5,
          far: 320,
        }}
        dpr={[1, 2]}
        gl={{ antialias: true }}
      >
        {/* 흐린 겨울 낮 하늘 & 옅은 대기 원근 */}
        <color attach="background" args={['#dde3ea']} />
        <fog attach="fog" args={['#dde3ea', 55, 165]} />

        {/* 절차적 흐린 하늘 환경맵 (외부 HDR 없이 차량 클리어코트·유리·휠 반사광 표현) */}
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

        {/* 부드러운 흐린 날 확산광 */}
        <hemisphereLight args={['#f4f7fb', '#8c929a', 1.45]} />
        <directionalLight
          position={[18, 42, 32]}
          intensity={1.1}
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

        {/* 씬 구성 */}
        <PlazaGround />
        <NationalAssembly position={[0, 0, -58]} />
        <RoadSign position={[4.2, 0, -24]} />
        <StageScreen position={[3.2, 0, -27]} />
        <CityBus moving={marching} />
        <StreetProps />
        <MarchingCrowd marching={marching} />
        {snowEnabled && <Snowfall count={2800} />}

        <CameraRig preset={preset} controlsRef={controlsRef} />
        <OrbitControls
          ref={controlsRef}
          target={CAMERA_PRESETS[0].target}
          enableDamping
          dampingFactor={0.06}
          minDistance={6}
          maxDistance={120}
          maxPolarAngle={Math.PI / 2 - 0.03}
        />
      </Canvas>

      {/* 미니멀 컨트롤 HUD */}
      <div className="pointer-events-auto absolute top-3 left-3 flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-500/35 bg-slate-900/75 p-1.5 text-xs text-slate-100 backdrop-blur-md">
        {CAMERA_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPreset(p)}
            className={`rounded-md px-2.5 py-1 transition ${
              preset.id === p.id
                ? 'bg-sky-500/30 font-medium text-sky-200'
                : 'text-slate-200 hover:bg-slate-700/70'
            }`}
          >
            {p.label}
          </button>
        ))}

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
    </div>
  );
}
