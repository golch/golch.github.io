import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, OrbitControls, Sparkles } from '@react-three/drei';
import type { Mesh } from 'three';

function CoreSculpture() {
  const outerRef = useRef<Mesh>(null);
  const innerRef = useRef<Mesh>(null);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (outerRef.current) {
      outerRef.current.rotation.y += dt * 0.25;
      outerRef.current.rotation.x += dt * 0.12;
    }
    if (innerRef.current) {
      innerRef.current.rotation.y -= dt * 0.4;
      innerRef.current.rotation.z += dt * 0.2;
    }
  });

  return (
    <Float speed={1.6} rotationIntensity={0.4} floatIntensity={0.8}>
      <group position={[1.4, 0.15, 0]}>
        <mesh ref={outerRef}>
          <icosahedronGeometry args={[1.45, 1]} />
          <meshStandardMaterial
            color="#38bdf8"
            wireframe
            emissive="#0284c7"
            emissiveIntensity={0.45}
          />
        </mesh>
        <mesh ref={innerRef}>
          <octahedronGeometry args={[0.78, 0]} />
          <meshStandardMaterial
            color="#0ea5e9"
            roughness={0.2}
            metalness={0.85}
            emissive="#1e3a8a"
            emissiveIntensity={0.35}
          />
        </mesh>
      </group>
    </Float>
  );
}

export default function HeroScene() {
  return (
    <Canvas
      camera={{ position: [0, 0.5, 5.2], fov: 45 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
    >
      <color attach="background" args={['#060911']} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[4, 5, 4]} intensity={1.8} color="#e0f2fe" />
      <pointLight position={[-4, -2, 2]} intensity={1.2} color="#818cf8" />

      <CoreSculpture />
      <Sparkles count={80} scale={[10, 5, 6]} size={2} speed={0.25} color="#7dd3fc" />

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.35}
      />
    </Canvas>
  );
}
