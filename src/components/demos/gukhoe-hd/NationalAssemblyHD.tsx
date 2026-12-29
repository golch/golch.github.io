import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, Object3D, RepeatWrapping, type InstancedMesh, type Mesh } from 'three';

const PILLAR_COUNT = 24;

function createGraniteTextures(repeatX = 6, repeatY = 2) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = bumpCanvas.width = size;
  colorCanvas.height = bumpCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');

  if (cCtx && bCtx) {
    cCtx.fillStyle = '#d9d4cb';
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#a8a8a8';
    bCtx.fillRect(0, 0, size, size);

    const rows = 12;
    const cols = 6;
    const rh = size / rows;
    const cw = size / cols;

    for (let r = 0; r < rows; r++) {
      const offsetX = r % 2 === 0 ? 0 : cw / 2;
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + offsetX;
        const y = r * rh;
        const tint = -10 + Math.floor(Math.random() * 20);
        cCtx.fillStyle = `rgb(${217 + tint}, ${212 + tint}, ${203 + tint})`;
        cCtx.fillRect(x + 1, y + 1, cw - 2, rh - 2);

        // 미세한 화강암 결
        for (let s = 0; s < 40; s++) {
          const sx = x + Math.random() * cw;
          const sy = y + Math.random() * rh;
          const v = 160 + Math.floor(Math.random() * 80);
          cCtx.fillStyle = `rgba(${v},${v - 2},${v - 6},0.25)`;
          cCtx.fillRect(sx, sy, 2, 2);
        }

        bCtx.strokeStyle = '#585858';
        bCtx.lineWidth = 2;
        bCtx.strokeRect(x, y, cw, rh);
      }
    }
  }

  const map = new CanvasTexture(colorCanvas);
  const bumpMap = new CanvasTexture(bumpCanvas);
  for (const tex of [map, bumpMap]) {
    tex.wrapS = RepeatWrapping;
    tex.wrapT = RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.needsUpdate = true;
  }
  return { map, bumpMap };
}

