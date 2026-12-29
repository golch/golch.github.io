import { Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import { useTexture } from '@react-three/drei';
import { CanvasTexture, Object3D, RepeatWrapping, Vector2, type InstancedMesh } from 'three';

/** Poly Haven CC0 실사 아스팔트 PBR 도로면 (1K Diffuse + Normal + Roughness) */
function RealAsphaltSurface() {
  const [map, normalMap, roughnessMap] = useTexture([
    '/textures/asphalt/diff_1k.jpg',
    '/textures/asphalt/nor_gl_1k.jpg',
    '/textures/asphalt/rough_1k.jpg',
  ]);

  useLayoutEffect(() => {
    for (const tex of [map, normalMap, roughnessMap]) {
      tex.wrapS = RepeatWrapping;
      tex.wrapT = RepeatWrapping;
      tex.repeat.set(4, 15);
      tex.anisotropy = 8;
      tex.needsUpdate = true;
    }
  }, [map, normalMap, roughnessMap]);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -4]} receiveShadow>
      <planeGeometry args={[34, 124]} />
      <meshStandardMaterial
        map={map}
        normalMap={normalMap}
        normalScale={new Vector2(0.85, 0.85)}
        roughnessMap={roughnessMap}
        roughness={0.95}
        metalness={0.05}
      />
    </mesh>
  );
}

function createHighResAsphalt() {
  const w = 1024;
  const h = 1024;
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  colorCanvas.width = bumpCanvas.width = roughCanvas.width = w;
  colorCanvas.height = bumpCanvas.height = roughCanvas.height = h;

  const cCtx = colorCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');

  if (cCtx && bCtx && rCtx) {
    cCtx.fillStyle = '#4d535b';
    cCtx.fillRect(0, 0, w, h);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, w, h);
    rCtx.fillStyle = '#dcdcdc';
    rCtx.fillRect(0, 0, w, h);

    // 차로 타이어 마모 자국 (약간 더 어둡고 광택이 살아나는 트랙)
    const tracks = [210, 320, 620, 730];
    for (const tx of tracks) {
      const grad = cCtx.createLinearGradient(tx - 44, 0, tx + 44, 0);
      grad.addColorStop(0, 'rgba(26,30,36,0)');
      grad.addColorStop(0.5, 'rgba(22,26,32,0.28)');
      grad.addColorStop(1, 'rgba(26,30,36,0)');
      cCtx.fillStyle = grad;
      cCtx.fillRect(tx - 44, 0, 88, h);

      const rGrad = rCtx.createLinearGradient(tx - 44, 0, tx + 44, 0);
      rGrad.addColorStop(0, 'rgba(145,145,145,0)');
      rGrad.addColorStop(0.5, 'rgba(120,120,120,0.45)');
      rGrad.addColorStop(1, 'rgba(145,145,145,0)');
      rCtx.fillStyle = rGrad;
      rCtx.fillRect(tx - 44, 0, 88, h);
    }

    // 잔골재 알갱이
    for (let i = 0; i < 48000; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const v = 54 + Math.floor(Math.random() * 52);
      cCtx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
      cCtx.fillRect(x, y, 2, 2);

      const bv = 65 + Math.floor(Math.random() * 125);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, 2, 2);
    }

    // 아스팔트 타르 보수 균열
    cCtx.strokeStyle = 'rgba(20,23,28,0.48)';
    cCtx.lineWidth = 2;
    for (let k = 0; k < 8; k++) {
      let cx = Math.random() * w;
      let cy = Math.random() * h;
      cCtx.beginPath();
      cCtx.moveTo(cx, cy);
      for (let s = 0; s < 12; s++) {
        cx += (Math.random() - 0.5) * 52;
        cy += 22 + Math.random() * 44;
        cCtx.lineTo(cx, cy);
      }
      cCtx.stroke();
    }
  }

  const map = new CanvasTexture(colorCanvas);
  const bumpMap = new CanvasTexture(bumpCanvas);
  const roughnessMap = new CanvasTexture(roughCanvas);
  for (const t of [map, bumpMap, roughnessMap]) {
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
    t.repeat.set(3, 8);
    t.needsUpdate = true;
  }
  return { map, bumpMap, roughnessMap };
}

