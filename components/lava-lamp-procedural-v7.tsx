"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js"
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js"
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js"

export function LavaLampProceduralV7() {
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

          // ==================== SDF: 波浪条带 ====================
          float sdWavyRibbon(vec2 p, float centerY, float amplitude, float frequency, float phase, float width, float time) {
            float waveY = centerY + sin(p.x * frequency + time + phase) * amplitude;
            return abs(p.y - waveY) - width;
          }

          // ==================== Main ====================
          void main() {
            vec2 uv = vUv;

            // 深紫色背景
            vec3 bgColor = vec3(0.15, 0.08, 0.25);

            float time = uTime * 0.22;

            // ==================== 4 条大流体（充满画面）====================

            // 流体1：顶部偏上
            float sdf1 = sdWavyRibbon(uv, 0.15, 0.12, 6.28 * 1.3, 0.0, 0.12, time);

            // 流体2：中上
            float sdf2 = sdWavyRibbon(uv, 0.38, 0.14, 6.28 * 1.1, 2.2, 0.14, time * 0.92);

            // 流体3：中下
            float sdf3 = sdWavyRibbon(uv, 0.62, 0.13, 6.28 * 1.25, 4.5, 0.13, time * 1.08);

            // 流体4：底部偏下
            float sdf4 = sdWavyRibbon(uv, 0.85, 0.15, 6.28 * 1.15, 6.0, 0.15, time * 0.88);

            // 添加噪声扰动
            float noiseFreq = 4.5;
            float noiseAmp = 0.015;
            float noise1 = snoise(vec3(uv * noiseFreq + vec2(time, 0.0), time)) * noiseAmp;
            float noise2 = snoise(vec3(uv * noiseFreq + vec2(time * 0.92, 0.0), time * 0.92)) * noiseAmp;
            float noise3 = snoise(vec3(uv * noiseFreq + vec2(time * 1.08, 0.0), time * 1.08)) * noiseAmp;
            float noise4 = snoise(vec3(uv * noiseFreq + vec2(time * 0.88, 0.0), time * 0.88)) * noiseAmp;

            sdf1 += noise1;
            sdf2 += noise2;
            sdf3 += noise3;
            sdf4 += noise4;

            // 合并所有流体
            float sdfCombined = min(min(sdf1, sdf2), min(sdf3, sdf4));

            // 转换为mask（更锐利的边界）
            float fluidMask = smoothstep(0.008, -0.003, sdfCombined);

            // 边缘发光（窄而强）
            float edgeGlow = smoothstep(0.018, 0.008, sdfCombined) - smoothstep(0.003, -0.008, sdfCombined);

            // 核心（强烈的核心）
            float core = smoothstep(0.003, -0.04, sdfCombined);
            core = pow(core, 0.7);

            // 彩虹颜色（更快的流动）
            float colorT = uv.x * 0.8 + time * 0.18;
            vec3 fluidColor = rainbow(colorT);

            // 最终合成
            vec3 finalColor = bgColor;

            // 流体颜色
            finalColor += fluidColor * core * 2.2;
            finalColor += fluidColor * edgeGlow * 3.8;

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
        1.5,  // 适中的bloom
        0.5,
        0.82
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
