import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Color, type Mesh, type ShaderMaterial } from 'three';
import vertexShader from '@/shaders/wave.vert';
import fragmentShader from '@/shaders/wave.frag';

interface ShaderTorusProps {
  colorA?: string;
  colorB?: string;
}

function ShaderKnot({ colorA = '#0284c7', colorB = '#a855f7' }: ShaderTorusProps) {
  const meshRef = useRef<Mesh>(null);
  const materialRef = useRef<ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColorA: { value: new Color(colorA) },
      uColorB: { value: new Color(colorB) },
    }),
    [colorA, colorB]
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
    if (meshRef.current) {
      meshRef.current.rotation.y += dt * 0.25;
      meshRef.current.rotation.x += dt * 0.1;
    }
  });

  return (
    <mesh ref={meshRef}>
      <torusKnotGeometry args={[1.0, 0.32, 180, 32]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
      />
    </mesh>
  );
}

export default function ShaderTorusDemo(props: ShaderTorusProps) {
  return (
    <Canvas camera={{ position: [0, 0, 4.2], fov: 45 }} dpr={[1, 2]}>
      <color attach="background" args={['#060911']} />
      <ShaderKnot {...props} />
      <OrbitControls enableDamping dampingFactor={0.05} />
    </Canvas>
  );
}