function createSidewalkPaverTextures() {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = bumpCanvas.width = size;
  colorCanvas.height = bumpCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');

  if (cCtx && bCtx) {
    cCtx.fillStyle = '#aeb3b9';
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#a0a0a0';
    bCtx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 4;
    const rh = size / rows;
    const cw = size / cols;

    for (let r = 0; r < rows; r++) {
      const offsetX = r % 2 === 0 ? 0 : cw / 2;
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + offsetX;
        const y = r * rh;
        const tint = -10 + Math.floor(Math.random() * 20);
        cCtx.fillStyle = `rgb(${172 + tint}, ${175 + tint}, ${180 + tint})`;
        cCtx.fillRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
        bCtx.strokeStyle = '#525252';
        bCtx.lineWidth = 2.5;
        bCtx.strokeRect(x, y, cw, rh);
      }
    }
  }

  const map = new CanvasTexture(colorCanvas);
  const bumpMap = new CanvasTexture(bumpCanvas);
  for (const t of [map, bumpMap]) {
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
    t.repeat.set(2, 16);
    t.needsUpdate = true;
  }
  return { map, bumpMap };
}

/**
 * 실제 서울 거리 질서유지선(개방형 세로 살대 + 노란 반사 바)
 * - 단순 판이 아니라 실제 틈새가 보이는 3D 강철 살대 InstancedMesh 구성
 */
