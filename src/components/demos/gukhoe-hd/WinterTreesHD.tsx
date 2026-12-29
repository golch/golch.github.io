import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Object3D,
  RepeatWrapping,
  TubeGeometry,
  Vector3,
  type InstancedMesh,
} from 'three';

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createPineBarkTextures() {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = bumpCanvas.width = size;
  colorCanvas.height = bumpCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  if (cCtx && bCtx) {
    cCtx.fillStyle = '#6b4d3a';
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#707070';
    bCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 320; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const w = 8 + Math.random() * 18;
      const h = 16 + Math.random() * 34;
      const shade = Math.floor(-24 + Math.random() * 44);
      cCtx.fillStyle = `rgb(${108 + shade}, ${78 + shade}, ${58 + shade})`;
      cCtx.fillRect(x, y, w, h);

      const bv = Math.floor(60 + Math.random() * 145);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, w, h);
    }
  }

  const map = new CanvasTexture(colorCanvas);
  const bumpMap = new CanvasTexture(bumpCanvas);
  map.wrapS = map.wrapT = bumpMap.wrapS = bumpMap.wrapT = RepeatWrapping;
  map.repeat.set(1, 3);
  bumpMap.repeat.set(1, 3);
  map.needsUpdate = true;
  bumpMap.needsUpdate = true;
  return { map, bumpMap };
}

/** 알파 테스트 기반 솔잎 다발(Pine Needle Spray) 텍스처 */
function createPineNeedleClusterTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2;
    const cy = size / 2;
    const rand = seededRandom(998123);

    // 중심에서 방사형으로 뻗는 수백 개의 미세한 솔잎
    for (let i = 0; i < 420; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = rand() * 32;
      const len = 36 + rand() * 68;
      const sx = cx + Math.cos(ang) * dist;
      const sy = cy + Math.sin(ang) * dist;
      const ex = sx + Math.cos(ang + (rand() - 0.5) * 0.35) * len;
      const ey = sy + Math.sin(ang + (rand() - 0.5) * 0.35) * len;

      const g = 74 + Math.floor(rand() * 46);
      const r = 42 + Math.floor(rand() * 28);
      const b = 34 + Math.floor(rand() * 24);
      ctx.strokeStyle = `rgb(${r},${g},${b})`;
      ctx.lineWidth = 2.2 + rand() * 2.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
  }
  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createSubwaySignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#b99c4e';
    ctx.fillRect(0, 0, 128, 512);
    ctx.fillStyle = '#8b7334';
    ctx.fillRect(0, 0, 128, 18);
    ctx.fillRect(0, 494, 128, 18);

    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.arc(64, 78, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('3', 64, 80);

    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 34px "Pretendard", "Malgun Gothic", sans-serif';
    const chars = ['국', '회', '의', '사', '당'];
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, 64, 165 + idx * 54);
    });
  }
  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

interface PineSpec {
  pos: [number, number, number];
  scale: number;
  mirror?: boolean;
}

const PINE_SPECS: PineSpec[] = [
  { pos: [17.8, 0.25, -4], scale: 1.25 },
  { pos: [20.5, 0.25, -15], scale: 1.08, mirror: true },
  { pos: [-18.8, 0.25, -13], scale: 1.12, mirror: true },
  { pos: [-20.2, 0.25, -28], scale: 1.0 },
  { pos: [19.8, 0.25, 11], scale: 1.15, mirror: true },
];

function PineTrunk({
  spec,
  bark,
}: {
  spec: PineSpec;
  bark: { map: CanvasTexture; bumpMap: CanvasTexture };
}) {
  const dir = spec.mirror ? -1 : 1;
  const trunkGeo = useMemo(() => {
    const curve = new CatmullRomCurve3([
      new Vector3(0, 0, 0),
      new Vector3(0.32 * dir, 2.2, 0.12),
      new Vector3(-0.42 * dir, 4.6, -0.18),
      new Vector3(0.12 * dir, 7.2, 0.06),
    ]);
    return new TubeGeometry(curve, 16, 0.27, 8, false);
  }, [dir]);

  return (
    <group position={spec.pos} scale={spec.scale}>
      <mesh geometry={trunkGeo} castShadow receiveShadow>
        <meshStandardMaterial
          map={bark.map}
          bumpMap={bark.bumpMap}
          bumpScale={0.08}
          roughness={0.95}
        />
      </mesh>
      <mesh position={[-1.25 * dir, 5.4, 0.35]} rotation={[0.12, 0, 0.92 * dir]} castShadow>
        <cylinderGeometry args={[0.08, 0.17, 2.9, 7]} />
        <meshStandardMaterial map={bark.map} roughness={0.95} />
      </mesh>
      <mesh position={[1.3 * dir, 6.2, -0.35]} rotation={[-0.14, 0, -0.84 * dir]} castShadow>
        <cylinderGeometry args={[0.075, 0.15, 2.7, 7]} />
        <meshStandardMaterial map={bark.map} roughness={0.95} />
      </mesh>
      <mesh position={[-0.45 * dir, 6.9, 0.9]} rotation={[0.75, 0, 0.32 * dir]} castShadow>
        <cylinderGeometry args={[0.06, 0.12, 2.1, 6]} />
        <meshStandardMaterial map={bark.map} roughness={0.95} />
      </mesh>
    </group>
  );
}

