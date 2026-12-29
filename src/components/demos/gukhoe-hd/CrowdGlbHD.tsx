import { Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import {
  Box3,
  BufferGeometry,
  Color,
  DataTexture,
  ExtrudeGeometry,
  Float32BufferAttribute,
  FloatType,
  InstancedBufferAttribute,
  Material,
  MeshStandardMaterial,
  NearestFilter,
  Object3D,
  Quaternion,
  RGBAFormat,
  Shape,
  Vector3,
  type Bone,
  type InstancedMesh,
  type Mesh,
  type SkinnedMesh,
} from 'three';
import { SkeletonUtils } from 'three-stdlib';
import CrowdHD from './CrowdHD';

const MODEL_SPECS = [
  { url: '/models/people/man_casual_1.glb', hasHoodie: true },
  { url: '/models/people/man_casual_2.glb', hasHoodie: false },
  { url: '/models/people/man_coat.glb', hasHoodie: false },
  { url: '/models/people/man_jacket.glb', hasHoodie: false },
  { url: '/models/people/woman_casual_1.glb', hasHoodie: false },
  { url: '/models/people/woman_casual_2.glb', hasHoodie: false },
  { url: '/models/people/woman_coat.glb', hasHoodie: false },
  { url: '/models/people/woman_jacket.glb', hasHoodie: false },
] as const;

const PER_MODEL_COUNT = 75; // 8종 x 75명 = 총 600명
const WALK_FRAMES = 12; // 걷기 1주기 12프레임 VAT
const STRIDE_CYCLE_METERS = 1.28; // 2걸음(1주기) 이동 거리(m) -> 보폭과 이동속도 동기화

const MIN_X = -0.6;
const MAX_X = 12.2;
const FRONT_Z = -21.5;
const BACK_Z = 30.5;
const LOOP_LENGTH = BACK_Z - FRONT_Z;

interface PersonInstance {
  baseX: number;
  baseZ: number;
  heightScale: number;
  baseYaw: number;
  phase: number;
  walkSpeed: number;
  cyclesPerSec: number;
  coatColor: string;
  scarfColor: string;
  pantsColor: string;
  hairColor: string;
  bagColor: string;
  hasScarf: boolean;
  hasBag: boolean;
}

interface VatUniforms {
  uTime: { value: number };
  uWalkBlend: { value: number };
  uStepMode: { value: number };
  uVatTex: { value: DataTexture };
}

interface ExtractedPart {
  geometry: BufferGeometry;
  material: MeshStandardMaterial;
  uniforms: VatUniforms;
  tintRole: 'coat' | 'pants' | 'hair' | 'keep';
}

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createRoundedBackpackGeometry() {
  const s = new Shape();
  const w = 0.11;
  const h = 0.15;
  const r = 0.036;
  s.moveTo(-w + r, -h);
  s.lineTo(w - r, -h);
  s.quadraticCurveTo(w, -h, w, -h + r);
  s.lineTo(w, h - r);
  s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + r, h);
  s.quadraticCurveTo(-w, h, -w, h - r);
  s.lineTo(-w, -h + r);
  s.quadraticCurveTo(-w, -h, -w + r, -h);

  const geo = new ExtrudeGeometry(s, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

function createBackpackPocketGeometry() {
  const s = new Shape();
  const w = 0.085;
  const h = 0.07;
  const r = 0.02;
  s.moveTo(-w + r, -h);
  s.lineTo(w - r, -h);
  s.quadraticCurveTo(w, -h, w, -h + r);
  s.lineTo(w, h - r);
  s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + r, h);
  s.quadraticCurveTo(-w, h, -w, h - r);
  s.lineTo(-w, -h + r);
  s.quadraticCurveTo(-w, -h, -w + r, -h);

  const geo = new ExtrudeGeometry(s, {
    depth: 0.03,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function classifyMaterialRole(matName: string, meshName: string): ExtractedPart['tintRole'] {
  const m = matName.toLowerCase();
  const n = meshName.toLowerCase();

  if (n.includes('head')) {
    if (m.includes('skin') || m.includes('eye') || m.includes('mouth') || m.includes('lip')) {
      return 'keep';
    }
    return 'hair';
  }
  if (
    n.includes('body') ||
    n.includes('torso') ||
    n.includes('shirt') ||
    n.includes('jacket') ||
    n.includes('suit')
  ) {
    return 'coat';
  }
  if (n.includes('leg') || n.includes('pant') || n.includes('feet') || n.includes('shoe')) {
    return 'pants';
  }
  return 'coat';
}

const WORLD_X = new Vector3(1, 0, 0);
const WORLD_Y = new Vector3(0, 1, 0);
const WORLD_Z = new Vector3(0, 0, 1);

function rotateBoneWorld(bone: Bone, axis: Vector3, angleRad: number) {
  bone.updateWorldMatrix(true, false);
  const currentWorldQ = new Quaternion();
  bone.getWorldQuaternion(currentWorldQ);

  const deltaWorldQ = new Quaternion().setFromAxisAngle(axis, angleRad);
  const targetWorldQ = deltaWorldQ.multiply(currentWorldQ);

  const parentWorldQ = new Quaternion();
  if (bone.parent) {
    bone.parent.updateWorldMatrix(true, false);
    bone.parent.getWorldQuaternion(parentWorldQ);
  }
  bone.quaternion.copy(parentWorldQ.invert().multiply(targetWorldQ));
  bone.updateMatrixWorld(true);
}

/**
 * 스켈레톤 포즈 적용:
 * - walkAngle === null: 팔을 자연스럽게 내린 휴식 포즈
 * - walkAngle !== null: 걷기 사이클(고관절 앞뒤 스윙 + 무릎 뒤로 굽힘 + 반대 팔 스윙 + 상체 미세 비틀림)
 */
function applySkeletonPose(
  bones: Record<string, Bone>,
  restQuats: Map<Bone, Quaternion>,
  root: Object3D,
  walkAngle: number | null
) {
  // 원본 T-포즈 쿼터니언으로 초기화
  restQuats.forEach((q, b) => b.quaternion.copy(q));
  root.updateMatrixWorld(true);

  const s = walkAngle !== null ? Math.sin(walkAngle) : 0;
  const c = walkAngle !== null ? Math.cos(walkAngle) : 0;

  // 1) 상체 미세 비틀림 (걷기 시 골반과 반대 위상)
  if (walkAngle !== null && bones['Torso']) {
    rotateBoneWorld(bones['Torso'], WORLD_Y, -s * 0.08);
  }

  // 2) 어깨 및 윗팔/아래팔 (휴식 포즈 + 걷기 시 다리와 반대 방향 팔 스윙)
  if (bones['ShoulderL']) rotateBoneWorld(bones['ShoulderL'], WORLD_Z, -0.14);
  if (bones['ShoulderR']) rotateBoneWorld(bones['ShoulderR'], WORLD_Z, 0.14);

  const armSwingL = walkAngle !== null ? s * 0.36 : 0; // 오른다리 앞(+Z)일 때 왼팔 앞
  const armSwingR = walkAngle !== null ? -s * 0.36 : 0;

  if (bones['UpperArmL']) {
    rotateBoneWorld(bones['UpperArmL'], WORLD_Z, -1.35);
    rotateBoneWorld(bones['UpperArmL'], WORLD_X, -0.07 + armSwingL);
  }
  if (bones['UpperArmR']) {
    rotateBoneWorld(bones['UpperArmR'], WORLD_Z, 1.35);
    rotateBoneWorld(bones['UpperArmR'], WORLD_X, -0.07 + armSwingR);
  }

  const elbowFlexL = walkAngle !== null ? -0.22 - Math.max(0, -armSwingL) * 0.55 : -0.2;
  const elbowFlexR = walkAngle !== null ? -0.22 - Math.max(0, -armSwingR) * 0.55 : -0.2;

  if (bones['LowerArmL']) {
    rotateBoneWorld(bones['LowerArmL'], WORLD_X, elbowFlexL);
    rotateBoneWorld(bones['LowerArmL'], WORLD_Z, 0.04);
  }
  if (bones['LowerArmR']) {
    rotateBoneWorld(bones['LowerArmR'], WORLD_X, elbowFlexR);
    rotateBoneWorld(bones['LowerArmR'], WORLD_Z, -0.04);
  }

  // 손목 및 손가락 오므림
  if (bones['HandL']) rotateBoneWorld(bones['HandL'], WORLD_Z, -0.14);
  if (bones['HandR']) rotateBoneWorld(bones['HandR'], WORLD_Z, 0.14);

  const fingerBases = ['Index', 'Middle', 'Ring', 'Pinky'];
  for (const f of fingerBases) {
    if (bones[`${f}2L`]) rotateBoneWorld(bones[`${f}2L`], WORLD_Z, -0.42);
    if (bones[`${f}3L`]) rotateBoneWorld(bones[`${f}3L`], WORLD_Z, -0.45);
    if (bones[`${f}2R`]) rotateBoneWorld(bones[`${f}2R`], WORLD_Z, 0.42);
    if (bones[`${f}3R`]) rotateBoneWorld(bones[`${f}3R`], WORLD_Z, 0.45);
  }
  if (bones['Thumb2L']) rotateBoneWorld(bones['Thumb2L'], WORLD_X, -0.35);
  if (bones['Thumb2R']) rotateBoneWorld(bones['Thumb2R'], WORLD_X, -0.35);

  // 3) 다리(고관절 & 무릎) — 음수 X = 앞(+Z) 스윙, 양수 X = 무릎 뒤(-Z) 굽힘
  if (walkAngle !== null) {
    const hipL = -s * 0.42;
    const hipR = s * 0.42;
    // 발이 뒤로 빠지며 들릴 때 무릎이 뒤로 굽어짐
    const kneeL = Math.max(0, -c * 0.58 + 0.12);
    const kneeR = Math.max(0, c * 0.58 + 0.12);

    if (bones['UpperLegL']) rotateBoneWorld(bones['UpperLegL'], WORLD_X, hipL);
    if (bones['LowerLegL']) rotateBoneWorld(bones['LowerLegL'], WORLD_X, kneeL);

    if (bones['UpperLegR']) rotateBoneWorld(bones['UpperLegR'], WORLD_X, hipR);
    if (bones['LowerLegR']) rotateBoneWorld(bones['LowerLegR'], WORLD_X, kneeR);
  }

  root.updateMatrixWorld(true);
}

/**
 * MeshStandardMaterial에 GPU VAT(Vertex Animation Texture) 보간 버텍스 셰이더 주입
 */
function attachVatShader(
  material: MeshStandardMaterial,
  uniforms: VatUniforms,
  vertexCount: number,
  cacheKey: string
) {
  material.customProgramCacheKey = () => `crowd-vat-${cacheKey}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWalkBlend = uniforms.uWalkBlend;
    shader.uniforms.uStepMode = uniforms.uStepMode;
    shader.uniforms.uVatTex = uniforms.uVatTex;

    shader.vertexShader =
      `
      attribute float aVertexId;
      attribute vec2 aWalkParams;
      uniform float uTime;
      uniform float uWalkBlend;
      uniform float uStepMode;
      uniform sampler2D uVatTex;
      ` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      if (uWalkBlend > 0.001) {
        float phase = fract(aWalkParams.x + uTime * aWalkParams.y);
        float fExact = phase * ${WALK_FRAMES.toFixed(1)};
        int f0 = int(floor(fExact)) % ${WALK_FRAMES};
        int f1 = (f0 + 1) % ${WALK_FRAMES};
        float frac = uStepMode > 0.5 ? 0.0 : fract(fExact);
        int vid = clamp(int(aVertexId + 0.5), 0, ${vertexCount - 1});
        vec3 p0 = texelFetch(uVatTex, ivec2(vid, f0), 0).xyz;
        vec3 p1 = texelFetch(uVatTex, ivec2(vid, f1), 0).xyz;
        vec3 walkPos = mix(p0, p1, frac);
        transformed = mix(transformed, walkPos, uWalkBlend);
      }
      `
    );
  };
}

function GlbModelCrowdGroup({
  url,
  hasHoodie,
  seed,
  marching,
  paused,
  stopMotionFps,
  bagGeo,
  pocketGeo,
}: {
  url: string;
  hasHoodie: boolean;
  seed: number;
  marching: boolean;
  paused: boolean;
  stopMotionFps: number;
  bagGeo: ExtrudeGeometry;
  pocketGeo: ExtrudeGeometry;
}) {
  const { scene } = useGLTF(url);
  const meshRefs = useRef<(InstancedMesh | null)[]>([]);
  const scarfRef = useRef<InstancedMesh>(null);
  const bagRef = useRef<InstancedMesh>(null);
  const pocketRef = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const timeRef = useRef(0);
  const blendRef = useRef(marching ? 1 : 0);

  const parts = useMemo<ExtractedPart[]>(() => {
    const cloned = SkeletonUtils.clone(scene);
    cloned.updateMatrixWorld(true);

    const bones: Record<string, Bone> = {};
    const restQuats = new Map<Bone, Quaternion>();
    cloned.traverse((obj) => {
      if ((obj as Bone).isBone) {
        const b = obj as Bone;
        bones[b.name.replace(/\./g, '')] = b;
        restQuats.set(b, b.quaternion.clone());
      }
    });

    const meshes: Mesh[] = [];
    cloned.traverse((obj) => {
      if ((obj as Mesh).isMesh && (obj as Mesh).geometry) {
        meshes.push(obj as Mesh);
      }
    });

    // 1) 휴식 포즈 적용 및 전체 정규화 스케일/중심 계산
    applySkeletonPose(bones, restQuats, cloned, null);
    const v = new Vector3();
    const restBox = new Box3();
    const restPositions: Float32Array[] = [];

    for (const mesh of meshes) {
      const posAttr = mesh.geometry.attributes.position;
      const arr = new Float32Array(posAttr.count * 3);
      if ((mesh as SkinnedMesh).isSkinnedMesh) {
        const skinned = mesh as SkinnedMesh;
        skinned.skeleton.update();
        for (let i = 0; i < posAttr.count; i++) {
          v.fromBufferAttribute(posAttr, i);
          skinned.applyBoneTransform(i, v);
          v.applyMatrix4(skinned.matrixWorld);
          arr[i * 3 + 0] = v.x;
          arr[i * 3 + 1] = v.y;
          arr[i * 3 + 2] = v.z;
          restBox.expandByPoint(v);
        }
      } else {
        for (let i = 0; i < posAttr.count; i++) {
          v.fromBufferAttribute(posAttr, i);
          v.applyMatrix4(mesh.matrixWorld);
          arr[i * 3 + 0] = v.x;
          arr[i * 3 + 1] = v.y;
          arr[i * 3 + 2] = v.z;
          restBox.expandByPoint(v);
        }
      }
      restPositions.push(arr);
    }

    const size = new Vector3();
    const center = new Vector3();
    restBox.getSize(size);
    restBox.getCenter(center);
    const scale = 1.7 / Math.max(size.y, 0.001);
    const minY = restBox.min.y;

    // 각 메시별 VAT 버퍼 준비 (width = vertexCount, height = WALK_FRAMES)
    const vatBuffers = meshes.map(
      (m) => new Float32Array(m.geometry.attributes.position.count * WALK_FRAMES * 4)
    );

    // 2) 걷기 1주기 12프레임 베이크
    for (let f = 0; f < WALK_FRAMES; f++) {
      const walkAngle = (f / WALK_FRAMES) * Math.PI * 2;
      applySkeletonPose(bones, restQuats, cloned, walkAngle);

      for (let mIdx = 0; mIdx < meshes.length; mIdx++) {
        const mesh = meshes[mIdx];
        const posAttr = mesh.geometry.attributes.position;
        const count = posAttr.count;
        const vat = vatBuffers[mIdx];
        const rowOffset = f * count * 4;

        if ((mesh as SkinnedMesh).isSkinnedMesh) {
          const skinned = mesh as SkinnedMesh;
          skinned.skeleton.update();
          for (let i = 0; i < count; i++) {
            v.fromBufferAttribute(posAttr, i);
            skinned.applyBoneTransform(i, v);
            v.applyMatrix4(skinned.matrixWorld);
            // 정규화 + Y축 180도 회전 (-Z 정면)
            const nx = -(v.x - center.x) * scale;
            const ny = (v.y - minY) * scale;
            const nz = -(v.z - center.z) * scale;
            vat[rowOffset + i * 4 + 0] = nx;
            vat[rowOffset + i * 4 + 1] = ny;
            vat[rowOffset + i * 4 + 2] = nz;
            vat[rowOffset + i * 4 + 3] = 1;
          }
        } else {
          for (let i = 0; i < count; i++) {
            v.fromBufferAttribute(posAttr, i);
            v.applyMatrix4(mesh.matrixWorld);
            vat[rowOffset + i * 4 + 0] = -(v.x - center.x) * scale;
            vat[rowOffset + i * 4 + 1] = (v.y - minY) * scale;
            vat[rowOffset + i * 4 + 2] = -(v.z - center.z) * scale;
            vat[rowOffset + i * 4 + 3] = 1;
          }
        }
      }
    }

    // 3) 최종 InstancedMesh용 Geometry, DataTexture, Material 생성
    return meshes.map((mesh, mIdx) => {
      const geo = mesh.geometry.clone();
      const count = geo.attributes.position.count;
      const restArr = restPositions[mIdx];
      const normRest = new Float32Array(count * 3);
      const vertexIds = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        normRest[i * 3 + 0] = -(restArr[i * 3 + 0] - center.x) * scale;
        normRest[i * 3 + 1] = (restArr[i * 3 + 1] - minY) * scale;
        normRest[i * 3 + 2] = -(restArr[i * 3 + 2] - center.z) * scale;
        vertexIds[i] = i;
      }

      geo.setAttribute('position', new Float32BufferAttribute(normRest, 3));
      geo.setAttribute('aVertexId', new Float32BufferAttribute(vertexIds, 1));
      geo.deleteAttribute('skinIndex');
      geo.deleteAttribute('skinWeight');
      geo.computeVertexNormals();

      const vatTex = new DataTexture(vatBuffers[mIdx], count, WALK_FRAMES, RGBAFormat, FloatType);
      vatTex.minFilter = NearestFilter;
      vatTex.magFilter = NearestFilter;
      vatTex.generateMipmaps = false;
      vatTex.needsUpdate = true;

      const srcMat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as
        | Material
        | undefined;
      const matName = srcMat?.name ?? '';
      const role = classifyMaterialRole(matName, mesh.name);

      const stdMat = new MeshStandardMaterial({
        color:
          role === 'keep' && srcMat && 'color' in srcMat
            ? (srcMat as MeshStandardMaterial).color.clone()
            : new Color('#ffffff'),
        roughness: 0.85,
        metalness: 0.03,
      });

      const uniforms: VatUniforms = {
        uTime: { value: 0 },
        uWalkBlend: { value: 0 },
        uStepMode: { value: 0 },
        uVatTex: { value: vatTex },
      };
      attachVatShader(stdMat, uniforms, count, `${url}-${mIdx}`);

      return { geometry: geo, material: stdMat, uniforms, tintRole: role };
    });
  }, [scene, url]);

  const people = useMemo<PersonInstance[]>(() => {
    const rand = seededRandom(seed);

    const baseCoatPalette = [
      '#15181e',
      '#15181e',
      '#1b1f27',
      '#1b1f27',
      '#232b38',
      '#2c333e',
      '#353941',
      '#44403c',
      '#575049',
      '#3b4439',
      '#d8d5ce',
      '#c7c2b8',
      '#9ca3af',
    ];
    const vividCoatPalette = ['#b91c1c', '#991b1b', '#15803d', '#1d4ed8', '#b45309'];
    const pantsPalette = ['#16191f', '#1f242c', '#262930', '#2d333d', '#343a44'];
    const hairPalette = ['#121215', '#191716', '#241e1a', '#30251e', '#1e1d20'];
    const scarfPalette = ['#9ca3af', '#cbd5e1', '#475569', '#57534e', '#334155', '#7f1d1d', '#6b5344'];
    const bagPalette = ['#14171d', '#1e222a', '#292d35', '#343840', '#3f3b38'];

    const list: PersonInstance[] = [];
    for (let i = 0; i < PER_MODEL_COUNT; i++) {
      const u = rand();
      const zBias = Math.pow(u, 0.84);
      const z = FRONT_Z + zBias * LOOP_LENGTH;
      const x = MIN_X + rand() * (MAX_X - MIN_X);

      const isVivid = rand() < 0.15;
      const coatColor = isVivid
        ? vividCoatPalette[Math.floor(rand() * vividCoatPalette.length)]
        : baseCoatPalette[Math.floor(rand() * baseCoatPalette.length)];

      const walkSpeed = 1.15 + rand() * 0.28;
      const heightScale = 0.93 + rand() * 0.14;

      list.push({
        baseX: x,
        baseZ: z,
        heightScale,
        baseYaw: (rand() - 0.5) * 0.42,
        phase: rand(),
        walkSpeed,
        // 보폭을 키와 속도에 맞춰 동기화 -> 발 미끄러짐 최소화
        cyclesPerSec: walkSpeed / (STRIDE_CYCLE_METERS * heightScale),
        coatColor,
        scarfColor: scarfPalette[Math.floor(rand() * scarfPalette.length)],
        pantsColor: pantsPalette[Math.floor(rand() * pantsPalette.length)],
        hairColor: hairPalette[Math.floor(rand() * hairPalette.length)],
        bagColor: bagPalette[Math.floor(rand() * bagPalette.length)],
        hasScarf: !hasHoodie && rand() < 0.25,
        hasBag: rand() < 0.3,
      });
    }
    return list;
  }, [seed, hasHoodie]);

  // 인스턴스별 걷기 파라미터(aWalkParams: [initialPhase, cyclesPerSec]) 설정
  useLayoutEffect(() => {
    const walkParams = new Float32Array(PER_MODEL_COUNT * 2);
    for (let i = 0; i < people.length; i++) {
      walkParams[i * 2 + 0] = people[i].phase;
      walkParams[i * 2 + 1] = people[i].cyclesPerSec;
    }
    const attr = new InstancedBufferAttribute(walkParams, 2);
    for (const part of parts) {
      part.geometry.setAttribute('aWalkParams', attr);
    }
  }, [parts, people]);

  const applyTransforms = (t: number, blend: number) => {
    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      const h = p.heightScale;

      const travel = t * p.walkSpeed;
      const offset = (((p.baseZ - FRONT_Z) - travel) % LOOP_LENGTH + LOOP_LENGTH) % LOOP_LENGTH;
      const z = FRONT_Z + offset;

      const walkRad = (p.phase + t * p.cyclesPerSec) * Math.PI * 2;
      // 실제 걷기 보행에 맞춘 미세한 상하 바운스 (2걸음마다 2회 상승)
      const bounce = Math.abs(Math.sin(walkRad)) * 0.028 * h * blend;
      const yaw = p.baseYaw * (1 - blend * 0.55); // 행진할 때는 앞(-Z)을 좀 더 나란히 바라봄

      dummy.position.set(p.baseX, bounce, z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(h);
      dummy.updateMatrix();

      for (let pIdx = 0; pIdx < parts.length; pIdx++) {
        meshRefs.current[pIdx]?.setMatrixAt(i, dummy.matrix);
      }

      if (scarfRef.current) {
        dummy.position.set(p.baseX, bounce + 1.375 * h, z);
        dummy.rotation.set(Math.PI / 2, yaw, 0);
        dummy.scale.setScalar(p.hasScarf ? h : 0.001);
        dummy.updateMatrix();
        scarfRef.current.setMatrixAt(i, dummy.matrix);
      }

      const backX = Math.sin(yaw);
      const backZ = Math.cos(yaw);
      if (bagRef.current) {
        dummy.position.set(p.baseX + backX * 0.135 * h, bounce + 1.08 * h, z + backZ * 0.135 * h);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.setScalar(p.hasBag ? h : 0.001);
        dummy.updateMatrix();
        bagRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (pocketRef.current) {
        dummy.position.set(p.baseX + backX * 0.19 * h, bounce + 1.01 * h, z + backZ * 0.19 * h);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.setScalar(p.hasBag ? h : 0.001);
        dummy.updateMatrix();
        pocketRef.current.setMatrixAt(i, dummy.matrix);
      }
    }

    for (let pIdx = 0; pIdx < parts.length; pIdx++) {
      const m = meshRefs.current[pIdx];
      if (m) m.instanceMatrix.needsUpdate = true;
    }
    if (scarfRef.current) scarfRef.current.instanceMatrix.needsUpdate = true;
    if (bagRef.current) bagRef.current.instanceMatrix.needsUpdate = true;
    if (pocketRef.current) pocketRef.current.instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(() => {
    const color = new Color();
    parts.forEach((part, pIdx) => {
      const inst = meshRefs.current[pIdx];
      if (!inst || part.tintRole === 'keep') return;
      for (let i = 0; i < people.length; i++) {
        const p = people[i];
        const hex =
          part.tintRole === 'coat'
            ? p.coatColor
            : part.tintRole === 'pants'
              ? p.pantsColor
              : p.hairColor;
        inst.setColorAt(i, color.set(hex));
      }
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    });

    if (scarfRef.current) {
      people.forEach((p, i) => scarfRef.current!.setColorAt(i, color.set(p.scarfColor)));
      if (scarfRef.current.instanceColor) scarfRef.current.instanceColor.needsUpdate = true;
    }
    if (bagRef.current) {
      people.forEach((p, i) => bagRef.current!.setColorAt(i, color.set(p.bagColor)));
      if (bagRef.current.instanceColor) bagRef.current.instanceColor.needsUpdate = true;
    }
    if (pocketRef.current) {
      people.forEach((p, i) =>
        pocketRef.current!.setColorAt(i, color.set(p.bagColor).multiplyScalar(0.86))
      );
      if (pocketRef.current.instanceColor) pocketRef.current.instanceColor.needsUpdate = true;
    }

    applyTransforms(0, marching ? 1 : 0);
  }, [parts, people]);

  useFrame((_, delta) => {
    if (paused) return;
    const dt = Math.min(delta, 0.05);
    const targetBlend = marching ? 1 : 0;
    blendRef.current += (targetBlend - blendRef.current) * Math.min(1, dt * 6);

    if (blendRef.current > 0.002) {
      timeRef.current += dt * blendRef.current;
    }

    const effectiveTime =
      stopMotionFps > 0
        ? Math.floor(timeRef.current * stopMotionFps) / stopMotionFps
        : timeRef.current;

    if (blendRef.current > 0.002) {
      applyTransforms(effectiveTime, blendRef.current);
    }

    for (const part of parts) {
      part.uniforms.uTime.value = effectiveTime;
      part.uniforms.uWalkBlend.value = blendRef.current;
      part.uniforms.uStepMode.value = stopMotionFps > 0 ? 1 : 0;
    }
  });

  return (
    <group>
      {parts.map((part, pIdx) => (
        <instancedMesh
          key={pIdx}
          ref={(el) => {
            meshRefs.current[pIdx] = el;
          }}
          args={[part.geometry, part.material, PER_MODEL_COUNT]}
          castShadow
          receiveShadow
        />
      ))}
      <instancedMesh ref={scarfRef} args={[undefined, undefined, PER_MODEL_COUNT]}>
        <torusGeometry args={[0.078, 0.028, 8, 16]} />
        <meshStandardMaterial roughness={0.94} />
      </instancedMesh>
      <instancedMesh ref={bagRef} args={[bagGeo, undefined, PER_MODEL_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={pocketRef} args={[pocketGeo, undefined, PER_MODEL_COUNT]} castShadow>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
    </group>
  );
}

/**
 * GPU VAT(Vertex Animation Texture) 12프레임 걷기 사이클이 적용된 600명 군중
 * - 600명 전원 실제 고관절·무릎·어깨·팔꿈치 관절 움직임 + 60fps 유지
 */
export default function CrowdGlbHD({
  marching = false,
  paused = false,
  stopMotionFps = 0,
}: {
  marching?: boolean;
  paused?: boolean;
  stopMotionFps?: number;
}) {
  const bagGeo = useMemo(() => createRoundedBackpackGeometry(), []);
  const pocketGeo = useMemo(() => createBackpackPocketGeometry(), []);

  return (
    <Suspense fallback={<CrowdHD marching={marching} paused={paused} />}>
      <group name="gukhoe-crowd-glb-vat-hd">
        {MODEL_SPECS.map((spec, idx) => (
          <GlbModelCrowdGroup
            key={spec.url}
            url={spec.url}
            hasHoodie={spec.hasHoodie}
            seed={20261229 + idx * 9173}
            marching={marching}
            paused={paused}
            stopMotionFps={stopMotionFps}
            bagGeo={bagGeo}
            pocketGeo={pocketGeo}
          />
        ))}
      </group>
    </Suspense>
  );
}
