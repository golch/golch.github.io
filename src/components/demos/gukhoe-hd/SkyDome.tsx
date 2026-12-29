import { useMemo } from 'react';
import { BackSide, ShaderMaterial } from 'three';

const skyVert = /* glsl */ `
varying vec3 vWorldPos;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const skyFrag = /* glsl */ `
varying vec3 vWorldPos;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.05;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec3 dir = normalize(vWorldPos);
  float h = clamp(dir.y, 0.0, 1.0);

  // 흐린 겨울 서울 하늘 그라데이션 (지평선 연회백 -> 천정 쿨 슬레이트)
  vec3 horizon = vec3(0.875, 0.89, 0.91);
  vec3 midSky = vec3(0.79, 0.82, 0.865);
  vec3 zenith = vec3(0.68, 0.725, 0.785);

  vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.28, h));
  col = mix(col, zenith, smoothstep(0.22, 0.85, h));

  // 은은한 겨울 구름층
  if (dir.y > 0.02) {
    vec2 cloudUv = dir.xz / (dir.y + 0.25) * 1.4;
    float c = fbm(cloudUv + vec2(2.3, 1.1));
    float cloudMask = smoothstep(0.32, 0.78, c) * smoothstep(0.02, 0.2, h);
    col = mix(col, vec3(0.91, 0.92, 0.935), cloudMask * 0.42);
  }

  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * 흐린 겨울 서울 하늘 GLSL 스카이 돔 + 원경 여의도 빌딩 스카이라인 실루엣
 */
export default function SkyDome() {
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: skyVert,
        fragmentShader: skyFrag,
        side: BackSide,
        depthWrite: false,
      }),
    []
  );

  const skylineBuildings = useMemo(
    () => [
      { pos: [-78, 18, -110] as [number, number, number], size: [18, 36, 16] as [number, number, number] },
      { pos: [-56, 13, -118] as [number, number, number], size: [16, 26, 14] as [number, number, number] },
      { pos: [62, 16, -112] as [number, number, number], size: [20, 32, 16] as [number, number, number] },
      { pos: [88, 22, -106] as [number, number, number], size: [18, 44, 16] as [number, number, number] },
      { pos: [108, 15, -96] as [number, number, number], size: [16, 30, 14] as [number, number, number] },
      { pos: [-96, 14, -84] as [number, number, number], size: [16, 28, 16] as [number, number, number] },
    ],
    []
  );

  return (
    <group name="sky-and-skyline">
      <mesh material={mat}>
        <sphereGeometry args={[210, 32, 20]} />
      </mesh>

      {/* 원경 여의도 스카이라인 (안개 속 실루엣으로 지평선 깊이감 강화) */}
      {skylineBuildings.map((b, i) => (
        <mesh key={i} position={b.pos}>
          <boxGeometry args={b.size} />
          <meshStandardMaterial color="#b8c0ca" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}
