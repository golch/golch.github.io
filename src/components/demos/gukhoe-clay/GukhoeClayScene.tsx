import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { ACESFilmicToneMapping, Vector3, type Group } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import NationalAssemblyHD from '../gukhoe-hd/NationalAssemblyHD';
import RoadAndBarricadesHD from '../gukhoe-hd/RoadAndBarricadesHD';
import StreetscapeHD from '../gukhoe-hd/StreetscapeHD';
import ClayTrees from './ClayTrees';
import ClayVehicles from './ClayVehicles';
import ClayPeople from './ClayPeople';
import Snowfall from '../march/Snowfall';
import FirstPersonWalker, { type FirstPersonVirtualInput } from '../march/FirstPersonWalker';
import FirstPersonControlsOverlay from '../march/FirstPersonControlsOverlay';
import { createClayBumpTexture, patchObjectToClayStyle } from './ClayShaderPatch';

type ViewMode = 'diorama' | 'closeup' | 'photo' | 'traffic' | 'assembly' | 'first-person';

interface CameraPreset {
  id: Exclude<ViewMode, 'first-person'>;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'diorama', label: '미니어처 구도', position: [14, 15, 36], target: [2.0, 4.5, -18], fov: 30 },
  { id: 'closeup', label: '피규어 정면', position: [4.2, 1.85, -24.0], target: [4.6, 1.35, -14.0], fov: 34 },
  { id: 'photo', label: '사진 구도', position: [3.2, 4.1, 35], target: [2.0, 5.4, -32], fov: 28 },
  { id: 'traffic', label: '차량 근접', position: [-14.2, 2.7, 15.5], target: [-6.8, 1.5, -1], fov: 36 },
  { id: 'assembly', label: '국회의사당', position: [-2, 11, -2], target: [0, 14, -58], fov: 40 },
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
 * 씬 전체를 감싸 클레이 지문 범프 + 스톱모션 보일(Boil)을 주기적으로 패치하고
 * 12fps / 8fps 스톱모션 클럭을 구동하는 래퍼
 */
function ClayDioramaWorld({
  marching,
  fps,
  snowEnabled,
}: {
  marching: boolean;
  fps: number;
  snowEnabled: boolean;
}) {
  const worldRef = useRef<Group>(null);
  const clayBump = useMemo(() => createClayBumpTexture(), []);
  const boilUniform = useMemo(() => ({ value: 0 }), []);
  const elapsedRef = useRef(0);
  const patchTimerRef = useRef(0);

  useEffect(() => {
    if (worldRef.current) {
      patchObjectToClayStyle(worldRef.current, clayBump, boilUniform);
    }
  }, [clayBump, boilUniform]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    // 스톱모션 모드(12fps/8fps)이고 애니메이션이 켜져 있을 때만 보일(Boil) 갱신
    // 60fps 모드(fps === 0)에서는 매끈한 클레이 질감 유지 + 부드러운 60fps 애니메이션
    if (marching && fps > 0) {
      elapsedRef.current += dt;
      boilUniform.value = Math.floor(elapsedRef.current * fps);
    } else if (fps === 0 && boilUniform.value !== 0) {
      boilUniform.value = 0;
    }

    // Suspense로 늦게 마운트되는 메시에도 클레이 패치가 자동 적용되도록 주기 체크
    patchTimerRef.current += dt;
    if (patchTimerRef.current > 0.6 && worldRef.current) {
      patchTimerRef.current = 0;
      patchObjectToClayStyle(worldRef.current, clayBump, boilUniform);
    }
  });

  return (
    <group ref={worldRef} name="clay-diorama-world">
      <RoadAndBarricadesHD />
      <NationalAssemblyHD position={[0, 0, -58]} />
      <StreetscapeHD />
      <ClayTrees />
      <ClayVehicles moving={marching} stopMotionFps={fps} />
      <ClayPeople marching={marching} stopMotionFps={fps} />
      {snowEnabled && <Snowfall count={2800} />}
    </group>
  );
}

/**
 * 국회대로 클레이메이션 에디션 (Stop-Motion Claymation Edition)
 * - fournarin/claymation 스타일 참고: 지문·엄지 눌림 점토 범프, 12fps/8fps 스톱모션 보일
 * - 12fps 스텝 VAT 걷기 & 차량 이동, 따뜻한 미니어처 스튜디오 조명, 틸트-시프트 매크로 렌즈 효과
 */
