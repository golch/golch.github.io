import { useMemo } from 'react';
import { CanvasTexture, CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';

function createRoadSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 1024, 512);

    // 상단 녹색 방면 안내 띠
    ctx.fillStyle = '#0e7a53';
    ctx.fillRect(18, 18, 988, 144);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(348, 18);
    ctx.lineTo(348, 162);
    ctx.moveTo(676, 18);
    ctx.lineTo(676, 162);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← 영등포구청', 183, 92, 296);
    ctx.fillText('↑ 국회의사당', 512, 92, 296);
    ctx.fillText('신촌로터리 →', 841, 92, 296);

    // 하단 파란색 국회대로 표지
    ctx.fillStyle = '#155da0';
    ctx.fillRect(18, 176, 988, 318);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 112px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText('국회대로', 512, 286, 680);

    ctx.font = 'bold 54px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText('Gukhoe-daero', 512, 380, 680);

    ctx.font = 'bold 44px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText('170m', 512, 444, 400);

    ctx.font = 'bold 116px sans-serif';
    ctx.fillText('‹', 96, 336);
    ctx.fillText('›', 928, 336);
  }
  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createCrosswalkSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 300;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1d5da8';
    ctx.fillRect(0, 0, 256, 236);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 220);

    // 흰색 삼각형
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(128, 34);
    ctx.lineTo(212, 198);
    ctx.lineTo(44, 198);
    ctx.closePath();
    ctx.fill();

    // 보행자 픽토그램
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(128, 92, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(120, 108, 16, 42);
    ctx.fillRect(108, 150, 12, 30);
    ctx.fillRect(136, 150, 12, 30);

    // 하단 "횡단보도" 보조 표지
    ctx.fillStyle = '#1d5da8';
    ctx.fillRect(0, 244, 256, 56);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('횡 단 보 도', 128, 274);
  }
  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createLedScreenTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#181c24';
    ctx.fillRect(0, 0, 512, 256);

    // 미세한 LED 픽셀 그리드 느낌
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let y = 0; y < 256; y += 4) ctx.fillRect(0, y, 512, 1);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 492, 236);

    ctx.fillStyle = '#e5e7eb';
    ctx.font = 'bold 42px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('지정 연사 발언', 256, 118);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '20px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText('행진 출발 전', 256, 170);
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
    const grad = ctx.createLinearGradient(0, 0, 640, 0);
    grad.addColorStop(0, '#cfe8fb');
    grad.addColorStop(0.5, '#f4faff');
    grad.addColorStop(1, '#d9f2e6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 640, 256);

    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 640, 12);
    ctx.fillRect(0, 244, 640, 12);

    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 30px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('12.27 청소년 교복행진', 320, 62);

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
 * 초정밀 국회대로 랜드마크:
 * - 트러스 갠트리 국회대로 표지판 + 차양막 있는 신호등 + 횡단보도 표지
 * - 공중 전선(CatmullRomCurve3) — 사진의 리얼리티를 살리는 디테일
 * - 트러스 무대 + LED 스크린 + 곡선 J-어레이 스피커 스택
 */
