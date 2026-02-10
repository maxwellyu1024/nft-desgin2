/**
 * Layer 1: 流体霓虹层 Shader
 * 创建平滑的边缘流体效果，带有清晰的波浪边界
 */

export const fluidVertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const fluidFragmentShader = /* glsl */ `
uniform float iTime;
uniform vec2 iResolution;
uniform float uSpeed;
uniform float uGlowIntensity;
uniform float uEdgeWidth;
uniform float uWaveAmplitude;
uniform float uColorSaturation;

varying vec2 vUv;

// Simplex Noise
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
        i.z + vec4(0.0, i1.z, i2.z, 1.0))
        + i.y + vec4(0.0, i1.y, i2.y, 1.0))
        + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 1.0/7.0;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0)*2.0 + 1.0;
    vec4 s1 = floor(b1)*2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}

// FBM (Fractal Brownian Motion) for smoother noise
float fbm(vec3 p) {
    float value = 0.0;
    float amplitude = 0.5;
    for(int i = 0; i < 4; i++) {
        value += amplitude * snoise(p);
        p *= 2.0;
        amplitude *= 0.5;
    }
    return value;
}

// HSV to RGB
vec3 hsv2rgb(vec3 c) {
    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

void main() {
    float aspect = iResolution.x / iResolution.y;
    vec2 uv = vUv;
    vec2 p = (uv - 0.5) * 2.0;
    p.x *= aspect;

    float time = iTime * uSpeed;

    // ============================================
    // 平滑的边缘波浪函数
    // ============================================

    // 左边缘波浪
    float leftWave = 0.0;
    leftWave += sin(p.y * 2.0 + time * 0.8) * 0.15;
    leftWave += sin(p.y * 1.2 - time * 0.5) * 0.2;
    leftWave += fbm(vec3(p.y * 0.8, time * 0.3, 0.0)) * 0.25 * uWaveAmplitude;
    float leftBoundary = -aspect + 0.4 + leftWave;

    // 右边缘波浪
    float rightWave = 0.0;
    rightWave += sin(p.y * 1.8 - time * 0.7) * 0.18;
    rightWave += sin(p.y * 2.5 + time * 0.6) * 0.12;
    rightWave += fbm(vec3(p.y * 0.9, time * 0.25, 1.0)) * 0.22 * uWaveAmplitude;
    float rightBoundary = aspect - 0.45 - rightWave;

    // 下边缘波浪
    float bottomWave = 0.0;
    bottomWave += sin(p.x * 1.5 + time * 0.6) * 0.12;
    bottomWave += sin(p.x * 2.2 - time * 0.4) * 0.15;
    bottomWave += fbm(vec3(p.x * 0.7, time * 0.2, 2.0)) * 0.2 * uWaveAmplitude;
    float bottomBoundary = -1.0 + 0.35 + bottomWave;

    // 上边缘波浪（较小）
    float topWave = 0.0;
    topWave += sin(p.x * 2.0 - time * 0.5) * 0.08;
    topWave += fbm(vec3(p.x * 0.6, time * 0.15, 3.0)) * 0.12 * uWaveAmplitude;
    float topBoundary = 1.0 - 0.2 - topWave;

    // ============================================
    // 计算流体区域
    // ============================================

    float edgeSmooth = uEdgeWidth * 0.08;

    // 各边缘的流体强度
    float leftFluid = 1.0 - smoothstep(leftBoundary - edgeSmooth, leftBoundary + edgeSmooth, p.x);
    float rightFluid = 1.0 - smoothstep(rightBoundary - edgeSmooth, rightBoundary + edgeSmooth, -p.x + aspect * 2.0);
    rightFluid = smoothstep(rightBoundary - edgeSmooth, rightBoundary + edgeSmooth, p.x);
    float bottomFluid = 1.0 - smoothstep(bottomBoundary - edgeSmooth, bottomBoundary + edgeSmooth, p.y);
    float topFluid = smoothstep(topBoundary - edgeSmooth, topBoundary + edgeSmooth, p.y);

    // ============================================
    // 边缘发光线
    // ============================================

    float glowWidth = 0.03;

    float leftGlow = smoothstep(glowWidth * 2.0, 0.0, abs(p.x - leftBoundary));
    float rightGlow = smoothstep(glowWidth * 2.0, 0.0, abs(p.x - rightBoundary));
    float bottomGlow = smoothstep(glowWidth * 1.5, 0.0, abs(p.y - bottomBoundary));
    float topGlow = smoothstep(glowWidth, 0.0, abs(p.y - topBoundary));

    // ============================================
    // 颜色定义
    // ============================================

    vec3 pink = vec3(1.0, 0.15, 0.55);
    vec3 magenta = vec3(0.85, 0.1, 0.65);
    vec3 cyan = vec3(0.0, 0.9, 0.85);
    vec3 teal = vec3(0.1, 0.8, 0.7);
    vec3 blue = vec3(0.2, 0.35, 0.95);
    vec3 purple = vec3(0.55, 0.15, 0.9);

    // ============================================
    // 颜色渐变
    // ============================================

    // 左边：粉到紫渐变
    float leftGrad = (p.y + 1.0) * 0.5;
    vec3 leftColor = mix(pink, purple, leftGrad * 0.7);
    leftColor = mix(leftColor, magenta, sin(leftGrad * 3.14159) * 0.4);

    // 右边：青到蓝渐变
    float rightGrad = (p.y + 1.0) * 0.5;
    vec3 rightColor = mix(cyan, blue, rightGrad * 0.6);
    rightColor = mix(rightColor, teal, sin(rightGrad * 3.14159) * 0.3);

    // 下边：紫到蓝渐变
    float bottomGrad = (p.x / aspect + 1.0) * 0.5;
    vec3 bottomColor = mix(purple, blue, bottomGrad);
    bottomColor = mix(bottomColor, magenta, (1.0 - bottomGrad) * 0.4);

    // 上边：粉到青过渡
    float topGrad = (p.x / aspect + 1.0) * 0.5;
    vec3 topColor = mix(pink, cyan, topGrad);

    // ============================================
    // 彩虹边缘色
    // ============================================

    float leftHue = leftGrad * 0.15 + 0.9 + time * 0.02;
    vec3 leftRainbow = hsv2rgb(vec3(fract(leftHue), 0.9, 1.0));

    float rightHue = rightGrad * 0.15 + 0.45 + time * 0.02;
    vec3 rightRainbow = hsv2rgb(vec3(fract(rightHue), 0.9, 1.0));

    float bottomHue = bottomGrad * 0.2 + 0.7 + time * 0.015;
    vec3 bottomRainbow = hsv2rgb(vec3(fract(bottomHue), 0.85, 1.0));

    float topHue = topGrad * 0.25 + 0.85 + time * 0.018;
    vec3 topRainbow = hsv2rgb(vec3(fract(topHue), 0.8, 1.0));

    // ============================================
    // 合成最终颜色
    // ============================================

    vec3 finalColor = vec3(0.0);
    float totalAlpha = 0.0;

    // 流体主体（较暗的内部）
    float bodyDim = 0.5;
    finalColor += leftColor * leftFluid * bodyDim;
    finalColor += rightColor * rightFluid * bodyDim;
    finalColor += bottomColor * bottomFluid * bodyDim * 0.9;
    finalColor += topColor * topFluid * bodyDim * 0.6;

    // 边缘发光线（明亮的彩虹边界）
    float glowIntensity = 1.8;
    finalColor += leftRainbow * leftGlow * glowIntensity;
    finalColor += rightRainbow * rightGlow * glowIntensity;
    finalColor += bottomRainbow * bottomGlow * glowIntensity * 0.9;
    finalColor += topRainbow * topGlow * glowIntensity * 0.7;

    // 外发光（柔和过渡）
    float outerGlowDist = 0.15;
    float leftOuter = smoothstep(leftBoundary + outerGlowDist, leftBoundary, p.x) * (1.0 - leftFluid);
    float rightOuter = smoothstep(rightBoundary - outerGlowDist, rightBoundary, p.x) * (1.0 - rightFluid);
    float bottomOuter = smoothstep(bottomBoundary + outerGlowDist, bottomBoundary, p.y) * (1.0 - bottomFluid);

    finalColor += leftColor * leftOuter * 0.3;
    finalColor += rightColor * rightOuter * 0.3;
    finalColor += bottomColor * bottomOuter * 0.25;

    // 计算透明度
    totalAlpha = max(max(leftFluid, rightFluid), max(bottomFluid, topFluid));
    totalAlpha += (leftGlow + rightGlow + bottomGlow + topGlow) * 0.6;
    totalAlpha += (leftOuter + rightOuter + bottomOuter) * 0.3;

    // 应用全局强度
    finalColor *= uGlowIntensity;

    // 饱和度调整
    float lum = dot(finalColor, vec3(0.299, 0.587, 0.114));
    finalColor = mix(vec3(lum), finalColor, uColorSaturation);

    // 软裁剪防止过曝
    finalColor = finalColor / (finalColor + vec3(1.0)) * 2.0;

    totalAlpha = clamp(totalAlpha, 0.0, 1.0);

    gl_FragColor = vec4(finalColor, totalAlpha);
}
`;

/**
 * 流体 Shader uniforms 默认值
 */
export const fluidDefaultUniforms = {
  iTime: { value: 0 },
  iResolution: { value: [1920, 1080] },
  uSpeed: { value: 0.12 },
  uGlowIntensity: { value: 1.2 },
  uEdgeWidth: { value: 0.4 },
  uWaveAmplitude: { value: 1.0 },
  uColorSaturation: { value: 1.15 },
};