export default function GukhoeClayScene() {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('diorama');
  const [marching, setMarching] = useState(true);
  const [fps, setFps] = useState<0 | 12 | 8>(0);
  const [tiltShift, setTiltShift] = useState(true);
  const [snowEnabled, setSnowEnabled] = useState(false);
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
    <div className="relative h-full w-full overflow-hidden">
      <Canvas
        shadows
        camera={{
          position: CAMERA_PRESETS[0].position,
          fov: CAMERA_PRESETS[0].fov,
          near: 0.15,
          far: 340,
        }}
        dpr={[1, 2]}
        gl={{
          antialias: true,
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
      >
        {/* 따뜻한 미니어처 종이 배경 느낌의 스튜디오 하늘 & 부드러운 안개 */}
        <color attach="background" args={['#e7e1d7']} />
        <fog attach="fog" args={['#e7e1d7', 65, 190]} />

        {/* 따뜻한 테이블탑 스튜디오 소프트박스 환경광 */}
        <Suspense fallback={null}>
          <Environment resolution={128} frames={1}>
            <Lightformer
              form="rect"
              intensity={2.0}
              color="#fff6e6"
              position={[8, 16, 10]}
              rotation={[Math.PI / 2.4, 0, 0]}
              scale={[36, 36, 1]}
            />
            <Lightformer
              form="rect"
              intensity={1.1}
              color="#d5e4f5"
              position={[-18, 8, -10]}
              rotation={[0, Math.PI / 3, 0]}
              scale={[26, 14, 1]}
            />
            <Lightformer
              form="rect"
              intensity={0.75}
              color="#f3dfc4"
              position={[0, -6, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={[45, 45, 1]}
            />
          </Environment>
        </Suspense>

        {/* 미니어처 스튜디오 3점 조명 (따뜻한 키라이트 + 차가운 림/필라이트) */}
        <hemisphereLight args={['#fff5e4', '#9c8f82', 1.3]} />
        <directionalLight
          position={[24, 44, 34]}
          intensity={1.55}
          color="#fff1d6"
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
        <directionalLight position={[-26, 20, -24]} intensity={0.45} color="#bfd8f8" />

        {/* 클레이메이션 월드 */}
        <ClayDioramaWorld marching={marching} fps={fps} snowEnabled={snowEnabled} />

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

      {/* 매크로 틸트-시프트 렌즈 효과 (상·하단 아웃포커싱 블러 + 비네팅) */}
      {tiltShift && (
        <>
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[26%]"
            style={{
              backdropFilter: 'blur(3.5px)',
              WebkitBackdropFilter: 'blur(3.5px)',
              maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0) 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0) 100%)',
            }}
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[24%]"
            style={{
              backdropFilter: 'blur(3.5px)',
              WebkitBackdropFilter: 'blur(3.5px)',
              maskImage: 'linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0) 100%)',
              WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0) 100%)',
            }}
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(32,24,16,0.32) 100%)',
            }}
          />
        </>
      )}

      {/* 상단 컨트롤 HUD */}
      <div className="pointer-events-auto absolute top-3 left-3 z-10 flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-900/25 bg-stone-900/80 p-1.5 text-xs text-stone-100 backdrop-blur-md">
        {CAMERA_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setViewMode(p.id)}
            className={`rounded-md px-2.5 py-1 transition ${
              viewMode === p.id
                ? 'bg-amber-400/30 font-medium text-amber-200'
                : 'text-stone-200 hover:bg-stone-700/70'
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
              ? 'bg-amber-400/30 font-medium text-amber-200'
              : 'text-stone-200 hover:bg-stone-700/70'
          }`}
        >
          1인칭 걷기
        </button>

        <span className="mx-0.5 h-4 w-px bg-stone-600" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setMarching((v) => !v)}
          className={`rounded-md px-2.5 py-1 transition ${
            marching
              ? 'bg-emerald-500/25 font-medium text-emerald-200'
              : 'text-stone-200 hover:bg-stone-700/70'
          }`}
        >
          {marching ? '애니메이션 ON' : '애니메이션 OFF'}
        </button>

        <button
          type="button"
          onClick={() => setFps((v) => (v === 0 ? 12 : v === 12 ? 8 : 0))}
          className="rounded-md bg-stone-700/70 px-2.5 py-1 font-mono text-amber-200 transition hover:bg-stone-600/80"
        >
          {fps === 0 ? '60fps' : `${fps}fps`}
        </button>

        <button
          type="button"
          onClick={() => setTiltShift((v) => !v)}
          className={`rounded-md px-2.5 py-1 transition ${
            tiltShift
              ? 'bg-amber-400/25 font-medium text-amber-200'
              : 'text-stone-200 hover:bg-stone-700/70'
          }`}
        >
          {tiltShift ? '틸트시프트 ON' : '틸트시프트 OFF'}
        </button>

        <button
          type="button"
          onClick={() => setSnowEnabled((v) => !v)}
          className={`rounded-md px-2.5 py-1 transition ${
            snowEnabled
              ? 'bg-sky-500/25 font-medium text-sky-200'
              : 'text-stone-200 hover:bg-stone-700/70'
          }`}
        >
          {snowEnabled ? '눈 ON' : '눈 OFF'}
        </button>
      </div>

      {isFirstPerson && (
        <FirstPersonControlsOverlay virtualInputRef={virtualInputRef} theme="warm" />
      )}
    </div>
  );
}
