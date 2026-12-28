import { useLayoutEffect, useMemo, useRef } from 'react';
import { Object3D, type InstancedMesh } from 'three';

const PILLAR_COUNT = 24;

/**
 * 국회의사당 본관 절차적 모델 (흐린 겨울 낮 버전)
 * - 밝은 회백/베이지 화강암 석재
 * - 4층 직사각형 격자 창문 (어두운 유리창)
 * - 연한 청록(민트-그레이) 돔 + 리브
 * - 좌우 정면 열주 24개 (InstancedMesh)
 */
export default function NationalAssembly({ position = [0, 0, -58] as [number, number, number] }) {
  const pillarsRef = useRef<InstancedMesh>(null);
  const windowsRef = useRef<InstancedMesh>(null);
  const rearPillarsRef = useRef<InstancedMesh>(null);

  const pillarPositions = useMemo(() => {
    const arr: [number, number, number][] = [];
    const span = 52;
    for (let i = 0; i < PILLAR_COUNT; i++) {
      const x = -span / 2 + (span / (PILLAR_COUNT - 1)) * i;
      arr.push([x, 10.6, 10.8]);
    }
    return arr;
  }, []);

  // 사진처럼 촘촘한 4층 직사각형 창문 배열
  const windowPositions = useMemo(() => {
    const arr: [number, number, number][] = [];
    const rows = [5.2, 8.0, 10.8, 13.6];
    for (const y of rows) {
      for (let i = -14; i <= 14; i++) {
        if (Math.abs(i) <= 1 && y < 6.0) continue; // 정면 중앙 출입구
        arr.push([i * 1.78, y, 8.62]);
      }
    }
    return arr;
  }, []);

  useLayoutEffect(() => {
    const dummy = new Object3D();

    if (pillarsRef.current) {
      pillarPositions.forEach(([x, y, z], i) => {
        dummy.position.set(x, y, z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pillarsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      pillarsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (rearPillarsRef.current) {
      pillarPositions.forEach(([x, y], i) => {
        dummy.position.set(x, y, -10.8);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        rearPillarsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      rearPillarsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (windowsRef.current) {
      windowPositions.forEach(([x, y, z], i) => {
        dummy.position.set(x, y, z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        windowsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      windowsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [pillarPositions, windowPositions]);

  const ribAngles = useMemo(
    () => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI),
    []
  );

  return (
    <group position={position} name="national-assembly-day">
      {/* 넓은 화강암 기단 */}
      <mesh position={[0, 1.4, 0]} receiveShadow castShadow>
        <boxGeometry args={[60, 2.8, 25]} />
        <meshStandardMaterial color="#c9c6be" roughness={0.9} />
      </mesh>

      {/* 정면 계단 */}
      {[0, 1, 2, 3, 4].map((step) => (
        <mesh
          key={step}
          position={[0, 0.28 + step * 0.48, 15.2 - step * 0.72]}
          receiveShadow
        >
          <boxGeometry args={[26, 0.48, 0.84]} />
          <meshStandardMaterial color={step % 2 === 0 ? '#c4c1b8' : '#d2cfc7'} roughness={0.9} />
        </mesh>
      ))}

      {/* 본관 몸체 (밝은 회백/베이지 석재) */}
      <mesh position={[0, 10.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[55, 14.8, 17]} />
        <meshStandardMaterial color="#d9d5cc" roughness={0.86} />
      </mesh>

      {/* 4층 직사각형 유리창 배열 */}
      <instancedMesh ref={windowsRef} args={[undefined, undefined, windowPositions.length]}>
        <boxGeometry args={[0.98, 1.68, 0.14]} />
        <meshStandardMaterial color="#586673" roughness={0.35} metalness={0.25} />
      </instancedMesh>

      {/* 정면 열주 24개 */}
      <instancedMesh
        ref={pillarsRef}
        args={[undefined, undefined, PILLAR_COUNT]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.56, 0.66, 15.6, 12]} />
        <meshStandardMaterial color="#e5e1d8" roughness={0.82} />
      </instancedMesh>

      {/* 후면 열주 */}
      <instancedMesh ref={rearPillarsRef} args={[undefined, undefined, PILLAR_COUNT]}>
        <cylinderGeometry args={[0.56, 0.66, 15.6, 10]} />
        <meshStandardMaterial color="#ccc8bf" roughness={0.85} />
      </instancedMesh>

      {/* 상단 엔타블러처(처마) */}
      <mesh position={[0, 19.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[59, 2.5, 24]} />
        <meshStandardMaterial color="#dedad0" roughness={0.84} />
      </mesh>
      {/* 처마 아래 음영 라인 */}
      <mesh position={[0, 17.85, 11.4]}>
        <boxGeometry args={[58.6, 0.35, 1.4]} />
        <meshStandardMaterial color="#aba79f" roughness={0.9} />
      </mesh>

      {/* 상단 파라펫 */}
      <mesh position={[0, 20.9, 0]}>
        <boxGeometry args={[52, 0.9, 18]} />
        <meshStandardMaterial color="#d2cec4" roughness={0.88} />
      </mesh>

      {/* 중앙 돔 받침(드럼) */}
      <mesh position={[0, 23.6, 0]} castShadow>
        <cylinderGeometry args={[11.4, 12.0, 5.2, 32]} />
        <meshStandardMaterial color="#d6d2c9" roughness={0.84} />
      </mesh>

      {/* 사진과 유사한 연한 청록/민트 돔 */}
      <mesh position={[0, 26.0, 0]} castShadow>
        <sphereGeometry args={[11.2, 42, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#7aaea3" roughness={0.62} metalness={0.18} />
      </mesh>

      {/* 돔 리브 */}
      {ribAngles.map((angle, idx) => (
        <mesh key={idx} position={[0, 26.0, 0]} rotation={[0, angle, 0]}>
          <torusGeometry args={[11.24, 0.14, 8, 48, Math.PI]} />
          <meshStandardMaterial color="#8ebcb2" roughness={0.58} metalness={0.2} />
        </mesh>
      ))}

      {/* 돔 첨탑 */}
      <mesh position={[0, 38.0, 0]}>
        <cylinderGeometry args={[0.16, 0.5, 2.8, 12]} />
        <meshStandardMaterial color="#8bb8ae" roughness={0.45} metalness={0.35} />
      </mesh>

      {/* 정면 게양대 국기 실루엣 (파란 깃발) */}
      <group position={[-12, 0, 22]}>
        <mesh position={[0, 6.5, 0]}>
          <cylinderGeometry args={[0.07, 0.11, 13, 8]} />
          <meshStandardMaterial color="#cfd5dc" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[1.1, 11.4, 0]}>
          <boxGeometry args={[2.2, 1.35, 0.06]} />
          <meshStandardMaterial color="#3b5e9c" roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
}
