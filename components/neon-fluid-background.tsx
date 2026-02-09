"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";

// =====================================================
// Layer 0: 深空背景层 - 径向渐变 + 噪点
// =====================================================
const backgroundVertexShader = `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const backgroundFragmentShader = `
uniform float iTime;
varying vec2 vUv;

// 简单噪声
float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
    vec2 uv = vUv;

    // 径向渐变：中心深蓝，边缘纯黑
    float dist = length(uv - 0.5);
    vec3 deepBlue = vec3(0.02, 0.0, 0.08);
    vec3 black = vec3(0.0, 0.0, 0.02);
    vec3 color = mix(deepBlue, black, smoothstep(0.0, 0.8, dist));

    // 微弱噪点模拟星空质感
    float noise = hash(uv * 500.0 + iTime * 0.1) * 0.02;
    color += noise;

    gl_FragColor = vec4(color, 1.0);
}
`;

// =====================================================
// Layer 1: 流体霓虹渐变层 - SDF Metaball
// =====================================================
const fluidVertexShader = `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fluidFragmentShader = `
uniform float iTime;
uniform vec2 iResolution;
uniform vec3 uBlobPositions[6];
uniform vec3 uBlobColors[6];

varying vec2 vUv;

// Metaball SDF - 更有机的形状
float metaball(vec2 uv, vec2 center, float radius, float softness) {
    float d = length(uv - center);
    return radius * radius / (d * d + softness);
}

// Simplex noise for organic movement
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

void main() {
    vec2 uv = vUv;
    vec2 p = (uv - 0.5) * 2.0;
    p.x *= iResolution.x / iResolution.y;

    float time = iTime * 0.08;

    // 霓虹颜色定义 - 更饱和的颜色
    vec3 purple = vec3(0.55, 0.2, 0.9);    // 紫色
    vec3 pink = vec3(0.95, 0.2, 0.55);     // 粉红
    vec3 cyan = vec3(0.0, 0.75, 0.9);      // 青色
    vec3 green = vec3(0.2, 0.9, 0.4);      // 绿色
    vec3 blue = vec3(0.2, 0.4, 0.95);      // 蓝色
    vec3 magenta = vec3(0.9, 0.15, 0.7);   // 品红

    // Blob 位置 - 更分散，覆盖整个屏幕
    vec2 b1 = vec2(-0.9, 0.7) + vec2(sin(time * 0.5), cos(time * 0.4)) * 0.2;   // 左上 - 粉
    vec2 b2 = vec2(0.95, 0.6) + vec2(cos(time * 0.4), sin(time * 0.5)) * 0.2;   // 右上 - 绿
    vec2 b3 = vec2(-0.7, -0.6) + vec2(sin(time * 0.6), cos(time * 0.5)) * 0.25; // 左下 - 青
    vec2 b4 = vec2(0.8, -0.7) + vec2(cos(time * 0.5), sin(time * 0.6)) * 0.2;   // 右下 - 紫
    vec2 b5 = vec2(-0.2, 0.0) + vec2(sin(time * 0.35), cos(time * 0.3)) * 0.15; // 中心偏左 - 蓝
    vec2 b6 = vec2(0.3, 0.3) + vec2(cos(time * 0.45), sin(time * 0.4)) * 0.18;  // 中心偏右上 - 品红

    // 有机噪声扰动位置
    float nx = snoise(vec3(p * 0.5, time * 0.5)) * 0.3;
    float ny = snoise(vec3(p * 0.5 + 100.0, time * 0.5)) * 0.3;
    vec2 distortedP = p + vec2(nx, ny);

    // 计算 Metaball 场 - 更大的半径，更柔和的边缘
    float soft = 0.12;
    float field = 0.0;
    field += metaball(distortedP, b1, 0.65, soft);
    field += metaball(distortedP, b2, 0.6, soft);
    field += metaball(distortedP, b3, 0.7, soft);
    field += metaball(distortedP, b4, 0.55, soft);
    field += metaball(distortedP, b5, 0.5, soft);
    field += metaball(distortedP, b6, 0.45, soft);

    // 使用 smoothstep 创建柔和边缘 - 更宽的过渡
    float shape = smoothstep(0.25, 1.2, field);

    // 根据位置混合霓虹色
    vec3 neonColor = vec3(0.0);
    float totalWeight = max(field, 0.001);
    float w1 = metaball(distortedP, b1, 0.65, soft) / totalWeight;
    float w2 = metaball(distortedP, b2, 0.6, soft) / totalWeight;
    float w3 = metaball(distortedP, b3, 0.7, soft) / totalWeight;
    float w4 = metaball(distortedP, b4, 0.55, soft) / totalWeight;
    float w5 = metaball(distortedP, b5, 0.5, soft) / totalWeight;
    float w6 = metaball(distortedP, b6, 0.45, soft) / totalWeight;

    neonColor += pink * w1;
    neonColor += green * w2;
    neonColor += cyan * w3;
    neonColor += purple * w4;
    neonColor += blue * w5;
    neonColor += magenta * w6;

    // 细微的 FBM 噪声纹理
    float fbmNoise = snoise(vec3(p * 3.0, time)) * 0.5 +
                     snoise(vec3(p * 6.0, time * 1.1)) * 0.25 +
                     snoise(vec3(p * 12.0, time * 1.2)) * 0.125;
    fbmNoise = fbmNoise * 0.1;

    vec3 color = neonColor * shape * 1.1;
    color += color * fbmNoise;

    // 输出带透明度
    gl_FragColor = vec4(color, shape * 0.85);
}
`;

