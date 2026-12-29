import { useLayoutEffect, useMemo, useRef } from 'react';
import { CanvasTexture, Object3D, RepeatWrapping, type InstancedMesh } from 'three';

const PILLAR_COUNT = 24;

function createGraniteTextures(repeatX = 4, repeatY = 2) {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = bumpCanvas.width = size;
  colorCanvas.height = bumpCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');

  if (cCtx && bCtx) {
    cCtx.fillStyle = '#d8d3ca';
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#b0b0b0';
    bCtx.fillRect(0, 0, size, size);

    // 석재 블록 그리드 (가로/세로 줄눈)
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
        cCtx.fillStyle = `rgb(${216 + tint}, ${211 + tint}, ${202 + tint})`;
        cCtx.fillRect(x + 1, y + 1, cw - 2, rh - 2);

        // 미세한 화강암 반점
        for (let s = 0; s < 35; s++) {
          const sx = x + Math.random() * cw;
          const sy = y + Math.random() * rh;
          const v = 165 + Math.floor(Math.random() * 75);
          cCtx.fillStyle = `rgba(${v},${v - 2},${v - 6},0.28)`;
          cCtx.fillRect(sx, sy, 2, 2);
        }

        // 줄눈 음영(bump)
        bCtx.strokeStyle = '#606060';
        bCtx.lineWidth = 2;
        bCtx.strokeRect(x, y, cw, rh);
      }
    }
  }

  const map = new CanvasTexture(colorCanvas);
  const bumpMap = new CanvasTexture(bumpCanvas);
  for (const tex of [map, bumpMap]) {
    tex.wrapS = RepeatWrapping;
    tex.wrapT = RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.needsUpdate = true;
  }
  return { map, bumpMap };
}

function createCopperDomeTextures() {
  const w = 512;
  const h = 256;
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = bumpCanvas.width = w;
  colorCanvas.height = bumpCanvas.height = h;

  const cCtx = colorCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');

  if (cCtx && bCtx) {
    // 국회의사당 특유의 연한 청동/민트 파티나 그라데이션
    const grad = cCtx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#96c2b8');
    grad.addColorStop(0.55, '#76aa9f');
    grad.addColorStop(1, '#5d8e84');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, 0, w, h);

    bCtx.fillStyle = '#909090';
    bCtx.fillRect(0, 0, w, h);

    // 세로 동판 이음새
    for (let x = 0; x < w; x += 16) {
      cCtx.fillStyle = 'rgba(255,255,255,0.12)';
      cCtx.fillRect(x, 0, 2, h);
      cCtx.fillStyle = 'rgba(35,62,58,0.22)';
      cCtx.fillRect(x + 2, 0, 2, h);

      bCtx.fillStyle = '#dcdcdc';
      bCtx.fillRect(x, 0, 3, h);
    }

    // 미세한 세월 얼룩
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = 4 + Math.random() * 14;
      cCtx.fillStyle =
        Math.random() > 0.5 ? 'rgba(175,214,205,0.08)' : 'rgba(56,92,86,0.08)';
      cCtx.beginPath();
      cCtx.arc(x, y, r, 0, Math.PI * 2);
      cCtx.fill();
    }
  }

  const map = new CanvasTexture(colorCanvas);
  const bumpMap = new CanvasTexture(bumpCanvas);
  map.wrapS = bumpMap.wrapS = RepeatWrapping;
  map.wrapT = bumpMap.wrapT = RepeatWrapping;
  map.needsUpdate = true;
  bumpMap.needsUpdate = true;
  return { map, bumpMap };
}

/**
 * 국회의사당 본관 절차적 PBR 모델 (흐린 겨울 낮)
 * - 절차적 화강암 블록/줄눈 텍스처 + bumpMap
 * - 청동 파티나 돔 텍스처 + 세로 이음새
 * - 기둥 주두(capital)/주초(plinth), 창문 프레임, 처마 디테일
 */
