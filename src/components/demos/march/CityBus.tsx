import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, DoubleSide, ExtrudeGeometry, Shape, type Group } from 'three';

function createBusRearTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // 서울 간선버스 블루 그라데이션
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#2a6bd6');
    grad.addColorStop(0.75, '#1e54ad');
    grad.addColorStop(1, '#163c7c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // 상단 흰 포인트 라인
    ctx.fillStyle = '#e5edf7';
    ctx.fillRect(0, 14, 512, 16);

    // 뒷유리 블랙 프레임
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(32, 42, 448, 174);
    const glassGrad = ctx.createLinearGradient(0, 42, 0, 216);
    glassGrad.addColorStop(0, '#2c3b4f');
    glassGrad.addColorStop(0.5, '#16202e');
    glassGrad.addColorStop(1, '#0c121a');
    ctx.fillStyle = glassGrad;
    ctx.fillRect(44, 54, 424, 150);

    // 상단 163 번호
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 72px sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('163', 446, 128);

    // 운행 노선 표기 (모집 안내 스티커 느낌)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(58, 70, 190, 42);
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('승무사원 모집', 153, 92);

    // 후면 광고 패널
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(36, 240, 440, 142);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(36, 240, 440, 10);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('동아운수', 66, 304);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(66, 326, 210, 12);
    ctx.fillRect(66, 348, 150, 10);
    // 광고 우측 그래픽 원
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.arc(412, 312, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.arc(412, 312, 18, 0, Math.PI * 2);
    ctx.fill();

    // 엔진룸 통풍구 루버
    ctx.fillStyle = '#143366';
    for (let y = 396; y <= 424; y += 9) {
      ctx.fillRect(110, y, 292, 4);
    }

    // 하단 범퍼 영역
    ctx.fillStyle = '#17253d';
    ctx.fillRect(0, 434, 512, 78);

    // 번호판
    ctx.fillStyle = '#facc15';
    ctx.fillRect(178, 450, 156, 44);
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 3;
    ctx.strokeRect(178, 450, 156, 44);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('서울74사 1630', 256, 474);

    // 후미등 + 방향지시등 + 반사판
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(28, 448, 86, 30);
    ctx.fillRect(398, 448, 86, 30);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(118, 448, 28, 30);
    ctx.fillRect(366, 448, 28, 30);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(28, 484, 54, 12);
    ctx.fillRect(430, 484, 54, 12);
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

function createPlateTexture(text: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 36;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 128, 36);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 14, 36);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 126, 34);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 70, 19);
  }
  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** 부드러운 세단 옆모습 실루엣 (ExtrudeGeometry, -Z가 전면/본넷, +Z가 후면/트렁크) */
