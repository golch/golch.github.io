import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CapsuleGeometry,
  Color,
  LatheGeometry,
  Object3D,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  type InstancedMesh,
} from 'three';
import { sculptClayGeometry } from './ClayShaderPatch';

const CLAY_PEOPLE_COUNT = 320;
const MIN_X = -0.5;
const MAX_X = 12.1;
const FRONT_Z = -21;
const BACK_Z = 29;
const LOOP_LENGTH = BACK_Z - FRONT_Z;

type AardmanHairType = 'short' | 'curly' | 'bob' | 'bun' | 'beanie' | 'cap';

interface ClayPerson {
  baseX: number;
  baseZ: number;
  heightScale: number;
  chubbyScale: number;
  baseYaw: number;
  phase: number;
  walkSpeed: number;
  strideFreq: number;
  coatColor: string;
  pantsColor: string;
  skinColor: string;
  noseColor: string;
  hairColor: string;
  beanieColor: string;
  scarfColor: string;
  bagColor: string;
  hairType: AardmanHairType;
  hasScarf: boolean;
  hasBag: boolean;
}

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** 아드만(월레스와 그로밋) 특유의 서양배형 클레이 머리 */
function createAardmanHeadGeo() {
  const pts = [
    new Vector2(0.0, -0.2),
    new Vector2(0.11, -0.19),
    new Vector2(0.185, -0.11),
    new Vector2(0.195, -0.02),
    new Vector2(0.175, 0.08),
    new Vector2(0.148, 0.17),
    new Vector2(0.088, 0.23),
    new Vector2(0.0, 0.245),
  ];
  const g = new LatheGeometry(pts, 16);
  return sculptClayGeometry(g, 0.012, 9.5, 2.1);
}

/** 아드만 스타일 통통한 니트/코트 몸통 */
function createAardmanTorsoGeo() {
  const pts = [
    new Vector2(0.0, -0.34),
    new Vector2(0.225, -0.34),
    new Vector2(0.27, -0.18),
    new Vector2(0.265, 0.04),
    new Vector2(0.235, 0.2),
    new Vector2(0.16, 0.3),
    new Vector2(0.085, 0.34),
    new Vector2(0.0, 0.34),
  ];
  const g = new LatheGeometry(pts, 16);
  return sculptClayGeometry(g, 0.024, 7.2, 1.3);
}

/**
 * 월레스와 그로밋(아드만 스튜디오) 스타일 클레이 피규어 320명 (InstancedMesh)
 * - 이마/눈썹이 시원하게 드러나는 6가지 헤어/모자: 짧은 가르마 / 뽀글 곱슬머리 / 단발 / 만두머리 / 방울 비니 / 야구모자
 * - 서양배형 머리 + 큰 발그레한 코 + 유광 눈알 + 눈썹 + 미소 + 큰 귀 + 살구색 손 + 둥근 부츠
 */
