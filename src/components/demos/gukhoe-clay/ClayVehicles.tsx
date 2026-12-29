import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  ExtrudeGeometry,
  Shape,
  SphereGeometry,
  type Group,
} from 'three';
import { sculptClayGeometry } from './ClayShaderPatch';

function createClayBusRearTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#3b73c4';
    ctx.fillRect(0, 0, 512, 512);

    // 둥근 점토 창문 테두리
    ctx.fillStyle = '#2b3440';
    ctx.beginPath();
    ctx.roundRect(48, 48, 416, 172, 34);
    ctx.fill();

    // 손글씨 느낌의 163
    ctx.fillStyle = '#f8f5ee';
    ctx.font = '900 88px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('163', 430, 136);

    // 크림색 점토 광고판
    ctx.fillStyle = '#efe9dc';
    ctx.beginPath();
    ctx.roundRect(48, 252, 416, 132, 26);
    ctx.fill();
    ctx.fillStyle = '#5c6670';
    ctx.font = 'bold 42px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('동아운수', 256, 320);

    // 노란 번호판 + 동그란 후미등
    ctx.fillStyle = '#efc94c';
    ctx.beginPath();
    ctx.roundRect(172, 414, 168, 56, 16);
    ctx.fill();

    ctx.fillStyle = '#d9534f';
    ctx.beginPath();
    ctx.arc(92, 442, 28, 0, Math.PI * 2);
    ctx.arc(420, 442, 28, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** 둥글고 통통하게 손으로 빚은 클레이 버스 차체 */
function createClayBusBodyGeo() {
  const geo = new BoxGeometry(2.55, 2.75, 10.2, 10, 8, 22);
  // 모서리를 부드럽게 둥글리기 + 손빚음 요철
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / 1.275;
    const ny = y / 1.375;
    const nz = z / 5.1;
    // 코너 라운딩 (슈퍼엘립소이드 느낌으로 통통하게)
    const corner = Math.max(0, Math.abs(nx) * Math.abs(ny) - 0.55) * 0.28;
    const endCorner = Math.max(0, Math.abs(nz) * Math.abs(ny) - 0.6) * 0.25;
    x *= 1 - corner * 0.55;
    y *= 1 - (corner + endCorner) * 0.45;
    z *= 1 - endCorner * 0.16;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  return sculptClayGeometry(geo, 0.055, 2.4, 3.1);
}

/** 통통한 클레이 승용차 바디 (둥근 베벨 + 손빚음) */
function createClayCarBodyGeo(isSuv: boolean) {
  const s = new Shape();
  if (isSuv) {
    s.moveTo(-2.05, 0.36);
    s.quadraticCurveTo(-2.15, 0.95, -1.7, 1.08);
    s.lineTo(-1.02, 1.15);
    s.quadraticCurveTo(-0.62, 1.72, -0.22, 1.76);
    s.lineTo(1.48, 1.74);
    s.quadraticCurveTo(1.92, 1.68, 2.08, 1.12);
    s.quadraticCurveTo(2.18, 0.8, 2.08, 0.36);
    s.closePath();
  } else {
    s.moveTo(-2.02, 0.32);
    s.quadraticCurveTo(-2.1, 0.82, -1.68, 0.94);
    s.lineTo(-0.98, 1.0);
    s.quadraticCurveTo(-0.62, 1.48, -0.22, 1.5);
    s.lineTo(0.55, 1.5);
    s.quadraticCurveTo(0.95, 1.44, 1.24, 1.02);
    s.lineTo(1.82, 0.96);
    s.quadraticCurveTo(2.12, 0.88, 2.04, 0.32);
    s.closePath();
  }

  const depth = isSuv ? 1.62 : 1.52;
  const geo = new ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.22,
    bevelSize: 0.16,
    bevelSegments: 5,
    curveSegments: 14,
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(-Math.PI / 2);
  return sculptClayGeometry(geo, 0.045, 3.1, isSuv ? 7.2 : 4.5);
}

/** 손으로 뭉친 두툼한 클레이 타이어 */
function ClayWheel({
  position,
  radius = 0.36,
  width = 0.28,
}: {
  position: [number, number, number];
  radius?: number;
  width?: number;
}) {
  const tireGeo = useMemo(() => {
    const g = new CylinderGeometry(radius, radius, width, 16, 3);
    return sculptClayGeometry(g, 0.018, 6.5, 2.2);
  }, [radius, width]);

  return (
    <group position={position} rotation={[0, 0, Math.PI / 2]}>
      <mesh geometry={tireGeo} castShadow>
        <meshStandardMaterial color="#2c2d31" roughness={0.92} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[radius * 0.52, radius * 0.52, width + 0.03, 12]} />
        <meshStandardMaterial color="#e5dfd3" roughness={0.86} />
      </mesh>
    </group>
  );
}

