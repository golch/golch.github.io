uniform float uTime;

varying vec3 vNormal;
varying vec3 vViewPosition;
varying float vDisplacement;

void main() {
  vec3 pos = position;
  float wave = sin(pos.x * 3.0 + uTime * 1.4) * cos(pos.y * 3.0 + uTime * 1.1);
  vDisplacement = wave;
  pos += normal * wave * 0.08;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vViewPosition = -mvPosition.xyz;

  gl_Position = projectionMatrix * mvPosition;
}
