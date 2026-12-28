uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;

varying vec3 vNormal;
varying vec3 vViewPosition;
varying float vDisplacement;

void main() {
  vec3 normal = normalize(vNormal);
  vec3 viewDir = normalize(vViewPosition);

  float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.8);
  float mixFactor = smoothstep(-0.8, 0.8, vDisplacement + sin(uTime * 0.5) * 0.25);

  vec3 baseColor = mix(uColorA, uColorB, mixFactor);
  vec3 rimColor = vec3(0.75, 0.93, 1.0);
  vec3 color = baseColor + rimColor * fresnel * 0.9;

  gl_FragColor = vec4(color, 1.0);
}
