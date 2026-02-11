"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js"
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js"
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js"

export function LavaLampProceduralV8() {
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
        uNoiseScale: { value: 3.0 },
        uNoiseSpeed: { value: 0.3 },
        uMetaballRadius: { value: 0.25 },
        uDiscardThreshold: { value: 0.35 },
        uAliasThreshold: { value: 0.45 },
      }

      const material = new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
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
          uniform float uNoiseScale;
          uniform float uNoiseSpeed;
          uniform float uMetaballRadius;
          uniform float uDiscardThreshold;
          uniform float uAliasThreshold;

          varying vec2 vUv;

          // ==================== 3D Simplex Noise ====================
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

          // ==================== HSB to RGB ====================
          vec3 hsb2rgb(vec3 c) {
            vec3 rgb = clamp(abs(mod(c.x*6.0+vec3(0.0,4.0,2.0), 6.0)-3.0)-1.0, 0.0, 1.0);
            rgb = rgb*rgb*(3.0-2.0*rgb);
            return c.z * mix(vec3(1.0), rgb, c.y);
          }

          // ==================== Metaball ====================
          float metaball(vec2 pos, vec2 center, float radius) {
            float d = distance(pos, center);
            float u = d / (radius + 0.00001);
            return clamp(u * max(5.0, 10.0 - 25.0 * u), 0.0, 1.0);
          }

          // ==================== Main ====================
          void main() {
            vec2 uv = vUv;
            vec2 pos = uv;

            // 深色背景
            vec3 bgColor = vec3(0.08, 0.05, 0.15);

            float time = uTime * uNoiseSpeed;

            // ==================== 生成多个Metaball ====================

            float val = 0.0;

            // 使用噪声生成多个移动的metaball中心点
            int numBalls = 8;

            for(int i = 0; i < 8; i++) {
              float t = float(i);

              // 每个球有不同的运动轨迹（基于噪声）
              float noiseX = snoise(vec3(t * 0.5, time * 0.5, 0.0)) * 0.3 + 0.5;
              float noiseY = snoise(vec3(t * 0.5, time * 0.5 + 100.0, 0.0)) * 0.3 + 0.5;

              vec2 ballCenter = vec2(noiseX, noiseY);

              // 计算metaball值
              float ball = metaball(pos, ballCenter, uMetaballRadius);

              // 累加所有metaball（融球效果）
              val += (1.0 - ball);
            }

            // 添加噪声纹理
            float noise = snoise(vec3(pos * uNoiseScale, time));
            val += noise * 0.2;

            // ==================== 抗锯齿处理 ====================

            float alpha = 1.0;

            if(val < uDiscardThreshold) {
              discard;
            } else if(val < uAliasThreshold) {
              // 在阈值间线性插值，避免硬边缘
              alpha = (val - uDiscardThreshold) / (uAliasThreshold - uDiscardThreshold);
            }

            // ==================== HSB彩虹渐变 ====================

            float hue = (pos.x + pos.y) * 0.5 + time * 0.1 + val * 0.1;
            hue = fract(hue);

            vec3 color = hsb2rgb(vec3(hue, 0.85, 0.95));

            // 最终颜色
            vec3 finalColor = mix(bgColor, color, alpha);

            gl_FragColor = vec4(finalColor, alpha);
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
        1.2,
        0.5,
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