// =====================================================
// Layer 2: 星尘粒子 Shader
// =====================================================
const particleVertexShader = `
attribute float aSize;
attribute float aPhase;
uniform float iTime;
varying float vAlpha;

void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);

    // Twinkle 效果
    float twinkle = 0.3 + 0.7 * sin(iTime * 2.0 + aPhase);
    vAlpha = twinkle;

    gl_PointSize = aSize * (300.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
}
`;

const particleFragmentShader = `
varying float vAlpha;

void main() {
    // 圆形粒子
    vec2 center = gl_PointCoord - 0.5;
    float dist = length(center);
    if (dist > 0.5) discard;

    float alpha = smoothstep(0.5, 0.0, dist) * vAlpha;
    gl_FragColor = vec4(1.0, 1.0, 1.0, alpha * 0.4);
}
`;

// =====================================================
// Layer 3: 几何体 Fresnel 材质
// =====================================================
const geometryVertexShader = `
varying vec3 vNormal;
varying vec3 vViewPosition;

void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
}
`;

const geometryFragmentShader = `
uniform vec3 uColor;
uniform float uTime;
varying vec3 vNormal;
varying vec3 vViewPosition;

void main() {
    vec3 viewDir = normalize(vViewPosition);
    vec3 normal = normalize(vNormal);

    // Fresnel 边缘发光
    float fresnel = pow(1.0 - abs(dot(viewDir, normal)), 3.0);

    // 边缘发光颜色
    vec3 edgeGlow = uColor * fresnel * 1.5;

    // 半透明深色面
    vec3 faceColor = uColor * 0.1;

    vec3 finalColor = faceColor + edgeGlow;
    float alpha = 0.1 + fresnel * 0.7;

    gl_FragColor = vec4(finalColor, alpha);
}
`;

