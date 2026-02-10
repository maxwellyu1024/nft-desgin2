/**
 * Layer 2: 星尘粒子 Shader
 * 实现闪烁的星尘效果
 */

export const particleVertexShader = /* glsl */ `
attribute float aSize;
attribute float aPhase;

uniform float iTime;
uniform float uTwinkleSpeed;

varying float vAlpha;

void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);

    // Twinkle 闪烁效果
    float twinkle = 0.3 + 0.7 * sin(iTime * uTwinkleSpeed + aPhase);
    vAlpha = twinkle;

    gl_PointSize = aSize * (300.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
}
`;

export const particleFragmentShader = /* glsl */ `
uniform float uOpacity;

varying float vAlpha;

void main() {
    // 圆形粒子
    vec2 center = gl_PointCoord - 0.5;
    float dist = length(center);
    if (dist > 0.5) discard;

    float alpha = smoothstep(0.5, 0.0, dist) * vAlpha;
    gl_FragColor = vec4(1.0, 1.0, 1.0, alpha * uOpacity);
}
`;

/**
 * 粒子 Shader uniforms 默认值
 */
export const particleDefaultUniforms = {
  iTime: { value: 0 },
  uTwinkleSpeed: { value: 2.0 },
  uOpacity: { value: 0.4 },
};
