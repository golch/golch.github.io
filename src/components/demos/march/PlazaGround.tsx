import { useLayoutEffect, useMemo, useRef } from 'react';
import { CanvasTexture, Object3D, RepeatWrapping, type InstancedMesh } from 'three';

function createAsphaltTextures() {
  const w = 512;
  const h = 512;
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  colorCanvas.width = bumpCanvas.width = roughCanvas.width = w;
  colorCanvas.height = bumpCanvas.height = roughCanvas.height = h;

  const cCtx = colorCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');

  if (cCtx && bCtx && rCtx) {
    cCtx.fillStyle = '#4c525a';
    cCtx.fillRect(0, 0, w, h);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, w, h);
    rCtx.fillStyle = '#dcdcdc'; // 기본 높은 거칠기
    rCtx.fillRect(0, 0, w, h);

    // 세로 방향 타이어 마모 자국 (약간 더 어둡고 매끈함)
    const tracks = [120, 175, 310, 365];
    for (const tx of tracks) {
      const grad = cCtx.createLinearGradient(tx - 24, 0, tx + 24, 0);
      grad.addColorStop(0, 'rgba(30,34,40,0)');
      grad.addColorStop(0.5, 'rgba(26,30,36,0.28)');
      grad.addColorStop(1, 'rgba(30,34,40,0)');
      cCtx.fillStyle = grad;
      cCtx.fillRect(tx - 24, 0, 48, h);

      const rGrad = rCtx.createLinearGradient(tx - 24, 0, tx + 24, 0);
      rGrad.addColorStop(0, 'rgba(155,155,155,0)');
      rGrad.addColorStop(0.5, 'rgba(130,130,130,0.45)');
      rGrad.addColorStop(1, 'rgba(155,155,155,0)');
      rCtx.fillStyle = rGrad;
      rCtx.fillRect(tx - 24, 0, 48, h);
    }

    // 잔골재(아스팔트 알갱이) 노이즈
    for (let i = 0; i < 22000; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const v = 54 + Math.floor(Math.random() * 48);
      cCtx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      cCtx.fillRect(x, y, 2, 2);

      const bv = 70 + Math.floor(Math.random() * 115);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, 2, 2);
    }

    // 미세한 균열/타르 보수선
    cCtx.strokeStyle = 'rgba(24,26,30,0.45)';
    cCtx.lineWidth = 1.5;
    for (let k = 0; k < 5; k++) {
      let cx = Math.random() * w;
      let cy = Math.random() * h;
      cCtx.beginPath();
      cCtx.moveTo(cx, cy);
      for (let s = 0; s < 10; s++) {
        cx += (Math.random() - 0.5) * 34;
        cy += 18 + Math.random() * 24;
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

        bCtx.strokeStyle = '#555555';
        bCtx.lineWidth = 2.5;
        bCtx.strokeRect(x, y, cw, rh);
      }
    }

    for (let i = 0; i < 2400; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const v = 135 + Math.floor(Math.random() * 65);
      cCtx.fillStyle = `rgba(${v},${v},${v},0.18)`;
      cCtx.fillRect(x, y, 2, 2);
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

function createFenceStripeTexture() {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // 어두운 금속 프레임 배경
    ctx.fillStyle = '#181b20';
    ctx.fillRect(0, 0, w, h);

    // 세로 반사 바 (노랑 + 은은한 하이라이트)
    for (let x = 14; x < w; x += 36) {
      ctx.fillStyle = '#0d0f13';
      ctx.fillRect(x - 3, 10, 20, 108);

      const barGrad = ctx.createLinearGradient(x, 0, x + 14, 0);
      barGrad.addColorStop(0, '#c7a018');
      barGrad.addColorStop(0.5, '#f2cf3d');
      barGrad.addColorStop(1, '#b89212');
      ctx.fillStyle = barGrad;
      ctx.fillRect(x, 14, 14, 100);
    }

    // 상/하단 강철 레일 음영
    ctx.fillStyle = '#111419';
    ctx.fillRect(0, 0, w, 10);
    ctx.fillRect(0, h - 10, w, 10);
    ctx.fillStyle = '#333942';
    ctx.fillRect(0, 10, w, 3);
  }
  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * 국회대로 아스팔트 도로(PBR) + 보도블럭 + 연석 + 디테일 안전 펜스
 */
export default function PlazaGround() {
  const asphalt = useMemo(() => createAsphaltTextures(), []);
  const sidewalk = useMemo(() => createSidewalkPaverTextures(), []);
  const fenceTex = useMemo(() => createFenceStripeTexture(), []);

  const leftFenceRef = useRef<InstancedMesh>(null);
  const rightFenceRef = useRef<InstancedMesh>(null);
  const leftRailsRef = useRef<InstancedMesh>(null);
  const rightRailsRef = useRef<InstancedMesh>(null);
  const leftFeetRef = useRef<InstancedMesh>(null);
  const rightFeetRef = useRef<InstancedMesh>(null);

  const fenceZPositions = useMemo(() => {
    const arr: number[] = [];
    for (let z = -22; z <= 32; z += 1.95) {
      arr.push(z);
    }
    return arr;
  }, []);

  useLayoutEffect(() => {
    const dummy = new Object3D();

    const applyFenceRow = (
      x: number,
      panelRef: React.RefObject<InstancedMesh | null>,
      railRef: React.RefObject<InstancedMesh | null>,
      footRef: React.RefObject<InstancedMesh | null>
    ) => {
      fenceZPositions.forEach((z, i) => {
        if (panelRef.current) {
          dummy.position.set(x, 0.56, z);
          dummy.rotation.set(0, Math.PI / 2, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          panelRef.current.setMatrixAt(i, dummy.matrix);
        }
        if (railRef.current) {
          dummy.position.set(x, 1.14, z);
          dummy.rotation.set(0, Math.PI / 2, 0);
          dummy.updateMatrix();
          railRef.current.setMatrixAt(i, dummy.matrix);
        }
        if (footRef.current) {
          dummy.position.set(x, 0.04, z);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          footRef.current.setMatrixAt(i, dummy.matrix);
        }
      });

      if (panelRef.current) panelRef.current.instanceMatrix.needsUpdate = true;
      if (railRef.current) railRef.current.instanceMatrix.needsUpdate = true;
      if (footRef.current) footRef.current.instanceMatrix.needsUpdate = true;
    };

    applyFenceRow(-1.2, leftFenceRef, leftRailsRef, leftFeetRef);
    applyFenceRow(12.8, rightFenceRef, rightRailsRef, rightFeetRef);
  }, [fenceZPositions]);

  return (
    <group name="gukhoe-daero-ground-pbr">
      {/* 넓은 도심 지면 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -10]} receiveShadow>
        <planeGeometry args={[220, 220]} />
        <meshStandardMaterial color="#8f959c" roughness={0.95} />
      </mesh>

      {/* 국회대로 아스팔트 본선 (PBR: map + bumpMap + roughnessMap) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -4]} receiveShadow>
        <planeGeometry args={[34, 120]} />
        <meshStandardMaterial
          map={asphalt.map}
          bumpMap={asphalt.bumpMap}
          bumpScale={0.04}
          roughnessMap={asphalt.roughnessMap}
          roughness={1}
          metalness={0.04}
        />
      </mesh>

      {/* 차선 점선 (2개 차량 주행 차로 사이) */}
      {[-34, -26, -18, -10, -2, 6, 14, 22, 30].map((z) => (
        <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[-6.8, 0.024, z]}>
          <planeGeometry args={[0.2, 3.2]} />
          <meshStandardMaterial color="#e5e7eb" roughness={0.9} transparent opacity={0.78} />
        </mesh>
      ))}

      {/* 도로 가장자리 실선 */}
      {[-12.6, 12.6].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.024, -4]}>
          <planeGeometry args={[0.18, 118]} />
          <meshStandardMaterial color="#e5e7eb" roughness={0.9} transparent opacity={0.62} />
        </mesh>
      ))}

      {/* 우측 보도 (보도블럭 PBR) + 화강암 연석 */}
      <mesh position={[18.8, 0.14, -4]} receiveShadow>
        <boxGeometry args={[12, 0.28, 120]} />
        <meshStandardMaterial
          map={sidewalk.map}
          bumpMap={sidewalk.bumpMap}
          bumpScale={0.03}
          roughness={0.92}
        />
      </mesh>
      <mesh position={[12.8, 0.15, -4]} receiveShadow>
        <boxGeometry args={[0.32, 0.3, 120]} />
        <meshStandardMaterial color="#9ea4ac" roughness={0.86} />
      </mesh>

      {/* 좌측 보도 (보도블럭 PBR) + 화강암 연석 */}
      <mesh position={[-19.5, 0.14, -4]} receiveShadow>
        <boxGeometry args={[8, 0.28, 120]} />
        <meshStandardMaterial
          map={sidewalk.map}
          bumpMap={sidewalk.bumpMap}
          bumpScale={0.03}
          roughness={0.92}
        />
      </mesh>
      <mesh position={[-15.5, 0.15, -4]} receiveShadow>
        <boxGeometry args={[0.32, 0.3, 120]} />
        <meshStandardMaterial color="#9ea4ac" roughness={0.86} />
      </mesh>

      {/* 횡단보도 (무대 앞) */}
      {Array.from({ length: 11 }, (_, i) => -11.5 + i * 2.4).map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.025, -31]}>
          <planeGeometry args={[1.1, 3.4]} />
          <meshStandardMaterial color="#eef1f5" roughness={0.9} transparent opacity={0.76} />
        </mesh>
      ))}

      {/* 좌측 안전 펜스 (패널 + 상단 레일 + 하단 받침발) */}
      <instancedMesh
        ref={leftFenceRef}
        args={[undefined, undefined, fenceZPositions.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1.88, 1.06, 0.1]} />
        <meshStandardMaterial map={fenceTex} roughness={0.55} metalness={0.35} />
      </instancedMesh>
      <instancedMesh ref={leftRailsRef} args={[undefined, undefined, fenceZPositions.length]}>
        <boxGeometry args={[1.92, 0.07, 0.14]} />
        <meshStandardMaterial color="#20252d" roughness={0.45} metalness={0.55} />
      </instancedMesh>
      <instancedMesh ref={leftFeetRef} args={[undefined, undefined, fenceZPositions.length]}>
        <boxGeometry args={[0.46, 0.08, 0.24]} />
        <meshStandardMaterial color="#181b20" roughness={0.6} metalness={0.45} />
      </instancedMesh>

      {/* 우측 안전 펜스 (패널 + 상단 레일 + 하단 받침발) */}
      <instancedMesh
        ref={rightFenceRef}
        args={[undefined, undefined, fenceZPositions.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1.88, 1.06, 0.1]} />
        <meshStandardMaterial map={fenceTex} roughness={0.55} metalness={0.35} />
      </instancedMesh>
      <instancedMesh ref={rightRailsRef} args={[undefined, undefined, fenceZPositions.length]}>
        <boxGeometry args={[1.92, 0.07, 0.14]} />
        <meshStandardMaterial color="#20252d" roughness={0.45} metalness={0.55} />
      </instancedMesh>
      <instancedMesh ref={rightFeetRef} args={[undefined, undefined, fenceZPositions.length]}>
        <boxGeometry args={[0.46, 0.08, 0.24]} />
        <meshStandardMaterial color="#181b20" roughness={0.6} metalness={0.45} />
      </instancedMesh>
    </group>
  );
}