interface ClayVehicleSpec {
  id: string;
  type: 'bus' | 'sedan' | 'suv';
  x: number;
  startZ: number;
  speed: number;
  color: string;
}

const VEHICLES: ClayVehicleSpec[] = [
  { id: 'clay-bus', type: 'bus', x: -9.6, startZ: 8, speed: 5.0, color: '#3b73c4' },
  { id: 'clay-c1', type: 'sedan', x: -9.6, startZ: -6, speed: 5.0, color: '#e9e2d2' }, // 크림 점토
  { id: 'clay-c2', type: 'suv', x: -9.6, startZ: -20, speed: 5.0, color: '#5d7367' }, // 세이지 그린 점토
  { id: 'clay-c3', type: 'sedan', x: -4.2, startZ: 14, speed: 6.0, color: '#d89f48' }, // 머스타드 옐로 점토
  { id: 'clay-c4', type: 'sedan', x: -4.2, startZ: 1, speed: 6.0, color: '#465263' }, // 슬레이트 블루 점토
  { id: 'clay-c5', type: 'suv', x: -4.2, startZ: -12, speed: 6.0, color: '#c45b4d' }, // 테라코타 레드 점토
  { id: 'clay-c6', type: 'sedan', x: -4.2, startZ: -25, speed: 6.0, color: '#d8cfc2' }, // 웜 베이지 점토
];

const FRONT_Z = -42;
const BACK_Z = 34;
const LOOP_LENGTH = BACK_Z - FRONT_Z;

/**
 * 손으로 빚은 듯 통통하고 울퉁불퉁한 클레이 버스 & 클레이 승용차/SUV
 * - 12fps / 8fps 스톱모션 주행 + 미세한 통통 튀는 흔들림
 */
