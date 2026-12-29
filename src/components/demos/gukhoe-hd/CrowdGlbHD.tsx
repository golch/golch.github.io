import { Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import {
  Box3,
  BufferGeometry,
  Color,
  ExtrudeGeometry,
  Material,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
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
  strideFreq: number;
  coatColor: string;
  scarfColor: string;
  pantsColor: string;
  hairColor: string;
  bagColor: string;
  hasScarf: boolean;
  hasBag: boolean;
  seated: boolean;
}

interface ExtractedPart {
  geometry: BufferGeometry;
  material: MeshStandardMaterial;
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

/** 둥근 베벨 백팩 메인 바디 */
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

/** 백팩 앞쪽 보조 주머니 */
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
  if (n.includes('body') || n.includes('torso') || n.includes('shirt') || n.includes('jacket') || n.includes('suit')) {
    return 'coat';
  }
  if (n.includes('leg') || n.includes('pant') || n.includes('feet') || n.includes('shoe')) {
    return 'pants';
  }
  return 'coat';
}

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

function relaxTPose(root: Object3D) {
  root.updateMatrixWorld(true);
  const bones: Record<string, Bone> = {};
  root.traverse((obj) => {
    if ((obj as Bone).isBone) {
      const cleanName = obj.name.replace(/\./g, '');
      bones[cleanName] = obj as Bone;
    }
  });

  const worldZ = new Vector3(0, 0, 1);
  const worldX = new Vector3(1, 0, 0);

  if (bones['ShoulderL']) rotateBoneWorld(bones['ShoulderL'], worldZ, -0.14);
  if (bones['ShoulderR']) rotateBoneWorld(bones['ShoulderR'], worldZ, 0.14);

  if (bones['UpperArmL']) {
    rotateBoneWorld(bones['UpperArmL'], worldZ, -1.35);
    rotateBoneWorld(bones['UpperArmL'], worldX, -0.07);
  }
  if (bones['UpperArmR']) {
    rotateBoneWorld(bones['UpperArmR'], worldZ, 1.35);
    rotateBoneWorld(bones['UpperArmR'], worldX, -0.07);
  }

  if (bones['LowerArmL']) {
    rotateBoneWorld(bones['LowerArmL'], worldX, -0.2);
    rotateBoneWorld(bones['LowerArmL'], worldZ, 0.04);
  }
  if (bones['LowerArmR']) {
    rotateBoneWorld(bones['LowerArmR'], worldX, -0.2);
    rotateBoneWorld(bones['LowerArmR'], worldZ, -0.04);
  }

  if (bones['HandL']) rotateBoneWorld(bones['HandL'], worldZ, -0.14);
  if (bones['HandR']) rotateBoneWorld(bones['HandR'], worldZ, 0.14);

  const fingerBases = ['Index', 'Middle', 'Ring', 'Pinky'];
  for (const f of fingerBases) {
    if (bones[`${f}2L`]) rotateBoneWorld(bones[`${f}2L`], worldZ, -0.42);
    if (bones[`${f}3L`]) rotateBoneWorld(bones[`${f}3L`], worldZ, -0.45);
    if (bones[`${f}2R`]) rotateBoneWorld(bones[`${f}2R`], worldZ, 0.42);
    if (bones[`${f}3R`]) rotateBoneWorld(bones[`${f}3R`], worldZ, 0.45);
  }
  if (bones['Thumb2L']) rotateBoneWorld(bones['Thumb2L'], worldX, -0.35);
  if (bones['Thumb2R']) rotateBoneWorld(bones['Thumb2R'], worldX, -0.35);

  root.updateMatrixWorld(true);
}

function GlbModelCrowdGroup({
  url,
  hasHoodie,
  seed,
  marching,
  paused,
  bagGeo,
  pocketGeo,
}: {
  url: string;
  hasHoodie: boolean;
  seed: number;
  marching: boolean;
  paused: boolean;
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

  const parts = useMemo<ExtractedPart[]>(() => {
    const cloned = SkeletonUtils.clone(scene);
    relaxTPose(cloned);

    const bakedGeos: { geo: BufferGeometry; mat: Material | undefined; meshName: string }[] = [];
    const combinedBox = new Box3();
    const v = new Vector3();

    cloned.traverse((obj) => {
      if (!(obj as Mesh).isMesh) return;
      const mesh = obj as Mesh;
      if (!mesh.geometry) return;

      const geo = mesh.geometry.clone();
      const posAttr = geo.attributes.position;

      if ((mesh as SkinnedMesh).isSkinnedMesh) {
        const skinned = mesh as SkinnedMesh;
        skinned.skeleton.update();
        for (let i = 0; i < posAttr.count; i++) {
          v.fromBufferAttribute(posAttr, i);
          skinned.applyBoneTransform(i, v);
          v.applyMatrix4(skinned.matrixWorld);
          posAttr.setXYZ(i, v.x, v.y, v.z);
        }
        posAttr.needsUpdate = true;
        geo.deleteAttribute('skinIndex');
        geo.deleteAttribute('skinWeight');
        geo.computeVertexNormals();
      } else {
        geo.applyMatrix4(mesh.matrixWorld);
      }

      geo.computeBoundingBox();
      if (geo.boundingBox) combinedBox.union(geo.boundingBox);

      const srcMat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as
        | Material
        | undefined;
      bakedGeos.push({ geo, mat: srcMat, meshName: mesh.name });
    });

    const size = new Vector3();
    const center = new Vector3();
    combinedBox.getSize(size);
    combinedBox.getCenter(center);

    const scale = 1.7 / Math.max(size.y, 0.001);

    return bakedGeos.map(({ geo, mat, meshName }) => {
      geo.translate(-center.x, -combinedBox.min.y, -center.z);
      geo.scale(scale, scale, scale);
      geo.rotateY(Math.PI);

      const matName = mat?.name ?? '';
      const role = classifyMaterialRole(matName, meshName);

      const stdMat = new MeshStandardMaterial({
        color:
          role === 'keep' && mat && 'color' in mat
            ? (mat as MeshStandardMaterial).color.clone()
            : new Color('#ffffff'),
        roughness: 0.85,
        metalness: 0.03,
      });

      return { geometry: geo, material: stdMat, tintRole: role };
    });
  }, [scene]);

  const people = useMemo<PersonInstance[]>(() => {
    const rand = seededRandom(seed);

    // 기본 겨울 톤 (~85%)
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
    // 포인트 원색 (~15%: 빨강, 초록, 로열블루, 머스타드)
    const vividCoatPalette = [
      '#b91c1c',
      '#991b1b',
      '#15803d',
      '#1d4ed8',
      '#b45309',
    ];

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

      list.push({
        baseX: x,
        baseZ: z,
        heightScale: 0.93 + rand() * 0.14,
        baseYaw: (rand() - 0.5) * 0.52,
        phase: rand() * Math.PI * 2,
        walkSpeed: 1.3 + rand() * 0.25,
        strideFreq: 5.0 + rand() * 0.8,
        coatColor,
        scarfColor: scarfPalette[Math.floor(rand() * scarfPalette.length)],
        pantsColor: pantsPalette[Math.floor(rand() * pantsPalette.length)],
        hairColor: hairPalette[Math.floor(rand() * hairPalette.length)],
        bagColor: bagPalette[Math.floor(rand() * bagPalette.length)],
        hasScarf: !hasHoodie && rand() < 0.25,
        hasBag: rand() < 0.3,
        seated: false,
      });
    }
    return list;
  }, [seed, marching, hasHoodie]);

  const applyTransforms = (t: number) => {
    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      const h = p.heightScale;
      const yScale = p.seated ? h * 0.92 : h;
      const sitY = p.seated ? -0.34 : 0;

      const travel = marching ? t * p.walkSpeed : 0;
      const offset = (((p.baseZ - FRONT_Z) - travel) % LOOP_LENGTH + LOOP_LENGTH) % LOOP_LENGTH;
      const z = FRONT_Z + offset;

      const cycle = marching ? t * p.strideFreq + p.phase : t * 1.15 + p.phase;
      const bounce = marching ? Math.abs(Math.sin(cycle)) * 0.055 * h : Math.sin(cycle) * 0.008;
      const swayX = marching ? Math.sin(cycle) * 0.03 : Math.sin(cycle * 0.6) * 0.012;
      const rollZ = marching ? Math.sin(cycle) * 0.035 : 0;
      const yaw = p.baseYaw + Math.sin(cycle * 0.45) * 0.035;

      dummy.position.set(p.baseX + swayX, sitY + bounce, z);
      dummy.rotation.set(marching ? -0.04 : 0, yaw, rollZ);
      dummy.scale.set(h, yScale, h);
      dummy.updateMatrix();

      for (let pIdx = 0; pIdx < parts.length; pIdx++) {
        meshRefs.current[pIdx]?.setMatrixAt(i, dummy.matrix);
      }

      // 목에 밀착된 슬림 목도리
      if (scarfRef.current) {
        dummy.position.set(p.baseX + swayX, sitY + bounce + 1.375 * yScale, z);
        dummy.rotation.set(Math.PI / 2, yaw, rollZ);
        dummy.scale.setScalar(p.hasScarf ? h : 0.001);
        dummy.updateMatrix();
        scarfRef.current.setMatrixAt(i, dummy.matrix);
      }

      // 둥근 베벨 백팩 + 앞쪽 보조 주머니 (등에 밀착)
      const backX = Math.sin(yaw);
      const backZ = Math.cos(yaw);
      if (bagRef.current) {
        dummy.position.set(
          p.baseX + swayX + backX * 0.135 * h,
          sitY + bounce + 1.08 * yScale,
          z + backZ * 0.135 * h
        );
        dummy.rotation.set(marching ? -0.04 : 0, yaw, rollZ);
        dummy.scale.setScalar(p.hasBag ? h : 0.001);
        dummy.updateMatrix();
        bagRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (pocketRef.current) {
        dummy.position.set(
          p.baseX + swayX + backX * 0.19 * h,
          sitY + bounce + 1.01 * yScale,
          z + backZ * 0.19 * h
        );
        dummy.rotation.set(marching ? -0.04 : 0, yaw, rollZ);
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

    applyTransforms(0);
  }, [parts, people]);

  useFrame((_, delta) => {
    if (!paused) {
      timeRef.current += Math.min(delta, 0.05);
      applyTransforms(timeRef.current);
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
 * Quaternius CC0 인물 GLB 6종(후디/캐주얼/남성코트/여성코트 등) 기반 600명 InstancedMesh 군중
 * - 85% 겨울 무채색/브라운 + 15% 원색 포인트, 자연 손 포즈, 둥근 베벨 백팩
 */
export default function CrowdGlbHD({
  marching = false,
  paused = false,
}: {
  marching?: boolean;
  paused?: boolean;
}) {
  const bagGeo = useMemo(() => createRoundedBackpackGeometry(), []);
  const pocketGeo = useMemo(() => createBackpackPocketGeometry(), []);

  return (
    <Suspense fallback={<CrowdHD marching={marching} paused={paused} />}>
      <group name="gukhoe-crowd-glb-hd">
        {MODEL_SPECS.map((spec, idx) => (
          <GlbModelCrowdGroup
            key={spec.url}
            url={spec.url}
            hasHoodie={spec.hasHoodie}
            seed={20261229 + idx * 9173}
            marching={marching}
            paused={paused}
            bagGeo={bagGeo}
            pocketGeo={pocketGeo}
          />
        ))}
      </group>
    </Suspense>
  );
}
