import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, ExtrudeGeometry, Shape, type Group } from 'three';

function createBusRearTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2462c2';
    ctx.fillRect(0, 0, 256, 256);

    // 뒷유리 + 테두리
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(16, 20, 224, 88);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(24, 28, 208, 72);

    // 상단 버스 번호 LED
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 38px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('163', 222, 74);

    // 하단 광고/안내 배너
    ctx.fillStyle = '#eef2f6';
    ctx.fillRect(18, 122, 220, 74);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(34, 140, 110, 10);
    ctx.fillRect(34, 158, 160, 8);
    ctx.fillRect(34, 174, 80, 8);

    // 범퍼 영역
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(0, 208, 256, 48);

    // 번호판
    ctx.fillStyle = '#facc15';
    ctx.fillRect(92, 218, 72, 22);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('서울74사 1630', 128, 233);

    // 후미등
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(16, 214, 42, 18);
    ctx.fillRect(198, 214, 42, 18);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(58, 214, 14, 18);
    ctx.fillRect(184, 214, 14, 18);
  }
  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createBusFrontLedTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('163 여의도', 128, 34);
  }
  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** 실제 세단 옆모습 실루엣을 ExtrudeGeometry로 생성 (길이 방향: Z) */
function createSedanGeometry() {
  const shape = new Shape();
  // x: 차량 전(-2.15) ~ 후(+2.15), y: 바닥 기준 높이
  shape.moveTo(-2.12, 0.28);
  shape.lineTo(-2.12, 0.72);
  shape.lineTo(-1.95, 0.86);
  shape.lineTo(-1.05, 0.94); // 본넷
  shape.lineTo(-0.48, 1.44); // 앞유리 경사
  shape.lineTo(0.62, 1.45); // 지붕
  shape.lineTo(1.28, 0.98); // 뒷유리 경사
  shape.lineTo(2.05, 0.92); // 트렁크
  shape.lineTo(2.14, 0.78);
  shape.lineTo(2.14, 0.28);
  shape.closePath();

  const geo = new ExtrudeGeometry(shape, {
    depth: 1.72,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  // 중심 맞추기 및 Z축을 진행 방향으로 회전
  geo.center();
  geo.rotateY(Math.PI / 2);
  return geo;
}

/** 실제 SUV 옆모습 실루엣 ExtrudeGeometry */
function createSuvGeometry() {
  const shape = new Shape();
  shape.moveTo(-2.24, 0.34);
  shape.lineTo(-2.24, 0.88);
  shape.lineTo(-2.06, 1.04);
  shape.lineTo(-1.08, 1.12); // 본넷
  shape.lineTo(-0.56, 1.72); // 앞유리
  shape.lineTo(1.62, 1.74); // 긴 지붕
  shape.lineTo(2.14, 1.12); // 리어 해치
  shape.lineTo(2.24, 0.96);
  shape.lineTo(2.24, 0.34);
  shape.closePath();

  const geo = new ExtrudeGeometry(shape, {
    depth: 1.84,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  geo.center();
  geo.rotateY(Math.PI / 2);
  return geo;
}

function Wheel({
  position,
  radius = 0.34,
  width = 0.22,
}: {
  position: [number, number, number];
  radius?: number;
  width?: number;
}) {
  return (
    <group position={position} rotation={[0, 0, Math.PI / 2]}>
      {/* 타이어 */}
      <mesh castShadow>
        <cylinderGeometry args={[radius, radius, width, 18]} />
        <meshStandardMaterial color="#181b20" roughness={0.94} />
      </mesh>
      {/* 휠 림(실버 허브캡) */}
      <mesh position={[0, 0.01, 0]}>
        <cylinderGeometry args={[radius * 0.58, radius * 0.58, width + 0.02, 12]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.32} metalness={0.75} />
      </mesh>
      {/* 중앙 캡 */}
      <mesh position={[0, 0.01, 0]}>
        <cylinderGeometry args={[radius * 0.2, radius * 0.2, width + 0.04, 10]} />
        <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.6} />
      </mesh>
    </group>
  );
}

interface VehicleConfig {
  id: string;
  type: 'bus' | 'sedan' | 'suv';
  x: number;
  startZ: number;
  speed: number;
  color: string;
}

const VEHICLES: VehicleConfig[] = [
  // 좌측 차로 (1차로, x = -9.6)
  { id: 'bus-163', type: 'bus', x: -9.6, startZ: 8, speed: 5.2, color: '#2b6ed4' },
  { id: 'sedan-l1', type: 'sedan', x: -9.6, startZ: -6, speed: 5.2, color: '#d8dde3' },
  { id: 'suv-l2', type: 'suv', x: -9.6, startZ: -20, speed: 5.2, color: '#374151' },
  // 중앙 차로 (2차로, x = -4.2)
  { id: 'sedan-c1', type: 'sedan', x: -4.2, startZ: 14, speed: 6.4, color: '#e5e7eb' },
  { id: 'sedan-c2', type: 'sedan', x: -4.2, startZ: 1, speed: 6.4, color: '#1f2937' },
  { id: 'suv-c3', type: 'suv', x: -4.2, startZ: -12, speed: 6.4, color: '#94a3b8' },
  { id: 'sedan-c4', type: 'sedan', x: -4.2, startZ: -25, speed: 6.4, color: '#7f1d1d' },
];

const FRONT_Z = -42;
const BACK_Z = 34;
const LOOP_LENGTH = BACK_Z - FRONT_Z;

function DetailedSedan({ color, geo }: { color: string; geo: ExtrudeGeometry }) {
  return (
    <group>
      {/* 압출 차체 */}
      <mesh geometry={geo} position={[0, 0.86, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.34} metalness={0.38} />
      </mesh>
      {/* 측면 유리 띠 */}
      <mesh position={[0.94, 1.18, 0.08]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.95, 0.42]} />
        <meshStandardMaterial color="#1b2430" roughness={0.18} metalness={0.5} />
      </mesh>
      <mesh position={[-0.94, 1.18, 0.08]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[1.95, 0.42]} />
        <meshStandardMaterial color="#1b2430" roughness={0.18} metalness={0.5} />
      </mesh>
      {/* 뒷유리 */}
      <mesh position={[0, 1.18, 0.96]} rotation={[-0.58, 0, 0]}>
        <planeGeometry args={[1.48, 0.56]} />
        <meshStandardMaterial color="#1b2430" roughness={0.16} metalness={0.5} />
      </mesh>
      {/* 앞유리 */}
      <mesh position={[0, 1.17, -0.78]} rotation={[-Math.PI + 0.72, 0, 0]}>
        <planeGeometry args={[1.48, 0.6]} />
        <meshStandardMaterial color="#1e293b" roughness={0.18} metalness={0.5} />
      </mesh>
      {/* 사이드미러 */}
      {[-0.99, 0.99].map((x) => (
        <mesh key={x} position={[x, 1.04, -0.58]}>
          <boxGeometry args={[0.16, 0.11, 0.22]} />
          <meshStandardMaterial color={color} roughness={0.35} metalness={0.35} />
        </mesh>
      ))}
      {/* 후미등 & 번호판 */}
      <mesh position={[-0.58, 0.72, 2.2]}>
        <boxGeometry args={[0.48, 0.14, 0.04]} />
        <meshStandardMaterial color="#dc2626" emissive="#991b1b" emissiveIntensity={0.45} />
      </mesh>
      <mesh position={[0.58, 0.72, 2.2]}>
        <boxGeometry args={[0.48, 0.14, 0.04]} />
        <meshStandardMaterial color="#dc2626" emissive="#991b1b" emissiveIntensity={0.45} />
      </mesh>
      <mesh position={[0, 0.62, 2.2]}>
        <boxGeometry args={[0.52, 0.14, 0.03]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.5} />
      </mesh>
      {/* 헤드라이트 */}
      <mesh position={[-0.6, 0.7, -2.2]}>
        <boxGeometry args={[0.42, 0.13, 0.04]} />
        <meshStandardMaterial color="#fef9c3" emissive="#fef08a" emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[0.6, 0.7, -2.2]}>
        <boxGeometry args={[0.42, 0.13, 0.04]} />
        <meshStandardMaterial color="#fef9c3" emissive="#fef08a" emissiveIntensity={0.6} />
      </mesh>
      {/* 바퀴 4개 */}
      <Wheel position={[-0.9, 0.34, -1.28]} radius={0.34} width={0.22} />
      <Wheel position={[0.9, 0.34, -1.28]} radius={0.34} width={0.22} />
      <Wheel position={[-0.9, 0.34, 1.28]} radius={0.34} width={0.22} />
      <Wheel position={[0.9, 0.34, 1.28]} radius={0.34} width={0.22} />
    </group>
  );
}

function DetailedSuv({ color, geo }: { color: string; geo: ExtrudeGeometry }) {
  return (
    <group>
      <mesh geometry={geo} position={[0, 1.03, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.38} metalness={0.32} />
      </mesh>
      {/* 측면 유리 */}
      <mesh position={[1.01, 1.4, 0.25]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[2.55, 0.5]} />
        <meshStandardMaterial color="#18202c" roughness={0.18} metalness={0.48} />
      </mesh>
      <mesh position={[-1.01, 1.4, 0.25]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[2.55, 0.5]} />
        <meshStandardMaterial color="#18202c" roughness={0.18} metalness={0.48} />
      </mesh>
      {/* 뒷유리 */}
      <mesh position={[0, 1.42, 1.9]} rotation={[-0.55, 0, 0]}>
        <planeGeometry args={[1.56, 0.62]} />
        <meshStandardMaterial color="#18202c" roughness={0.18} metalness={0.48} />
      </mesh>
      {/* 루프 레일 */}
      {[-0.72, 0.72].map((x) => (
        <mesh key={x} position={[x, 1.78, 0.45]}>
          <boxGeometry args={[0.07, 0.08, 2.1]} />
          <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
      {/* 사이드미러 */}
      {[-1.07, 1.07].map((x) => (
        <mesh key={x} position={[x, 1.24, -0.68]}>
          <boxGeometry args={[0.18, 0.14, 0.24]} />
          <meshStandardMaterial color={color} roughness={0.38} />
        </mesh>
      ))}
      {/* 후미등 & 번호판 */}
      <mesh position={[-0.64, 0.88, 2.3]}>
        <boxGeometry args={[0.48, 0.18, 0.04]} />
        <meshStandardMaterial color="#dc2626" emissive="#991b1b" emissiveIntensity={0.45} />
      </mesh>
      <mesh position={[0.64, 0.88, 2.3]}>
        <boxGeometry args={[0.48, 0.18, 0.04]} />
        <meshStandardMaterial color="#dc2626" emissive="#991b1b" emissiveIntensity={0.45} />
      </mesh>
      <mesh position={[0, 0.72, 2.3]}>
        <boxGeometry args={[0.56, 0.16, 0.03]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.5} />
      </mesh>
      {/* 바퀴 4개 */}
      <Wheel position={[-0.96, 0.38, -1.4]} radius={0.38} width={0.25} />
      <Wheel position={[0.96, 0.38, -1.4]} radius={0.38} width={0.25} />
      <Wheel position={[-0.96, 0.38, 1.4]} radius={0.38} width={0.25} />
      <Wheel position={[0.96, 0.38, 1.4]} radius={0.38} width={0.25} />
    </group>
  );
}

function DetailedBus({
  rearTex,
  frontLedTex,
}: {
  rearTex: CanvasTexture;
  frontLedTex: CanvasTexture;
}) {
  const windowZs = [-3.6, -1.8, 0, 1.8, 3.6];

  return (
    <group>
      {/* 메인 차체 */}
      <mesh position={[0, 1.85, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.55, 2.95, 10.6]} />
        <meshStandardMaterial color="#2462c2" roughness={0.42} metalness={0.18} />
      </mesh>
      {/* 하단 짙은 범퍼/스커트 띠 */}
      <mesh position={[0, 0.56, 0]}>
        <boxGeometry args={[2.58, 0.36, 10.66]} />
        <meshStandardMaterial color="#1e3a5f" roughness={0.6} />
      </mesh>
      {/* 상단 흰색/하늘색 포인트 띠 */}
      <mesh position={[0, 3.24, 0]}>
        <boxGeometry args={[2.57, 0.2, 10.62]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.55} />
      </mesh>
      {/* 분할된 좌/우 측면 창문 */}
      {windowZs.map((z) => (
        <group key={z}>
          <mesh position={[1.29, 2.25, z]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.56, 1.15]} />
            <meshStandardMaterial color="#17202c" roughness={0.18} metalness={0.5} />
          </mesh>
          <mesh position={[-1.29, 2.25, z]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[1.56, 1.15]} />
            <meshStandardMaterial color="#17202c" roughness={0.18} metalness={0.5} />
          </mesh>
        </group>
      ))}
      {/* 우측 승하차 문 프레임 */}
      {[-3.1, 1.1].map((z) => (
        <mesh key={z} position={[1.29, 1.48, z]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.92, 2.18]} />
          <meshStandardMaterial color="#1a2433" roughness={0.35} />
        </mesh>
      ))}
      {/* 전면 유리 & 행선지 LED */}
      <mesh position={[0, 2.18, -5.31]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[2.32, 1.45]} />
        <meshStandardMaterial color="#141d28" roughness={0.18} metalness={0.5} />
      </mesh>
      <mesh position={[0, 2.98, -5.32]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.7, 0.4]} />
        <meshStandardMaterial map={frontLedTex} />
      </mesh>
      {/* 사이드미러 */}
      {[-1.38, 1.38].map((x) => (
        <mesh key={x} position={[x, 2.4, -5.15]}>
          <boxGeometry args={[0.2, 0.42, 0.2]} />
          <meshStandardMaterial color="#181c22" roughness={0.6} />
        </mesh>
      ))}
      {/* 후면(+Z) */}
      <mesh position={[0, 1.85, 5.31]}>
        <planeGeometry args={[2.52, 2.92]} />
        <meshStandardMaterial map={rearTex} roughness={0.45} />
      </mesh>
      {/* 루프 에어컨 & 통풍구 */}
      <mesh position={[0, 3.5, -0.8]}>
        <boxGeometry args={[1.65, 0.34, 3.4]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.65} />
      </mesh>
      <mesh position={[0, 3.42, 2.6]}>
        <boxGeometry args={[1.2, 0.18, 1.2]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.65} />
      </mesh>
      {/* 바퀴 4개 */}
      <Wheel position={[-1.24, 0.48, -3.2]} radius={0.48} width={0.28} />
      <Wheel position={[1.24, 0.48, -3.2]} radius={0.48} width={0.28} />
      <Wheel position={[-1.24, 0.48, 3.1]} radius={0.48} width={0.28} />
      <Wheel position={[1.24, 0.48, 3.1]} radius={0.48} width={0.28} />
    </group>
  );
}

/**
 * 좌측/중앙 2개 차로의 디테일 업그레이드 간선버스(163) + 승용차/SUV 7대
 */
export default function CityBus({ moving = false }: { moving?: boolean }) {
  const busRearTex = useMemo(() => createBusRearTexture(), []);
  const busFrontLedTex = useMemo(() => createBusFrontLedTexture(), []);
  const sedanGeo = useMemo(() => createSedanGeometry(), []);
  const suvGeo = useMemo(() => createSuvGeometry(), []);
  const refs = useRef<(Group | null)[]>([]);
  const timeRef = useRef(0);

  useFrame((_, delta) => {
    if (!moving) return;
    timeRef.current += Math.min(delta, 0.05);
    const t = timeRef.current;

    VEHICLES.forEach((v, i) => {
      const grp = refs.current[i];
      if (!grp) return;
      const offset = (((v.startZ - FRONT_Z) - t * v.speed) % LOOP_LENGTH + LOOP_LENGTH) % LOOP_LENGTH;
      grp.position.z = FRONT_Z + offset;
    });
  });

  return (
    <group name="traffic-lane">
      {VEHICLES.map((v, i) => (
        <group
          key={v.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          position={[v.x, 0, v.startZ]}
        >
          {v.type === 'bus' ? (
            <DetailedBus rearTex={busRearTex} frontLedTex={busFrontLedTex} />
          ) : v.type === 'suv' ? (
            <DetailedSuv color={v.color} geo={suvGeo} />
          ) : (
            <DetailedSedan color={v.color} geo={sedanGeo} />
          )}
        </group>
      ))}
    </group>
  );
}
