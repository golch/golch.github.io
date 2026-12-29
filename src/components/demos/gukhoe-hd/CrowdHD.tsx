import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Color,
  ExtrudeGeometry,
  LatheGeometry,
  Object3D,
  Shape,
  Vector2,
  type InstancedMesh,
} from 'three';

const CROWD_COUNT = 650;
const MIN_X = -0.6;
const MAX_X = 12.2;
const FRONT_Z = -21.5;
const BACK_Z = 30.5;
const LOOP_LENGTH = BACK_Z - FRONT_Z;

type HairStyle = 'short' | 'long' | 'ponytail' | 'beanie' | 'cap' | 'hood';
type BagType = 'none' | 'backpack' | 'messenger' | 'tote';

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
  beanieColor: string;
  bagColor: string;
  pantsColor: string;
  shoeColor: string;
  hairStyle: HairStyle;
  bagType: BagType;
  bagSide: -1 | 1;
  bagScaleX: number;
  bagScaleY: number;
  seated: boolean;
}

interface CrowdHDProps {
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

function createPufferTorsoGeometry() {
  const pts = [
    new Vector2(0.0, -0.36),
    new Vector2(0.22, -0.36),
    new Vector2(0.248, -0.24),
    new Vector2(0.225, -0.14),
    new Vector2(0.258, -0.02),
    new Vector2(0.23, 0.1),
    new Vector2(0.252, 0.22),
    new Vector2(0.18, 0.34),
    new Vector2(0.09, 0.37),
    new Vector2(0.0, 0.37),
  ];
  return new LatheGeometry(pts, 14);
}

function createLongHairGeometry() {
  const pts = [
    new Vector2(0.17, -0.23),
    new Vector2(0.19, -0.12),
    new Vector2(0.182, 0.0),
    new Vector2(0.172, 0.1),
    new Vector2(0.12, 0.18),
    new Vector2(0.0, 0.2),
  ];
  return new LatheGeometry(pts, 12);
}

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

function createMessengerBagGeometry() {
  const s = new Shape();
  const w = 0.19;
  const h = 0.115;
  const r = 0.03;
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
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * 650명 초고밀도 겨울 군중 시뮬레이션 (InstancedMesh)
 * - 사진처럼 앞쪽(카메라 근경)은 빽빽하게 앉아/모여 있고, 뒤쪽/무대 앞은 서 있는 자연 분포
 * - 헤어/모자 6종(짧은머리/긴머리/포니테일/비니/볼캡/후드) + 가방 4종(없음/백팩/크로스백/에코백)
 */
export default function CrowdHD({ marching = false, paused = false }: CrowdHDProps) {
  const bodiesRef = useRef<InstancedMesh>(null);
  const scarvesRef = useRef<InstancedMesh>(null);
  const hoodsRef = useRef<InstancedMesh>(null);
  const headsRef = useRef<InstancedMesh>(null);
  const shortHairRef = useRef<InstancedMesh>(null);
  const longHairRef = useRef<InstancedMesh>(null);
  const ponytailRef = useRef<InstancedMesh>(null);
  const beanieRef = useRef<InstancedMesh>(null);
  const capBrimRef = useRef<InstancedMesh>(null);
  const leftLegsRef = useRef<InstancedMesh>(null);
  const rightLegsRef = useRef<InstancedMesh>(null);
  const leftShoesRef = useRef<InstancedMesh>(null);
  const rightShoesRef = useRef<InstancedMesh>(null);
  const leftArmsRef = useRef<InstancedMesh>(null);
  const rightArmsRef = useRef<InstancedMesh>(null);
  const backpacksRef = useRef<InstancedMesh>(null);
  const messengersRef = useRef<InstancedMesh>(null);
  const totesRef = useRef<InstancedMesh>(null);

  const torsoGeo = useMemo(() => createPufferTorsoGeometry(), []);
  const longHairGeo = useMemo(() => createLongHairGeometry(), []);
  const backpackGeo = useMemo(() => createBackpackGeometry(), []);
  const messengerGeo = useMemo(() => createMessengerBagGeometry(), []);
  const dummy = useMemo(() => new Object3D(), []);
  const timeRef = useRef(0);

  const crowd = useMemo<PersonData[]>(() => {
    const rand = seededRandom(20261229);
    const coatPalette = [
      '#15181e',
      '#15181e',
      '#181c22',
      '#1f242d',
      '#1f242d',
      '#252f3f',
      '#2f3640',
      '#e5e7eb',
      '#f1f3f5',
      '#d6d3cd',
      '#a8a29e',
      '#3f4a3c',
      '#475569',
      '#6b4e3d',
      '#7f1d1d',
    ];
    const scarfPalette = ['#cbd5e1', '#94a3b8', '#7f1d1d', '#1e3a8a', '#374151', '#d6d3d1', '#3f6212'];
    const hairPalette = ['#121215', '#1c1917', '#29221d', '#3a2c22', '#26262a', '#4a3728', '#5c4033'];
    const beaniePalette = ['#1f2937', '#334155', '#7f1d1d', '#e5e7eb', '#3f6212', '#1e3a8a', '#78350f'];
    const pantsPalette = ['#181b21', '#1f2937', '#27272a', '#292f38', '#334155'];
    const shoePalette = ['#111318', '#1e293b', '#e5e7eb', '#3f3f46', '#57534e'];
    const bagPalette = ['#111827', '#1f2937', '#374151', '#44403c', '#334155', '#57534e', '#78350f', '#cbd5e1', '#1e3a5f'];

    const list: PersonData[] = [];
    for (let i = 0; i < CROWD_COUNT; i++) {
      // 카메라 가까운 쪽(z > 6) 밀도를 살짝 더 높게 배치해 사진의 전경 인파 바다 느낌 재현
      const u = rand();
      const zBias = Math.pow(u, 0.82);
      const z = FRONT_Z + zBias * LOOP_LENGTH;
      const x = MIN_X + rand() * (MAX_X - MIN_X);
      const seated = !marching && z > 4 && rand() < 0.62;

      const hr = rand();
      let hairStyle: HairStyle = 'short';
      if (hr < 0.28) hairStyle = 'short';
      else if (hr < 0.54) hairStyle = 'long';
      else if (hr < 0.66) hairStyle = 'ponytail';
      else if (hr < 0.78) hairStyle = 'beanie';
      else if (hr < 0.88) hairStyle = 'cap';
      else hairStyle = 'hood';

      const br = rand();
      let bagType: BagType = 'none';
      if (br < 0.32) bagType = 'none';
      else if (br < 0.62) bagType = 'backpack';
      else if (br < 0.82) bagType = 'messenger';
      else bagType = 'tote';

      list.push({
        baseX: x,
        baseZ: z,
        heightScale: 0.9 + rand() * 0.18,
        shoulderScale: 0.94 + rand() * 0.16,
        baseYaw: (rand() - 0.5) * 0.52,
        phase: rand() * Math.PI * 2,
        walkSpeed: 1.3 + rand() * 0.25,
        strideFreq: 5.0 + rand() * 0.8,
        coatColor: coatPalette[Math.floor(rand() * coatPalette.length)],
        scarfColor: scarfPalette[Math.floor(rand() * scarfPalette.length)],
        hairColor: hairPalette[Math.floor(rand() * hairPalette.length)],
        beanieColor: beaniePalette[Math.floor(rand() * beaniePalette.length)],
        bagColor: bagPalette[Math.floor(rand() * bagPalette.length)],
        pantsColor: pantsPalette[Math.floor(rand() * pantsPalette.length)],
        shoeColor: shoePalette[Math.floor(rand() * shoePalette.length)],
        hairStyle,
        bagType,
        bagSide: rand() < 0.5 ? -1 : 1,
        bagScaleX: 0.88 + rand() * 0.28,
        bagScaleY: 0.86 + rand() * 0.26,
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
    const shortHair = shortHairRef.current;
    const longHair = longHairRef.current;
    const ponytail = ponytailRef.current;
    const beanie = beanieRef.current;
    const capBrim = capBrimRef.current;
    const backpacks = backpacksRef.current;
    const messengers = messengersRef.current;
    const totes = totesRef.current;

    if (
      !legsL || !legsR || !shoesL || !shoesR || !armsL || !armsR ||
      !bodies || !scarves || !hoods || !heads || !shortHair || !longHair ||
      !ponytail || !beanie || !capBrim || !backpacks || !messengers || !totes
    ) {
      return;
    }

    for (let i = 0; i < crowd.length; i++) {
      const p = crowd[i];
      const h = p.heightScale;
      const w = p.shoulderScale;
      const sitOffset = p.seated ? -0.38 : 0;

      const travel = marching ? t * p.walkSpeed : 0;
      const offset = (((p.baseZ - FRONT_Z) - travel) % LOOP_LENGTH + LOOP_LENGTH) % LOOP_LENGTH;
      const z = FRONT_Z + offset;

      const cycle = marching ? t * p.strideFreq + p.phase : t * 1.2 + p.phase;
      const swing = marching ? Math.sin(cycle) * 0.45 : 0;
      const bounce = marching ? Math.abs(Math.sin(cycle)) * 0.05 * h : Math.sin(cycle) * 0.01;
      const swayX = marching ? Math.sin(cycle) * 0.03 : Math.sin(cycle * 0.65) * 0.015;
      const yaw = p.baseYaw + Math.sin(cycle * 0.45) * 0.04;
      const leanX = marching ? -0.05 : 0;
      const x = p.baseX + swayX;

      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);
      const backX = Math.sin(yaw);
      const backZ = Math.cos(yaw);

      const legY = Math.max(0.2, 0.4 * h + sitOffset * 0.65) + bounce * 0.3;
      const legScaleY = p.seated ? 0.52 * h : h;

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

      dummy.position.set(x, 1.03 * h + sitOffset + bounce, z);
      dummy.rotation.set(leanX, yaw, 0);
      dummy.scale.set(w * 1.12, h, 0.82);
      dummy.updateMatrix();
      bodies.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 1.38 * h + sitOffset + bounce, z);
      dummy.rotation.set(Math.PI / 2 + leanX, yaw, 0);
      dummy.scale.set(w, 1, 0.9);
      dummy.updateMatrix();
      scarves.setMatrixAt(i, dummy.matrix);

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

      if (p.hairStyle === 'hood') {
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

      const headY = 1.58 * h + sitOffset + bounce;
      dummy.position.set(x, headY, z - 0.02);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1.06, 1);
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);

      // 헤어 6종
      const showShort = p.hairStyle === 'short' || p.hairStyle === 'ponytail';
      dummy.position.set(x + backX * 0.015, headY + 0.03, z + backZ * 0.015);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(showShort ? 1 : 0.001);
      dummy.updateMatrix();
      shortHair.setMatrixAt(i, dummy.matrix);

      const showLong = p.hairStyle === 'long';
      dummy.position.set(x + backX * 0.03, headY - 0.02, z + backZ * 0.03);
      dummy.rotation.set(0.08, yaw, 0);
      dummy.scale.set(showLong ? 1.02 : 0.001, showLong ? 1 : 0.001, showLong ? 1.05 : 0.001);
      dummy.updateMatrix();
      longHair.setMatrixAt(i, dummy.matrix);

      const showPony = p.hairStyle === 'ponytail';
      dummy.position.set(x + backX * 0.19, headY - 0.04, z + backZ * 0.19);
      dummy.rotation.set(0.45, yaw, 0);
      dummy.scale.setScalar(showPony ? 1 : 0.001);
      dummy.updateMatrix();
      ponytail.setMatrixAt(i, dummy.matrix);

      const showBeanie = p.hairStyle === 'beanie' || p.hairStyle === 'cap';
      dummy.position.set(x + backX * 0.01, headY + 0.04, z + backZ * 0.01);
      dummy.rotation.set(-0.08, yaw, 0);
      dummy.scale.set(showBeanie ? 1.02 : 0.001, showBeanie ? (p.hairStyle === 'cap' ? 0.94 : 1.08) : 0.001, showBeanie ? 1.02 : 0.001);
      dummy.updateMatrix();
      beanie.setMatrixAt(i, dummy.matrix);

      // 야구모자 챙 (앞쪽 -Z 방향)
      const showCap = p.hairStyle === 'cap';
      dummy.position.set(x - backX * 0.15, headY + 0.05, z - backZ * 0.15);
      dummy.rotation.set(0.12, yaw, 0);
      dummy.scale.setScalar(showCap ? 1 : 0.001);
      dummy.updateMatrix();
      capBrim.setMatrixAt(i, dummy.matrix);

      // 가방 4종
      const showBackpack = p.bagType === 'backpack';
      dummy.position.set(x + backX * 0.25, 1.08 * h + sitOffset + bounce, z + backZ * 0.25);
      dummy.rotation.set(leanX, yaw, 0);
      dummy.scale.set(
        showBackpack ? p.bagScaleX : 0.001,
        showBackpack ? p.bagScaleY * h : 0.001,
        showBackpack ? 1 : 0.001
      );
      dummy.updateMatrix();
      backpacks.setMatrixAt(i, dummy.matrix);

      const showMessenger = p.bagType === 'messenger';
      const msgSide = p.bagSide * 0.14;
      dummy.position.set(
        x + backX * 0.24 + rightX * msgSide,
        0.84 * h + sitOffset + bounce,
        z + backZ * 0.24 + rightZ * msgSide
      );
      dummy.rotation.set(leanX, yaw, p.bagSide * 0.14);
      dummy.scale.set(
        showMessenger ? p.bagScaleX : 0.001,
        showMessenger ? p.bagScaleY : 0.001,
        showMessenger ? 1 : 0.001
      );
      dummy.updateMatrix();
      messengers.setMatrixAt(i, dummy.matrix);

      const showTote = p.bagType === 'tote';
      const toteSide = p.bagSide * 0.28 * w;
      dummy.position.set(
        x + backX * 0.09 + rightX * toteSide,
        0.86 * h + sitOffset + bounce,
        z + backZ * 0.09 + rightZ * toteSide
      );
      dummy.rotation.set(0, yaw, p.bagSide * -0.08);
      dummy.scale.set(
        showTote ? p.bagScaleX : 0.001,
        showTote ? p.bagScaleY : 0.001,
        showTote ? 1 : 0.001
      );
      dummy.updateMatrix();
      totes.setMatrixAt(i, dummy.matrix);
    }

    for (const m of [
      legsL, legsR, shoesL, shoesR, armsL, armsR, bodies, scarves, hoods, heads,
      shortHair, longHair, ponytail, beanie, capBrim, backpacks, messengers, totes,
    ]) {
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
      shortHairRef.current?.setColorAt(i, color.set(p.hairColor));
      longHairRef.current?.setColorAt(i, color.set(p.hairColor));
      ponytailRef.current?.setColorAt(i, color.set(p.hairColor));
      beanieRef.current?.setColorAt(i, color.set(p.beanieColor));
      capBrimRef.current?.setColorAt(i, color.set(p.beanieColor));
      leftLegsRef.current?.setColorAt(i, color.set(p.pantsColor));
      rightLegsRef.current?.setColorAt(i, color.set(p.pantsColor));
      leftShoesRef.current?.setColorAt(i, color.set(p.shoeColor));
      rightShoesRef.current?.setColorAt(i, color.set(p.shoeColor));
      backpacksRef.current?.setColorAt(i, color.set(p.bagColor));
      messengersRef.current?.setColorAt(i, color.set(p.bagColor));
      totesRef.current?.setColorAt(i, color.set(p.bagColor));
    });

    for (const ref of [
      bodiesRef, scarvesRef, hoodsRef, leftArmsRef, rightArmsRef, headsRef,
      shortHairRef, longHairRef, ponytailRef, beanieRef, capBrimRef,
      leftLegsRef, rightLegsRef, leftShoesRef, rightShoesRef,
      backpacksRef, messengersRef, totesRef,
    ]) {
      if (ref.current?.instanceColor) ref.current.instanceColor.needsUpdate = true;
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
    <group name="gukhoe-crowd-hd">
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
      <instancedMesh ref={shortHairRef} args={[undefined, undefined, CROWD_COUNT]} castShadow>
        <sphereGeometry args={[0.162, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
        <meshStandardMaterial roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={longHairRef} args={[longHairGeo, undefined, CROWD_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={ponytailRef} args={[undefined, undefined, CROWD_COUNT]} castShadow>
        <capsuleGeometry args={[0.052, 0.14, 4, 8]} />
        <meshStandardMaterial roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={beanieRef} args={[undefined, undefined, CROWD_COUNT]} castShadow>
        <sphereGeometry args={[0.168, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.66]} />
        <meshStandardMaterial roughness={0.94} />
      </instancedMesh>
      <instancedMesh ref={capBrimRef} args={[undefined, undefined, CROWD_COUNT]}>
        <boxGeometry args={[0.2, 0.024, 0.14]} />
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={backpacksRef} args={[backpackGeo, undefined, CROWD_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={messengersRef} args={[messengerGeo, undefined, CROWD_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={totesRef} args={[undefined, undefined, CROWD_COUNT]} castShadow>
        <boxGeometry args={[0.08, 0.34, 0.28]} />
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
    </group>
  );
}