/** 3단계 가지 분기 겨울 나목 (사진 중경 배경의 섬세한 나뭇가지 실루엣) */
function BareWinterTreeHD({
  position,
  scale = 1,
  bark,
  seed,
}: {
  position: [number, number, number];
  scale?: number;
  bark: { map: CanvasTexture; bumpMap: CanvasTexture };
  seed: number;
}) {
  const branches = useMemo(() => {
    const rand = seededRandom(seed);
    const segs: {
      pos: [number, number, number];
      rot: [number, number, number];
      len: number;
      rTop: number;
      rBot: number;
    }[] = [];

    // 1차 큰 가지 5개 + 각 가지에서 2차 잔가지 3개씩 분기
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + rand() * 0.4;
      const tilt = 0.35 + rand() * 0.35;
      const len = 2.4 + rand() * 1.1;
      const baseY = 4.2 + rand() * 0.8;
      const dx = Math.sin(tilt) * Math.cos(a) * (len * 0.5);
      const dy = Math.cos(tilt) * (len * 0.5);
      const dz = Math.sin(tilt) * Math.sin(a) * (len * 0.5);

      segs.push({
        pos: [dx, baseY + dy, dz],
        rot: [dz * 0.35, a, -tilt],
        len,
        rTop: 0.045,
        rBot: 0.1,
      });

      for (let j = 0; j < 3; j++) {
        const subA = a + (j - 1) * 0.65 + (rand() - 0.5) * 0.3;
        const subTilt = tilt + 0.25 + rand() * 0.3;
        const subLen = 1.3 + rand() * 0.8;
        segs.push({
          pos: [
            dx * 1.85 + Math.cos(subA) * 0.45,
            baseY + dy * 1.85 + 0.55,
            dz * 1.85 + Math.sin(subA) * 0.45,
          ],
          rot: [Math.sin(subA) * 0.45, subA, -subTilt],
          len: subLen,
          rTop: 0.015,
          rBot: 0.04,
        });
      }
    }
    return segs;
  }, [seed]);

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 2.35, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.22, 4.7, 8]} />
        <meshStandardMaterial map={bark.map} color="#7e746b" roughness={0.96} />
      </mesh>
      {branches.map((b, i) => (
        <mesh key={i} position={b.pos} rotation={b.rot}>
          <cylinderGeometry args={[b.rTop, b.rBot, b.len, 6]} />
          <meshStandardMaterial color="#867b72" roughness={0.96} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * 알파 테스트 솔잎 다발(InstancedMesh 280장) 소나무 + 겨울 나목 + 지하철 3번 출구
 */
export default function WinterTreesHD() {
  const bark = useMemo(() => createPineBarkTextures(), []);
  const needleTex = useMemo(() => createPineNeedleClusterTexture(), []);
  const subwaySignTex = useMemo(() => createSubwaySignTexture(), []);
  const foliageRef = useRef<InstancedMesh>(null);

  // 모든 소나무의 가지 끝에 교차된 솔잎 카드 클러스터 배치 (총 280장 -> 드로우콜 1회)
  const foliageCards = useMemo(() => {
    const rand = seededRandom(551029);
    const items: {
      pos: [number, number, number];
      rot: [number, number, number];
      scale: number;
      color: string;
    }[] = [];
    const palette = ['#44633c', '#507246', '#3a5533', '#5c7e52', '#496a41'];

    for (const pine of PINE_SPECS) {
      const dir = pine.mirror ? -1 : 1;
      const pads = [
        [0.1 * dir, 7.5, 0],
        [-2.1 * dir, 6.2, 0.55],
        [2.05 * dir, 6.9, -0.5],
        [-0.7 * dir, 7.1, 1.4],
        [0.5 * dir, 8.2, -0.2],
        [-1.3 * dir, 6.8, -0.8],
        [1.1 * dir, 7.4, 0.85],
      ];

      for (const [px, py, pz] of pads) {
        // 각 패드마다 8장의 교차 솔잎 카드
        for (let k = 0; k < 8; k++) {
          const ox = (px + (rand() - 0.5) * 2.1) * pine.scale + pine.pos[0];
          const oy = (py + (rand() - 0.5) * 0.9) * pine.scale + pine.pos[1];
          const oz = (pz + (rand() - 0.5) * 2.0) * pine.scale + pine.pos[2];
          items.push({
            pos: [ox, oy, oz],
            rot: [
              (rand() - 0.5) * 0.9,
              rand() * Math.PI * 2,
              (rand() - 0.5) * 0.9,
            ],
            scale: (1.55 + rand() * 0.95) * pine.scale,
            color: palette[Math.floor(rand() * palette.length)],
          });
        }
      }
    }
    return items;
  }, []);

  useLayoutEffect(() => {
    const mesh = foliageRef.current;
    if (!mesh) return;
    const dummy = new Object3D();
    const color = new Color();

    foliageCards.forEach((c, i) => {
      dummy.position.set(...c.pos);
      dummy.rotation.set(...c.rot);
      dummy.scale.setScalar(c.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color.set(c.color));
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [foliageCards]);

  return (
    <group name="winter-trees-and-subway-hd">
      {/* 소나무 줄기 및 가지 */}
      {PINE_SPECS.map((spec, idx) => (
        <PineTrunk key={idx} spec={spec} bark={bark} />
      ))}

      {/* 알파 테스트 솔잎 다발 클러스터 (InstancedMesh) */}
      <instancedMesh
        ref={foliageRef}
        args={[undefined, undefined, foliageCards.length]}
        castShadow
      >
        <planeGeometry args={[1.4, 1.4]} />
        <meshStandardMaterial
          map={needleTex}
          alphaTest={0.35}
          side={DoubleSide}
          roughness={0.92}
        />
      </instancedMesh>

      {/* 중경 겨울 나목들 */}
      <BareWinterTreeHD position={[15.6, 0.25, -28]} scale={1.18} bark={bark} seed={101} />
      <BareWinterTreeHD position={[19.5, 0.25, -24]} scale={1.05} bark={bark} seed={202} />
      <BareWinterTreeHD position={[17.2, 0.25, -36]} scale={1.12} bark={bark} seed={303} />
      <BareWinterTreeHD position={[-16.2, 0.25, -34]} scale={1.15} bark={bark} seed={404} />

      {/* 지하철 3번 출구 유리 캐노피 + 9호선 안내 기둥 */}
      <group position={[15.2, 0.25, -13]}>
        <mesh position={[0, 1.5, 0]} castShadow>
          <boxGeometry args={[2.8, 2.9, 6.2]} />
          <meshPhysicalMaterial
            color="#a9bac7"
            transparent
            opacity={0.46}
            roughness={0.14}
            metalness={0.22}
            clearcoat={0.95}
          />
        </mesh>
        {[-3.05, -1.0, 1.0, 3.05].map((z) => (
          <mesh key={z} position={[-1.4, 1.5, z]}>
            <boxGeometry args={[0.1, 3.0, 0.1]} />
            <meshStandardMaterial color="#4b5563" metalness={0.65} roughness={0.32} />
          </mesh>
        ))}
        <mesh position={[0, 3.02, 0]}>
          <boxGeometry args={[3.1, 0.26, 6.5]} />
          <meshStandardMaterial color="#59626e" roughness={0.46} metalness={0.58} />
        </mesh>
        {/* 9호선 골드 안내 기둥 ("3 국회의사당") */}
        <mesh position={[-1.4, 2.2, 3.4]} castShadow>
          <boxGeometry args={[0.52, 4.4, 0.52]} />
          <meshStandardMaterial color="#9f8543" roughness={0.48} metalness={0.28} />
        </mesh>
        <mesh position={[-1.4, 2.2, 3.67]}>
          <planeGeometry args={[0.5, 4.2]} />
          <meshStandardMaterial map={subwaySignTex} roughness={0.48} />
        </mesh>
      </group>
    </group>
  );
}