export default function NationalAssembly({ position = [0, 0, -58] as [number, number, number] }) {
  const pillarsRef = useRef<InstancedMesh>(null);
  const capitalsRef = useRef<InstancedMesh>(null);
  const plinthsRef = useRef<InstancedMesh>(null);
  const rearPillarsRef = useRef<InstancedMesh>(null);
  const windowsRef = useRef<InstancedMesh>(null);
  const windowFramesRef = useRef<InstancedMesh>(null);

  const graniteMain = useMemo(() => createGraniteTextures(6, 2), []);
  const graniteTrim = useMemo(() => createGraniteTextures(8, 1), []);
  const domeTex = useMemo(() => createCopperDomeTextures(), []);

  const pillarPositions = useMemo(() => {
    const arr: [number, number, number][] = [];
    const span = 52;
    for (let i = 0; i < PILLAR_COUNT; i++) {
      const x = -span / 2 + (span / (PILLAR_COUNT - 1)) * i;
      arr.push([x, 10.6, 10.8]);
    }
    return arr;
  }, []);

  const windowPositions = useMemo(() => {
    const arr: [number, number, number][] = [];
    const rows = [5.2, 8.0, 10.8, 13.6];
    for (const y of rows) {
      for (let i = -14; i <= 14; i++) {
        if (Math.abs(i) <= 1 && y < 6.0) continue;
        arr.push([i * 1.78, y, 8.62]);
      }
    }
    return arr;
  }, []);

  useLayoutEffect(() => {
    const dummy = new Object3D();

    pillarPositions.forEach(([x, y, z], i) => {
      if (pillarsRef.current) {
        dummy.position.set(x, y, z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pillarsRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (capitalsRef.current) {
        dummy.position.set(x, y + 7.55, z);
        dummy.updateMatrix();
        capitalsRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (plinthsRef.current) {
        dummy.position.set(x, 3.08, z);
        dummy.updateMatrix();
        plinthsRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (rearPillarsRef.current) {
        dummy.position.set(x, y, -10.8);
        dummy.updateMatrix();
        rearPillarsRef.current.setMatrixAt(i, dummy.matrix);
      }
    });

    windowPositions.forEach(([x, y, z], i) => {
      if (windowsRef.current) {
        dummy.position.set(x, y, z + 0.04);
        dummy.updateMatrix();
        windowsRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (windowFramesRef.current) {
        dummy.position.set(x, y, z);
        dummy.updateMatrix();
        windowFramesRef.current.setMatrixAt(i, dummy.matrix);
      }
    });

    for (const ref of [
      pillarsRef,
      capitalsRef,
      plinthsRef,
      rearPillarsRef,
      windowsRef,
      windowFramesRef,
    ]) {
      if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
    }
  }, [pillarPositions, windowPositions]);

  const ribAngles = useMemo(
    () => Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI),
    []
  );

  return (
    <group position={position} name="national-assembly-pbr">
      {/* 넓은 화강암 기단 */}
      <mesh position={[0, 1.4, 0]} receiveShadow castShadow>
        <boxGeometry args={[60, 2.8, 25]} />
        <meshStandardMaterial
          map={graniteTrim.map}
          bumpMap={graniteTrim.bumpMap}
          bumpScale={0.04}
          roughness={0.9}
        />
      </mesh>

      {/* 정면 계단 + 좌우 난간 벽 */}
      {[0, 1, 2, 3, 4].map((step) => (
        <mesh
          key={step}
          position={[0, 0.28 + step * 0.48, 15.2 - step * 0.72]}
          receiveShadow
        >
          <boxGeometry args={[26, 0.48, 0.84]} />
          <meshStandardMaterial color={step % 2 === 0 ? '#c4c0b7' : '#d2cec5'} roughness={0.9} />
        </mesh>
      ))}
      {[-13.5, 13.5].map((x) => (
        <mesh key={x} position={[x, 1.4, 13.8]} receiveShadow castShadow>
          <boxGeometry args={[1.1, 2.6, 4.4]} />
          <meshStandardMaterial map={graniteTrim.map} roughness={0.88} />
        </mesh>
      ))}

      {/* 본관 몸체 (화강암 PBR) */}
      <mesh position={[0, 10.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[55, 14.8, 17]} />
        <meshStandardMaterial
          map={graniteMain.map}
          bumpMap={graniteMain.bumpMap}
          bumpScale={0.05}
          roughness={0.86}
        />
      </mesh>

      {/* 창틀 프레임 + 4층 유리창 */}
      <instancedMesh ref={windowFramesRef} args={[undefined, undefined, windowPositions.length]}>
        <boxGeometry args={[1.16, 1.88, 0.14]} />
        <meshStandardMaterial color="#b9b4aa" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={windowsRef} args={[undefined, undefined, windowPositions.length]}>
        <boxGeometry args={[0.96, 1.66, 0.1]} />
        <meshPhysicalMaterial
          color="#465666"
          roughness={0.2}
          metalness={0.35}
          clearcoat={0.8}
        />
      </instancedMesh>

      {/* 정면 열주 24개 + 주초 + 주두 */}
      <instancedMesh
        ref={pillarsRef}
        args={[undefined, undefined, PILLAR_COUNT]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.56, 0.65, 14.8, 14]} />
        <meshStandardMaterial
          color="#e5e1d8"
          bumpMap={graniteTrim.bumpMap}
          bumpScale={0.02}
          roughness={0.82}
        />
      </instancedMesh>
      <instancedMesh ref={plinthsRef} args={[undefined, undefined, PILLAR_COUNT]}>
        <boxGeometry args={[1.55, 0.6, 1.55]} />
        <meshStandardMaterial color="#d2cec4" roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={capitalsRef} args={[undefined, undefined, PILLAR_COUNT]}>
        <boxGeometry args={[1.65, 0.65, 1.65]} />
        <meshStandardMaterial color="#dedad0" roughness={0.84} />
      </instancedMesh>

      {/* 후면 열주 */}
      <instancedMesh ref={rearPillarsRef} args={[undefined, undefined, PILLAR_COUNT]}>
        <cylinderGeometry args={[0.56, 0.65, 14.8, 10]} />
        <meshStandardMaterial color="#cbc7be" roughness={0.85} />
      </instancedMesh>

      {/* 상단 엔타블러처(처마) + 음영 몰딩 */}
      <mesh position={[0, 19.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[59, 2.5, 24]} />
        <meshStandardMaterial
          map={graniteTrim.map}
          bumpMap={graniteTrim.bumpMap}
          bumpScale={0.04}
          roughness={0.84}
        />
      </mesh>
      <mesh position={[0, 20.52, 0]}>
        <boxGeometry args={[60.2, 0.36, 25.0]} />
        <meshStandardMaterial color="#eae6de" roughness={0.82} />
      </mesh>
      <mesh position={[0, 17.85, 11.4]}>
        <boxGeometry args={[58.6, 0.36, 1.4]} />
        <meshStandardMaterial color="#a6a29a" roughness={0.9} />
      </mesh>

      {/* 상단 파라펫 */}
      <mesh position={[0, 21.1, 0]}>
        <boxGeometry args={[52, 0.9, 18]} />
        <meshStandardMaterial map={graniteTrim.map} roughness={0.88} />
      </mesh>

      {/* 중앙 돔 받침(드럼) */}
      <mesh position={[0, 23.6, 0]} castShadow>
        <cylinderGeometry args={[11.4, 12.0, 5.2, 36]} />
        <meshStandardMaterial
          map={graniteTrim.map}
          bumpMap={graniteTrim.bumpMap}
          bumpScale={0.03}
          roughness={0.84}
        />
      </mesh>
      <mesh position={[0, 26.12, 0]}>
        <cylinderGeometry args={[11.9, 11.9, 0.42, 36]} />
        <meshStandardMaterial color="#e5e1d8" roughness={0.82} />
      </mesh>

      {/* 청동 파티나 돔 */}
      <mesh position={[0, 26.0, 0]} castShadow>
        <sphereGeometry args={[11.2, 48, 28, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          map={domeTex.map}
          bumpMap={domeTex.bumpMap}
          bumpScale={0.06}
          roughness={0.56}
          metalness={0.28}
        />
      </mesh>

      {/* 돔 리브 */}
      {ribAngles.map((angle, idx) => (
        <mesh key={idx} position={[0, 26.0, 0]} rotation={[0, angle, 0]}>
          <torusGeometry args={[11.24, 0.13, 8, 48, Math.PI]} />
          <meshStandardMaterial color="#8ebcb2" roughness={0.52} metalness={0.28} />
        </mesh>
      ))}

      {/* 돔 첨탑 */}
      <mesh position={[0, 38.0, 0]}>
        <cylinderGeometry args={[0.16, 0.5, 2.8, 12]} />
        <meshStandardMaterial color="#8bb8ae" roughness={0.42} metalness={0.4} />
      </mesh>

      {/* 정면 게양대 2기 (파란 국회기 실루엣) */}
      {[-12, -16.5].map((x, idx) => (
        <group key={x} position={[x, 0, 22]}>
          <mesh position={[0, 6.5, 0]}>
            <cylinderGeometry args={[0.07, 0.11, 13, 8]} />
            <meshStandardMaterial color="#cfd5dc" metalness={0.55} roughness={0.35} />
          </mesh>
          <mesh position={[1.1, 11.4, 0]}>
            <boxGeometry args={[2.2, 1.35, 0.06]} />
            <meshStandardMaterial color={idx === 0 ? '#3b5e9c' : '#e5e7eb'} roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
