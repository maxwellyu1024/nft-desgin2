"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"
import { OrbitControls } from "three/addons/controls/OrbitControls.js"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js"
import { RGBELoader } from "three/addons/loaders/RGBELoader.js"
import {
  BloomEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
  SMAAPreset,
  SMAAEffect,
  ChromaticAberrationEffect,
  HueSaturationEffect,
} from "postprocessing"

export function CyberpunkScene() {
  const containerRef = useRef<HTMLDivElement>(null)
  const cursorRef = useRef(new THREE.Vector3())
  const lerpedPositionRef = useRef(new THREE.Vector3())

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let animationId: number
    let cleanup: (() => void) | undefined

    const init = async () => {
      const w = container.clientWidth
      const h = container.clientHeight

      // 场景
      const scene = new THREE.Scene()
      scene.background = new THREE.Color(0x000000)

      // 渲染器
      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
      })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.setSize(w, h)
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.toneMapping = THREE.LinearToneMapping
      container.appendChild(renderer.domElement)

      // 相机
      const camera = new THREE.PerspectiveCamera(45, w / h, 1, 100)
      camera.position.set(0, 3, 9)
      const cameraGroup = new THREE.Group()
      cameraGroup.add(camera)
      scene.add(cameraGroup)

      // 灯光
      const light = new THREE.PointLight(0xffff00, 1, 100)
      light.position.set(-3, 0, 8)
      scene.add(light)

      // 控制器
      const controls = new OrbitControls(camera, renderer.domElement)
      controls.target.set(0, 2.2, 0)
      controls.autoRotate = true
      controls.enableDamping = true

      // 加载环境贴图
      const rgbeLoader = new RGBELoader()
      try {
        const texture = await rgbeLoader.loadAsync("/assets/envmap.hdr")
        texture.mapping = THREE.EquirectangularReflectionMapping
        scene.environment = texture
      } catch (error) {
        console.warn("Failed to load HDR environment:", error)
      }

      // 加载 GLTF 模型
      const dracoLoader = new DRACOLoader()
      const loader = new GLTFLoader()
      dracoLoader.setDecoderPath("https://www.gstatic.com/draco/v1/decoders/")
      dracoLoader.setDecoderConfig({ type: "js" })
      loader.setDRACOLoader(dracoLoader)

      try {
        const gltf = await loader.loadAsync("/assets/model/cyberpunk_model.glb")
        scene.add(gltf.scene)
      } catch (error) {
        console.warn("Failed to load model:", error)
      }

      // 后期处理
      const composer = new EffectComposer(renderer)
      composer.addPass(new RenderPass(scene, camera))

      const bloom = new BloomEffect({
        intensity: 1.9,
        mipmapBlur: true,
        luminanceThreshold: 0.1,
        radius: 1.1,
      })

      const bloom2 = new BloomEffect({
        intensity: 3.2,
        mipmapBlur: true,
        luminanceThreshold: 0.1,
        radius: 0.5,
      })

      const bloom3 = new BloomEffect({
        intensity: 1.2,
        mipmapBlur: true,
        luminanceThreshold: 0.1,
        radius: 0.5,
      })

      const smaaEffect = new SMAAEffect({ preset: SMAAPreset.ULTRA })

      const chromaticAberration = new ChromaticAberrationEffect({
        offset: new THREE.Vector2(0.002, 0.02),
        radialModulation: true,
        modulationOffset: 0.7,
      })

      const hueSaturationEffect = new HueSaturationEffect({
        hue: -0.1,
        saturation: 0.25,
      })

      composer.addPass(new EffectPass(camera, bloom, bloom2, bloom3, smaaEffect))
      composer.addPass(new EffectPass(camera, chromaticAberration, hueSaturationEffect))

      // 鼠标交互
      const cursor = cursorRef.current
      const lerpedPosition = lerpedPositionRef.current

      const handleMouseMove = (event: MouseEvent) => {
        cursor.x = event.clientX / window.innerWidth - 0.5
        cursor.y = event.clientY / window.innerHeight - 0.5
      }

      document.addEventListener("mousemove", handleMouseMove, false)

      // 渲染循环
      const animate = () => {
        animationId = requestAnimationFrame(animate)

        lerpedPosition.lerp(cursor, 0.01)
        controls.update()

        cameraGroup.position.y = lerpedPosition.y * 8
        light.position.x = -lerpedPosition.x * 50
        light.position.y = lerpedPosition.y * 60

        composer.render()
      }

      animate()

      // 窗口调整
      const handleResize = () => {
        const w = container.clientWidth
        const h = container.clientHeight
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        renderer.setSize(w, h)
        composer.setSize(w, h)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      }
      window.addEventListener("resize", handleResize)

      cleanup = () => {
        window.removeEventListener("resize", handleResize)
        document.removeEventListener("mousemove", handleMouseMove)
        cancelAnimationFrame(animationId)
        controls.dispose()
        composer.dispose()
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
