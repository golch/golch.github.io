import { useLayoutEffect, useMemo, useRef } from 'react';
import { CanvasTexture, Object3D, RepeatWrapping, type InstancedMesh } from 'three';

function createAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#4e545c';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 6500; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const v = 60 + Math.floor(Math.random() * 38);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(6, 12);
  tex.needsUpdate = true;
  return tex;
}

function createFenceStripeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1b1d21';
    ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = '#e6c229';
    for (let x = 10; x < 128; x += 26) {
      ctx.fillRect(x, 6, 8, 52);
    }
    ctx.fillStyle = '#111317';
    ctx.fillRect(0, 0, 128, 5);
    ctx.fillRect(0, 59, 128, 5);
  }
  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * 국회대로 아스팔트 도로 + 보도 + 노란/검정 안전 펜스(바리케이드)
 * - 좌/중앙 차로 (x: -14 ~ -1.2): 버스 및 승용차 2개 차로 주행 영역
 * - 우측 보행로/집결 차로 (x: -1.2 ~ 12.8): 국회의사당 우측으로 치우친 군중 영역
 */
export default function PlazaGround() {
  const asphaltTex = useMemo(() => createAsphaltTexture(), []);
  const fenceTex = useMemo(() => createFenceStripeTexture(), []);

  const leftFenceRef = useRef<InstancedMesh>(null);
  const rightFenceRef = useRef<InstancedMesh>(null);

  const fenceZPositions = useMemo(() => {
    const arr: number[] = [];
    for (let z = -22; z <= 32; z += 1.95) {
      arr.push(z);
    }
    return arr;
  }, []);

  useLayoutEffect(() => {
    const dummy = new Object3D();

    if (leftFenceRef.current) {
      fenceZPositions.forEach((z, i) => {
        dummy.position.set(-1.2, 0.56, z);
        dummy.rotation.set(0, Math.PI / 2, 0);
        dummy.updateMatrix();
        leftFenceRef.current!.setMatrixAt(i, dummy.matrix);
      });
      leftFenceRef.current.instanceMatrix.needsUpdate = true;
    }

    if (rightFenceRef.current) {
      fenceZPositions.forEach((z, i) => {
        dummy.position.set(12.8, 0.56, z);
        dummy.rotation.set(0, Math.PI / 2, 0);
        dummy.updateMatrix();
        rightFenceRef.current!.setMatrixAt(i, dummy.matrix);
      });
      rightFenceRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [fenceZPositions]);

  return (
    <group name="gukhoe-daero-ground">
      {/* 넓은 도심 지면 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -10]} receiveShadow>
        <planeGeometry args={[220, 220]} />
        <meshStandardMaterial color="#8f959c" roughness={0.95} />
      </mesh>

      {/* 국회대로 아스팔트 본선 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -4]} receiveShadow>
        <planeGeometry args={[34, 120]} />
        <meshStandardMaterial map={asphaltTex} color="#585e66" roughness={0.88} />
      </mesh>

      {/* 차선 점선 (2개 차량 주행 차로 사이 구분) */}
      {[-34, -26, -18, -10, -2, 6, 14, 22, 30].map((z) => (
        <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[-6.8, 0.025, z]}>
          <planeGeometry args={[0.2, 3.2]} />
          <meshStandardMaterial color="#e5e7eb" transparent opacity={0.82} />
        </mesh>
      ))}

      {/* 우측 보도 (지하철 출구/가로수 영역) */}
      <mesh position={[18.8, 0.14, -4]} receiveShadow>
        <boxGeometry args={[12, 0.28, 120]} />
        <meshStandardMaterial color="#b4b7bc" roughness={0.9} />
      </mesh>

      {/* 좌측 보도 */}
      <mesh position={[-19.5, 0.14, -4]} receiveShadow>
        <boxGeometry args={[8, 0.28, 120]} />
        <meshStandardMaterial color="#a8acb2" roughness={0.92} />
      </mesh>

      {/* 횡단보도 (무대 앞) */}
      {Array.from({ length: 11 }, (_, i) => -11.5 + i * 2.4).map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.026, -31]}>
          <planeGeometry args={[1.1, 3.4]} />
          <meshStandardMaterial color="#eef1f5" transparent opacity={0.78} />
        </mesh>
      ))}

      {/* 좌측 검정/노랑 안전 펜스 열 (도로와 군중 경계) */}
      <instancedMesh
        ref={leftFenceRef}
        args={[undefined, undefined, fenceZPositions.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1.88, 1.12, 0.12]} />
        <meshStandardMaterial map={fenceTex} roughness={0.65} metalness={0.2} />
      </instancedMesh>

      {/* 우측 검정/노랑 안전 펜스 열 */}
      <instancedMesh
        ref={rightFenceRef}
        args={[undefined, undefined, fenceZPositions.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1.88, 1.12, 0.12]} />
        <meshStandardMaterial map={fenceTex} roughness={0.65} metalness={0.2} />
      </instancedMesh>
    </group>
  );
}
