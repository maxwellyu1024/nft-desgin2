"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"

export function LavaNeonV2() {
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

      // 正交相机（全屏平面）
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
      camera.position.z = 1

      const renderer = new THREE.WebGLRenderer({ antialias: true })
      renderer.setSize(w, h)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      container.appendChild(renderer.domElement)

      // 加载纹理
      const loader = new THREE.TextureLoader()

      const colorTex = loader.load("/textures/Lava_Color.png")
      const emissiveTex = loader.load("/textures/Lava_EmissiveMask.png")
      const flowTex = loader.load("/textures/Lava_FlowMask.png")

      // 设置纹理重复模式
      ;[colorTex, emissiveTex, flowTex].forEach((tex) => {
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping
      })

      // Shader uniforms
      const uniforms = {
        uTime: { value: 0 },
        uColorMap: { value: colorTex },
        uEmissiveMap: { value: emissiveTex },
        uFlowMap: { value: flowTex },
        uFlowSpeed: { value: 0.1 },
        uDistortion: { value: 0.15 },
        uEmissiveStrength: { value: 3.0 },
      }

      // Shader material - 增强版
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
          uniform sampler2D uColorMap;
          uniform sampler2D uEmissiveMap;
          uniform sampler2D uFlowMap;
          uniform float uFlowSpeed;
          uniform float uDistortion;
          uniform float uEmissiveStrength;

          varying vec2 vUv;

          void main() {
            vec2 uv = vUv;

            // --------------------------
            // 双层流动
            // --------------------------

            vec2 flowUV1 = uv + vec2(uTime * uFlowSpeed * 0.6, uTime * uFlowSpeed * 0.3);
            vec2 flowUV2 = uv - vec2(uTime * uFlowSpeed * 0.2, uTime * uFlowSpeed * 0.7);

            vec3 flow1 = texture2D(uFlowMap, flowUV1).rgb;
            vec3 flow2 = texture2D(uFlowMap, flowUV2 * 1.7).rgb;

            // 混合扰动
            vec2 distortion = (flow1.rg - 0.5) * 0.15 +
                              (flow2.rg - 0.5) * 0.07;

            vec2 distortedUV = uv + distortion;

            // --------------------------
            // 采样颜色与结构
            // --------------------------

            vec3 color = texture2D(uColorMap, distortedUV).rgb;
            float emissiveMask = texture2D(uEmissiveMap, distortedUV).r;

            // --------------------------
            // Blob 结构强化
            // --------------------------

            float blob = smoothstep(0.35, 0.75, emissiveMask);

            // 体积感增强（中心更实）
            float core = pow(blob, 1.8);

            // 边缘发光
            float edgeGlow = smoothstep(0.4, 0.5, blob) - smoothstep(0.7, 0.8, blob);

            // --------------------------
            // 最终颜色计算
            // --------------------------

            vec3 finalColor = color * core * 2.0;
            finalColor += color * edgeGlow * 4.0;

            // 柔和对比度
            finalColor = pow(finalColor, vec3(1.1));

            gl_FragColor = vec4(finalColor * uEmissiveStrength, 1.0);
          }
        `,
      })

      // 创建全屏平面
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
      scene.add(plane)

      // 动画循环
      const clock = new THREE.Clock()

      const animate = () => {
        animationId = requestAnimationFrame(animate)
        const elapsed = clock.getElapsedTime()

        uniforms.uTime.value = elapsed

        renderer.render(scene, camera)
      }

      animate()

      // 窗口调整
      const handleResize = () => {
        const w = container.clientWidth
        const h = container.clientHeight
        renderer.setSize(w, h)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      }
      window.addEventListener("resize", handleResize)

      cleanup = () => {
        window.removeEventListener("resize", handleResize)
        cancelAnimationFrame(animationId)
        material.dispose()
        plane.geometry.dispose()
        colorTex.dispose()
        emissiveTex.dispose()
        flowTex.dispose()
        renderer.dispose()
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