// =====================================================
// Layer 4: 后处理 - Vignette Shader
// =====================================================
const VignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    darkness: { value: 0.5 },
    offset: { value: 1.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float darkness;
    uniform float offset;
    varying vec2 vUv;

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec2 uv = (vUv - 0.5) * 2.0;
      float vignette = 1.0 - smoothstep(offset - 0.5, offset + 0.5, length(uv));
      texel.rgb = mix(texel.rgb * (1.0 - darkness), texel.rgb, vignette);
      gl_FragColor = texel;
    }
  `,
};

// =====================================================
// 主组件
// =====================================================
interface NeonFluidBackgroundProps {
  className?: string;
}

export function NeonFluidBackground({ className = "" }: NeonFluidBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // ========== 场景设置 ==========
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    camera.position.z = 5;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 1);
    container.appendChild(renderer.domElement);

    // ========== Layer 0: 深空背景 ==========
    const bgGeometry = new THREE.PlaneGeometry(30, 30);
    const bgMaterial = new THREE.ShaderMaterial({
      vertexShader: backgroundVertexShader,
      fragmentShader: backgroundFragmentShader,
      uniforms: { iTime: { value: 0 } },
      depthWrite: false,
    });
    const bgMesh = new THREE.Mesh(bgGeometry, bgMaterial);
    bgMesh.position.z = -15;
    scene.add(bgMesh);

    // ========== Layer 1: 流体霓虹渐变 ==========
    const fluidGeometry = new THREE.PlaneGeometry(25, 25);
    const fluidMaterial = new THREE.ShaderMaterial({
      vertexShader: fluidVertexShader,
      fragmentShader: fluidFragmentShader,
      uniforms: {
        iTime: { value: 0 },
        iResolution: { value: new THREE.Vector2(width, height) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const fluidMesh = new THREE.Mesh(fluidGeometry, fluidMaterial);
    fluidMesh.position.z = -10;
    scene.add(fluidMesh);

    // ========== Layer 2: 星尘粒子 ==========
    const particleCount = 120;
    const positions = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 12 - 6;
      sizes[i] = Math.random() * 1.5 + 0.5;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particleGeometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    particleGeometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));

    const particleMaterial = new THREE.ShaderMaterial({
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      uniforms: { iTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    // ========== Layer 3: 浮动几何体 ==========
    const geometries: THREE.Mesh[] = [];

    const createGlassMaterial = (color: THREE.Color) => {
      return new THREE.ShaderMaterial({
        vertexShader: geometryVertexShader,
        fragmentShader: geometryFragmentShader,
        uniforms: {
          uColor: { value: color },
          uTime: { value: 0 },
        },
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
    };

    const createEdgeMaterial = (color: THREE.Color) => {
      return new THREE.LineBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.9,
      });
    };

    // 四面体 1 - 紫色
    const tetra1Geo = new THREE.TetrahedronGeometry(0.5);
    const tetra1 = new THREE.Mesh(tetra1Geo, createGlassMaterial(new THREE.Color(0.66, 0.33, 0.97)));
    tetra1.position.set(-1.8, 1.2, -2);
    tetra1.add(new THREE.LineSegments(new THREE.EdgesGeometry(tetra1Geo), createEdgeMaterial(new THREE.Color(0.8, 0.5, 1.0))));
    scene.add(tetra1);
    geometries.push(tetra1);

    // 四面体 2 - 青色
    const tetra2Geo = new THREE.TetrahedronGeometry(0.35);
    const tetra2 = new THREE.Mesh(tetra2Geo, createGlassMaterial(new THREE.Color(0.02, 0.71, 0.83)));
    tetra2.position.set(2.2, -0.8, -3);
    tetra2.add(new THREE.LineSegments(new THREE.EdgesGeometry(tetra2Geo), createEdgeMaterial(new THREE.Color(0.1, 0.9, 1.0))));
    scene.add(tetra2);
    geometries.push(tetra2);

    // 八面体 - 粉色
    const octa1Geo = new THREE.OctahedronGeometry(0.4);
    const octa1 = new THREE.Mesh(octa1Geo, createGlassMaterial(new THREE.Color(0.93, 0.29, 0.60)));
    octa1.position.set(1.5, 1.0, -1.5);
    octa1.add(new THREE.LineSegments(new THREE.EdgesGeometry(octa1Geo), createEdgeMaterial(new THREE.Color(1.0, 0.4, 0.7))));
    scene.add(octa1);
    geometries.push(octa1);

    // 二十面体 - 绿色
    const icosa1Geo = new THREE.IcosahedronGeometry(0.38);
    const icosa1 = new THREE.Mesh(icosa1Geo, createGlassMaterial(new THREE.Color(0.13, 0.77, 0.37)));
    icosa1.position.set(-1.5, -1.2, -2.5);
    icosa1.add(new THREE.LineSegments(new THREE.EdgesGeometry(icosa1Geo), createEdgeMaterial(new THREE.Color(0.2, 1.0, 0.5))));
    scene.add(icosa1);
    geometries.push(icosa1);

    // 球体 1 - 蓝色
    const sphere1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 32, 32),
      createGlassMaterial(new THREE.Color(0.23, 0.51, 0.96))
    );
    sphere1.position.set(0.3, -1.3, -1);
    scene.add(sphere1);
    geometries.push(sphere1);

    // 球体 2 - 粉紫色
    const sphere2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 24, 24),
      createGlassMaterial(new THREE.Color(0.8, 0.4, 0.9))
    );
    sphere2.position.set(-0.6, 0.5, -0.5);
    scene.add(sphere2);
    geometries.push(sphere2);

    // 十二面体 - 紫蓝色
    const dodeca1Geo = new THREE.DodecahedronGeometry(0.32);
    const dodeca1 = new THREE.Mesh(dodeca1Geo, createGlassMaterial(new THREE.Color(0.5, 0.3, 0.95)));
    dodeca1.position.set(1.9, 0.3, -3.5);
    dodeca1.add(new THREE.LineSegments(new THREE.EdgesGeometry(dodeca1Geo), createEdgeMaterial(new THREE.Color(0.6, 0.4, 1.0))));
    scene.add(dodeca1);
    geometries.push(dodeca1);

    // ========== Layer 4: 后处理 ==========
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));

    // Bloom 发光效果 - 降低强度，提高阈值
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.6,   // strength - 降低
      0.5,   // radius
      0.7    // threshold - 降低
    );
    composer.addPass(bloomPass);

    // Vignette 暗角 - 增强边缘暗角
    const vignettePass = new ShaderPass(VignetteShader);
    vignettePass.uniforms.darkness.value = 0.6;
    vignettePass.uniforms.offset.value = 0.9;
    composer.addPass(vignettePass);

    // ========== 动画循环 ==========
    const startTime = Date.now();
    let animationId: number;

    const animate = () => {
      const elapsed = (Date.now() - startTime) / 1000;

      // 更新所有 shader uniforms
      bgMaterial.uniforms.iTime.value = elapsed;
      fluidMaterial.uniforms.iTime.value = elapsed;
      particleMaterial.uniforms.iTime.value = elapsed;

      // 几何体动画
      geometries.forEach((mesh, i) => {
        const speed = 0.15 + i * 0.03;
        const floatSpeed = 0.4 + i * 0.1;
        const floatAmp = 0.15;

        mesh.rotation.x += 0.002 * speed;
        mesh.rotation.y += 0.004 * speed;
        mesh.rotation.z += 0.001 * speed;

        // 上下浮动
        mesh.position.y += Math.sin(elapsed * floatSpeed + i * 0.5) * 0.002;

        // 更新材质
        if (mesh.material instanceof THREE.ShaderMaterial) {
          mesh.material.uniforms.uTime.value = elapsed;
        }
      });

      composer.render();
      animationId = requestAnimationFrame(animate);
    };

    animate();

    // ========== 响应式 ==========
    const handleResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
      fluidMaterial.uniforms.iResolution.value.set(w, h);
    };
    window.addEventListener("resize", handleResize);

    // ========== 清理 ==========
    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationId);
      composer.dispose();
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 -z-10 ${className}`}
      style={{ background: "#000005" }}
    />
  );
}
