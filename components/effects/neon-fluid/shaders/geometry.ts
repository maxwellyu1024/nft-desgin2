/**
 * Layer 3: 几何体 Fresnel 材质 Shader
 * 实现玻璃质感的边缘发光效果
 */

export const geometryVertexShader = /* glsl */ `
varying vec3 vNormal;
varying vec3 vViewPosition;

void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
}
`;

export const geometryFragmentShader = /* glsl */ `
uniform vec3 uColor;
uniform float uTime;
uniform float uFresnelPower;
uniform float uGlowIntensity;
uniform float uFaceOpacity;
uniform float uEdgeOpacity;

varying vec3 vNormal;
varying vec3 vViewPosition;

void main() {
    vec3 viewDir = normalize(vViewPosition);
    vec3 normal = normalize(vNormal);

    // Fresnel 边缘发光
    float fresnel = pow(1.0 - abs(dot(viewDir, normal)), uFresnelPower);

    // 边缘发光颜色
    vec3 edgeGlow = uColor * fresnel * uGlowIntensity;

    // 半透明深色面
    vec3 faceColor = uColor * 0.1;

    vec3 finalColor = faceColor + edgeGlow;
    float alpha = uFaceOpacity + fresnel * uEdgeOpacity;

    gl_FragColor = vec4(finalColor, alpha);
}
`;

/**
 * 几何体 Shader uniforms 默认值
 */
export const geometryDefaultUniforms = {
  uColor: { value: [1.0, 1.0, 1.0] },
  uTime: { value: 0 },
  uFresnelPower: { value: 3.0 },
  uGlowIntensity: { value: 1.5 },
  uFaceOpacity: { value: 0.1 },
  uEdgeOpacity: { value: 0.7 },
};
