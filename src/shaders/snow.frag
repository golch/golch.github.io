uniform vec3 uColor;

varying float vAlpha;

void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float d = length(uv);
  if (d > 0.5) discard;

  float soft = smoothstep(0.5, 0.08, d);
  gl_FragColor = vec4(uColor, soft * vAlpha);
}
