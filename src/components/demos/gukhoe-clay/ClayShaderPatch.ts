import {
  BufferGeometry,
  CanvasTexture,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  Vector3,
  type Material,
  type Mesh,
  type Object3D,
} from 'three';

/**
 * 지오메트리 정점을 손으로 주무른 듯(hand-kneaded) 유기적으로 울퉁불퉁하게 변형
 * - 3D 사인파 조합 + 미세 노이즈로 찰흙 덩어리 실루엣 생성
 */
export function sculptClayGeometry<T extends BufferGeometry>(
  geo: T,
  amplitude = 0.035,
  frequency = 4.2,
  seed = 1.0
): T {
  const pos = geo.attributes.position;
  const v = new Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n1 =
      Math.sin(v.x * frequency + seed) *
      Math.cos(v.y * frequency * 1.13 + seed * 1.7) *
      Math.sin(v.z * frequency * 0.91 + seed * 2.3);
    const n2 =
      Math.cos(v.x * frequency * 2.1 - v.z * frequency * 1.8 + seed * 3.1) *
      Math.sin(v.y * frequency * 2.3 + seed);
    const disp = (n1 * 0.68 + n2 * 0.32) * amplitude;

    const len = v.length();
    if (len > 0.0001) {
      v.x += (v.x / len) * disp;
      v.y += (v.y / len) * disp * 0.85;
      v.z += (v.z / len) * disp;
    }
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 점토(Clay) 지문 결 + 엄지 눌림 자국 + 미세한 입자감 범프 텍스처 생성 (강화판)
 */
export function createClayBumpTexture(): CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    // 1) 뚜렷한 엄지 눌림(Thumb indent) 요철
    for (let i = 0; i < 65; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 20 + Math.random() * 54;
      const dark = Math.random() > 0.45;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, dark ? 'rgba(38,38,38,0.45)' : 'rgba(220,220,220,0.38)');
      grad.addColorStop(1, 'rgba(128,128,128,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2) 지문(Fingerprint) 동심원 호(arc) 패턴
    for (let p = 0; p < 28; p++) {
      const cx = Math.random() * size;
      const cy = Math.random() * size;
      const startAng = Math.random() * Math.PI * 2;
      const sweep = 1.3 + Math.random() * 1.5;
      for (let r = 8; r < 58; r += 4.2) {
        ctx.strokeStyle = 'rgba(205,205,205,0.28)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx, cy, r, startAng, startAng + sweep);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(48,48,48,0.24)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy, r + 2, startAng, startAng + sweep);
        ctx.stroke();
      }
    }

    // 3) 폴리머 클레이 미세 입자 노이즈
    for (let i = 0; i < 16000; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const v = 98 + Math.floor(Math.random() * 64);
      ctx.fillStyle = `rgba(${v},${v},${v},0.28)`;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

/**
 * 씬 내 머티리얼에 매트 점토 질감 + 지문 범프 + 정적 손빚음 요철 + 12fps 스톱모션 보일 패치
 */
export function patchObjectToClayStyle(
  root: Object3D,
  clayBump: CanvasTexture,
  boilUniform: { value: number }
) {
  const patched = new Set<Material>();

  root.traverse((obj) => {
    if (!(obj as Mesh).isMesh) return;
    const mesh = obj as Mesh;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];

    for (const mat of mats) {
      if (!mat || patched.has(mat)) continue;
      if (mat.userData?.__clayPatched) {
        patched.add(mat);
        continue;
      }

      if (mat instanceof MeshStandardMaterial || mat instanceof MeshPhysicalMaterial) {
        if (!mat.transparent) {
          mat.roughness = Math.max(mat.roughness, 0.84);
          mat.metalness = Math.min(mat.metalness, 0.03);

          if (mat instanceof MeshPhysicalMaterial) {
            mat.clearcoat = 0.08;
            mat.clearcoatRoughness = 0.78;
          }

          if (!mat.bumpMap && !mat.normalMap) {
            mat.bumpMap = clayBump;
            mat.bumpScale = 0.065;
          }
        }

        const prevCompile = mat.onBeforeCompile;
        const prevKey = mat.customProgramCacheKey?.() ?? '';
        mat.customProgramCacheKey = () => `${prevKey}-clay-boil-v2`;

        mat.onBeforeCompile = (shader, renderer) => {
          if (prevCompile) prevCompile.call(mat, shader, renderer);
          shader.uniforms.uClayStep = boilUniform;

          shader.vertexShader =
            `
            uniform float uClayStep;
            float clayHash(vec3 p) {
              p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
              p *= 17.0;
              return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
            }
            ` + shader.vertexShader;

          shader.vertexShader = shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
            #include <begin_vertex>
            // 미세한 스톱모션 표면 보일(Boil) — 머리/눈/머리카락 겹침이 뚫고 나오지 않는 안전 진폭
            float boilNoise = clayHash(floor(transformed * 12.0) + vec3(uClayStep * 7.13));
            transformed += normal * (boilNoise - 0.5) * 0.0035;
            `
          );
        };

        mat.userData.__clayPatched = true;
        mat.needsUpdate = true;
        patched.add(mat);
      }
    }
  });
}
