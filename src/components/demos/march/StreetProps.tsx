import { useMemo } from 'react';
import { CanvasTexture, CatmullRomCurve3, RepeatWrapping, TubeGeometry, Vector3 } from 'three';

function createBarkTextures() {
  const size = 128;
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = bumpCanvas.width = size;
  colorCanvas.height = bumpCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');

  if (cCtx && bCtx) {
    cCtx.fillStyle = '#6b5341';
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#707070';
    bCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 160; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const w = 6 + Math.random() * 14;
      const h = 14 + Math.random() * 26;
      const shade = Math.floor(-18 + Math.random() * 38);
      cCtx.fillStyle = `rgb(${107 + shade}, ${82 + shade}, ${64 + shade})`;
      cCtx.fillRect(x, y, w, h);

      const bv = Math.floor(80 + Math.random() * 120);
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

function createFoliageTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#486640';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 1800; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const d = Math.floor(-24 + Math.random() * 44);
      ctx.fillStyle = `rgb(${72 + d}, ${102 + d}, ${64 + d})`;
      ctx.fillRect(x, y, 2, 5);
    }
  }
  const tex = new CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.repeat.set(2, 2);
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

    // 9호선 골드 뱃지
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.arc(64, 78, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('3', 64, 80);

    // 세로 한글 역명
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

/** 여의도 특유의 굽어진 소나무 (TubeGeometry 줄기 + 층형 수관 + 텍스처) */
function KoreanPineTree({
  position,
  scale = 1,
  bark,
  foliageMap,
  mirror = false,
}: {
  position: [number, number, number];
  scale?: number;
  bark: { map: CanvasTexture; bumpMap: CanvasTexture };
  foliageMap: CanvasTexture;
  mirror?: boolean;
}) {
  const trunkGeo = useMemo(() => {
    const dir = mirror ? -1 : 1;
    const curve = new CatmullRomCurve3([
      new Vector3(0, 0, 0),
      new Vector3(0.25 * dir, 2.1, 0.1),
      new Vector3(-0.35 * dir, 4.4, -0.15),
      new Vector3(0.1 * dir, 6.8, 0.05),
    ]);
    return new TubeGeometry(curve, 16, 0.28, 8, false);
  }, [mirror]);

  const dir = mirror ? -1 : 1;

  return (
    <group position={position} scale={scale}>
      {/* 굽어진 줄기 */}
      <mesh geometry={trunkGeo} castShadow receiveShadow>
        <meshStandardMaterial
          map={bark.map}
          bumpMap={bark.bumpMap}
          bumpScale={0.08}
          roughness={0.95}
        />
      </mesh>
      {/* 갈라진 가지 */}
      <mesh position={[-1.05 * dir, 5.2, 0.3]} rotation={[0.1, 0, 0.85 * dir]} castShadow>
        <cylinderGeometry args={[0.09, 0.16, 2.6, 7]} />
        <meshStandardMaterial map={bark.map} roughness={0.95} />
      </mesh>
      <mesh position={[1.15 * dir, 6.0, -0.35]} rotation={[-0.12, 0, -0.78 * dir]} castShadow>
        <cylinderGeometry args={[0.08, 0.14, 2.4, 7]} />
        <meshStandardMaterial map={bark.map} roughness={0.95} />
      </mesh>

      {/* 납작하게 퍼진 소나무 수관 층 */}
      {[
        { pos: [0.1 * dir, 7.3, 0] as [number, number, number], s: [2.2, 0.72, 1.9] as [number, number, number], c: '#4d6c45' },
        { pos: [-1.75 * dir, 5.95, 0.5] as [number, number, number], s: [1.65, 0.6, 1.45] as [number, number, number], c: '#3f5a38' },
        { pos: [1.65 * dir, 6.65, -0.45] as [number, number, number], s: [1.75, 0.62, 1.5] as [number, number, number], c: '#56764d' },
        { pos: [-0.4 * dir, 6.6, 1.0] as [number, number, number], s: [1.35, 0.52, 1.2] as [number, number, number], c: '#44603c' },
        { pos: [0.5 * dir, 7.9, -0.2] as [number, number, number], s: [1.3, 0.5, 1.15] as [number, number, number], c: '#5d7d54' },
      ].map((pad, i) => (
        <mesh key={i} position={pad.pos} scale={pad.s} castShadow>
          <dodecahedronGeometry args={[1, 1]} />
          <meshStandardMaterial map={foliageMap} color={pad.c} roughness={0.93} />
        </mesh>
      ))}
    </group>
  );
}

/** 잎이 진 겨울 나목 (사진 중경 배경 디테일) */
function BareWinterTree({
  position,
  scale = 1,
  bark,
}: {
  position: [number, number, number];
  scale?: number;
  bark: { map: CanvasTexture; bumpMap: CanvasTexture };
}) {
  const branches: { pos: [number, number, number]; rot: [number, number, number]; r: [number, number, number] }[] = [
    { pos: [-0.6, 5.2, 0.2], rot: [0.15, 0, 0.45], r: [0.05, 0.11, 2.8] },
    { pos: [0.65, 5.4, -0.2], rot: [-0.15, 0, -0.48], r: [0.05, 0.11, 2.9] },
    { pos: [0.1, 5.8, 0.55], rot: [0.42, 0, -0.1], r: [0.045, 0.09, 2.6] },
    { pos: [-1.1, 6.4, 0.5], rot: [0.22, 0, 0.72], r: [0.025, 0.055, 1.8] },
    { pos: [1.2, 6.6, -0.45], rot: [-0.25, 0, -0.75], r: [0.025, 0.055, 1.8] },
    { pos: [-0.2, 6.8, -0.4], rot: [-0.4, 0, 0.18], r: [0.03, 0.06, 2.0] },
  ];

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 2.4, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.22, 4.8, 8]} />
        <meshStandardMaterial map={bark.map} color="#7c736b" roughness={0.96} />
      </mesh>
      {branches.map((b, i) => (
        <mesh key={i} position={b.pos} rotation={b.rot}>
          <cylinderGeometry args={b.r} />
          <meshStandardMaterial color="#877d75" roughness={0.96} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * 가로수(텍스처 소나무 + 겨울 나목) 및 지하철 3번 출구 캐노피
 */
export default function StreetProps() {
  const bark = useMemo(() => createBarkTextures(), []);
  const foliageMap = useMemo(() => createFoliageTexture(), []);
  const subwaySignTex = useMemo(() => createSubwaySignTexture(), []);

  return (
    <group name="street-props-refined">
      {/* 우측 소나무 */}
      <KoreanPineTree position={[18.8, 0.25, -4]} scale={1.15} bark={bark} foliageMap={foliageMap} />
      <KoreanPineTree
        position={[20.8, 0.25, -16]}
        scale={1.0}
        bark={bark}
        foliageMap={foliageMap}
        mirror
      />
      {/* 좌측 소나무 */}
      <KoreanPineTree
        position={[-19.2, 0.25, -14]}
        scale={1.05}
        bark={bark}
        foliageMap={foliageMap}
        mirror
      />
      <KoreanPineTree position={[-20.5, 0.25, -28]} scale={0.95} bark={bark} foliageMap={foliageMap} />

      {/* 중경 겨울 나목 (사진 속 표지판 뒤·우측 갈색 잔가지 느낌) */}
      <BareWinterTree position={[15.6, 0.25, -28]} scale={1.15} bark={bark} />
      <BareWinterTree position={[19.5, 0.25, -24]} scale={1.0} bark={bark} />
      <BareWinterTree position={[-16.2, 0.25, -34]} scale={1.1} bark={bark} />

      {/* 지하철 3번 출구 유리 캐노피 + 프레임 */}
      <group position={[15.2, 0.25, -13]}>
        <mesh position={[0, 1.5, 0]} castShadow>
          <boxGeometry args={[2.8, 2.9, 6.2]} />
          <meshPhysicalMaterial
            color="#a9bac7"
            transparent
            opacity={0.5}
            roughness={0.18}
            metalness={0.25}
            clearcoat={0.9}
          />
        </mesh>
        {/* 금속 프레임 기둥 */}
        {[-3.05, -1.0, 1.0, 3.05].map((z) => (
          <mesh key={z} position={[-1.4, 1.5, z]}>
            <boxGeometry args={[0.1, 3.0, 0.1]} />
            <meshStandardMaterial color="#4b5563" metalness={0.6} roughness={0.35} />
          </mesh>
        ))}
        {/* 출구 지붕 */}
        <mesh position={[0, 3.02, 0]}>
          <boxGeometry args={[3.1, 0.26, 6.5]} />
          <meshStandardMaterial color="#59626e" roughness={0.48} metalness={0.55} />
        </mesh>
        {/* 9호선 골드 안내 기둥 ("3 국회의사당") */}
        <mesh position={[-1.4, 2.2, 3.4]} castShadow>
          <boxGeometry args={[0.52, 4.4, 0.52]} />
          <meshStandardMaterial color="#9f8543" roughness={0.5} metalness={0.25} />
        </mesh>
        <mesh position={[-1.4, 2.2, 3.67]}>
          <planeGeometry args={[0.5, 4.2]} />
          <meshStandardMaterial map={subwaySignTex} roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}
