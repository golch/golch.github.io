import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, Object3D, type InstancedMesh } from 'three';

const CROWD_COUNT = 400;
const MIN_X = -0.5;
const MAX_X = 12.1;
const FRONT_Z = -21;
const BACK_Z = 29;
const LOOP_LENGTH = BACK_Z - FRONT_Z;

interface PersonData {
  baseX: number;
  baseZ: number;
  heightScale: number;
  shoulderScale: number;
  baseYaw: number;
  phase: number;
  walkSpeed: number;
  strideFreq: number;
  coatColor: string;
  hairColor: string;
  backpackColor: string;
  pantsColor: string;
  seated: boolean;
}

interface MarchingCrowdProps {
  marching?: boolean;
  paused?: boolean;
}

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * 디테일 업그레이드된 400명 밀집 겨울 군중 (InstancedMesh 9개)
 * - 둥근 CapsuleGeometry 몸통(패딩 볼륨) / 양팔 / 양다리
 * - 패딩 후드·목도리, 신발, 헤어 색상 변주, 백팩
 * - 행진 시 다리와 반대로 팔 스윙 + 바운스 + 루프
 */
export default function MarchingCrowd({
  marching = false,
  paused = false,
}: MarchingCrowdProps) {
  const bodiesRef = useRef<InstancedMesh>(null);
  const hoodsRef = useRef<InstancedMesh>(null);
  const headsRef = useRef<InstancedMesh>(null);
  const leftLegsRef = useRef<InstancedMesh>(null);
  const rightLegsRef = useRef<InstancedMesh>(null);
  const leftArmsRef = useRef<InstancedMesh>(null);
  const rightArmsRef = useRef<InstancedMesh>(null);
  const shoesRef = useRef<InstancedMesh>(null);
  const backpacksRef = useRef<InstancedMesh>(null);

  const dummy = useMemo(() => new Object3D(), []);
  const timeRef = useRef(0);

  const crowd = useMemo<PersonData[]>(() => {
    const rand = seededRandom(20261227);
    const coatPalette = [
      '#181c22',
      '#181c22',
      '#1f242d',
      '#1f242d',
      '#252f3f',
      '#30363f',
      '#e5e7eb',
      '#d6d3cd',
      '#a8a29e',
      '#3f4a3c',
      '#475569',
      '#6b4e3d',
    ];
    const hairPalette = ['#141417', '#1c1917', '#29221d', '#3a2c22', '#26262a'];
    const pantsPalette = ['#181b21', '#1f2937', '#27272a', '#292f38'];
    const bagPalette = ['#111827', '#1f2937', '#374151', '#44403c', '#334155'];

    const list: PersonData[] = [];
    for (let i = 0; i < CROWD_COUNT; i++) {
      const x = MIN_X + rand() * (MAX_X - MIN_X);
      const z = FRONT_Z + rand() * LOOP_LENGTH;
      const seated = !marching && z > 8 && rand() < 0.48;

      list.push({
        baseX: x,
        baseZ: z,
        heightScale: 0.9 + rand() * 0.18,
        shoulderScale: 0.94 + rand() * 0.16,
        baseYaw: (rand() - 0.5) * 0.42,
        phase: rand() * Math.PI * 2,
        walkSpeed: 1.3 + rand() * 0.25,
        strideFreq: 5.0 + rand() * 0.8,
        coatColor: coatPalette[Math.floor(rand() * coatPalette.length)],
        hairColor: hairPalette[Math.floor(rand() * hairPalette.length)],
        pantsColor: pantsPalette[Math.floor(rand() * pantsPalette.length)],
        backpackColor: bagPalette[Math.floor(rand() * bagPalette.length)],
        seated,
      });
    }
    return list;
  }, [marching]);

  const applyTransforms = (t: number) => {
    const legsL = leftLegsRef.current;
    const legsR = rightLegsRef.current;
    const armsL = leftArmsRef.current;
    const armsR = rightArmsRef.current;
    const bodies = bodiesRef.current;
    const hoods = hoodsRef.current;
    const heads = headsRef.current;
    const shoes = shoesRef.current;
    const backpacks = backpacksRef.current;
    if (!legsL || !legsR || !armsL || !armsR || !bodies || !hoods || !heads || !shoes || !backpacks) {
      return;
    }

    for (let i = 0; i < crowd.length; i++) {
      const p = crowd[i];
      const h = p.heightScale;
      const w = p.shoulderScale;
      const sitOffset = p.seated ? -0.34 : 0;

      const travel = marching ? t * p.walkSpeed : 0;
      const offset = (((p.baseZ - FRONT_Z) - travel) % LOOP_LENGTH + LOOP_LENGTH) % LOOP_LENGTH;
      const z = FRONT_Z + offset;

      const cycle = marching ? t * p.strideFreq + p.phase : t * 1.4 + p.phase;
      const swing = marching ? Math.sin(cycle) * 0.45 : 0;
      const bounce = marching ? Math.abs(Math.sin(cycle)) * 0.05 * h : Math.sin(cycle) * 0.012;
      const swayX = marching ? Math.sin(cycle) * 0.03 : Math.sin(cycle * 0.7) * 0.018;
      const yaw = p.baseYaw + Math.sin(cycle * 0.5) * 0.03;
      const leanX = marching ? -0.05 : 0;
      const x = p.baseX + swayX;

      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);
      const backX = Math.sin(yaw);
      const backZ = Math.cos(yaw);

      // 다리 (좌/우)
      const legY = Math.max(0.22, 0.4 * h + sitOffset * 0.65) + bounce * 0.3;
      const legScaleY = p.seated ? 0.55 * h : h;

      dummy.position.set(x - rightX * 0.11, legY, z - rightZ * 0.11);
      dummy.rotation.set(swing, yaw, 0);
      dummy.scale.set(1, legScaleY, 1);
      dummy.updateMatrix();
      legsL.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x + rightX * 0.11, legY, z + rightZ * 0.11);
      dummy.rotation.set(-swing, yaw, 0);
      dummy.scale.set(1, legScaleY, 1);
      dummy.updateMatrix();
      legsR.setMatrixAt(i, dummy.matrix);

      // 신발(양발 바닥 묶음)
      dummy.position.set(x, 0.06, z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      shoes.setMatrixAt(i, dummy.matrix);

      // 둥근 겨울 패딩 몸통
      dummy.position.set(x, 1.02 * h + sitOffset + bounce, z);
      dummy.rotation.set(leanX, yaw, 0);
      dummy.scale.set(w * 1.12, h, 0.84);
      dummy.updateMatrix();
      bodies.setMatrixAt(i, dummy.matrix);

      // 양팔 (다리와 반대 위상으로 스윙)
      const armY = 1.04 * h + sitOffset + bounce;
      const armOffset = 0.29 * w;

      dummy.position.set(x - rightX * armOffset, armY, z - rightZ * armOffset);
      dummy.rotation.set(-swing * 0.78, yaw, 0.12);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      armsL.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x + rightX * armOffset, armY, z + rightZ * armOffset);
      dummy.rotation.set(swing * 0.78, yaw, -0.12);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      armsR.setMatrixAt(i, dummy.matrix);

      // 패딩 후드 / 목도리 볼륨
      dummy.position.set(x + backX * 0.06, 1.41 * h + sitOffset + bounce, z + backZ * 0.06);
      dummy.rotation.set(leanX, yaw, 0);
      dummy.scale.set(w, 0.72, 1.0);
      dummy.updateMatrix();
      hoods.setMatrixAt(i, dummy.matrix);

      // 머리
      dummy.position.set(x, 1.58 * h + sitOffset + bounce, z - 0.02);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1.05, 1);
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);

      // 백팩
      dummy.position.set(x + backX * 0.24, 1.08 * h + sitOffset + bounce, z + backZ * 0.24);
      dummy.rotation.set(leanX, yaw, 0);
      dummy.scale.set(0.95, h, 0.85);
      dummy.updateMatrix();
      backpacks.setMatrixAt(i, dummy.matrix);
    }

    legsL.instanceMatrix.needsUpdate = true;
    legsR.instanceMatrix.needsUpdate = true;
    armsL.instanceMatrix.needsUpdate = true;
    armsR.instanceMatrix.needsUpdate = true;
    bodies.instanceMatrix.needsUpdate = true;
    hoods.instanceMatrix.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
    shoes.instanceMatrix.needsUpdate = true;
    backpacks.instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(() => {
    const color = new Color();
    crowd.forEach((p, i) => {
      bodiesRef.current?.setColorAt(i, color.set(p.coatColor));
      hoodsRef.current?.setColorAt(i, color.set(p.coatColor));
      leftArmsRef.current?.setColorAt(i, color.set(p.coatColor));
      rightArmsRef.current?.setColorAt(i, color.set(p.coatColor));
      headsRef.current?.setColorAt(i, color.set(p.hairColor));
      leftLegsRef.current?.setColorAt(i, color.set(p.pantsColor));
      rightLegsRef.current?.setColorAt(i, color.set(p.pantsColor));
      backpacksRef.current?.setColorAt(i, color.set(p.backpackColor));
    });

    const refs = [
      bodiesRef,
      hoodsRef,
      leftArmsRef,
      rightArmsRef,
      headsRef,
      leftLegsRef,
      rightLegsRef,
      backpacksRef,
    ];
    for (const ref of refs) {
      if (ref.current?.instanceColor) {
        ref.current.instanceColor.needsUpdate = true;
      }
    }

    applyTransforms(0);
  }, [crowd]);

  useFrame((_, delta) => {
    if (!paused) {
      timeRef.current += Math.min(delta, 0.05);
      applyTransforms(timeRef.current);
    }
  });

  return (
    <group name="gukhoe-daero-crowd-detailed">
      <instancedMesh ref={leftLegsRef} args={[undefined, undefined, CROWD_COUNT]} castShadow>
        <capsuleGeometry args={[0.075, 0.5, 4, 8]} />
        <meshStandardMaterial roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={rightLegsRef} args={[undefined, undefined, CROWD_COUNT]} castShadow>
        <capsuleGeometry args={[0.075, 0.5, 4, 8]} />
        <meshStandardMaterial roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={shoesRef} args={[undefined, undefined, CROWD_COUNT]}>
        <boxGeometry args={[0.32, 0.1, 0.24]} />
        <meshStandardMaterial color="#17191f" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={bodiesRef} args={[undefined, undefined, CROWD_COUNT]} castShadow>
        <capsuleGeometry args={[0.23, 0.34, 6, 10]} />
        <meshStandardMaterial roughness={0.82} />
      </instancedMesh>
      <instancedMesh ref={leftArmsRef} args={[undefined, undefined, CROWD_COUNT]} castShadow>
        <capsuleGeometry args={[0.068, 0.38, 4, 8]} />
        <meshStandardMaterial roughness={0.84} />
      </instancedMesh>
      <instancedMesh ref={rightArmsRef} args={[undefined, undefined, CROWD_COUNT]} castShadow>
        <capsuleGeometry args={[0.068, 0.38, 4, 8]} />
        <meshStandardMaterial roughness={0.84} />
      </instancedMesh>
      <instancedMesh ref={hoodsRef} args={[undefined, undefined, CROWD_COUNT]}>
        <sphereGeometry args={[0.18, 10, 8]} />
        <meshStandardMaterial roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={headsRef} args={[undefined, undefined, CROWD_COUNT]} castShadow>
        <sphereGeometry args={[0.155, 12, 10]} />
        <meshStandardMaterial roughness={0.84} />
      </instancedMesh>
      <instancedMesh ref={backpacksRef} args={[undefined, undefined, CROWD_COUNT]} castShadow>
        <capsuleGeometry args={[0.14, 0.18, 4, 8]} />
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
    </group>
  );
}
