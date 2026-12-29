import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Environment, OrbitControls } from '@react-three/drei';
import { ACESFilmicToneMapping, Vector3 } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import SkyDome from './SkyDome';
import NationalAssemblyHD from './NationalAssemblyHD';
import RoadAndBarricadesHD from './RoadAndBarricadesHD';
import StreetscapeHD from './StreetscapeHD';
import WinterTreesHD from './WinterTreesHD';
import CrowdHD from './CrowdHD';
import CrowdGlbHD from './CrowdGlbHD';
import CityBus from '../march/CityBus';
import Snowfall from '../march/Snowfall';
import FirstPersonWalker, { type FirstPersonVirtualInput } from '../march/FirstPersonWalker';
import FirstPersonControlsOverlay from '../march/FirstPersonControlsOverlay';

type ViewMode = 'photo' | 'traffic' | 'assembly' | 'aerial' | 'first-person';

interface CameraPreset {
  id: Exclude<ViewMode, 'first-person'>;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'photo', label: '사진 구도', position: [3.2, 4.1, 35], target: [2.0, 5.4, -32], fov: 28 },
  { id: 'traffic', label: '차량 근접', position: [-14.2, 2.7, 15.5], target: [-6.8, 1.5, -1], fov: 36 },
  { id: 'assembly', label: '국회의사당', position: [-2, 11, -2], target: [0, 14, -58], fov: 40 },
  { id: 'aerial', label: '항공 뷰', position: [10, 44, 48], target: [1.5, 2, -22], fov: 40 },
];

function OrbitCameraRig({
  preset,
  controlsRef,
}: {
  preset: CameraPreset;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();

  useEffect(() => {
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
 * 순수 코드 기반 최고 사양 국회대로 HD 데모
 * - ACESFilmic 톤매핑 + GLSL 겨울 흐린 하늘 돔 + 원경 스카이라인
 * - 512px 화강암 / 1024px 청동 파티나 돔 / 1024px 아스팔트 PBR
 * - 실제 개방형 3D 세로 살대 바리케이드 + 트러스 도로 표지판 + 공중 전선
 * - 알파 테스트 솔잎 다발 소나무 + 3단계 분기 겨울 나목
 * - 650명 고밀도 군중(헤어 6종·가방 4종) + 1인칭 걷기 모드 통합
 */
export default function GukhoeHDScene() {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('photo');
  const [marching, setMarching] = useState(false);
  const [snowEnabled, setSnowEnabled] = useState(false);
  const [useGlbCrowd, setUseGlbCrowd] = useState(true);
  const [fpResetToken, setFpResetToken] = useState(0);
  const virtualInputRef = useRef<FirstPersonVirtualInput>({
    forward: 0,
    strafe: 0,
    autoWalk: false,
  });

  const isFirstPerson = viewMode === 'first-person';
  const activePreset =
    CAMERA_PRESETS.find((p) => p.id === viewMode) ?? CAMERA_PRESETS[0];

  return (
    <div className="relative h-full w-full">
      <Canvas
        shadows
        camera={{
          position: CAMERA_PRESETS[0].position,
          fov: CAMERA_PRESETS[0].fov,
          near: 0.15,
          far: 360,
        }}
        dpr={[1, 2]}
        gl={{
          antialias: true,
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
      >
        <color attach="background" args={['#dfe4eb']} />
        <fog attach="fog" args={['#e2e7ee', 65, 195]} />

        {/* Poly Haven CC0 흐린 날 1K HDRI 환경맵 (차량 도장·유리·동판 돔·아스팔트 실사 반사광) */}
        <Suspense fallback={null}>
          <Environment files="/hdri/overcast_1k.hdr" environmentIntensity={0.85} />
        </Suspense>

        {/* 부드러운 겨울 흐린 날 조명 */}
        <hemisphereLight args={['#eef3fa', '#848b94', 1.35]} />
        <directionalLight
          position={[22, 46, 36]}
          intensity={1.2}
          color="#fffdf8"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-camera-left={-60}
          shadow-camera-right={60}
          shadow-camera-top={60}
          shadow-camera-bottom={-60}
          shadow-camera-near={5}
          shadow-camera-far={180}
        />

        {/* HD 씬 구성 요소 */}
        <SkyDome />
        <RoadAndBarricadesHD />
        <NationalAssemblyHD position={[0, 0, -58]} />
        <StreetscapeHD />
        <WinterTreesHD />
        <CityBus moving={marching} />
        {useGlbCrowd ? <CrowdGlbHD marching={marching} /> : <CrowdHD marching={marching} />}
        {snowEnabled && <Snowfall count={3200} />}

        {isFirstPerson ? (
          <FirstPersonWalker resetToken={fpResetToken} virtualInputRef={virtualInputRef} />
        ) : (
          <>
            <OrbitCameraRig preset={activePreset} controlsRef={controlsRef} />
            <OrbitControls
              ref={controlsRef}
              target={activePreset.target}
              enableDamping
              dampingFactor={0.06}
              minDistance={5}
              maxDistance={130}
              maxPolarAngle={Math.PI / 2 - 0.03}
            />
          </>
        )}
      </Canvas>

      {/* 상단 컨트롤 HUD */}
      <div className="pointer-events-auto absolute top-3 left-3 flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-500/35 bg-slate-900/75 p-1.5 text-xs text-slate-100 backdrop-blur-md">
        {CAMERA_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setViewMode(p.id)}
            className={`rounded-md px-2.5 py-1 transition ${
              viewMode === p.id
                ? 'bg-sky-500/30 font-medium text-sky-200'
                : 'text-slate-200 hover:bg-slate-700/70'
            }`}
          >
            {p.label}
          </button>
        ))}

        <button
          type="button"
          onClick={() => {
            setViewMode('first-person');
            setFpResetToken((v) => v + 1);
          }}
          className={`rounded-md px-2.5 py-1 transition ${
            isFirstPerson
              ? 'bg-amber-500/30 font-medium text-amber-200'
              : 'text-slate-200 hover:bg-slate-700/70'
          }`}
        >
          1인칭 걷기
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
          onClick={() => setUseGlbCrowd((v) => !v)}
          className={`rounded-md px-2.5 py-1 transition ${
            useGlbCrowd
              ? 'bg-violet-500/25 font-medium text-violet-200'
              : 'text-slate-200 hover:bg-slate-700/70'
          }`}
        >
          {useGlbCrowd ? '인물: 3D 모델' : '인물: 코드'}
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

      {/* 1인칭 모드일 때만 가상 조이스틱 + 자동 걷기 + 조작 안내 표시 */}
      {isFirstPerson && (
        <FirstPersonControlsOverlay virtualInputRef={virtualInputRef} theme="slate" />
      )}
    </div>
  );
}
