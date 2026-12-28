uniform float uTime;
uniform float uPixelRatio;
uniform float uSize;
uniform vec3 uBounds;
uniform vec2 uWind;

attribute float aScale;
attribute float aSpeed;
attribute float aPhase;

varying float vAlpha;

void main() {
  vec3 pos = position;

  // 연속 낙하 및 바람 드리프트 (박스 영역 내부 순환)
  float fall = uTime * aSpeed * 3.4;
  pos.y = mod(pos.y - fall + uBounds.y * 0.5, uBounds.y) - uBounds.y * 0.5;

  float driftX = uTime * uWind.x + sin(uTime * 0.8 + aPhase) * 1.4;
  float driftZ = uTime * uWind.y + cos(uTime * 0.65 + aPhase * 1.3) * 1.1;

  pos.x = mod(pos.x + driftX + uBounds.x * 0.5, uBounds.x) - uBounds.x * 0.5;
  pos.z = mod(pos.z + driftZ + uBounds.z * 0.5, uBounds.z) - uBounds.z * 0.5;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  float dist = max(-mvPosition.z, 1.0);

  gl_PointSize = clamp(uSize * aScale * uPixelRatio * (55.0 / dist), 1.5, 22.0);
  gl_Position = projectionMatrix * mvPosition;

  // 상·하단 경계에서 부드럽게 페이드 & 거리 감쇠
  float edgeFade = smoothstep(-uBounds.y * 0.5, -uBounds.y * 0.5 + 3.0, pos.y)
                 * (1.0 - smoothstep(uBounds.y * 0.5 - 3.0, uBounds.y * 0.5, pos.y));
  vAlpha = edgeFade * clamp(1.15 - dist / 140.0, 0.15, 0.9);
}
