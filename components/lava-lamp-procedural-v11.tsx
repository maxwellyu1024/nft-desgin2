"use client"

import { useEffect, useRef, useState } from "react"
import * as THREE from "three"
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js"
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js"
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js"

export function LavaLampProceduralV11() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [collapsed, setCollapsed] = useState(false)

  // 参数状态 - 调整默认值
  const [params, setParams] = useState({
    noiseSpeed: 0.15,    // 降低速度（从0.4到0.15）
    noiseScale: 3.5,     // 稍微降低缩放
    noiseHeight: 1.2,    // 增加高度（从0.6到1.2）
    metaball: 0.25,      // 增大metaball（从0.15到0.25）
    discard: 0.4,        // 降低阈值（从0.5到0.4），让流体更容易显示
    antialias: 0.003,
  })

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

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        premultipliedAlpha: false
      })
      renderer.setSize(w, h)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      container.appendChild(renderer.domElement)

      const mouse = new THREE.Vector2(0.5, 0.5)

      const uniforms = {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(w, h) },
        uMouse: { value: mouse },
        uNoiseSpeed: { value: params.noiseSpeed },
        uNoiseScale: { value: params.noiseScale },
        uNoiseHeight: { value: params.noiseHeight },
        uMetaball: { value: params.metaball },
        uDiscardThreshold: { value: params.discard },
        uAntialiasThreshold: { value: params.antialias },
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
          precision mediump float;

          uniform float uTime;
          uniform vec2 uResolution;
          uniform vec2 uMouse;
          uniform float uNoiseSpeed;
          uniform float uMetaball;
          uniform float uDiscardThreshold;
          uniform float uAntialiasThreshold;
          uniform float uNoiseHeight;
          uniform float uNoiseScale;

          varying vec2 vUv;

          // ==================== 3D Simplex Noise ====================
          vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
          vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
          vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
          vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

          float snoise(vec3 v) {
            const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
            const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
            vec3 i  = floor(v + dot(v, C.yyy));
            vec3 x0 = v - i + dot(i, C.xxx);
            vec3 g = step(x0.yzx, x0.xyz);
            vec3 l = 1.0 - g;
            vec3 i1 = min(g.xyz, l.zxy);
            vec3 i2 = max(g.xyz, l.zxy);
            vec3 x1 = x0 - i1 + C.xxx;
            vec3 x2 = x0 - i2 + C.xxx * 2.0;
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
            vec4 x = x_ * ns.x + ns.yyyy;
            vec4 y = y_ * ns.x + ns.yyyy;
            vec4 h = 1.0 - abs(x) - abs(y);
            vec4 b0 = vec4(x.xy, y.xy);
            vec4 b1 = vec4(x.zw, y.zw);
            vec4 s0 = floor(b0) * 2.0 + 1.0;
            vec4 s1 = floor(b1) * 2.0 + 1.0;
            vec4 sh = -step(h, vec4(0.0));
            vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
            vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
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
          vec3 hsb2rgb(in vec3 c) {
            vec3 rgb = clamp(
              abs(mod(c.x * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0,
              0.0, 1.0
            );
            rgb = rgb * rgb * (3.0 - 2.0 * rgb);
            return c.z * mix(vec3(1.0), rgb, c.y);
          }

          void main() {
            float ar = uResolution.x / uResolution.y;
            vec2 pos = vUv;
            pos.y /= ar;
            vec2 mouse = uMouse;
            mouse.y = (1.0 - mouse.y) / ar;

            // 主噪声
            float noise = snoise(vec3(pos * uNoiseScale, uTime * uNoiseSpeed));
            noise = (noise + 1.0) / 2.0;
            float val = noise * uNoiseHeight;

            // 额外的细节噪声层（用于颜色变化）
            float colorNoise = snoise(vec3(pos * uNoiseScale * 1.5, uTime * uNoiseSpeed * 0.7 + 100.0));
            colorNoise = (colorNoise + 1.0) / 2.0;

            // 鼠标 Metaball
            float d = distance(mouse, pos);
            float u = d / (uMetaball + 0.00001);
            float mouseMetaball = u * max(5.0, 10.0 - 25.0 * u);
            mouseMetaball = clamp(1.0 - mouseMetaball, 0.0, 1.0);
            val += mouseMetaball;

            // 抗锯齿
            float alpha = (val - uDiscardThreshold) / uAntialiasThreshold;
            alpha = clamp(alpha, 0.0, 1.0);

            // ==================== 关键改变：局部彩虹渐变 ====================
            // 每个流体blob内部都有七彩颜色，而不是全局渐变

            // 使用噪声值和细节噪声来产生局部颜色变化
            float hue = colorNoise * 2.0 + val * 0.8 + uTime * 0.05;
            hue = fract(hue);

            // 饱和度和亮度也基于流体密度变化，增强体积感
            float saturation = mix(0.7, 0.95, val);
            float brightness = mix(0.6, 0.9, val);

            vec3 color = hsb2rgb(vec3(hue, saturation, brightness));

            gl_FragColor = vec4(color, alpha);
          }
        `,
      })

      const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
      scene.add(plane)

      const handleMouseMove = (e: MouseEvent) => {
        const rect = container.getBoundingClientRect()
        mouse.x = (e.clientX - rect.left) / rect.width
        mouse.y = (e.clientY - rect.top) / rect.height
      }
      container.addEventListener('mousemove', handleMouseMove)

      const composer = new EffectComposer(renderer)
      composer.addPass(new RenderPass(scene, camera))
      const bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 1.4, 0.5, 0.85)
      composer.addPass(bloomPass)

      const clock = new THREE.Clock()
      const animate = () => {
        animationId = requestAnimationFrame(animate)
        uniforms.uTime.value = clock.getElapsedTime()

        uniforms.uNoiseSpeed.value = params.noiseSpeed
        uniforms.uNoiseScale.value = params.noiseScale
        uniforms.uNoiseHeight.value = params.noiseHeight
        uniforms.uMetaball.value = params.metaball
        uniforms.uDiscardThreshold.value = params.discard
        uniforms.uAntialiasThreshold.value = params.antialias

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
      window.addEventListener('resize', handleResize)

      cleanup = () => {
        window.removeEventListener('resize', handleResize)
        container.removeEventListener('mousemove', handleMouseMove)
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
  }, [params])

  return (
    <>
      <div ref={containerRef} className="fixed inset-0 -z-20" aria-hidden="true" />

      {/* 控制面板 */}
      <div
        className={`fixed top-5 left-5 z-10 bg-[rgba(10,10,15,0.85)] backdrop-blur-2xl border border-white/[0.08] rounded-xl shadow-2xl transition-all duration-300 ${
          collapsed ? 'p-3' : 'p-6'
        }`}
        style={{ minWidth: collapsed ? 'auto' : '280px' }}
      >
        <div
          className="flex justify-between items-center cursor-pointer select-none mb-4"
          onClick={() => setCollapsed(!collapsed)}
        >
          <h2 className="text-[11px] font-medium tracking-[2px] uppercase text-white/50">
            PARAMETERS
          </h2>
          <span className={`text-sm text-white/30 transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`}>
            ▲
          </span>
        </div>

        {!collapsed && (
          <div className="space-y-3.5">
            <div>
              <label className="flex justify-between items-center text-[11px] font-light text-white/45 mb-1.5 tracking-wide">
                <span>noise speed</span>
                <span className="text-white/70 font-normal">{params.noiseSpeed.toFixed(2)}</span>
              </label>
              <input
                type="range"
                min="0"
                max="2"
                step="0.01"
                value={params.noiseSpeed}
                onChange={(e) => setParams({ ...params, noiseSpeed: parseFloat(e.target.value) })}
                className="w-full h-[3px] bg-white/[0.08] rounded appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white/80 [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white/20 [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(255,255,255,0.15)] [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:hover:bg-white"
              />
            </div>

            <div>
              <label className="flex justify-between items-center text-[11px] font-light text-white/45 mb-1.5 tracking-wide">
                <span>noise scale</span>
                <span className="text-white/70 font-normal">{params.noiseScale.toFixed(1)}</span>
              </label>
              <input
                type="range"
                min="0.5"
                max="20"
                step="0.1"
                value={params.noiseScale}
                onChange={(e) => setParams({ ...params, noiseScale: parseFloat(e.target.value) })}
                className="w-full h-[3px] bg-white/[0.08] rounded appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white/80 [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white/20 [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(255,255,255,0.15)] [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:hover:bg-white"
              />
            </div>

            <div>
              <label className="flex justify-between items-center text-[11px] font-light text-white/45 mb-1.5 tracking-wide">
                <span>noise height</span>
                <span className="text-white/70 font-normal">{params.noiseHeight.toFixed(2)}</span>
              </label>
              <input
                type="range"
                min="0"
                max="2"
                step="0.01"
                value={params.noiseHeight}
                onChange={(e) => setParams({ ...params, noiseHeight: parseFloat(e.target.value) })}
                className="w-full h-[3px] bg-white/[0.08] rounded appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white/80 [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white/20 [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(255,255,255,0.15)] [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:hover:bg-white"
              />
            </div>

            <div>
              <label className="flex justify-between items-center text-[11px] font-light text-white/45 mb-1.5 tracking-wide">
                <span>metaball size</span>
                <span className="text-white/70 font-normal">{params.metaball.toFixed(3)}</span>
              </label>
              <input
                type="range"
                min="0"
                max="0.5"
                step="0.005"
                value={params.metaball}
                onChange={(e) => setParams({ ...params, metaball: parseFloat(e.target.value) })}
                className="w-full h-[3px] bg-white/[0.08] rounded appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white/80 [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white/20 [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(255,255,255,0.15)] [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:hover:bg-white"
              />
            </div>

            <div>
              <label className="flex justify-between items-center text-[11px] font-light text-white/45 mb-1.5 tracking-wide">
                <span>discard threshold</span>
                <span className="text-white/70 font-normal">{params.discard.toFixed(2)}</span>
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={params.discard}
                onChange={(e) => setParams({ ...params, discard: parseFloat(e.target.value) })}
                className="w-full h-[3px] bg-white/[0.08] rounded appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white/80 [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white/20 [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(255,255,255,0.15)] [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:hover:bg-white"
              />
            </div>

            <div>
              <label className="flex justify-between items-center text-[11px] font-light text-white/45 mb-1.5 tracking-wide">
                <span>antialias</span>
                <span className="text-white/70 font-normal">{params.antialias.toFixed(3)}</span>
              </label>
              <input
                type="range"
                min="0"
                max="0.05"
                step="0.001"
                value={params.antialias}
                onChange={(e) => setParams({ ...params, antialias: parseFloat(e.target.value) })}
                className="w-full h-[3px] bg-white/[0.08] rounded appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white/80 [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white/20 [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(255,255,255,0.15)] [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:hover:bg-white"
              />
            </div>
          </div>
        )}
      </div>
    </>
  )
}