export default function ClayPeople({
  marching = true,
  stopMotionFps = 12,
}: {
  marching?: boolean;
  stopMotionFps?: number;
}) {
  const bodyRef = useRef<InstancedMesh>(null);
  const headRef = useRef<InstancedMesh>(null);
  const noseRef = useRef<InstancedMesh>(null);
  const earLRef = useRef<InstancedMesh>(null);
  const earRRef = useRef<InstancedMesh>(null);
  const eyeWhiteLRef = useRef<InstancedMesh>(null);
  const eyeWhiteRRef = useRef<InstancedMesh>(null);
  const pupilLRef = useRef<InstancedMesh>(null);
  const pupilRRef = useRef<InstancedMesh>(null);
  const browLRef = useRef<InstancedMesh>(null);
  const browRRef = useRef<InstancedMesh>(null);
  const smileRef = useRef<InstancedMesh>(null);

  // 6종 헤어/모자 파츠
  const hairTopRef = useRef<InstancedMesh>(null);
  const hairBangRef = useRef<InstancedMesh>(null);
  const hairBackBobRef = useRef<InstancedMesh>(null);
  const curlyPuffLRef = useRef<InstancedMesh>(null);
  const curlyPuffRRef = useRef<InstancedMesh>(null);
  const curlyPuffTopRef = useRef<InstancedMesh>(null);
  const bunRef = useRef<InstancedMesh>(null);
  const beanieRef = useRef<InstancedMesh>(null);
  const beanieCuffRef = useRef<InstancedMesh>(null);
  const pomRef = useRef<InstancedMesh>(null);
  const capBrimRef = useRef<InstancedMesh>(null);

  const scarfRef = useRef<InstancedMesh>(null);
  const armLRef = useRef<InstancedMesh>(null);
  const armRRef = useRef<InstancedMesh>(null);
  const handLRef = useRef<InstancedMesh>(null);
  const handRRef = useRef<InstancedMesh>(null);
  const legLRef = useRef<InstancedMesh>(null);
  const legRRef = useRef<InstancedMesh>(null);
  const shoeLRef = useRef<InstancedMesh>(null);
  const shoeRRef = useRef<InstancedMesh>(null);
  const bagRef = useRef<InstancedMesh>(null);

  const geos = useMemo(() => {
    const torso = createAardmanTorsoGeo();
    const head = createAardmanHeadGeo();

    const nose = sculptClayGeometry(new SphereGeometry(0.064, 12, 10), 0.006, 14.0, 4.1);
    nose.scale(0.88, 0.85, 1.32);

    const ear = sculptClayGeometry(new SphereGeometry(0.054, 10, 8), 0.005, 12.0, 5.1);
    ear.scale(0.55, 1.12, 0.9);

    const eyeWhite = new SphereGeometry(0.042, 10, 8);
    const pupil = new SphereGeometry(0.018, 8, 6);
    const brow = new CapsuleGeometry(0.013, 0.045, 4, 6);
    brow.rotateZ(Math.PI / 2);

    // 귀여운 클레이 미소 호
    const smile = new TorusGeometry(0.055, 0.009, 6, 12, Math.PI * 0.8);
    smile.rotateZ(Math.PI * 1.1);

    // 이마 위로 깔끔하게 덮이는 도톰한 클레이 헤어 캡 (정수리 y=0.245를 완전히 감쌈)
    const hairTop = sculptClayGeometry(
      new SphereGeometry(0.194, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      0.014,
      8.5,
      3.7
    );
    // 앞머리/가르마 클레이 뭉치 (이마 위를 귀엽게 감싸 대머리 느낌 제거)
    const hairBang = sculptClayGeometry(new SphereGeometry(0.095, 12, 8), 0.012, 10.0, 4.2);
    hairBang.scale(1.55, 0.58, 0.72);

    // 단발 뒷머리/옆머리 (얼굴 뒤쪽으로만 풍성하게 내려옴)
    const hairBackBob = sculptClayGeometry(new SphereGeometry(0.185, 14, 10), 0.018, 7.5, 4.9);
    hairBackBob.scale(1.14, 1.22, 0.85);

    // 곱슬머리 뽀글 덩어리 (좌/우/정수리 3개 조합)
    const curlyPuff = sculptClayGeometry(new SphereGeometry(0.105, 10, 8), 0.016, 10.5, 6.1);
    const bun = sculptClayGeometry(new SphereGeometry(0.088, 10, 8), 0.012, 11.0, 4.4);

    // 이마 위를 완전히 감싸는 니트 비니 & 야구모자 크라운 (피부가 뚫고 나오지 않도록 충분한 반경)
    const beanie = sculptClayGeometry(
      new SphereGeometry(0.198, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.48),
      0.012,
      9.5,
      5.2
    );
    const beanieCuff = sculptClayGeometry(new TorusGeometry(0.19, 0.032, 8, 20), 0.006, 12.0, 5.8);
    const pom = sculptClayGeometry(new SphereGeometry(0.056, 10, 8), 0.012, 13.0, 7.8);

    // 야구모자 챙
    const capBrim = sculptClayGeometry(new SphereGeometry(0.155, 14, 8), 0.006, 10.0, 6.6);
    capBrim.scale(1.08, 0.16, 1.18);

    const scarf = sculptClayGeometry(new TorusGeometry(0.135, 0.048, 10, 16), 0.012, 10.0, 6.3);
    const arm = sculptClayGeometry(new CapsuleGeometry(0.072, 0.3, 6, 10), 0.012, 8.5, 7.1);
    const hand = sculptClayGeometry(new SphereGeometry(0.068, 10, 8), 0.008, 12.0, 8.8);
    hand.scale(0.88, 1.12, 0.95);

    const leg = sculptClayGeometry(new CapsuleGeometry(0.086, 0.4, 6, 10), 0.014, 8.0, 8.2);
    const shoe = sculptClayGeometry(new SphereGeometry(0.122, 12, 8), 0.012, 9.5, 9.5);
    shoe.scale(0.92, 0.65, 1.46);

    const bag = sculptClayGeometry(new SphereGeometry(0.17, 12, 10), 0.018, 7.5, 10.7);
    bag.scale(0.95, 1.15, 0.62);

    return {
      torso, head, nose, ear, eyeWhite, pupil, brow, smile,
      hairTop, hairBang, hairBackBob, curlyPuff, bun, beanie, beanieCuff, pom, capBrim,
      scarf, arm, hand, leg, shoe, bag,
    };
  }, []);

  const dummy = useMemo(() => {
    const obj = new Object3D();
    // 캐릭터 로컬 pitch(x) / roll(z)이 yaw(y) 회전 후에도 정확히 적용되도록 YXZ 순서 사용
    obj.rotation.order = 'YXZ';
    return obj;
  }, []);
  const timeRef = useRef(0);

  const people = useMemo<ClayPerson[]>(() => {
    const rand = seededRandom(202612291);
    const baseCoats = [
      '#2c3037',
      '#2c3037',
      '#39424e',
      '#32445c',
      '#574b42',
      '#705c4a',
      '#4f6b4e',
      '#e7dfd0',
      '#d4c6b0',
      '#9ca3ad',
    ];
    const vividCoats = ['#c74b42', '#3c8056', '#3b6eb5', '#d89b38'];
    const pantsPalette = ['#2c3038', '#3c434f', '#4d463f', '#36414f'];
    const hairPalette = ['#26211f', '#3d2c22', '#523829', '#2e2a28', '#6b4730'];
    const beaniePalette = ['#c74b42', '#d89b38', '#487556', '#e7dfd0', '#3b5b88', '#614d43'];
    const scarfPalette = ['#e7dfd0', '#c74b42', '#d89b38', '#5e826b', '#8695a8'];
    const bagPalette = ['#383a40', '#5c4a3e', '#485766', '#6b5649'];

    const list: ClayPerson[] = [];
    for (let i = 0; i < CLAY_PEOPLE_COUNT; i++) {
      const u = rand();
      const z = FRONT_Z + Math.pow(u, 0.85) * LOOP_LENGTH;
      const x = MIN_X + rand() * (MAX_X - MIN_X);

      const isVivid = rand() < 0.18;
      const coatColor = isVivid
        ? vividCoats[Math.floor(rand() * vividCoats.length)]
        : baseCoats[Math.floor(rand() * baseCoats.length)];

      // 6가지 헤어/모자 고르게 분포
      const hr = rand();
      let hairType: AardmanHairType = 'short';
      if (hr < 0.22) hairType = 'short';
      else if (hr < 0.4) hairType = 'curly';
      else if (hr < 0.58) hairType = 'bob';
      else if (hr < 0.74) hairType = 'bun';
      else if (hr < 0.88) hairType = 'beanie';
      else hairType = 'cap';

      const turnChat =
        rand() < 0.28
          ? (rand() < 0.5 ? 1 : -1) * (0.65 + rand() * 0.9)
          : (rand() - 0.5) * 0.45;
      const skinWarm = rand() > 0.5;

      list.push({
        baseX: x,
        baseZ: z,
        heightScale: 0.92 + rand() * 0.16,
        chubbyScale: 0.94 + rand() * 0.16,
        baseYaw: turnChat,
        phase: rand() * Math.PI * 2,
        walkSpeed: 1.1 + rand() * 0.24,
        strideFreq: 4.8 + rand() * 0.8,
        coatColor,
        pantsColor: pantsPalette[Math.floor(rand() * pantsPalette.length)],
        skinColor: skinWarm ? '#ecc4a4' : '#e2b593',
        noseColor: skinWarm ? '#e3a78a' : '#d89a7c',
        hairColor: hairPalette[Math.floor(rand() * hairPalette.length)],
        beanieColor: beaniePalette[Math.floor(rand() * beaniePalette.length)],
        scarfColor: scarfPalette[Math.floor(rand() * scarfPalette.length)],
        bagColor: bagPalette[Math.floor(rand() * bagPalette.length)],
        hairType,
        hasScarf: rand() < 0.45,
        hasBag: rand() < 0.32,
      });
    }
    return list;
  }, []);

  const applyTransforms = (t: number) => {
    const body = bodyRef.current;
    const head = headRef.current;
    const nose = noseRef.current;
    const earL = earLRef.current;
    const earR = earRRef.current;
    const eyeWL = eyeWhiteLRef.current;
    const eyeWR = eyeWhiteRRef.current;
    const pupL = pupilLRef.current;
    const pupR = pupilRRef.current;
    const browL = browLRef.current;
    const browR = browRRef.current;
    const smile = smileRef.current;
    const hairTop = hairTopRef.current;
    const hairBang = hairBangRef.current;
    const hairBackBob = hairBackBobRef.current;
    const curlyL = curlyPuffLRef.current;
    const curlyR = curlyPuffRRef.current;
    const curlyTop = curlyPuffTopRef.current;
    const bun = bunRef.current;
    const beanie = beanieRef.current;
    const beanieCuff = beanieCuffRef.current;
    const pom = pomRef.current;
    const capBrim = capBrimRef.current;
    const scarf = scarfRef.current;
    const armL = armLRef.current;
    const armR = armRRef.current;
    const handL = handLRef.current;
    const handR = handRRef.current;
    const legL = legLRef.current;
    const legR = legRRef.current;
    const shoeL = shoeLRef.current;
    const shoeR = shoeRRef.current;
    const bag = bagRef.current;

    if (
      !body || !head || !nose || !earL || !earR || !eyeWL || !eyeWR ||
      !pupL || !pupR || !browL || !browR || !smile ||
      !hairTop || !hairBang || !hairBackBob || !curlyL || !curlyR || !curlyTop || !bun ||
      !beanie || !beanieCuff || !pom || !capBrim ||
      !scarf || !armL || !armR || !handL || !handR || !legL || !legR ||
      !shoeL || !shoeR || !bag
    ) {
      return;
    }

    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      const h = p.heightScale;
      const w = p.chubbyScale;

      const travel = marching ? t * p.walkSpeed : 0;
      const offset = (((p.baseZ - FRONT_Z) - travel) % LOOP_LENGTH + LOOP_LENGTH) % LOOP_LENGTH;
      const z = FRONT_Z + offset;

      const cycle = marching ? t * p.strideFreq + p.phase : p.phase;
      const swing = marching ? Math.sin(cycle) * 0.44 : 0;
      const bounce = marching ? Math.abs(Math.sin(cycle)) * 0.065 * h : 0;
      const waddle = marching ? Math.sin(cycle) * 0.065 : 0;
      const yaw = marching ? p.baseYaw * 0.35 : p.baseYaw;
      const x = p.baseX;

      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);
      const fwdX = -Math.sin(yaw);
      const fwdZ = -Math.cos(yaw);
      const backX = -fwdX;
      const backZ = -fwdZ;

      // 다리
      dummy.position.set(x - rightX * 0.12 * w, 0.38 * h + bounce * 0.4, z - rightZ * 0.12 * w);
      dummy.rotation.set(swing, yaw, 0);
      dummy.scale.set(w, h, w);
      dummy.updateMatrix();
      legL.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x + rightX * 0.12 * w, 0.38 * h + bounce * 0.4, z + rightZ * 0.12 * w);
      dummy.rotation.set(-swing, yaw, 0);
      dummy.scale.set(w, h, w);
      dummy.updateMatrix();
      legR.setMatrixAt(i, dummy.matrix);

      // 아드만 부츠
      const footLiftL = marching ? Math.max(0, Math.sin(cycle)) * 0.09 : 0;
      const footLiftR = marching ? Math.max(0, -Math.sin(cycle)) * 0.09 : 0;
      const footShiftL = marching ? Math.sin(cycle) * 0.16 : 0;

      dummy.position.set(
        x - rightX * 0.12 * w + fwdX * (0.05 + footShiftL),
        0.075 + footLiftL,
        z - rightZ * 0.12 * w + fwdZ * (0.05 + footShiftL)
      );
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(h);
      dummy.updateMatrix();
      shoeL.setMatrixAt(i, dummy.matrix);

      dummy.position.set(
        x + rightX * 0.12 * w + fwdX * (0.05 - footShiftL),
        0.075 + footLiftR,
        z + rightZ * 0.12 * w + fwdZ * (0.05 - footShiftL)
      );
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(h);
      dummy.updateMatrix();
      shoeR.setMatrixAt(i, dummy.matrix);

      // 몸통
      dummy.position.set(x, 0.94 * h + bounce, z);
      dummy.rotation.set(marching ? -0.05 : 0, yaw, waddle);
      dummy.scale.set(w, h, w * 0.92);
      dummy.updateMatrix();
      body.setMatrixAt(i, dummy.matrix);

      // 목도리
      dummy.position.set(x, 1.25 * h + bounce, z);
      dummy.rotation.set(Math.PI / 2, yaw, waddle);
      dummy.scale.setScalar(p.hasScarf ? h : 0.001);
      dummy.updateMatrix();
      scarf.setMatrixAt(i, dummy.matrix);

      // 팔 & 손 (어깨에 자연스럽게 밀착)
      const armOffset = 0.255 * w;
      const armY = 0.98 * h + bounce;
      const armSwingL = -swing * 0.78;
      const armSwingR = swing * 0.78;

      dummy.position.set(x - rightX * armOffset, armY, z - rightZ * armOffset);
      dummy.rotation.set(armSwingL, yaw, 0.14 + waddle);
      dummy.scale.set(w, h, w);
      dummy.updateMatrix();
      armL.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x + rightX * armOffset, armY, z + rightZ * armOffset);
      dummy.rotation.set(armSwingR, yaw, -0.14 + waddle);
      dummy.scale.set(w, h, w);
      dummy.updateMatrix();
      armR.setMatrixAt(i, dummy.matrix);

      const handDrop = 0.22 * h;
      dummy.position.set(
        x - rightX * (armOffset + 0.025) + fwdX * Math.sin(-armSwingL) * 0.22,
        armY - handDrop,
        z - rightZ * (armOffset + 0.025) + fwdZ * Math.sin(-armSwingL) * 0.22
      );
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(h);
      dummy.updateMatrix();
      handL.setMatrixAt(i, dummy.matrix);

      dummy.position.set(
        x + rightX * (armOffset + 0.025) + fwdX * Math.sin(-armSwingR) * 0.22,
        armY - handDrop,
        z + rightZ * (armOffset + 0.025) + fwdZ * Math.sin(-armSwingR) * 0.22
      );
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(h);
      dummy.updateMatrix();
      handR.setMatrixAt(i, dummy.matrix);

      // 머리
      const headY = 1.49 * h + bounce;
      dummy.position.set(x, headY, z);
      dummy.rotation.set(0, yaw, waddle * 0.5);
      dummy.scale.setScalar(h);
      dummy.updateMatrix();
      head.setMatrixAt(i, dummy.matrix);

      // 큰 클레이 코
      dummy.position.set(x + fwdX * 0.195 * h, headY - 0.015 * h, z + fwdZ * 0.195 * h);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(h);
      dummy.updateMatrix();
      nose.setMatrixAt(i, dummy.matrix);

      // 양옆 큰 귀
      dummy.position.set(x - rightX * 0.18 * h, headY - 0.01 * h, z - rightZ * 0.18 * h);
      dummy.rotation.set(0, yaw, 0.12);
      dummy.scale.setScalar(h);
      dummy.updateMatrix();
      earL.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x + rightX * 0.18 * h, headY - 0.01 * h, z + rightZ * 0.18 * h);
      dummy.rotation.set(0, yaw, -0.12);
      dummy.scale.setScalar(h);
      dummy.updateMatrix();
      earR.setMatrixAt(i, dummy.matrix);

      // 유광 흰 눈알 + 눈동자
      const eyeFwd = 0.158 * h;
      const eyeSep = 0.044 * h;
      const eyeY = headY + 0.052 * h;

      dummy.position.set(x + fwdX * eyeFwd - rightX * eyeSep, eyeY, z + fwdZ * eyeFwd - rightZ * eyeSep);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(h);
      dummy.updateMatrix();
      eyeWL.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x + fwdX * eyeFwd + rightX * eyeSep, eyeY, z + fwdZ * eyeFwd + rightZ * eyeSep);
      dummy.updateMatrix();
      eyeWR.setMatrixAt(i, dummy.matrix);

      const pupFwd = 0.192 * h;
      dummy.position.set(x + fwdX * pupFwd - rightX * eyeSep, eyeY, z + fwdZ * pupFwd - rightZ * eyeSep);
      dummy.updateMatrix();
      pupL.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x + fwdX * pupFwd + rightX * eyeSep, eyeY, z + fwdZ * pupFwd + rightZ * eyeSep);
      dummy.updateMatrix();
      pupR.setMatrixAt(i, dummy.matrix);

      // 양쪽 개별 눈썹 (이마가 열려서 선명하게 보임!)
      const browFwd = 0.168 * h;
      const browY = eyeY + 0.056 * h;
      dummy.position.set(x + fwdX * browFwd - rightX * 0.048 * h, browY, z + fwdZ * browFwd - rightZ * 0.048 * h);
      dummy.rotation.set(0, yaw, 0.1);
      dummy.scale.setScalar(h);
      dummy.updateMatrix();
      browL.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x + fwdX * browFwd + rightX * 0.048 * h, browY, z + fwdZ * browFwd + rightZ * 0.048 * h);
      dummy.rotation.set(0, yaw, -0.1);
      dummy.scale.setScalar(h);
      dummy.updateMatrix();
      browR.setMatrixAt(i, dummy.matrix);

      // 귀여운 미소 (코 아래)
      dummy.position.set(x + fwdX * 0.175 * h, headY - 0.088 * h, z + fwdZ * 0.175 * h);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(h);
      dummy.updateMatrix();
      smile.setMatrixAt(i, dummy.matrix);

      // === 6종 헤어/모자 (정수리를 완전히 감싸고 눈썹 위로 깔끔하게 자리잡음) ===
      const isHat = p.hairType === 'beanie' || p.hairType === 'cap';

      // 1) 상단 헤어 캡 (short, curly, bob, bun 공통 — 정수리 위를 넉넉히 덮음)
      dummy.position.set(x + backX * 0.008 * h, headY + 0.112 * h, z + backZ * 0.008 * h);
      dummy.rotation.set(0.14, yaw, waddle * 0.5);
      dummy.scale.setScalar(isHat ? 0.001 : h);
      dummy.updateMatrix();
      hairTop.setMatrixAt(i, dummy.matrix);

      // 1-b) 앞머리/가르마 뭉치 (short, bob, bun에 귀여운 앞머리 볼륨 부여)
      const hasBang = p.hairType === 'short' || p.hairType === 'bob' || p.hairType === 'bun';
      const bangShift = p.hairType === 'short' ? 0.032 : 0;
      dummy.position.set(
        x + fwdX * 0.125 * h + rightX * bangShift * h,
        headY + 0.168 * h,
        z + fwdZ * 0.125 * h + rightZ * bangShift * h
      );
      dummy.rotation.set(-0.22, yaw, p.hairType === 'short' ? -0.14 : 0);
      dummy.scale.setScalar(hasBang ? h : 0.001);
      dummy.updateMatrix();
      hairBang.setMatrixAt(i, dummy.matrix);

      // 2) 단발 뒷머리 (bob 전용 — 얼굴 뒤쪽으로만 풍성하게 내려옴)
      const isBob = p.hairType === 'bob';
      dummy.position.set(x + backX * 0.068 * h, headY - 0.01 * h, z + backZ * 0.068 * h);
      dummy.rotation.set(0.06, yaw, waddle * 0.5);
      dummy.scale.setScalar(isBob ? h : 0.001);
      dummy.updateMatrix();
      hairBackBob.setMatrixAt(i, dummy.matrix);

      // 3) 뽀글 곱슬머리 3단 퍼프 (좌/우/앞정수리 — 곰돌이 귀가 아닌 풍성한 파마머리)
      const isCurly = p.hairType === 'curly';
      dummy.position.set(
        x - rightX * 0.115 * h + fwdX * 0.025 * h,
        headY + 0.215 * h,
        z - rightZ * 0.115 * h + fwdZ * 0.025 * h
      );
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(isCurly ? h : 0.001);
      dummy.updateMatrix();
      curlyL.setMatrixAt(i, dummy.matrix);

      dummy.position.set(
        x + rightX * 0.115 * h + fwdX * 0.025 * h,
        headY + 0.215 * h,
        z + rightZ * 0.115 * h + fwdZ * 0.025 * h
      );
      dummy.scale.setScalar(isCurly ? h : 0.001);
      dummy.updateMatrix();
      curlyR.setMatrixAt(i, dummy.matrix);

      dummy.position.set(
        x + fwdX * 0.075 * h,
        headY + 0.245 * h,
        z + fwdZ * 0.075 * h
      );
      dummy.scale.set(isCurly ? h * 1.15 : 0.001, isCurly ? h * 0.92 : 0.001, isCurly ? h * 1.05 : 0.001);
      dummy.updateMatrix();
      curlyTop.setMatrixAt(i, dummy.matrix);

      // 4) 만두머리 번 (bun 전용)
      const isBun = p.hairType === 'bun';
      dummy.position.set(x + backX * 0.185 * h, headY + 0.11 * h, z + backZ * 0.185 * h);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(isBun ? h : 0.001);
      dummy.updateMatrix();
      bun.setMatrixAt(i, dummy.matrix);

      // 5) 니트 비니 & 야구모자 크라운 (피부가 뚫리지 않도록 이마 위를 완전히 감쌈)
      const isBeanie = p.hairType === 'beanie';
      const isCap = p.hairType === 'cap';
      dummy.position.set(x + backX * 0.004 * h, headY + 0.118 * h, z + backZ * 0.004 * h);
      dummy.rotation.set(0.1, yaw, waddle * 0.5);
      dummy.scale.set(
        isHat ? h : 0.001,
        isHat ? (isBeanie ? h * 1.12 : h * 0.95) : 0.001,
        isHat ? h : 0.001
      );
      dummy.updateMatrix();
      beanie.setMatrixAt(i, dummy.matrix);

      // 비니 접힌 테두리(cuff) & 방울(pom-pom)
      dummy.position.set(x + backX * 0.004 * h, headY + 0.132 * h, z + backZ * 0.004 * h);
      dummy.rotation.set(Math.PI / 2 + 0.1, yaw, waddle * 0.5);
      dummy.scale.setScalar(isBeanie ? h : 0.001);
      dummy.updateMatrix();
      beanieCuff.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x + backX * 0.032 * h, headY + 0.345 * h, z + backZ * 0.032 * h);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(isBeanie ? h : 0.001);
      dummy.updateMatrix();
      pom.setMatrixAt(i, dummy.matrix);

      // 6) 야구모자 챙 (모자 앞테두리에서 자연스럽게 뻗어 나옴)
      dummy.position.set(x + fwdX * 0.175 * h, headY + 0.145 * h, z + fwdZ * 0.175 * h);
      dummy.rotation.set(-0.06, yaw, waddle * 0.5);
      dummy.scale.setScalar(isCap ? h : 0.001);
      dummy.updateMatrix();
      capBrim.setMatrixAt(i, dummy.matrix);

      // 말랑한 백팩
      dummy.position.set(x + backX * 0.26 * w, 0.98 * h + bounce, z + backZ * 0.26 * w);
      dummy.rotation.set(marching ? -0.05 : 0, yaw, waddle);
      dummy.scale.setScalar(p.hasBag ? h : 0.001);
      dummy.updateMatrix();
      bag.setMatrixAt(i, dummy.matrix);
    }

    for (const m of [
      body, head, nose, earL, earR, eyeWL, eyeWR, pupL, pupR, browL, browR, smile,
      hairTop, hairBang, hairBackBob, curlyL, curlyR, curlyTop, bun, beanie, beanieCuff, pom, capBrim,
      scarf, armL, armR, handL, handR, legL, legR, shoeL, shoeR, bag,
    ]) {
      m.instanceMatrix.needsUpdate = true;
    }
  };

  useLayoutEffect(() => {
    const c = new Color();
    people.forEach((p, i) => {
      bodyRef.current?.setColorAt(i, c.set(p.coatColor));
      armLRef.current?.setColorAt(i, c.set(p.coatColor));
      armRRef.current?.setColorAt(i, c.set(p.coatColor));
      handLRef.current?.setColorAt(i, c.set(p.skinColor));
      handRRef.current?.setColorAt(i, c.set(p.skinColor));
      legLRef.current?.setColorAt(i, c.set(p.pantsColor));
      legRRef.current?.setColorAt(i, c.set(p.pantsColor));
      shoeLRef.current?.setColorAt(i, c.set('#332c28'));
      shoeRRef.current?.setColorAt(i, c.set('#332c28'));
      headRef.current?.setColorAt(i, c.set(p.skinColor));
      earLRef.current?.setColorAt(i, c.set(p.skinColor));
      earRRef.current?.setColorAt(i, c.set(p.skinColor));
      noseRef.current?.setColorAt(i, c.set(p.noseColor));
      browLRef.current?.setColorAt(i, c.set(p.hairColor));
      browRRef.current?.setColorAt(i, c.set(p.hairColor));
      hairTopRef.current?.setColorAt(i, c.set(p.hairColor));
      hairBangRef.current?.setColorAt(i, c.set(p.hairColor));
      hairBackBobRef.current?.setColorAt(i, c.set(p.hairColor));
      curlyPuffLRef.current?.setColorAt(i, c.set(p.hairColor));
      curlyPuffRRef.current?.setColorAt(i, c.set(p.hairColor));
      curlyPuffTopRef.current?.setColorAt(i, c.set(p.hairColor));
      bunRef.current?.setColorAt(i, c.set(p.hairColor));
      beanieRef.current?.setColorAt(i, c.set(p.beanieColor));
      beanieCuffRef.current?.setColorAt(i, c.set(p.beanieColor).multiplyScalar(0.88));
      capBrimRef.current?.setColorAt(i, c.set(p.beanieColor).multiplyScalar(0.85));
      pomRef.current?.setColorAt(i, c.set('#efe9dc'));
      scarfRef.current?.setColorAt(i, c.set(p.scarfColor));
      bagRef.current?.setColorAt(i, c.set(p.bagColor));
    });

    for (const ref of [
      bodyRef, headRef, noseRef, earLRef, earRRef, browLRef, browRRef,
      hairTopRef, hairBangRef, hairBackBobRef, curlyPuffLRef, curlyPuffRRef, curlyPuffTopRef, bunRef,
      beanieRef, beanieCuffRef, capBrimRef, pomRef, scarfRef,
      armLRef, armRRef, handLRef, handRRef, legLRef, legRRef,
      shoeLRef, shoeRRef, bagRef,
    ]) {
      if (ref.current?.instanceColor) ref.current.instanceColor.needsUpdate = true;
    }

    applyTransforms(0);
  }, [people]);

  useFrame((_, delta) => {
    if (!marching) return;
    timeRef.current += Math.min(delta, 0.05);
    const t =
      stopMotionFps > 0
        ? Math.floor(timeRef.current * stopMotionFps) / stopMotionFps
        : timeRef.current;
    applyTransforms(t);
  });

  return (
    <group name="aardman-clay-people">
      <instancedMesh ref={legLRef} args={[geos.leg, undefined, CLAY_PEOPLE_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={legRRef} args={[geos.leg, undefined, CLAY_PEOPLE_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={shoeLRef} args={[geos.shoe, undefined, CLAY_PEOPLE_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={shoeRRef} args={[geos.shoe, undefined, CLAY_PEOPLE_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={bodyRef} args={[geos.torso, undefined, CLAY_PEOPLE_COUNT]} castShadow receiveShadow>
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={scarfRef} args={[geos.scarf, undefined, CLAY_PEOPLE_COUNT]}>
        <meshStandardMaterial roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={armLRef} args={[geos.arm, undefined, CLAY_PEOPLE_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={armRRef} args={[geos.arm, undefined, CLAY_PEOPLE_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={handLRef} args={[geos.hand, undefined, CLAY_PEOPLE_COUNT]}>
        <meshStandardMaterial roughness={0.82} />
      </instancedMesh>
      <instancedMesh ref={handRRef} args={[geos.hand, undefined, CLAY_PEOPLE_COUNT]}>
        <meshStandardMaterial roughness={0.82} />
      </instancedMesh>
      <instancedMesh ref={headRef} args={[geos.head, undefined, CLAY_PEOPLE_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={noseRef} args={[geos.nose, undefined, CLAY_PEOPLE_COUNT]}>
        <meshStandardMaterial roughness={0.78} />
      </instancedMesh>
      <instancedMesh ref={earLRef} args={[geos.ear, undefined, CLAY_PEOPLE_COUNT]}>
        <meshStandardMaterial roughness={0.82} />
      </instancedMesh>
      <instancedMesh ref={earRRef} args={[geos.ear, undefined, CLAY_PEOPLE_COUNT]}>
        <meshStandardMaterial roughness={0.82} />
      </instancedMesh>
      <instancedMesh ref={eyeWhiteLRef} args={[geos.eyeWhite, undefined, CLAY_PEOPLE_COUNT]}>
        <meshStandardMaterial color="#faf8f3" roughness={0.25} />
      </instancedMesh>
      <instancedMesh ref={eyeWhiteRRef} args={[geos.eyeWhite, undefined, CLAY_PEOPLE_COUNT]}>
        <meshStandardMaterial color="#faf8f3" roughness={0.25} />
      </instancedMesh>
      <instancedMesh ref={pupilLRef} args={[geos.pupil, undefined, CLAY_PEOPLE_COUNT]}>
        <meshStandardMaterial color="#121215" roughness={0.2} />
      </instancedMesh>
      <instancedMesh ref={pupilRRef} args={[geos.pupil, undefined, CLAY_PEOPLE_COUNT]}>
        <meshStandardMaterial color="#121215" roughness={0.2} />
      </instancedMesh>
      <instancedMesh ref={browLRef} args={[geos.brow, undefined, CLAY_PEOPLE_COUNT]}>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={browRRef} args={[geos.brow, undefined, CLAY_PEOPLE_COUNT]}>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={smileRef} args={[geos.smile, undefined, CLAY_PEOPLE_COUNT]}>
        <meshStandardMaterial color="#7c4a3a" roughness={0.85} />
      </instancedMesh>

      {/* 6종 헤어/모자 */}
      <instancedMesh ref={hairTopRef} args={[geos.hairTop, undefined, CLAY_PEOPLE_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={hairBangRef} args={[geos.hairBang, undefined, CLAY_PEOPLE_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={hairBackBobRef} args={[geos.hairBackBob, undefined, CLAY_PEOPLE_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={curlyPuffLRef} args={[geos.curlyPuff, undefined, CLAY_PEOPLE_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={curlyPuffRRef} args={[geos.curlyPuff, undefined, CLAY_PEOPLE_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={curlyPuffTopRef} args={[geos.curlyPuff, undefined, CLAY_PEOPLE_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={bunRef} args={[geos.bun, undefined, CLAY_PEOPLE_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={beanieRef} args={[geos.beanie, undefined, CLAY_PEOPLE_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.94} />
      </instancedMesh>
      <instancedMesh ref={beanieCuffRef} args={[geos.beanieCuff, undefined, CLAY_PEOPLE_COUNT]}>
        <meshStandardMaterial roughness={0.94} />
      </instancedMesh>
      <instancedMesh ref={pomRef} args={[geos.pom, undefined, CLAY_PEOPLE_COUNT]}>
        <meshStandardMaterial roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={capBrimRef} args={[geos.capBrim, undefined, CLAY_PEOPLE_COUNT]}>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>

      <instancedMesh ref={bagRef} args={[geos.bag, undefined, CLAY_PEOPLE_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
    </group>
  );
}
