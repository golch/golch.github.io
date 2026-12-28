/**
 * 사진 우측/좌측 가로수(소나무 + 겨울 나목) 및 지하철 3번 출구 캐노피
 */
function PineTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      {/* 줄기 */}
      <mesh position={[0, 3.2, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.38, 6.4, 8]} />
        <meshStandardMaterial color="#6e5642" roughness={0.95} />
      </mesh>
      {/* 소나무 수관 덩어리 */}
      <mesh position={[0, 6.6, 0]} castShadow>
        <dodecahedronGeometry args={[2.1, 1]} />
        <meshStandardMaterial color="#4f6b47" roughness={0.92} />
      </mesh>
      <mesh position={[-1.4, 5.8, 0.5]} castShadow>
        <dodecahedronGeometry args={[1.55, 1]} />
        <meshStandardMaterial color="#47613f" roughness={0.92} />
      </mesh>
      <mesh position={[1.45, 7.2, -0.4]} castShadow>
        <dodecahedronGeometry args={[1.65, 1]} />
        <meshStandardMaterial color="#58744e" roughness={0.92} />
      </mesh>
    </group>
  );
}

export default function StreetProps() {
  return (
    <group name="street-props">
      {/* 우측 소나무 (사진 우측 전경) */}
      <PineTree position={[18.8, 0.25, -4]} scale={1.15} />
      <PineTree position={[20.8, 0.25, -16]} scale={1.0} />
      {/* 좌측 소나무 */}
      <PineTree position={[-19.2, 0.25, -14]} scale={1.05} />
      <PineTree position={[-20.5, 0.25, -28]} scale={0.95} />

      {/* 지하철 3번 출구 유리 캐노피 (우측 중경) */}
      <group position={[15.2, 0.25, -13]}>
        <mesh position={[0, 1.5, 0]} castShadow>
          <boxGeometry args={[2.8, 2.9, 6.2]} />
          <meshStandardMaterial
            color="#a9bac7"
            transparent
            opacity={0.55}
            roughness={0.25}
            metalness={0.3}
          />
        </mesh>
        {/* 출구 지붕 프레임 */}
        <mesh position={[0, 3.0, 0]}>
          <boxGeometry args={[3.0, 0.24, 6.4]} />
          <meshStandardMaterial color="#6b7280" roughness={0.5} metalness={0.5} />
        </mesh>
        {/* 노란 안내 기둥 ("3 국회의사당") */}
        <mesh position={[-1.4, 2.2, 3.4]} castShadow>
          <boxGeometry args={[0.45, 4.4, 0.45]} />
          <meshStandardMaterial color="#b49a52" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}
