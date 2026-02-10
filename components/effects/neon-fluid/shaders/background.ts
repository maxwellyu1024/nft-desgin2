/**
 * Layer 0: 深空背景层 Shader
 * 实现径向渐变 + 噪点效果
 */

export const backgroundVertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const backgroundFragmentShader = /* glsl */ `
uniform float iTime;
uniform vec3 uCenterColor;
uniform vec3 uEdgeColor;
uniform float uNoiseIntensity;

varying vec2 vUv;

// 简单噪声函数
float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
    vec2 uv = vUv;

    // 径向渐变：中心深蓝，边缘纯黑
    float dist = length(uv - 0.5);
    vec3 color = mix(uCenterColor, uEdgeColor, smoothstep(0.0, 0.8, dist));

    // 微弱噪点模拟星空质感
    float noise = hash(uv * 500.0 + iTime * 0.1) * uNoiseIntensity;
    color += noise;

    gl_FragColor = vec4(color, 1.0);
}
`;

/**
 * 背景 Shader uniforms 默认值
 */
export const backgroundDefaultUniforms = {
  iTime: { value: 0 },
  uCenterColor: { value: [0.02, 0.0, 0.08] },
  uEdgeColor: { value: [0.0, 0.0, 0.02] },
  uNoiseIntensity: { value: 0.02 },
};
