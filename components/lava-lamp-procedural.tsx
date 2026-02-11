"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js"
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js"
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js"

export function LavaLampProcedural() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let animationId: number
    let cleanup: (() => void) | undefined

    const init = () => {
      const w = container.clientWidth
      const h = container.clientHeight

      // 场景
      const scene = new THREE.Scene()

      // 正交相机
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
      camera.position.z = 1

      const renderer = new THREE.WebGLRenderer({ antialias: true })
      renderer.setSize(w, h)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      container.appendChild(renderer.domElement)

      // Shader uniforms
      const uniforms = {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(w, h) },
      }

      // 程序化熔岩灯 Shader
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

          // ==================== Noise Functions ====================

          // 3D Simplex Noise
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

          // FBM (Fractal Brownian Motion)
          float fbm(vec3 p) {
            float value = 0.0;
            float amplitude = 0.5;
            float frequency = 1.0;

            for(int i = 0; i < 5; i++) {
              value += amplitude * snoise(p * frequency);
              frequency *= 2.0;
              amplitude *= 0.5;
            }

            return value;
          }

          // ==================== Rainbow Gradient ====================

          vec3 rainbow(float t) {
            t = fract(t);

            // 6 色彩虹：粉→橙→黄→绿→青→紫
            vec3 colors[6];
            colors[0] = vec3(1.0, 0.3, 0.5);  // 粉红
            colors[1] = vec3(1.0, 0.5, 0.1);  // 橙色
            colors[2] = vec3(1.0, 0.9, 0.2);  // 黄色
            colors[3] = vec3(0.3, 1.0, 0.4);  // 绿色
            colors[4] = vec3(0.2, 0.8, 1.0);  // 青色
            colors[5] = vec3(0.7, 0.3, 1.0);  // 紫色

            float index = t * 5.0;
            int i = int(floor(index));
            float f = fract(index);

            if(i >= 5) return colors[5];
            return mix(colors[i], colors[i + 1], f);
          }

          // ==================== Star Field ====================

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }

          float stars(vec2 uv) {
            vec2 id = floor(uv * 100.0);
            float h = hash(id);

            if(h > 0.98) {
              vec2 offset = vec2(hash(id + 1.0), hash(id + 2.0));
              vec2 center = (id + offset) / 100.0;
              float dist = length(uv - center);
              float twinkle = sin(uTime * 3.0 + h * 6.28) * 0.5 + 0.5;
              return smoothstep(0.002, 0.0, dist) * twinkle;
            }

            return 0.0;
          }

          // ==================== Main ====================

          void main() {
            vec2 uv = vUv;

            // 星空背景
            float starField = stars(uv);
            vec3 bgColor = vec3(0.05, 0.02, 0.1) + starField * vec3(1.0, 0.9, 0.8) * 0.5;

            // ==================== 双流体流动 ====================

            float time = uTime * 0.2;

            // 流体 1: 从下往上
            vec3 p1 = vec3(uv.x * 2.0, uv.y * 3.0 + time * 0.5, time);
            float noise1 = fbm(p1);
            float fluid1 = smoothstep(0.3, 0.7, noise1);

            // 流体 2: 从上往下（反向）
            vec3 p2 = vec3(uv.x * 2.0 + 0.5, (1.0 - uv.y) * 3.0 + time * 0.3, time * 0.8);
            float noise2 = fbm(p2);
            float fluid2 = smoothstep(0.3, 0.7, noise2);

            // 合并流体
            float fluidMask = max(fluid1, fluid2);

            // ==================== 边缘检测 ====================

            float edgeWidth = 0.08;
            float edgeGlow = smoothstep(0.4, 0.5, fluidMask) - smoothstep(0.6, 0.7, fluidMask);

            // ==================== 核心体积感 ====================

            float core = smoothstep(0.45, 0.65, fluidMask);
            core = pow(core, 1.5);

            // ==================== 彩虹渐变 ====================

            // 使用噪声作为彩虹 t 值，创造流动的彩虹效果
            float rainbowT = noise1 * 0.5 + 0.5;
            rainbowT += uTime * 0.05;
            vec3 fluidColor = rainbow(rainbowT);

            // ==================== 最终合成 ====================

            vec3 finalColor = bgColor;

            // 核心颜色
            finalColor += fluidColor * core * 2.5;

            // 边缘发光
            finalColor += fluidColor * edgeGlow * 4.0;

            gl_FragColor = vec4(finalColor, 1.0);
          }
        `,
      })

      // 全屏平面
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
      scene.add(plane)

      // ==================== Bloom 后处理 ====================

      const composer = new EffectComposer(renderer)
      composer.addPass(new RenderPass(scene, camera))

      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(w, h),
        1.2,  // strength
        0.4,  // radius
        0.85  // threshold
      )
      composer.addPass(bloomPass)

      // ==================== 动画循环 ====================

      const clock = new THREE.Clock()

      const animate = () => {
        animationId = requestAnimationFrame(animate)
        const elapsed = clock.getElapsedTime()

        uniforms.uTime.value = elapsed

        composer.render()
      }

      animate()

      // ==================== 窗口调整 ====================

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

    return () => {
      if (cleanup) cleanup()
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 -z-20"
      aria-hidden="true"
    />
  )
}
