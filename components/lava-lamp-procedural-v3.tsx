"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js"
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js"
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js"

export function LavaLampProceduralV3() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let animationId: number
    let cleanup: (() => void) | undefined

    const init = () => {
      const w = container.clientWidth
      const h = container.clientHeight

      const scene = new THREE.Scene()
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
      camera.position.z = 1

      const renderer = new THREE.WebGLRenderer({ antialias: true })
      renderer.setSize(w, h)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      container.appendChild(renderer.domElement)

      const uniforms = {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(w, h) },
      }

      const material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec2 uResolution;
          varying vec2 vUv;

          // ==================== Noise ====================
          vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
          vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
          vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
          vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

          float snoise(vec3 v) {
            const vec2 C = vec2(1.0/6.0, 1.0/3.0);
            const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
            vec3 i  = floor(v + dot(v, C.yyy));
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
            float n_ = 0.142857142857;
            vec3 ns = n_ * D.wyz - D.xzx;
            vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
            vec4 x_ = floor(j * ns.z);
            vec4 y_ = floor(j - 7.0 * x_);
            vec4 x = x_ *ns.x + ns.yyyy;
            vec4 y = y_ *ns.x + ns.yyyy;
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
            p0 *= norm.x;
            p1 *= norm.y;
            p2 *= norm.z;
            p3 *= norm.w;
            vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
            m = m * m;
            return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
          }

          // ==================== Rainbow ====================
          vec3 rainbow(float t) {
            t = fract(t);
            vec3 colors[6];
            colors[0] = vec3(1.0, 0.3, 0.5);  // 粉
            colors[1] = vec3(1.0, 0.5, 0.1);  // 橙
            colors[2] = vec3(1.0, 0.9, 0.2);  // 黄
            colors[3] = vec3(0.3, 1.0, 0.4);  // 绿
            colors[4] = vec3(0.2, 0.8, 1.0);  // 青
            colors[5] = vec3(0.7, 0.3, 1.0);  // 紫
            float index = t * 5.0;
            int i = int(floor(index));
            float f = fract(index);
            if(i >= 5) return colors[5];
            return mix(colors[i], colors[i + 1], f);
          }

          // ==================== Stars ====================
          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }

          float stars(vec2 uv) {
            vec2 id = floor(uv * 100.0);
            float h = hash(id);
            if(h > 0.95) {
              vec2 offset = vec2(hash(id + 1.0), hash(id + 2.0));
              vec2 center = (id + offset) / 100.0;
              float dist = length(uv - center);
              float twinkle = sin(uTime * 3.0 + h * 6.28) * 0.5 + 0.5;
              return smoothstep(0.003, 0.0, dist) * twinkle;
            }
            return 0.0;
          }

          // ==================== 波浪路径 ====================
          // 计算给定x坐标处的S形波浪y位置
          float wavePath(float x, float time, float amplitude, float frequency, float phase) {
            return sin(x * frequency + time + phase) * amplitude;
          }

          // ==================== SDF: 波浪条带 ====================
          float sdWavyRibbon(vec2 p, float centerY, float amplitude, float frequency, float phase, float width, float time) {
            // 计算该x坐标处波浪路径的y位置
            float waveY = centerY + wavePath(p.x, time, amplitude, frequency, phase);

            // 计算点到波浪路径的垂直距离
            float dist = abs(p.y - waveY);

            return dist - width;
          }

          // ==================== Main ====================
          void main() {
            vec2 uv = vUv;

            // 星空背景
            float starField = stars(uv);
            vec3 bgColor = vec3(0.05, 0.02, 0.1) + starField * vec3(1.0, 0.9, 0.8) * 0.8;

            // ==================== 波浪条带流体 ====================

            float time = uTime * 0.3;

            // 上方流体带
            float centerY1 = 0.25;
            float amplitude1 = 0.08;
            float frequency1 = 6.28;  // 2PI，一个完整波浪
            float phase1 = 0.0;
            float width1 = 0.12;

            float sdf1 = sdWavyRibbon(uv, centerY1, amplitude1, frequency1, phase1, width1, time);

            // 下方流体带（不同的波浪参数）
            float centerY2 = 0.75;
            float amplitude2 = 0.1;
            float frequency2 = 6.28;
            float phase2 = 3.14;  // 相位偏移PI，形成交错效果
            float width2 = 0.12;

            float sdf2 = sdWavyRibbon(uv, centerY2, amplitude2, frequency2, phase2, width2, time * 0.8);

            // 添加噪声扰动边缘
            float noiseFreq = 4.0;
            float noiseAmp = 0.02;
            vec3 noisePos1 = vec3(uv.x * noiseFreq + time, uv.y * noiseFreq, time);
            vec3 noisePos2 = vec3(uv.x * noiseFreq + time * 0.8, uv.y * noiseFreq, time * 0.8);

            float noise1 = snoise(noisePos1) * noiseAmp;
            float noise2 = snoise(noisePos2) * noiseAmp;

            sdf1 += noise1;
            sdf2 += noise2;

            // 合并两条流体
            float sdfCombined = min(sdf1, sdf2);

            // 转换为mask
            float fluidMask = smoothstep(0.02, -0.01, sdfCombined);

            // 边缘发光
            float edgeGlow = smoothstep(0.03, 0.01, sdfCombined) - smoothstep(0.0, -0.02, sdfCombined);

            // 核心
            float core = smoothstep(0.01, -0.04, sdfCombined);

            // 彩虹颜色（沿X轴渐变，随时间流动）
            float colorT = uv.x + time * 0.15;
            vec3 fluidColor = rainbow(colorT);

            // 最终合成
            vec3 finalColor = bgColor;
            finalColor += fluidColor * core * 2.0;
            finalColor += fluidColor * edgeGlow * 3.5;

            gl_FragColor = vec4(finalColor, 1.0);
          }
        `,
      })

      const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
      scene.add(plane)

      // Bloom
      const composer = new EffectComposer(renderer)
      composer.addPass(new RenderPass(scene, camera))
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(w, h),
        1.5,
        0.4,
        0.85
      )
      composer.addPass(bloomPass)

      const clock = new THREE.Clock()
      const animate = () => {
        animationId = requestAnimationFrame(animate)
        uniforms.uTime.value = clock.getElapsedTime()
        composer.render()
      }
      animate()

      const handleResize = () => {
        const w = container.clientWidth
        const h = container.clientHeight
        renderer.setSize(w, h)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        composer.setSize(w, h)
        uniforms.uResolution.value.set(w, h)
      }
      window.addEventListener("resize", handleResize)

      cleanup = () => {
        window.removeEventListener("resize", handleResize)
        cancelAnimationFrame(animationId)
        material.dispose()
        plane.geometry.dispose()
        renderer.dispose()
        composer.dispose()
        if (container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement)
        }
      }
    }

    init()
    return () => { if (cleanup) cleanup() }
  }, [])

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 -z-20"
      aria-hidden="true"
    />
  )
}