function createCopperDomeTextures() {
  const w = 1024;
  const h = 512;
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  colorCanvas.width = bumpCanvas.width = roughCanvas.width = w;
  colorCanvas.height = bumpCanvas.height = roughCanvas.height = h;

  const cCtx = colorCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');

  if (cCtx && bCtx && rCtx) {
    // 국회의사당 실제 민트-청록 청동 파티나 톤
    const grad = cCtx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#9bc6bc');
    grad.addColorStop(0.4, '#83b5aa');
    grad.addColorStop(0.8, '#6ca196');
    grad.addColorStop(1, '#58897f');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, 0, w, h);

    bCtx.fillStyle = '#909090';
    bCtx.fillRect(0, 0, w, h);
    rCtx.fillStyle = '#a8a8a8';
    rCtx.fillRect(0, 0, w, h);

    // 24분할 동판 이음새 + 보조 세로선
    for (let x = 0; x < w; x += 21.333) {
      const rx = Math.round(x);
      cCtx.fillStyle = 'rgba(255,255,255,0.16)';
      cCtx.fillRect(rx, 0, 2, h);
      cCtx.fillStyle = 'rgba(28,55,50,0.24)';
      cCtx.fillRect(rx + 2, 0, 2, h);

      bCtx.fillStyle = '#e0e0e0';
      bCtx.fillRect(rx, 0, 3, h);
    }

    // 가로 동판 패널 라인
    for (let y = 40; y < h; y += 52) {
      cCtx.fillStyle = 'rgba(40,70,64,0.14)';
      cCtx.fillRect(0, y, w, 2);
      bCtx.fillStyle = '#707070';
      bCtx.fillRect(0, y, w, 2);
    }

    // 빗물 자국 / 산화 얼룩
    for (let i = 0; i < 1200; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = 6 + Math.random() * 20;
      cCtx.fillStyle =
        Math.random() > 0.5 ? 'rgba(182,220,211,0.07)' : 'rgba(48,86,79,0.07)';
      cCtx.beginPath();
      cCtx.arc(x, y, r, 0, Math.PI * 2);
      cCtx.fill();

      const rv = 135 + Math.floor(Math.random() * 65);
      rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.15)`;
      rCtx.beginPath();
      rCtx.arc(x, y, r, 0, Math.PI * 2);
      rCtx.fill();
    }
  }

  const map = new CanvasTexture(colorCanvas);
  const bumpMap = new CanvasTexture(bumpCanvas);
  const roughnessMap = new CanvasTexture(roughCanvas);
  for (const t of [map, bumpMap, roughnessMap]) {
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
    t.needsUpdate = true;
  }
  return { map, bumpMap, roughnessMap };
}

function createWindowGlassTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // 어두운 사무실 유리 + 상단 하늘 반사 + 블라인드 암시
    const grad = ctx.createLinearGradient(0, 0, 0, 192);
    grad.addColorStop(0, '#728394');
    grad.addColorStop(0.45, '#4c5c6b');
    grad.addColorStop(1, '#313d49');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 192);

    // 창틀 십자 멀리언
    ctx.fillStyle = '#9aa1a8';
    ctx.fillRect(0, 92, 128, 8);
    ctx.fillRect(61, 0, 6, 192);
    ctx.strokeStyle = '#b4b8bc';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 120, 184);
  }
  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createAssemblyFlagTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2b5292';
    ctx.fillRect(0, 0, 256, 160);
    // 국회 상징 문양 느낌의 금빛 원형 엠블럼
    ctx.strokeStyle = '#e5c158';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(128, 80, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f3d473';
    ctx.beginPath();
    ctx.arc(128, 80, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * 초정밀 절차적 국회의사당 본관
 * - 512px 화강암 PBR + 1024px 청동 파티나 돔 PBR
 * - 깊은 열주 음영(Recessed Colonnade), 8각 기둥 24개 + 다단 주두/주초
 * - 4층 멀리언 유리창 + 수평 스팬드럴 띠 + 돔 드럼 수직 창문
 * - 바람에 나부끼는 깃발 + 전정 동상 실루엣
 */
export default function NationalAssemblyHD({ position = [0, 0, -58] as [number, number, number] }) {
  const pillarsRef = useRef<InstancedMesh>(null);
  const capitalsTopRef = useRef<InstancedMesh>(null);
  const capitalsMidRef = useRef<InstancedMesh>(null);
  const plinthsRef = useRef<InstancedMesh>(null);
  const rearPillarsRef = useRef<InstancedMesh>(null);
  const windowsRef = useRef<InstancedMesh>(null);
  const windowFramesRef = useRef<InstancedMesh>(null);
  const drumWindowsRef = useRef<InstancedMesh>(null);
  const flagRef = useRef<Mesh>(null);

  const graniteMain = useMemo(() => createGraniteTextures(6, 2), []);
  const graniteTrim = useMemo(() => createGraniteTextures(8, 1), []);
  const domeTex = useMemo(() => createCopperDomeTextures(), []);
  const windowTex = useMemo(() => createWindowGlassTexture(), []);
  const flagTex = useMemo(() => createAssemblyFlagTexture(), []);

  const pillarPositions = useMemo(() => {
    const arr: [number, number, number][] = [];
    const span = 53;
    for (let i = 0; i < PILLAR_COUNT; i++) {
      const x = -span / 2 + (span / (PILLAR_COUNT - 1)) * i;
      arr.push([x, 10.7, 11.4]);
    }
    return arr;
  }, []);

  const windowPositions = useMemo(() => {
    const arr: [number, number, number][] = [];
    const rows = [5.1, 7.9, 10.7, 13.5, 16.0];
    for (const y of rows) {
      for (let i = -15; i <= 15; i++) {
        if (Math.abs(i) <= 1 && y < 6.0) continue;
        arr.push([i * 1.68, y, 8.35]);
      }
    }
    return arr;
  }, []);

  // 돔 드럼 둘레의 수직 창문 24개
  const drumWindowCount = 24;

  useLayoutEffect(() => {
    const dummy = new Object3D();

    pillarPositions.forEach(([x, y, z], i) => {
      if (pillarsRef.current) {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, Math.PI / 8, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pillarsRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (capitalsMidRef.current) {
        dummy.position.set(x, y + 7.2, z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        capitalsMidRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (capitalsTopRef.current) {
        dummy.position.set(x, y + 7.65, z);
        dummy.updateMatrix();
        capitalsTopRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (plinthsRef.current) {
        dummy.position.set(x, 3.12, z);
        dummy.updateMatrix();
        plinthsRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (rearPillarsRef.current) {
        dummy.position.set(x, y, -11.4);
        dummy.rotation.set(0, Math.PI / 8, 0);
        dummy.updateMatrix();
        rearPillarsRef.current.setMatrixAt(i, dummy.matrix);
      }
    });

    windowPositions.forEach(([x, y, z], i) => {
      if (windowFramesRef.current) {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        windowFramesRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (windowsRef.current) {
        dummy.position.set(x, y, z + 0.06);
        dummy.updateMatrix();
        windowsRef.current.setMatrixAt(i, dummy.matrix);
      }
    });

    if (drumWindowsRef.current) {
      for (let i = 0; i < drumWindowCount; i++) {
        const angle = (i / drumWindowCount) * Math.PI * 2;
        const r = 11.75;
        dummy.position.set(Math.sin(angle) * r, 23.5, Math.cos(angle) * r);
        dummy.rotation.set(0, angle, 0);
        dummy.updateMatrix();
        drumWindowsRef.current.setMatrixAt(i, dummy.matrix);
      }
    }

    for (const ref of [
      pillarsRef,
      capitalsTopRef,
      capitalsMidRef,
      plinthsRef,
      rearPillarsRef,
      windowsRef,
      windowFramesRef,
      drumWindowsRef,
    ]) {
      if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
    }
  }, [pillarPositions, windowPositions]);

  // 깃발의 미세한 펄럭임
  useFrame((state) => {
    if (flagRef.current) {
      flagRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 2.2) * 0.14;
    }
  });

  const ribAngles = useMemo(
    () => Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI),
    []
  );

  return (
    <group position={position} name="national-assembly-hd">
      {/* 넓은 화강암 기단 */}
      <mesh position={[0, 1.4, 0]} receiveShadow castShadow>
        <boxGeometry args={[62, 2.8, 26]} />
        <meshStandardMaterial
          map={graniteTrim.map}
          bumpMap={graniteTrim.bumpMap}
          bumpScale={0.04}
          roughness={0.9}
        />
      </mesh>

      {/* 정면 중앙 계단 + 양측 석조 난간 */}
      {[0, 1, 2, 3, 4, 5].map((step) => (
        <mesh
          key={step}
          position={[0, 0.24 + step * 0.42, 16.0 - step * 0.65]}
          receiveShadow
        >
          <boxGeometry args={[28, 0.42, 0.76]} />
          <meshStandardMaterial color={step % 2 === 0 ? '#c7c3ba' : '#d5d1c8'} roughness={0.9} />
        </mesh>
      ))}
      {[-14.5, 14.5].map((x) => (
        <mesh key={x} position={[x, 1.4, 14.5]} receiveShadow castShadow>
          <boxGeometry args={[1.15, 2.7, 4.8]} />
          <meshStandardMaterial map={graniteTrim.map} roughness={0.88} />
        </mesh>
      ))}

      {/* 본관 몸체 (열주 뒤로 깊게 들어가 자연스러운 음영 형성) */}
      <mesh position={[0, 10.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[55, 15.8, 16.5]} />
        <meshStandardMaterial
          map={graniteMain.map}
          bumpMap={graniteMain.bumpMap}
          bumpScale={0.05}
          roughness={0.86}
        />
      </mesh>

      {/* 층간 수평 스팬드럴 띠 */}
      {[6.5, 9.3, 12.1, 14.8].map((y) => (
        <mesh key={y} position={[0, y, 8.38]}>
          <boxGeometry args={[54.8, 0.34, 0.25]} />
          <meshStandardMaterial color="#e0dcd3" roughness={0.85} />
        </mesh>
      ))}

      {/* 창틀 프레임 + 5단 멀리언 유리창 */}
      <instancedMesh ref={windowFramesRef} args={[undefined, undefined, windowPositions.length]}>
        <boxGeometry args={[1.14, 1.76, 0.16]} />
        <meshStandardMaterial color="#b9b4aa" roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={windowsRef} args={[undefined, undefined, windowPositions.length]}>
        <boxGeometry args={[0.98, 1.58, 0.08]} />
        <meshPhysicalMaterial
          map={windowTex}
          roughness={0.18}
          metalness={0.28}
          clearcoat={0.85}
        />
      </instancedMesh>

      {/* 정면 8각 열주 24개 + 주초 + 2단 주두 */}
      <instancedMesh
        ref={pillarsRef}
        args={[undefined, undefined, PILLAR_COUNT]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.58, 0.66, 15.2, 8]} />
        <meshStandardMaterial
          color="#e8e4db"
          bumpMap={graniteTrim.bumpMap}
          bumpScale={0.025}
          roughness={0.82}
        />
      </instancedMesh>
      <instancedMesh ref={plinthsRef} args={[undefined, undefined, PILLAR_COUNT]}>
        <boxGeometry args={[1.62, 0.65, 1.62]} />
        <meshStandardMaterial color="#d2cec4" roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={capitalsMidRef} args={[undefined, undefined, PILLAR_COUNT]}>
        <boxGeometry args={[1.54, 0.42, 1.54]} />
        <meshStandardMaterial color="#dcd8ce" roughness={0.84} />
      </instancedMesh>
      <instancedMesh ref={capitalsTopRef} args={[undefined, undefined, PILLAR_COUNT]}>
        <boxGeometry args={[1.76, 0.48, 1.76]} />
        <meshStandardMaterial color="#e6e2d9" roughness={0.82} />
      </instancedMesh>

      {/* 후면 열주 */}
      <instancedMesh ref={rearPillarsRef} args={[undefined, undefined, PILLAR_COUNT]}>
        <cylinderGeometry args={[0.58, 0.66, 15.2, 8]} />
        <meshStandardMaterial color="#cbc7be" roughness={0.85} />
      </instancedMesh>

      {/* 상단 2단 처마(엔타블러처) + 음영 소핏 */}
      <mesh position={[0, 19.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[60.5, 2.5, 25]} />
        <meshStandardMaterial
          map={graniteTrim.map}
          bumpMap={graniteTrim.bumpMap}
          bumpScale={0.04}
          roughness={0.84}
        />
      </mesh>
      <mesh position={[0, 21.05, 0]}>
        <boxGeometry args={[62.0, 0.48, 26.2]} />
        <meshStandardMaterial color="#ece8df" roughness={0.8} />
      </mesh>
      <mesh position={[0, 18.2, 11.8]}>
        <boxGeometry args={[60.0, 0.42, 1.8]} />
        <meshStandardMaterial color="#a6a198" roughness={0.9} />
      </mesh>

      {/* 옥상 다락 벽체(파라펫) */}
      <mesh position={[0, 21.8, 0]}>
        <boxGeometry args={[54, 1.1, 19]} />
        <meshStandardMaterial map={graniteTrim.map} roughness={0.88} />
      </mesh>

      {/* 중앙 돔 받침(드럼) + 둘레 수직 창문 24개 */}
      <mesh position={[0, 24.0, 0]} castShadow>
        <cylinderGeometry args={[11.6, 12.1, 5.4, 36]} />
        <meshStandardMaterial
          map={graniteTrim.map}
          bumpMap={graniteTrim.bumpMap}
          bumpScale={0.03}
          roughness={0.84}
        />
      </mesh>
      <instancedMesh ref={drumWindowsRef} args={[undefined, undefined, drumWindowCount]}>
        <boxGeometry args={[0.92, 1.9, 0.25]} />
        <meshStandardMaterial color="#424e5b" roughness={0.35} metalness={0.3} />
      </instancedMesh>
      <mesh position={[0, 26.75, 0]}>
        <cylinderGeometry args={[12.15, 12.15, 0.48, 36]} />
        <meshStandardMaterial color="#e6e2d9" roughness={0.82} />
      </mesh>

      {/* 청동 파티나 돔 */}
      <mesh position={[0, 26.6, 0]} castShadow>
        <sphereGeometry args={[11.5, 48, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          map={domeTex.map}
          bumpMap={domeTex.bumpMap}
          bumpScale={0.06}
          roughnessMap={domeTex.roughnessMap}
          roughness={0.62}
          metalness={0.28}
        />
      </mesh>

      {/* 24개 돔 스탠딩 심 리브 */}
      {ribAngles.map((angle, idx) => (
        <mesh key={idx} position={[0, 26.6, 0]} rotation={[0, angle, 0]}>
          <torusGeometry args={[11.54, 0.12, 8, 48, Math.PI]} />
          <meshStandardMaterial color="#91bfb4" roughness={0.5} metalness={0.3} />
        </mesh>
      ))}

      {/* 돔 꼭대기 랜턴 큐폴라 & 첨탑 */}
      <mesh position={[0, 38.2, 0]}>
        <cylinderGeometry args={[1.35, 1.55, 1.3, 16]} />
        <meshStandardMaterial color="#8ebcb2" roughness={0.48} metalness={0.32} />
      </mesh>
      <mesh position={[0, 39.4, 0]}>
        <cylinderGeometry args={[0.14, 0.45, 2.2, 12]} />
        <meshStandardMaterial color="#8bb8ae" roughness={0.4} metalness={0.45} />
      </mesh>

      {/* 정면 게양대 (바람에 흔들리는 파란 국회기) */}
      <group position={[-10.5, 0, 22]}>
        <mesh position={[0, 6.8, 0]}>
          <cylinderGeometry args={[0.07, 0.12, 13.6, 8]} />
          <meshStandardMaterial color="#d2d8e0" metalness={0.58} roughness={0.32} />
        </mesh>
        <mesh ref={flagRef} position={[1.15, 12.1, 0]}>
          <boxGeometry args={[2.3, 1.4, 0.04]} />
          <meshStandardMaterial map={flagTex} roughness={0.85} />
        </mesh>
      </group>

      {/* 사진 속 신호등 뒤편 보이는 동상/기념비 실루엣 */}
      <group position={[-5.5, 0, 23]}>
        <mesh position={[0, 1.2, 0]} castShadow>
          <boxGeometry args={[2.6, 2.4, 2.2]} />
          <meshStandardMaterial map={graniteTrim.map} roughness={0.88} />
        </mesh>
        <mesh position={[0, 3.3, 0]} castShadow>
          <capsuleGeometry args={[0.55, 1.3, 6, 10]} />
          <meshStandardMaterial color="#596d66" roughness={0.55} metalness={0.45} />
        </mesh>
      </group>
    </group>
  );
}
