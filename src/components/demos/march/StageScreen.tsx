import { useMemo } from 'react';
import { CanvasTexture } from 'three';

function createLedScreenTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#181c24';
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = '#2d3748';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 492, 236);

    ctx.fillStyle = '#e5e7eb';
    ctx.font = 'bold 42px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('지정 연사 발언', 256, 122);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '20px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText('행진 출발 전', 256, 174);
  }
  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createStageBannerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // 밝은 하늘~민트 그라데이션 배경
    const grad = ctx.createLinearGradient(0, 0, 640, 0);
    grad.addColorStop(0, '#cfe8fb');
    grad.addColorStop(0.5, '#f4faff');
    grad.addColorStop(1, '#d9f2e6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 640, 256);

    // 상·하단 포인트 바
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 640, 12);
    ctx.fillRect(0, 244, 640, 12);

    // 상단 소제목
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 30px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('12.27 청소년 교복행진', 320, 62);

    // 메인 문구 (2줄)
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 50px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText('교과서 속 삼권분립', 320, 134);
    ctx.fillText('청소년이 지켜내자!', 320, 198);
  }
  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * 중앙 무대 및 대형 LED 스크린/스피커 트럭
 */
export default function StageScreen({ position = [3.2, 0, -27] as [number, number, number] }) {
  const ledTex = useMemo(() => createLedScreenTexture(), []);
  const bannerTex = useMemo(() => createStageBannerTexture(), []);

  return (
    <group position={position} name="stage-screen">
      {/* 하단 무대 데크 */}
      <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.8, 2.0, 2.8]} />
        <meshStandardMaterial color="#e5e7eb" roughness={0.8} />
      </mesh>
      {/* 하단 현수막 패널 */}
      <mesh position={[0, 1.85, 1.44]}>
        <planeGeometry args={[7.8, 2.9]} />
        <meshStandardMaterial map={bannerTex} roughness={0.85} />
      </mesh>

      {/* 상단 LED 스크린 프레임 */}
      <mesh position={[0, 5.2, 0]} castShadow>
        <boxGeometry args={[6.4, 3.2, 0.9]} />
        <meshStandardMaterial color="#181b20" roughness={0.7} />
      </mesh>
      {/* LED 화면 */}
      <mesh position={[0, 5.2, 0.47]}>
        <planeGeometry args={[6.0, 2.9]} />
        <meshStandardMaterial map={ledTex} roughness={0.4} />
      </mesh>

      {/* 좌/우 라인어레이 스피커 스택 */}
      {[-3.9, 3.9].map((x) => (
        <mesh key={x} position={[x, 5.1, 0.25]} castShadow>
          <boxGeometry args={[1.05, 3.1, 0.8]} />
          <meshStandardMaterial color="#111318" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}
