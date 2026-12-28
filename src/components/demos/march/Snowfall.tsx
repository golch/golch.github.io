import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AdditiveBlending, Color, Vector2, Vector3, type ShaderMaterial } from 'three';
import snowVert from '@/shaders/snow.vert';
import snowFrag from '@/shaders/snow.frag';

interface SnowfallProps {
  /** 눈송이 개수 (강설량) */
  count?: number;
  /** 일시정지 여부 */
  paused?: boolean;
}

const BOUNDS = new Vector3(110, 46, 120);

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export default function Snowfall({ count = 3500, paused = false }: SnowfallProps) {
  const materialRef = useRef<ShaderMaterial>(null);
  const timeRef = useRef(0);
  const { gl } = useThree();

  const { positions, scales, speeds, phases } = useMemo(() => {
    const rand = seededRandom(773128);
    const pos = new Float32Array(count * 3);
    const scl = new Float32Array(count);
    const spd = new Float32Array(count);
    const phs = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      pos[i * 3 + 0] = (rand() - 0.5) * BOUNDS.x;
      pos[i * 3 + 1] = (rand() - 0.5) * BOUNDS.y;
      pos[i * 3 + 2] = (rand() - 0.5) * BOUNDS.z;

      scl[i] = 0.55 + rand() * 1.15;
      spd[i] = 0.75 + rand() * 0.9;
      phs[i] = rand() * Math.PI * 2;
    }

    return { positions: pos, scales: scl, speeds: spd, phases: phs };
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
      uSize: { value: 5.5 },
      uBounds: { value: BOUNDS },
      uWind: { value: new Vector2(1.4, -0.5) },
      uColor: { value: new Color('#e8f1ff') },
    }),
    [gl]
  );

  useFrame((_, delta) => {
    if (!paused) {
      timeRef.current += Math.min(delta, 0.05);
    }
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = timeRef.current;
    }
  });

  return (
    <points position={[0, BOUNDS.y * 0.45, -14]} frustumCulled={false}>
      <bufferGeometry key={count}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aScale" args={[scales, 1]} />
        <bufferAttribute attach="attributes-aSpeed" args={[speeds, 1]} />
        <bufferAttribute attach="attributes-aPhase" args={[phases, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        vertexShader={snowVert}
        fragmentShader={snowFrag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </points>
  );
}