function createSedanGeometry() {
  const depth = 1.72;
  const shape = new Shape();
  shape.moveTo(-2.14, 0.28);
  shape.lineTo(-2.14, 0.62);
  shape.quadraticCurveTo(-2.12, 0.84, -1.86, 0.9);
  shape.lineTo(-1.08, 0.97); // 본넷
  shape.quadraticCurveTo(-0.78, 1.24, -0.44, 1.44); // 앞유리 경사
  shape.lineTo(0.56, 1.45); // 지붕
  shape.quadraticCurveTo(0.95, 1.38, 1.32, 1.0); // 뒷유리 경사
  shape.lineTo(2.02, 0.93); // 트렁크
  shape.quadraticCurveTo(2.16, 0.88, 2.16, 0.64);
  shape.lineTo(2.16, 0.28);
  shape.closePath();

  const geo = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

/** 세단 측면 창문 (차체 실루엣과 정확히 맞물리는 사다리꼴 ExtrudeGeometry) */
function createSedanSideWindowGeometry() {
  const s = new Shape();
  // 반시계 방향(CCW) 정의
  s.moveTo(-0.96, 0.99);
  s.lineTo(1.22, 1.02);
  s.lineTo(0.56, 1.41);
  s.lineTo(-0.44, 1.4);
  s.closePath();

  const g = new ExtrudeGeometry(s, { depth: 0.036, bevelEnabled: false });
  g.translate(0, 0, -0.018);
  g.rotateY(-Math.PI / 2);
  return g;
}

/** SUV 옆모습 실루엣 (ExtrudeGeometry, -Z가 전면/본넷, +Z가 후면/해치) */
function createSuvGeometry() {
  const depth = 1.84;
  const shape = new Shape();
  shape.moveTo(-2.24, 0.34);
  shape.lineTo(-2.24, 0.78);
  shape.quadraticCurveTo(-2.2, 1.04, -1.94, 1.09);
  shape.lineTo(-1.08, 1.15);
  shape.lineTo(-0.52, 1.71);
  shape.quadraticCurveTo(-0.42, 1.76, -0.25, 1.76);
  shape.lineTo(1.58, 1.75);
  shape.quadraticCurveTo(1.76, 1.73, 1.88, 1.56);
  shape.lineTo(2.16, 1.1);
  shape.quadraticCurveTo(2.26, 0.98, 2.26, 0.72);
  shape.lineTo(2.26, 0.34);
  shape.closePath();

  const geo = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.06,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

/** SUV 측면 창문 (차체 실루엣과 정확히 맞물리는 사다리꼴 ExtrudeGeometry) */
function createSuvSideWindowGeometry() {
  const s = new Shape();
  // 반시계 방향(CCW) 정의
  s.moveTo(-0.96, 1.18);
  s.lineTo(2.02, 1.18);
  s.lineTo(1.62, 1.69);
  s.lineTo(-0.46, 1.69);
  s.closePath();

  const g = new ExtrudeGeometry(s, { depth: 0.036, bevelEnabled: false });
  g.translate(0, 0, -0.018);
  g.rotateY(-Math.PI / 2);
  return g;
}

/** 5스포크 알로이 휠 + 타이어 */
function Wheel({
  position,
  radius = 0.34,
  width = 0.22,
  side = 1,
}: {
  position: [number, number, number];
  radius?: number;
  width?: number;
  side?: 1 | -1;
}) {
  const spokeAngles = useMemo(
    () => [0, 1, 2, 3, 4].map((i) => (i / 5) * Math.PI * 2),
    []
  );
  const faceOffset = side * (width * 0.5 + 0.008);

  return (
    <group position={position}>
      {/* 타이어 */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[radius, radius, width, 20]} />
        <meshStandardMaterial color="#16191e" roughness={0.94} />
      </mesh>
      {/* 어두운 휠 웰 내부 */}
      <mesh position={[faceOffset - side * 0.015, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[radius * 0.66, radius * 0.66, 0.03, 16]} />
        <meshStandardMaterial color="#252b35" roughness={0.5} metalness={0.4} />
      </mesh>
      {/* 림 외곽 링 */}
      <mesh position={[faceOffset, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[radius * 0.62, radius * 0.075, 8, 20]} />
        <meshStandardMaterial color="#d4dce6" roughness={0.25} metalness={0.85} />
      </mesh>
      {/* 5스포크 */}
      {spokeAngles.map((a) => (
        <mesh key={a} position={[faceOffset, 0, 0]} rotation={[a, 0, 0]}>
          <boxGeometry args={[0.028, radius * 1.15, radius * 0.14]} />
          <meshStandardMaterial color="#cfd8e3" roughness={0.26} metalness={0.82} />
        </mesh>
      ))}
      {/* 중앙 허브 캡 */}
      <mesh position={[faceOffset + side * 0.008, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[radius * 0.17, radius * 0.17, 0.03, 12]} />
        <meshStandardMaterial color="#334155" roughness={0.3} metalness={0.7} />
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
  plate: string;
}

const VEHICLES: VehicleConfig[] = [
  { id: 'bus-163', type: 'bus', x: -9.6, startZ: 8, speed: 5.2, color: '#2b6ed4', plate: '서울74사1630' },
  { id: 'sedan-l1', type: 'sedan', x: -9.6, startZ: -6, speed: 5.2, color: '#e2e6eb', plate: '123가4567' },
  { id: 'suv-l2', type: 'suv', x: -9.6, startZ: -20, speed: 5.2, color: '#333b46', plate: '234나7890' },
  { id: 'sedan-c1', type: 'sedan', x: -4.2, startZ: 14, speed: 6.4, color: '#f1f3f5', plate: '345다1122' },
  { id: 'sedan-c2', type: 'sedan', x: -4.2, startZ: 1, speed: 6.4, color: '#1b2028', plate: '456라3344' },
  { id: 'suv-c3', type: 'suv', x: -4.2, startZ: -12, speed: 6.4, color: '#8f98a6', plate: '567마5566' },
  { id: 'sedan-c4', type: 'sedan', x: -4.2, startZ: -25, speed: 6.4, color: '#7c2429', plate: '678바7788' },
];

const FRONT_Z = -42;
const BACK_Z = 34;
const LOOP_LENGTH = BACK_Z - FRONT_Z;

function DetailedSedan({
  color,
  geo,
  sideWindowGeo,
  plateTex,
}: {
  color: string;
  geo: ExtrudeGeometry;
  sideWindowGeo: ExtrudeGeometry;
  plateTex: CanvasTexture;
}) {
  return (
    <group>
      {/* 클리어코트 도장 차체 (실제 높이 좌표계 y=0 기준) */}
      <mesh geometry={geo} position={[0, 0, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={color}
          roughness={0.28}
          metalness={0.42}
          clearcoat={0.85}
          clearcoatRoughness={0.18}
        />
      </mesh>
      {/* 하단 사이드 스커트/언더바디 */}
      <mesh position={[0, 0.32, 0]}>
        <boxGeometry args={[1.86, 0.14, 4.18]} />
        <meshStandardMaterial color="#181b21" roughness={0.85} />
      </mesh>
      {/* 측면 유리 (사다리꼴 차체 맞춤) + B필러 + 도어 핸들 */}
      {[-0.942, 0.942].map((x) => {
        const sign = x > 0 ? 1 : -1;
        return (
          <group key={x}>
            <mesh geometry={sideWindowGeo} position={[x, 0, 0]}>
              <meshPhysicalMaterial
                color="#142030"
                roughness={0.14}
                metalness={0.35}
                clearcoat={1}
                side={DoubleSide}
              />
            </mesh>
            {/* B필러 */}
            <mesh position={[x + sign * 0.022, 1.2, 0.08]}>
              <boxGeometry args={[0.016, 0.4, 0.09]} />
              <meshStandardMaterial color="#111318" roughness={0.6} />
            </mesh>
            {/* 도어 핸들 2개 */}
            <mesh position={[x + sign * 0.012, 0.88, -0.08]}>
              <boxGeometry args={[0.02, 0.04, 0.18]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[x + sign * 0.012, 0.88, 0.72]}>
              <boxGeometry args={[0.02, 0.04, 0.18]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.3} />
            </mesh>
          </group>
        );
      })}
      {/* 뒷유리 / 앞유리 (차체 경사각 정확히 정렬) */}
      <mesh position={[0, 1.24, 0.96]} rotation={[-0.96, 0, 0]}>
        <planeGeometry args={[1.56, 0.7]} />
        <meshPhysicalMaterial color="#111a26" roughness={0.1} metalness={0.3} clearcoat={1} />
      </mesh>
      <mesh position={[0, 1.22, -0.78]} rotation={[Math.PI + 0.9, 0, 0]}>
        <planeGeometry args={[1.56, 0.68]} />
        <meshPhysicalMaterial color="#131e2c" roughness={0.1} metalness={0.3} clearcoat={1} />
      </mesh>
      {/* 샤크핀 안테나 */}
      <mesh position={[0, 1.54, 0.44]}>
        <boxGeometry args={[0.06, 0.09, 0.2]} />
        <meshStandardMaterial color="#14181f" roughness={0.4} />
      </mesh>
      {/* 사이드미러 */}
      {[-0.98, 0.98].map((x) => (
        <mesh key={x} position={[x, 1.03, -0.58]}>
          <boxGeometry args={[0.18, 0.11, 0.22]} />
          <meshStandardMaterial color={color} roughness={0.3} metalness={0.4} />
        </mesh>
      ))}
      {/* 리어 LED 라이트 바 & 번호판 & 머플러 (+Z = 후면/트렁크) */}
      <mesh position={[0, 0.76, 2.22]}>
        <boxGeometry args={[1.64, 0.065, 0.04]} />
        <meshStandardMaterial color="#dc2626" emissive="#991b1b" emissiveIntensity={0.55} />
      </mesh>
      <mesh position={[-0.58, 0.72, 2.22]}>
        <boxGeometry args={[0.46, 0.14, 0.04]} />
        <meshStandardMaterial color="#ef4444" emissive="#991b1b" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0.58, 0.72, 2.22]}>
        <boxGeometry args={[0.46, 0.14, 0.04]} />
        <meshStandardMaterial color="#ef4444" emissive="#991b1b" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0, 0.56, 2.23]}>
        <planeGeometry args={[0.54, 0.15]} />
        <meshStandardMaterial map={plateTex} roughness={0.5} />
      </mesh>
      {[-0.52, 0.52].map((x) => (
        <mesh key={x} position={[x, 0.34, 2.2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.08, 10]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}
      {/* 전면 헤드라이트 & 라디에이터 그릴 (-Z = 전면/본넷) */}
      <mesh position={[0, 0.56, -2.2]}>
        <boxGeometry args={[0.92, 0.24, 0.04]} />
        <meshStandardMaterial color="#111318" roughness={0.6} />
      </mesh>
      {[-0.64, 0.64].map((x) => (
        <mesh key={x} position={[x, 0.7, -2.2]}>
          <boxGeometry args={[0.42, 0.12, 0.04]} />
          <meshStandardMaterial color="#fef9c3" emissive="#fef08a" emissiveIntensity={0.65} />
        </mesh>
      ))}
      {/* 바퀴 4개 */}
      <Wheel position={[-0.9, 0.34, -1.28]} radius={0.34} width={0.22} side={-1} />
      <Wheel position={[0.9, 0.34, -1.28]} radius={0.34} width={0.22} side={1} />
      <Wheel position={[-0.9, 0.34, 1.28]} radius={0.34} width={0.22} side={-1} />
      <Wheel position={[0.9, 0.34, 1.28]} radius={0.34} width={0.22} side={1} />
    </group>
  );
}

function DetailedSuv({
  color,
  geo,
  sideWindowGeo,
  plateTex,
}: {
  color: string;
  geo: ExtrudeGeometry;
  sideWindowGeo: ExtrudeGeometry;
  plateTex: CanvasTexture;
}) {
  return (
    <group>
      <mesh geometry={geo} position={[0, 0, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={color}
          roughness={0.32}
          metalness={0.36}
          clearcoat={0.8}
          clearcoatRoughness={0.2}
        />
      </mesh>
      {/* 하단 클래딩 범퍼 */}
      <mesh position={[0, 0.38, 0]}>
        <boxGeometry args={[1.98, 0.16, 4.46]} />
        <meshStandardMaterial color="#1f2329" roughness={0.9} />
      </mesh>
      {/* 측면 유리 (사다리꼴 차체 맞춤) + B/C 필러 */}
      {[-1.012, 1.012].map((x) => {
        const sign = x > 0 ? 1 : -1;
        return (
          <group key={x}>
            <mesh geometry={sideWindowGeo} position={[x, 0, 0]}>
              <meshPhysicalMaterial
                color="#142030"
                roughness={0.14}
                metalness={0.35}
                clearcoat={1}
                side={DoubleSide}
              />
            </mesh>
            <mesh position={[x + sign * 0.022, 1.43, 0.06]}>
              <boxGeometry args={[0.016, 0.5, 0.1]} />
              <meshStandardMaterial color="#111318" roughness={0.6} />
            </mesh>
            <mesh position={[x + sign * 0.022, 1.43, 0.94]}>
              <boxGeometry args={[0.016, 0.5, 0.12]} />
              <meshStandardMaterial color="#111318" roughness={0.6} />
            </mesh>
          </group>
        );
      })}
      {/* 뒷유리 / 앞유리 */}
      <mesh position={[0, 1.42, 2.02]} rotation={[-0.64, 0, 0]}>
        <planeGeometry args={[1.6, 0.56]} />
        <meshPhysicalMaterial color="#111a26" roughness={0.1} metalness={0.3} clearcoat={1} />
      </mesh>
      <mesh position={[0, 1.45, -0.82]} rotation={[Math.PI + 0.78, 0, 0]}>
        <planeGeometry args={[1.62, 0.68]} />
        <meshPhysicalMaterial color="#131e2c" roughness={0.1} metalness={0.3} clearcoat={1} />
      </mesh>
      {/* 리어 와이퍼 */}
      <mesh position={[0.18, 1.24, 2.15]} rotation={[0, 0, 0.2]}>
        <boxGeometry args={[0.42, 0.03, 0.03]} />
        <meshStandardMaterial color="#111318" />
      </mesh>
      {/* 루프 레일 + 샤크핀 */}
      {[-0.74, 0.74].map((x) => (
        <mesh key={x} position={[x, 1.84, 0.55]}>
          <boxGeometry args={[0.07, 0.08, 2.05]} />
          <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, 1.85, 1.25]}>
        <boxGeometry args={[0.06, 0.09, 0.2]} />
        <meshStandardMaterial color="#14181f" />
      </mesh>
      {/* 사이드미러 */}
      {[-1.08, 1.08].map((x) => (
        <mesh key={x} position={[x, 1.22, -0.68]}>
          <boxGeometry args={[0.2, 0.14, 0.24]} />
          <meshStandardMaterial color={color} roughness={0.35} />
        </mesh>
      ))}
      {/* 후미등 & 번호판 (+Z = 후면/해치) */}
      <mesh position={[0, 0.94, 2.31]}>
        <boxGeometry args={[1.72, 0.07, 0.04]} />
        <meshStandardMaterial color="#dc2626" emissive="#991b1b" emissiveIntensity={0.55} />
      </mesh>
      <mesh position={[-0.64, 0.88, 2.31]}>
        <boxGeometry args={[0.48, 0.18, 0.04]} />
        <meshStandardMaterial color="#ef4444" emissive="#991b1b" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0.64, 0.88, 2.31]}>
        <boxGeometry args={[0.48, 0.18, 0.04]} />
        <meshStandardMaterial color="#ef4444" emissive="#991b1b" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0, 0.68, 2.32]}>
        <planeGeometry args={[0.56, 0.16]} />
        <meshStandardMaterial map={plateTex} roughness={0.5} />
      </mesh>
      {/* 전면 헤드라이트 (-Z = 전면) */}
      {[-0.68, 0.68].map((x) => (
        <mesh key={x} position={[x, 0.88, -2.31]}>
          <boxGeometry args={[0.44, 0.15, 0.04]} />
          <meshStandardMaterial color="#fef9c3" emissive="#fef08a" emissiveIntensity={0.65} />
        </mesh>
      ))}
      {/* 바퀴 4개 */}
      <Wheel position={[-0.96, 0.38, -1.4]} radius={0.38} width={0.25} side={-1} />
      <Wheel position={[0.96, 0.38, -1.4]} radius={0.38} width={0.25} side={1} />
      <Wheel position={[-0.96, 0.38, 1.4]} radius={0.38} width={0.25} side={-1} />
      <Wheel position={[0.96, 0.38, 1.4]} radius={0.38} width={0.25} side={1} />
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
      {/* 메인 차체 (클리어코트) */}
      <mesh position={[0, 1.88, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.55, 2.95, 10.6]} />
        <meshPhysicalMaterial
          color="#2462c2"
          roughness={0.35}
          metalness={0.22}
          clearcoat={0.75}
          clearcoatRoughness={0.22}
        />
      </mesh>
      {/* 하단 짙은 범퍼/스커트 띠 */}
      <mesh position={[0, 0.56, 0]}>
        <boxGeometry args={[2.58, 0.38, 10.68]} />
        <meshStandardMaterial color="#183259" roughness={0.62} />
      </mesh>
      {/* 상단 흰색/하늘색 포인트 띠 */}
      <mesh position={[0, 3.28, 0]}>
        <boxGeometry args={[2.57, 0.2, 10.64]} />
        <meshStandardMaterial color="#e5edf7" roughness={0.5} />
      </mesh>
      {/* 분할된 좌/우 측면 창문 + 고무 몰딩 */}
      {windowZs.map((z) => (
        <group key={z}>
          <mesh position={[1.285, 2.28, z]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.64, 1.22]} />
            <meshStandardMaterial color="#10151c" roughness={0.6} />
          </mesh>
          <mesh position={[1.292, 2.28, z]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.52, 1.1]} />
            <meshPhysicalMaterial color="#142030" roughness={0.12} metalness={0.35} clearcoat={1} />
          </mesh>
          <mesh position={[-1.285, 2.28, z]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[1.64, 1.22]} />
            <meshStandardMaterial color="#10151c" roughness={0.6} />
          </mesh>
          <mesh position={[-1.292, 2.28, z]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[1.52, 1.1]} />
            <meshPhysicalMaterial color="#142030" roughness={0.12} metalness={0.35} clearcoat={1} />
          </mesh>
        </group>
      ))}
      {/* 우측 승하차 문 (앞문/중문) */}
      {[-3.3, 0.9].map((z) => (
        <group key={z}>
          <mesh position={[1.296, 1.5, z]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.96, 2.22]} />
            <meshStandardMaterial color="#152030" roughness={0.4} />
          </mesh>
          <mesh position={[1.302, 1.92, z]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.74, 1.12]} />
            <meshPhysicalMaterial color="#1d2e42" roughness={0.12} clearcoat={1} />
          </mesh>
        </group>
      ))}
      {/* 전면 유리, 와이퍼, 행선지 LED */}
      <mesh position={[0, 2.22, -5.31]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[2.32, 1.48]} />
        <meshPhysicalMaterial color="#131e2c" roughness={0.12} metalness={0.3} clearcoat={1} />
      </mesh>
      {[-0.5, 0.5].map((x) => (
        <mesh key={x} position={[x, 1.64, -5.33]} rotation={[0, 0, 0.25]}>
          <boxGeometry args={[0.68, 0.035, 0.03]} />
          <meshStandardMaterial color="#111318" />
        </mesh>
      ))}
      <mesh position={[0, 3.02, -5.32]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.7, 0.4]} />
        <meshStandardMaterial map={frontLedTex} />
      </mesh>
      {/* 확장형 사이드미러 암 */}
      {[-1.38, 1.38].map((x) => (
        <group key={x}>
          <mesh position={[x * 0.96, 2.66, -5.34]}>
            <boxGeometry args={[0.32, 0.05, 0.05]} />
            <meshStandardMaterial color="#181c22" />
          </mesh>
          <mesh position={[x, 2.42, -5.38]}>
            <boxGeometry args={[0.18, 0.44, 0.16]} />
            <meshStandardMaterial color="#181c22" roughness={0.55} />
          </mesh>
        </group>
      ))}
      {/* 후면(+Z) 고해상도 서울 163 리버리 */}
      <mesh position={[0, 1.88, 5.31]}>
        <planeGeometry args={[2.52, 2.94]} />
        <meshStandardMaterial map={rearTex} roughness={0.42} />
      </mesh>
      {/* 루프 에어컨 & 통풍구 */}
      <mesh position={[0, 3.52, -0.8]}>
        <boxGeometry args={[1.65, 0.34, 3.4]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.65} />
      </mesh>
      <mesh position={[0, 3.7, -0.8]}>
        <boxGeometry args={[1.2, 0.04, 2.8]} />
        <meshStandardMaterial color="#475569" roughness={0.7} />
      </mesh>
      <mesh position={[0, 3.44, 2.6]}>
        <boxGeometry args={[1.2, 0.18, 1.2]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.65} />
      </mesh>
      {/* 바퀴 4개 (5스포크 상용차 림) */}
      <Wheel position={[-1.24, 0.48, -3.2]} radius={0.48} width={0.28} side={-1} />
      <Wheel position={[1.24, 0.48, -3.2]} radius={0.48} width={0.28} side={1} />
      <Wheel position={[-1.24, 0.48, 3.1]} radius={0.48} width={0.28} side={-1} />
      <Wheel position={[1.24, 0.48, 3.1]} radius={0.48} width={0.28} side={1} />
    </group>
  );
}

/**
 * 코드 기반 고디테일 서울 간선버스(163) + 승용차/SUV 7대
 * - clearcoat 도장, ExtrudeGeometry 실루엣, 5스포크 알로이 휠, B/C 필러, 번호판
 */
export default function CityBus({
  moving = false,
  stopMotionFps = 0,
}: {
  moving?: boolean;
  stopMotionFps?: number;
}) {
  const busRearTex = useMemo(() => createBusRearTexture(), []);
  const busFrontLedTex = useMemo(() => createBusFrontLedTexture(), []);
  const sedanGeo = useMemo(() => createSedanGeometry(), []);
  const sedanSideWindowGeo = useMemo(() => createSedanSideWindowGeometry(), []);
  const suvGeo = useMemo(() => createSuvGeometry(), []);
  const suvSideWindowGeo = useMemo(() => createSuvSideWindowGeometry(), []);
  const plateTextures = useMemo(
    () => VEHICLES.map((v) => createPlateTexture(v.plate)),
    []
  );
  const refs = useRef<(Group | null)[]>([]);
  const timeRef = useRef(0);

  useFrame((_, delta) => {
    if (!moving) return;
    timeRef.current += Math.min(delta, 0.05);
    const t =
      stopMotionFps > 0
        ? Math.floor(timeRef.current * stopMotionFps) / stopMotionFps
        : timeRef.current;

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
            <DetailedSuv
              color={v.color}
              geo={suvGeo}
              sideWindowGeo={suvSideWindowGeo}
              plateTex={plateTextures[i]}
            />
          ) : (
            <DetailedSedan
              color={v.color}
              geo={sedanGeo}
              sideWindowGeo={sedanSideWindowGeo}
              plateTex={plateTextures[i]}
            />
          )}
        </group>
      ))}
    </group>
  );
}