export default function ClayVehicles({
  moving = true,
  stopMotionFps = 12,
}: {
  moving?: boolean;
  stopMotionFps?: number;
}) {
  const busBodyGeo = useMemo(() => createClayBusBodyGeo(), []);
  const sedanGeo = useMemo(() => createClayCarBodyGeo(false), []);
  const suvGeo = useMemo(() => createClayCarBodyGeo(true), []);
  const busRearTex = useMemo(() => createClayBusRearTexture(), []);
  const acBlobGeo = useMemo(() => {
    const g = new SphereGeometry(1, 14, 10);
    g.scale(0.85, 0.28, 1.55);
    return sculptClayGeometry(g, 0.04, 4.5, 9.1);
  }, []);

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
      // 스톱모션 주행 중 귀여운 미세 상하 흔들림
      grp.position.y = Math.abs(Math.sin(t * 7 + i * 1.7)) * 0.04;
      grp.rotation.z = Math.sin(t * 5 + i) * 0.012;
    });
  });

  return (
    <group name="clay-vehicles">
      {VEHICLES.map((v, i) => (
        <group
          key={v.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          position={[v.x, 0, v.startZ]}
        >
          {v.type === 'bus' ? (
            <group>
              {/* 통통한 클레이 버스 몸체 */}
              <mesh geometry={busBodyGeo} position={[0, 1.9, 0]} castShadow receiveShadow>
                <meshStandardMaterial color={v.color} roughness={0.86} />
              </mesh>
              {/* 둥근 클레이 창문 패치 (좌/우 5개) */}
              {[-3.4, -1.7, 0, 1.7, 3.4].map((wz) => (
                <group key={wz}>
                  <mesh position={[1.28, 2.22, wz]} rotation={[0, Math.PI / 2, 0]}>
                    <boxGeometry args={[1.36, 1.0, 0.08]} />
                    <meshStandardMaterial color="#2a3646" roughness={0.65} />
                  </mesh>
                  <mesh position={[-1.28, 2.22, wz]} rotation={[0, -Math.PI / 2, 0]}>
                    <boxGeometry args={[1.36, 1.0, 0.08]} />
                    <meshStandardMaterial color="#2a3646" roughness={0.65} />
                  </mesh>
                </group>
              ))}
              {/* 후면 163 플레이트 (손빚음 요철이 뚫고 나오지 않도록 도톰한 백킹 패널 + 텍스처) */}
              <mesh position={[0, 1.9, 5.11]}>
                <boxGeometry args={[2.16, 2.38, 0.14]} />
                <meshStandardMaterial color={v.color} roughness={0.86} />
              </mesh>
              <mesh position={[0, 1.9, 5.184]}>
                <planeGeometry args={[2.14, 2.36]} />
                <meshStandardMaterial map={busRearTex} roughness={0.85} />
              </mesh>
              {/* 전면 유리 + 동글동글한 클레이 헤드라이트 */}
              <mesh position={[0, 2.2, -5.14]} rotation={[0, Math.PI, 0]}>
                <boxGeometry args={[2.0, 1.25, 0.12]} />
                <meshStandardMaterial color="#283546" roughness={0.6} />
              </mesh>
              {[-0.78, 0.78].map((hx) => (
                <mesh key={hx} position={[hx, 1.05, -5.06]}>
                  <sphereGeometry args={[0.22, 12, 10]} />
                  <meshStandardMaterial color="#fdf0b8" emissive="#f4d06f" emissiveIntensity={0.35} roughness={0.7} />
                </mesh>
              ))}
              {/* 루프 클레이 에어컨 덩어리 */}
              <mesh geometry={acBlobGeo} position={[0, 3.35, -0.6]} castShadow>
                <meshStandardMaterial color="#e8e1d5" roughness={0.88} />
              </mesh>
              <ClayWheel position={[-1.22, 0.5, -3.1]} radius={0.5} width={0.34} />
              <ClayWheel position={[1.22, 0.5, -3.1]} radius={0.5} width={0.34} />
              <ClayWheel position={[-1.22, 0.5, 3.0]} radius={0.5} width={0.34} />
              <ClayWheel position={[1.22, 0.5, 3.0]} radius={0.5} width={0.34} />
            </group>
          ) : (
            <group>
              <mesh
                geometry={v.type === 'suv' ? suvGeo : sedanGeo}
                position={[0, 0, 0]}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial color={v.color} roughness={0.86} />
              </mesh>
              {/* 동글동글한 측면 점토 창문 패드 (캐빈 안쪽에 깔끔하게 안착) */}
              {[-1, 1].map((side) => (
                <mesh
                  key={side}
                  position={[
                    side * (v.type === 'suv' ? 0.97 : 0.92),
                    v.type === 'suv' ? 1.4 : 1.21,
                    v.type === 'suv' ? 0.58 : 0.16,
                  ]}
                >
                  <boxGeometry
                    args={[
                      0.12,
                      v.type === 'suv' ? 0.36 : 0.3,
                      v.type === 'suv' ? 1.56 : 1.18,
                    ]}
                  />
                  <meshStandardMaterial color="#2a3545" roughness={0.62} />
                </mesh>
              ))}
              {/* 동그란 클레이 후미등 2개 */}
              {[-0.58, 0.58].map((tx) => (
                <mesh
                  key={tx}
                  position={[tx, v.type === 'suv' ? 0.92 : 0.78, v.type === 'suv' ? 2.2 : 2.15]}
                >
                  <sphereGeometry args={[0.14, 10, 8]} />
                  <meshStandardMaterial color="#d94f45" emissive="#a8322a" emissiveIntensity={0.35} roughness={0.75} />
                </mesh>
              ))}
              {/* 동그란 클레이 헤드라이트 2개 */}
              {[-0.58, 0.58].map((hx) => (
                <mesh
                  key={hx}
                  position={[hx, v.type === 'suv' ? 0.9 : 0.74, v.type === 'suv' ? -2.2 : -2.14]}
                >
                  <sphereGeometry args={[0.14, 10, 8]} />
                  <meshStandardMaterial color="#fdf0b8" emissive="#f4d06f" emissiveIntensity={0.3} roughness={0.75} />
                </mesh>
              ))}
              <ClayWheel
                position={[-0.92, 0.36, -1.25]}
                radius={v.type === 'suv' ? 0.4 : 0.36}
                width={0.28}
              />
              <ClayWheel
                position={[0.92, 0.36, -1.25]}
                radius={v.type === 'suv' ? 0.4 : 0.36}
                width={0.28}
              />
              <ClayWheel
                position={[-0.92, 0.36, 1.25]}
                radius={v.type === 'suv' ? 0.4 : 0.36}
                width={0.28}
              />
              <ClayWheel
                position={[0.92, 0.36, 1.25]}
                radius={v.type === 'suv' ? 0.4 : 0.36}
                width={0.28}
              />
            </group>
          )}
        </group>
      ))}
    </group>
  );
}