export default function StreetscapeHD() {
  const signTex = useMemo(() => createRoadSignTexture(), []);
  const crosswalkTex = useMemo(() => createCrosswalkSignTexture(), []);
  const ledTex = useMemo(() => createLedScreenTexture(), []);
  const bannerTex = useMemo(() => createStageBannerTexture(), []);

  // 하늘을 가로지르는 얇은 전선 2가닥
  const wireGeos = useMemo(() => {
    const c1 = new CatmullRomCurve3([
      new Vector3(-22, 13.5, -24),
      new Vector3(0, 12.1, -24),
      new Vector3(22, 13.8, -24),
    ]);
    const c2 = new CatmullRomCurve3([
      new Vector3(-22, 14.3, -24),
      new Vector3(0, 12.9, -24),
      new Vector3(22, 14.5, -24),
    ]);
    return [new TubeGeometry(c1, 24, 0.025, 4, false), new TubeGeometry(c2, 24, 0.022, 4, false)];
  }, []);

  return (
    <group name="streetscape-hd">
      {/* 공중 전선 */}
      {wireGeos.map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshStandardMaterial color="#2b3038" roughness={0.8} />
        </mesh>
      ))}

      {/* 1. 국회대로 대형 도로 표지판 갠트리 */}
      <group position={[4.2, 0, -24]}>
        {/* 우측 메인 강철 기둥 + 베이스 플랜지 */}
        <mesh position={[6.8, 5.5, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.4, 11.0, 14]} />
          <meshStandardMaterial color="#cfd5dc" roughness={0.45} metalness={0.62} />
        </mesh>
        <mesh position={[6.8, 0.2, 0]}>
          <cylinderGeometry args={[0.62, 0.68, 0.4, 12]} />
          <meshStandardMaterial color="#64748b" roughness={0.7} />
        </mesh>

        {/* 좌측 보조 기둥 */}
        <mesh position={[-12.2, 4.5, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.25, 9.0, 12]} />
          <meshStandardMaterial color="#cfd5dc" roughness={0.45} metalness={0.62} />
        </mesh>

        {/* 가로 트러스 상·하단 빔 */}
        <mesh position={[-2.7, 9.7, 0]}>
          <boxGeometry args={[19.4, 0.34, 0.34]} />
          <meshStandardMaterial color="#c4ccd4" roughness={0.45} metalness={0.6} />
        </mesh>
        <mesh position={[-2.7, 8.1, 0]}>
          <boxGeometry args={[19.4, 0.28, 0.28]} />
          <meshStandardMaterial color="#c4ccd4" roughness={0.45} metalness={0.6} />
        </mesh>
        {/* 대각선 트러스 지주 */}
        {Array.from({ length: 11 }, (_, i) => -11.5 + i * 1.8).map((x, idx) => (
          <mesh
            key={x}
            position={[x, 8.9, 0]}
            rotation={[0, 0, idx % 2 === 0 ? 0.62 : -0.62]}
          >
            <boxGeometry args={[0.1, 2.0, 0.1]} />
            <meshStandardMaterial color="#b4bcc6" roughness={0.5} metalness={0.55} />
          </mesh>
        ))}

        {/* 대형 국회대로 표지판 (알루미늄 테두리 + 고해상도 텍스처) */}
        <mesh position={[0.4, 8.85, 0.34]} castShadow>
          <boxGeometry args={[8.5, 4.28, 0.18]} />
          <meshStandardMaterial color="#d4dce4" roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[0.4, 8.85, 0.44]}>
          <planeGeometry args={[8.35, 4.14]} />
          <meshStandardMaterial map={signTex} roughness={0.45} />
        </mesh>

        {/* 신호등 암 + 차양막(후드) 있는 3구 신호등 + 횡단보도 표지판 */}
        <mesh position={[-5.6, 6.2, 0]}>
          <boxGeometry args={[13.2, 0.22, 0.22]} />
          <meshStandardMaterial color="#b8c0c9" roughness={0.45} metalness={0.6} />
        </mesh>

        {/* 횡단보도 파란 표지판 */}
        <mesh position={[-7.6, 6.75, 0.22]}>
          <boxGeometry args={[1.38, 1.62, 0.08]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
        </mesh>
        <mesh position={[-7.6, 6.75, 0.27]}>
          <planeGeometry args={[1.32, 1.56]} />
          <meshStandardMaterial map={crosswalkTex} roughness={0.45} />
        </mesh>

        {/* 3구 신호등 2기 */}
        {[-10.2, -5.0].map((x) => (
          <group key={x} position={[x, 6.1, 0.26]}>
            <mesh>
              <boxGeometry args={[1.64, 0.58, 0.36]} />
              <meshStandardMaterial color="#181c22" roughness={0.7} />
            </mesh>
            {[-0.46, 0, 0.46].map((lx, li) => (
              <group key={lx} position={[lx, 0, 0.19]}>
                {/* 차양막(후드) */}
                <mesh position={[0, 0.12, 0.08]}>
                  <cylinderGeometry args={[0.17, 0.17, 0.18, 12, 1, true, -Math.PI / 2, Math.PI]} />
                  <meshStandardMaterial color="#111318" roughness={0.8} />
                </mesh>
                <mesh>
                  <circleGeometry args={[0.15, 14]} />
                  <meshStandardMaterial
                    color={li === 2 ? '#22c55e' : '#30363f'}
                    emissive={li === 2 ? '#16a34a' : '#000000'}
                    emissiveIntensity={li === 2 ? 1.8 : 0}
                  />
                </mesh>
              </group>
            ))}
          </group>
        ))}
      </group>

      {/* 2. 중앙 특설 무대 + LED 스크린 + J-어레이 스피커 스택 */}
      <group position={[3.2, 0, -27]}>
        {/* 무대 데크 */}
        <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[9.2, 2.0, 3.0]} />
          <meshStandardMaterial color="#e5e7eb" roughness={0.82} />
        </mesh>
        {/* 하단 메인 현수막 */}
        <mesh position={[0, 1.88, 1.52]}>
          <planeGeometry args={[8.0, 3.0]} />
          <meshStandardMaterial map={bannerTex} roughness={0.85} />
        </mesh>

        {/* LED 지지 트러스 타워 */}
        {[-3.45, 3.45].map((x) => (
          <mesh key={x} position={[x, 4.6, -0.2]} castShadow>
            <boxGeometry args={[0.35, 5.6, 0.35]} />
            <meshStandardMaterial color="#272c35" metalness={0.6} roughness={0.45} />
          </mesh>
        ))}

        {/* LED 스크린 본체 */}
        <mesh position={[0, 5.25, 0]} castShadow>
          <boxGeometry args={[6.5, 3.3, 0.85]} />
          <meshStandardMaterial color="#15181e" roughness={0.65} />
        </mesh>
        <mesh position={[0, 5.25, 0.44]}>
          <planeGeometry args={[6.1, 2.95]} />
          <meshStandardMaterial map={ledTex} roughness={0.38} />
        </mesh>

        {/* 곡선형 J-어레이 스피커 스택 (좌/우 5단) */}
        {[-3.95, 3.95].map((x) => (
          <group key={x} position={[x, 6.2, 0.2]}>
            {[0, 1, 2, 3, 4].map((k) => (
              <mesh
                key={k}
                position={[0, -k * 0.56, k * 0.04]}
                rotation={[k * 0.05, 0, 0]}
                castShadow
              >
                <boxGeometry args={[1.08, 0.48, 0.72]} />
                <meshStandardMaterial color="#101217" roughness={0.78} metalness={0.25} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}
