import { useMemo } from 'react';
import { CanvasTexture, CatmullRomCurve3, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import { sculptClayGeometry } from './ClayShaderPatch';

function createSubwayClaySignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c8a959';
    ctx.fillRect(0, 0, 128, 512);
    ctx.fillStyle = '#2d3138';
    ctx.beginPath();
    ctx.arc(64, 78, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8f5ee';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('3', 64, 80);

    ctx.fillStyle = '#26292e';
    ctx.font = 'bold 34px "Pretendard", "Malgun Gothic", sans-serif';
    ['국', '회', '의', '사', '당'].forEach((ch, idx) => {
      ctx.fillText(ch, 64, 165 + idx * 54);
    });
  }
  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** 손으로 뭉쳐 빚은 몽글몽글한 클레이 소나무 */
function ClayPineTree({
  position,
  scale = 1,
  mirror = false,
  puffGeo,
}: {
  position: [number, number, number];
  scale?: number;
  mirror?: boolean;
  puffGeo: SphereGeometry;
}) {
  const dir = mirror ? -1 : 1;
  const trunkGeo = useMemo(() => {
    const curve = new CatmullRomCurve3([
      new Vector3(0, 0, 0),
      new Vector3(0.35 * dir, 2.2, 0.14),
      new Vector3(-0.42 * dir, 4.5, -0.16),
      new Vector3(0.1 * dir, 7.0, 0.05),
    ]);
    const g = new TubeGeometry(curve, 14, 0.34, 8, false);
    return sculptClayGeometry(g, 0.05, 3.2, dir * 2.5);
  }, [dir]);

  const puffs: { pos: [number, number, number]; s: [number, number, number]; c: string }[] = [
    { pos: [0.1 * dir, 7.4, 0], s: [2.3, 1.15, 2.0], c: '#547a4c' },
    { pos: [-1.85 * dir, 6.1, 0.55], s: [1.75, 0.95, 1.55], c: '#486b42' },
    { pos: [1.8 * dir, 6.7, -0.45], s: [1.85, 0.98, 1.6], c: '#628a58' },
    { pos: [-0.45 * dir, 6.7, 1.15], s: [1.45, 0.85, 1.35], c: '#4e7347' },
    { pos: [0.55 * dir, 8.2, -0.2], s: [1.35, 0.82, 1.25], c: '#6e9763' },
  ];

  return (
    <group position={position} scale={scale}>
      <mesh geometry={trunkGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#7d5a42" roughness={0.92} />
      </mesh>
      <mesh position={[-1.15 * dir, 5.2, 0.32]} rotation={[0.12, 0, 0.88 * dir]} castShadow>
        <cylinderGeometry args={[0.14, 0.22, 2.6, 8]} />
        <meshStandardMaterial color="#7d5a42" roughness={0.92} />
      </mesh>
      <mesh position={[1.2 * dir, 6.0, -0.32]} rotation={[-0.12, 0, -0.82 * dir]} castShadow>
        <cylinderGeometry args={[0.13, 0.2, 2.5, 8]} />
        <meshStandardMaterial color="#7d5a42" roughness={0.92} />
      </mesh>

      {puffs.map((p, i) => (
        <mesh key={i} geometry={puffGeo} position={p.pos} scale={p.s} castShadow>
          <meshStandardMaterial color={p.c} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * 클레이메이션 전용 몽글몽글 소나무 & 클레이 지하철 3번 출구
 */
export default function ClayTrees() {
  const puffGeo = useMemo(() => {
    const g = new SphereGeometry(1, 14, 10);
    return sculptClayGeometry(g, 0.14, 3.2, 5.4);
  }, []);
  const subwaySignTex = useMemo(() => createSubwayClaySignTexture(), []);

  return (
    <group name="clay-trees-and-subway">
      <ClayPineTree position={[18.2, 0.25, -4]} scale={1.2} puffGeo={puffGeo} />
      <ClayPineTree position={[20.8, 0.25, -16]} scale={1.05} mirror puffGeo={puffGeo} />
      <ClayPineTree position={[-19.0, 0.25, -14]} scale={1.1} mirror puffGeo={puffGeo} />
      <ClayPineTree position={[-20.5, 0.25, -28]} scale={0.98} puffGeo={puffGeo} />
      <ClayPineTree position={[19.8, 0.25, 11]} scale={1.12} mirror puffGeo={puffGeo} />

      {/* 지하철 3번 출구 */}
      <group position={[15.2, 0.25, -13]}>
        <mesh position={[0, 1.5, 0]} castShadow>
          <boxGeometry args={[2.8, 2.9, 6.2]} />
          <meshStandardMaterial color="#b4c4d0" transparent opacity={0.55} roughness={0.45} />
        </mesh>
        <mesh position={[0, 3.04, 0]}>
          <boxGeometry args={[3.1, 0.32, 6.5]} />
          <meshStandardMaterial color="#676e78" roughness={0.88} />
        </mesh>
        <mesh position={[-1.4, 2.2, 3.4]} castShadow>
          <boxGeometry args={[0.56, 4.4, 0.56]} />
          <meshStandardMaterial color="#c8a959" roughness={0.86} />
        </mesh>
        <mesh position={[-1.4, 2.2, 3.69]}>
          <planeGeometry args={[0.52, 4.2]} />
          <meshStandardMaterial map={subwaySignTex} roughness={0.86} />
        </mesh>
      </group>
    </group>
  );
}
