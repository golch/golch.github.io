import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, ExtrudeGeometry, LatheGeometry, Object3D, Shape, Vector2, type InstancedMesh } from 'three';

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
  scarfColor: string;
  hairColor: string;
  backpackColor: string;
  pantsColor: string;
  shoeColor: string;
  hasBackpack: boolean;
  hasHoodUp: boolean;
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

/** 겨울 패딩 볼륨(퀼팅 리브 느낌)이 살아있는 LatheGeometry 몸통 */
function createPufferTorsoGeometry() {
  const pts = [
    new Vector2(0.0, -0.36),
    new Vector2(0.22, -0.36),
    new Vector2(0.245, -0.24),
    new Vector2(0.225, -0.14), // 패딩 봉제선 잘록함
    new Vector2(0.255, -0.02),
    new Vector2(0.23, 0.1),
    new Vector2(0.25, 0.22), // 넓은 어깨/가슴
    new Vector2(0.18, 0.34),
    new Vector2(0.09, 0.37),
    new Vector2(0.0, 0.37),
  ];
  return new LatheGeometry(pts, 14);
}

/** 모서리가 둥근 백팩 ExtrudeGeometry */
function createBackpackGeometry() {
  const s = new Shape();
  const w = 0.15;
  const h = 0.21;
  const r = 0.04;
  s.moveTo(-w + r, -h);
  s.lineTo(w - r, -h);
  s.quadraticCurveTo(w, -h, w, -h + r);
  s.lineTo(w, h - r);
  s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + r, h);
  s.quadraticCurveTo(-w, h, -w, h - r);
  s.lineTo(-w, -h + r);
  s.quadraticCurveTo(-w, -h, -w + r, -h);

  const geo = new ExtrudeGeometry(s, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * 코드 기반 고디테일 400명 밀집 겨울 군중 (InstancedMesh 12개 파츠)
 * - LatheGeometry 패딩 몸통(봉제선 실루엣), 양팔, 양다리, 개별 좌/우 신발
 * - 목도리 포인트, 헤어/비니/후드 구분, 베벨 백팩
 */
export default function MarchingCrowd({
  marching = false,
  paused = false,
}: MarchingCrowdProps) {
  const bodiesRef = useRef<InstancedMesh>(null);
  const scarvesRef = useRef<InstancedMesh>(null);
  const hoodsRef = useRef<InstancedMesh>(null);
  const headsRef = useRef<InstancedMesh>(null);
  const hairsRef = useRef<InstancedMesh>(null);
  const leftLegsRef = useRef<InstancedMesh>(null);
  const rightLegsRef = useRef<InstancedMesh>(null);
  const leftShoesRef = useRef<InstancedMesh>(null);
  const rightShoesRef = useRef<InstancedMesh>(null);
  const leftArmsRef = useRef<InstancedMesh>(null);
  const rightArmsRef = useRef<InstancedMesh>(null);
  const backpacksRef = useRef<InstancedMesh>(null);

  const torsoGeo = useMemo(() => createPufferTorsoGeometry(), []);
  const backpackGeo = useMemo(() => createBackpackGeometry(), []);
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
      '#7f1d1d',
    ];
    const scarfPalette = ['#cbd5e1', '#94a3b8', '#7f1d1d', '#1e3a8a', '#374151', '#d6d3d1', '#3f6212'];
    const hairPalette = ['#141417', '#1c1917', '#29221d', '#3a2c22', '#26262a', '#4a3728'];
    const pantsPalette = ['#181b21', '#1f2937', '#27272a', '#292f38', '#334155'];
    const shoePalette = ['#111318', '#1e293b', '#e5e7eb', '#3f3f46', '#57534e'];
    const bagPalette = ['#111827', '#1f2937', '#374151', '#44403c', '#334155', '#57534e'];

    const list: PersonData[] = [];
    for (let i = 0; i < CROWD_COUNT; i++) {
      const x = MIN_X + rand() * (MAX_X - MIN_X);
      const z = FRONT_Z + rand() * LOOP_LENGTH;
      const seated = !marching && z > 8 && rand() < 0.48;
      const coatColor = coatPalette[Math.floor(rand() * coatPalette.length)];

      list.push({
        baseX: x,
        baseZ: z,
        heightScale: 0.9 + rand() * 0.18,
        shoulderScale: 0.94 + rand() * 0.16,
        baseYaw: (rand() - 0.5) * 0.42,
        phase: rand() * Math.PI * 2,
        walkSpeed: 1.3 + rand() * 0.25,
        strideFreq: 5.0 + rand() * 0.8,
        coatColor,
        scarfColor: scarfPalette[Math.floor(rand() * scarfPalette.length)],
        hairColor: hairPalette[Math.floor(rand() * hairPalette.length)],
        pantsColor: pantsPalette[Math.floor(rand() * pantsPalette.length)],
        shoeColor: shoePalette[Math.floor(rand() * shoePalette.length)],
        backpackColor: bagPalette[Math.floor(rand() * bagPalette.length)],
        hasBackpack: rand() > 0.22,
        hasHoodUp: rand() < 0.18,
        seated,
      });
    }
    return list;
  }, [marching]);

  const applyTransforms = (t: number) => {
    const legsL = leftLegsRef.current;
    const legsR = rightLegsRef.current;
    const shoesL = leftShoesRef.current;
    const shoesR = rightShoesRef.current;
    const armsL = leftArmsRef.current;
    const armsR = rightArmsRef.current;
    const bodies = bodiesRef.current;
    const scarves = scarvesRef.current;
    const hoods = hoodsRef.current;
    const heads = headsRef.current;
    const hairs = hairsRef.current;
    const backpacks = backpacksRef.current;
    if (
      !legsL ||
      !legsR ||
      !shoesL ||
      !shoesR ||
      !armsL ||
      !armsR ||
      !bodies ||
      !scarves ||
      !hoods ||
      !heads ||
      !hairs ||
      !backpacks
    ) {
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

      // 개별 좌/우 신발 (다리 스윙과 동기화)
      const footLiftL = marching ? Math.max(0, Math.sin(cycle)) * 0.08 : 0;
      const footLiftR = marching ? Math.max(0, -Math.sin(cycle)) * 0.08 : 0;
      const footShiftL = marching ? Math.sin(cycle) * 0.18 : 0;
      const footShiftR = -footShiftL;

      dummy.position.set(
        x - rightX * 0.11 - backX * (0.04 + footShiftL),
        0.055 + footLiftL,
        z - rightZ * 0.11 - backZ * (0.04 + footShiftL)
      );
      dummy.rotation.set(swing * 0.3, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      shoesL.setMatrixAt(i, dummy.matrix);

      dummy.position.set(
        x + rightX * 0.11 - backX * (0.04 + footShiftR),
        0.055 + footLiftR,
        z + rightZ * 0.11 - backZ * (0.04 + footShiftR)
      );
      dummy.rotation.set(-swing * 0.3, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      shoesR.setMatrixAt(i, dummy.matrix);

      // 퀼팅 패딩 몸통 (LatheGeometry)
      dummy.position.set(x, 1.03 * h + sitOffset + bounce, z);
      dummy.rotation.set(leanX, yaw, 0);
      dummy.scale.set(w * 1.12, h, 0.82);
      dummy.updateMatrix();
      bodies.setMatrixAt(i, dummy.matrix);

      // 목도리
      dummy.position.set(x, 1.38 * h + sitOffset + bounce, z);
      dummy.rotation.set(Math.PI / 2 + leanX, yaw, 0);
      dummy.scale.set(w, 1, 0.9);
      dummy.updateMatrix();
      scarves.setMatrixAt(i, dummy.matrix);

      // 양팔 (다리 반대 위상)
      const armY = 1.05 * h + sitOffset + bounce;
      const armOffset = 0.295 * w;

      dummy.position.set(x - rightX * armOffset, armY, z - rightZ * armOffset);
      dummy.rotation.set(-swing * 0.78, yaw, 0.14);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      armsL.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x + rightX * armOffset, armY, z + rightZ * armOffset);
      dummy.rotation.set(swing * 0.78, yaw, -0.14);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      armsR.setMatrixAt(i, dummy.matrix);

      // 패딩 후드 (후드 뒤집어쓴 사람은 머리 위로 올림)
      if (p.hasHoodUp) {
        dummy.position.set(x + backX * 0.02, 1.6 * h + sitOffset + bounce, z + backZ * 0.02);
        dummy.rotation.set(leanX, yaw, 0);
        dummy.scale.set(1.08, 1.12, 1.15);
      } else {
        dummy.position.set(x + backX * 0.08, 1.42 * h + sitOffset + bounce, z + backZ * 0.08);
        dummy.rotation.set(leanX, yaw, 0);
        dummy.scale.set(w, 0.65, 0.95);
      }
      dummy.updateMatrix();
      hoods.setMatrixAt(i, dummy.matrix);

      // 머리
      dummy.position.set(x, 1.58 * h + sitOffset + bounce, z - 0.02);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1.06, 1);
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);

      // 헤어 캡 / 비니 레이어 (후드 쓴 사람은 숨김)
      dummy.position.set(x + backX * 0.02, 1.61 * h + sitOffset + bounce, z + backZ * 0.02);
      dummy.rotation.set(0, yaw, 0);
      const hairScale = p.hasHoodUp ? 0.001 : 1;
      dummy.scale.set(hairScale, hairScale, hairScale);
      dummy.updateMatrix();
      hairs.setMatrixAt(i, dummy.matrix);

      // 백팩 (일부는 없음)
      dummy.position.set(x + backX * 0.25, 1.08 * h + sitOffset + bounce, z + backZ * 0.25);
      dummy.rotation.set(leanX, yaw, 0);
      const bagScale = p.hasBackpack ? 1 : 0.001;
      dummy.scale.set(bagScale, bagScale * h, bagScale);
      dummy.updateMatrix();
      backpacks.setMatrixAt(i, dummy.matrix);
    }

    const meshes = [
      legsL,
      legsR,
      shoesL,
      shoesR,
      armsL,
      armsR,
      bodies,
      scarves,
      hoods,
      heads,
      hairs,
      backpacks,
    ];
    for (const m of meshes) {
      m.instanceMatrix.needsUpdate = true;
    }
  };

  useLayoutEffect(() => {
    const color = new Color();
    crowd.forEach((p, i) => {
      bodiesRef.current?.setColorAt(i, color.set(p.coatColor));
      scarvesRef.current?.setColorAt(i, color.set(p.scarfColor));
      hoodsRef.current?.setColorAt(i, color.set(p.coatColor));
      leftArmsRef.current?.setColorAt(i, color.set(p.coatColor));
      rightArmsRef.current?.setColorAt(i, color.set(p.coatColor));
      headsRef.current?.setColorAt(i, color.set('#d9be9f'));
      hairsRef.current?.setColorAt(i, color.set(p.hairColor));
      leftLegsRef.current?.setColorAt(i, color.set(p.pantsColor));
      rightLegsRef.current?.setColorAt(i, color.set(p.pantsColor));
      leftShoesRef.current?.setColorAt(i, color.set(p.shoeColor));
      rightShoesRef.current?.setColorAt(i, color.set(p.shoeColor));
      backpacksRef.current?.setColorAt(i, color.set(p.backpackColor));
    });

    const refs = [
      bodiesRef,
      scarvesRef,
      hoodsRef,
      leftArmsRef,
      rightArmsRef,
      headsRef,
      hairsRef,
      leftLegsRef,
      rightLegsRef,
      leftShoesRef,
      rightShoesRef,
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
    <group name="gukhoe-daero-crowd-refined">
      <instancedMesh ref={leftLegsRef} args={[undefined, undefined, CROWD_COUNT]} castShadow>
        <capsuleGeometry args={[0.075, 0.48, 4, 8]} />
        <meshStandardMaterial roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={rightLegsRef} args={[undefined, undefined, CROWD_COUNT]} castShadow>
        <capsuleGeometry args={[0.075, 0.48, 4, 8]} />
        <meshStandardMaterial roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={leftShoesRef} args={[undefined, undefined, CROWD_COUNT]}>
        <boxGeometry args={[0.13, 0.095, 0.24]} />
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={rightShoesRef} args={[undefined, undefined, CROWD_COUNT]}>
        <boxGeometry args={[0.13, 0.095, 0.24]} />
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={bodiesRef} args={[torsoGeo, undefined, CROWD_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={scarvesRef} args={[undefined, undefined, CROWD_COUNT]}>
        <torusGeometry args={[0.155, 0.052, 8, 14]} />
        <meshStandardMaterial roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={leftArmsRef} args={[undefined, undefined, CROWD_COUNT]} castShadow>
        <capsuleGeometry args={[0.068, 0.38, 4, 8]} />
        <meshStandardMaterial roughness={0.82} />
      </instancedMesh>
      <instancedMesh ref={rightArmsRef} args={[undefined, undefined, CROWD_COUNT]} castShadow>
        <capsuleGeometry args={[0.068, 0.38, 4, 8]} />
        <meshStandardMaterial roughness={0.82} />
      </instancedMesh>
      <instancedMesh ref={hoodsRef} args={[undefined, undefined, CROWD_COUNT]}>
        <sphereGeometry args={[0.185, 10, 8]} />
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={headsRef} args={[undefined, undefined, CROWD_COUNT]} castShadow>
        <sphereGeometry args={[0.145, 12, 10]} />
        <meshStandardMaterial roughness={0.78} />
      </instancedMesh>
      <instancedMesh ref={hairsRef} args={[undefined, undefined, CROWD_COUNT]} castShadow>
        <sphereGeometry args={[0.162, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
        <meshStandardMaterial roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={backpacksRef} args={[backpackGeo, undefined, CROWD_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.88} />
      </instancedMesh>
    </group>
  );
}