export default function RoadAndBarricadesHD() {
  const asphalt = useMemo(() => createHighResAsphalt(), []);
  const sidewalk = useMemo(() => createSidewalkPaverTextures(), []);

  const topRailsRef = useRef<InstancedMesh>(null);
  const bottomRailsRef = useRef<InstancedMesh>(null);
  const feetRef = useRef<InstancedMesh>(null);
  const blackSlatsRef = useRef<InstancedMesh>(null);
  const yellowSlatsRef = useRef<InstancedMesh>(null);

  const sectionZ = useMemo(() => {
    const arr: number[] = [];
    for (let z = -22; z <= 32; z += 1.95) arr.push(z);
    return arr;
  }, []);

  const totalSections = sectionZ.length * 2; // 좌/우 양쪽 열
  const slatsPerSection = 7;
  const totalBlackSlats = totalSections * slatsPerSection;
  const totalYellowSlats = totalSections * 4;

  useLayoutEffect(() => {
    const dummy = new Object3D();
    const fenceXs = [-1.2, 12.8];

    let secIdx = 0;
    let blackIdx = 0;
    let yellowIdx = 0;

    for (const fx of fenceXs) {
      for (const z of sectionZ) {
        // 상단 강철 레일
        if (topRailsRef.current) {
          dummy.position.set(fx, 1.13, z);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          topRailsRef.current.setMatrixAt(secIdx, dummy.matrix);
        }
        // 하단 강철 레일
        if (bottomRailsRef.current) {
          dummy.position.set(fx, 0.14, z);
          dummy.updateMatrix();
          bottomRailsRef.current.setMatrixAt(secIdx, dummy.matrix);
        }
        // 바닥 T자 받침발
        if (feetRef.current) {
          dummy.position.set(fx, 0.035, z);
          dummy.updateMatrix();
          feetRef.current.setMatrixAt(secIdx, dummy.matrix);
        }

        // 세로 검정 강철 살대 7개 (실제 틈새 존재)
        if (blackSlatsRef.current) {
          for (let s = 0; s < slatsPerSection; s++) {
            const sz = z - 0.84 + (s / (slatsPerSection - 1)) * 1.68;
            dummy.position.set(fx, 0.63, sz);
            dummy.updateMatrix();
            blackSlatsRef.current.setMatrixAt(blackIdx++, dummy.matrix);
          }
        }

        // 세로 노란 반사 안전 바 4개
        if (yellowSlatsRef.current) {
          for (let y = 0; y < 4; y++) {
            const yz = z - 0.66 + y * 0.44;
            dummy.position.set(fx, 0.63, yz);
            dummy.updateMatrix();
            yellowSlatsRef.current.setMatrixAt(yellowIdx++, dummy.matrix);
          }
        }

        secIdx++;
      }
    }

    for (const ref of [topRailsRef, bottomRailsRef, feetRef, blackSlatsRef, yellowSlatsRef]) {
      if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
    }
  }, [sectionZ]);

  return (
    <group name="gukhoe-daero-road-hd">
      {/* 넓은 도심 지면 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -10]} receiveShadow>
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial color="#8f959c" roughness={0.95} />
      </mesh>

      {/* 국회대로 실사 아스팔트 PBR 본선 (Poly Haven CC0, 로딩 중 절차적 폴백) */}
      <Suspense
        fallback={
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -4]} receiveShadow>
            <planeGeometry args={[34, 124]} />
            <meshStandardMaterial
              map={asphalt.map}
              bumpMap={asphalt.bumpMap}
              bumpScale={0.04}
              roughnessMap={asphalt.roughnessMap}
              roughness={1}
              metalness={0.04}
            />
          </mesh>
        }
      >
        <RealAsphaltSurface />
      </Suspense>

      {/* 차선 점선 */}
      {[-34, -26, -18, -10, -2, 6, 14, 22, 30].map((z) => (
        <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[-6.8, 0.024, z]}>
          <planeGeometry args={[0.2, 3.2]} />
          <meshStandardMaterial color="#e5e7eb" roughness={0.9} transparent opacity={0.78} />
        </mesh>
      ))}

      {/* 도로 가장자리 실선 */}
      {[-12.6, 12.6].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.024, -4]}>
          <planeGeometry args={[0.18, 120]} />
          <meshStandardMaterial color="#e5e7eb" roughness={0.9} transparent opacity={0.62} />
        </mesh>
      ))}

      {/* 우측 보도블럭 + 화강암 연석 */}
      <mesh position={[18.8, 0.14, -4]} receiveShadow>
        <boxGeometry args={[12, 0.28, 124]} />
        <meshStandardMaterial
          map={sidewalk.map}
          bumpMap={sidewalk.bumpMap}
          bumpScale={0.03}
          roughness={0.92}
        />
      </mesh>
      <mesh position={[12.8, 0.15, -4]} receiveShadow>
        <boxGeometry args={[0.32, 0.3, 124]} />
        <meshStandardMaterial color="#9ea4ac" roughness={0.86} />
      </mesh>

      {/* 좌측 보도블럭 + 화강암 연석 */}
      <mesh position={[-19.5, 0.14, -4]} receiveShadow>
        <boxGeometry args={[8, 0.28, 124]} />
        <meshStandardMaterial
          map={sidewalk.map}
          bumpMap={sidewalk.bumpMap}
          bumpScale={0.03}
          roughness={0.92}
        />
      </mesh>
      <mesh position={[-15.5, 0.15, -4]} receiveShadow>
        <boxGeometry args={[0.32, 0.3, 124]} />
        <meshStandardMaterial color="#9ea4ac" roughness={0.86} />
      </mesh>

      {/* 횡단보도 */}
      {Array.from({ length: 11 }, (_, i) => -11.5 + i * 2.4).map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.025, -31]}>
          <planeGeometry args={[1.1, 3.4]} />
          <meshStandardMaterial color="#eef1f5" roughness={0.9} transparent opacity={0.76} />
        </mesh>
      ))}

      {/* 실제 개방형 3D 안전 펜스(바리케이드) */}
      <instancedMesh ref={topRailsRef} args={[undefined, undefined, totalSections]} castShadow>
        <boxGeometry args={[0.12, 0.09, 1.92]} />
        <meshStandardMaterial color="#181c22" roughness={0.45} metalness={0.55} />
      </instancedMesh>
      <instancedMesh ref={bottomRailsRef} args={[undefined, undefined, totalSections]}>
        <boxGeometry args={[0.1, 0.08, 1.92]} />
        <meshStandardMaterial color="#181c22" roughness={0.5} metalness={0.5} />
      </instancedMesh>
      <instancedMesh ref={feetRef} args={[undefined, undefined, totalSections]}>
        <boxGeometry args={[0.48, 0.07, 0.14]} />
        <meshStandardMaterial color="#14171c" roughness={0.6} metalness={0.45} />
      </instancedMesh>
      <instancedMesh ref={blackSlatsRef} args={[undefined, undefined, totalBlackSlats]} castShadow>
        <boxGeometry args={[0.06, 0.94, 0.065]} />
        <meshStandardMaterial color="#191d24" roughness={0.5} metalness={0.5} />
      </instancedMesh>
      <instancedMesh ref={yellowSlatsRef} args={[undefined, undefined, totalYellowSlats]} castShadow>
        <boxGeometry args={[0.078, 0.86, 0.085]} />
        <meshStandardMaterial color="#e8c32a" roughness={0.35} metalness={0.22} />
      </instancedMesh>
    </group>
  );
}
