import { useMemo } from 'react';
import { CanvasTexture } from 'three';

function createRoadSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // 외곽 흰 테두리
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 768, 384);

    // 상단 녹색 방면 안내 띠
    ctx.fillStyle = '#0e7a53';
    ctx.fillRect(14, 14, 740, 108);

    // 구분선
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(260, 14);
    ctx.lineTo(260, 122);
    ctx.moveTo(508, 14);
    ctx.lineTo(508, 122);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← 영등포구청', 137, 70, 222);
    ctx.fillText('↑ 국회의사당', 384, 70, 222);
    ctx.fillText('신촌로터리 →', 631, 70, 222);

    // 하단 파란색 국회대로 표지
    ctx.fillStyle = '#155da0';
    ctx.fillRect(14, 134, 740, 236);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 84px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText('국회대로', 384, 214, 510);

    ctx.font = 'bold 42px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText('Gukhoe-daero', 384, 284, 510);

    ctx.font = 'bold 34px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText('170m', 384, 336, 300);

    // 좌/우 대형 화살표
    ctx.font = 'bold 88px sans-serif';
    ctx.fillText('‹', 74, 250);
    ctx.fillText('›', 694, 250);
  }
  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * 사진의 시그니처 요소: 국회대로 대형 도로 표지판 갠트리 + 신호등
 */
export default function RoadSign({ position = [3.2, 0, -24] as [number, number, number] }) {
  const signTex = useMemo(() => createRoadSignTexture(), []);

  return (
    <group position={position} name="gukhoe-daero-sign">
      {/* 우측 메인 강철 기둥 */}
      <mesh position={[6.8, 5.4, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.38, 10.8, 12]} />
        <meshStandardMaterial color="#cfd5dc" roughness={0.5} metalness={0.55} />
      </mesh>
      {/* 좌측 보조 기둥 */}
      <mesh position={[-11.8, 4.4, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.24, 8.8, 10]} />
        <meshStandardMaterial color="#cfd5dc" roughness={0.5} metalness={0.55} />
      </mesh>

      {/* 가로 트러스 암 */}
      <mesh position={[-2.5, 9.6, 0]}>
        <boxGeometry args={[19.2, 0.42, 0.42]} />
        <meshStandardMaterial color="#c4ccd4" roughness={0.5} metalness={0.5} />
      </mesh>
      <mesh position={[-2.5, 8.0, 0]}>
        <boxGeometry args={[19.2, 0.28, 0.28]} />
        <meshStandardMaterial color="#c4ccd4" roughness={0.5} metalness={0.5} />
      </mesh>

      {/* 대형 국회대로 표지판 */}
      <mesh position={[0.4, 8.75, 0.35]} castShadow>
        <boxGeometry args={[8.4, 4.2, 0.2]} />
        <meshStandardMaterial color="#d9e0e8" roughness={0.45} metalness={0.2} />
      </mesh>
      <mesh position={[0.4, 8.75, 0.46]}>
        <planeGeometry args={[8.25, 4.05]} />
        <meshStandardMaterial map={signTex} roughness={0.5} />
      </mesh>

      {/* 신호등 암 & 신호등 박스 */}
      <mesh position={[-5.4, 6.2, 0]}>
        <boxGeometry args={[12.8, 0.22, 0.22]} />
        <meshStandardMaterial color="#b4bcc6" roughness={0.5} metalness={0.5} />
      </mesh>
      {[-9.2, -5.2].map((x) => (
        <group key={x} position={[x, 6.1, 0.26]}>
          <mesh>
            <boxGeometry args={[1.55, 0.56, 0.35]} />
            <meshStandardMaterial color="#1f242b" roughness={0.7} />
          </mesh>
          <mesh position={[-0.42, 0, 0.19]}>
            <circleGeometry args={[0.16, 12]} />
            <meshStandardMaterial color="#374151" />
          </mesh>
          <mesh position={[0, 0, 0.19]}>
            <circleGeometry args={[0.16, 12]} />
            <meshStandardMaterial color="#374151" />
          </mesh>
          <mesh position={[0.42, 0, 0.19]}>
            <circleGeometry args={[0.16, 12]} />
            <meshStandardMaterial color="#22c55e" emissive="#16a34a" emissiveIntensity={1.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
