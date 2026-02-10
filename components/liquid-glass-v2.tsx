"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js"
import { UltraHDRLoader } from "three/addons/loaders/UltraHDRLoader.js"

// 颜色调色板
const colorPalette = [
  0x0067b1, 0x4e99ce, 0x9bcbeb, 0x55d7e2,
  0xffffff, 0x9ca9b2, 0x4e6676, 0xf69230, 0xf5d81f
]

export function LiquidGlassV2() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let animationId: number
    let cleanup: (() => void) | undefined

    const init = async () => {
      // 动态导入 RAPIER
      const RAPIER = await import("@dimforge/rapier3d-compat")
      await RAPIER.init()

      const w = container.clientWidth
      const h = container.clientHeight

      // 场景设置
      const scene = new THREE.Scene()
      scene.backgroundBlurriness = 0.05

      const camera = new THREE.PerspectiveCamera(75, w / h, 0.1, 1000)
      camera.position.z = 5

      const renderer = new THREE.WebGLRenderer({ antialias: true })
      renderer.setSize(w, h)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.outputColorSpace = THREE.SRGBColorSpace
      container.appendChild(renderer.domElement)

      // 加载 UltraHDR 环境贴图
      const hdrLoader = new UltraHDRLoader()
      hdrLoader.load('/envs/studio_garden_4k.jpg', (hdr) => {
        hdr.mapping = THREE.EquirectangularReflectionMapping
        scene.background = hdr
        scene.environment = hdr
      }, undefined, (error) => {
        console.warn('HDR 加载失败:', error)
        const pmremGenerator = new THREE.PMREMGenerator(renderer)
        const envTexture = pmremGenerator.fromScene(new THREE.Scene()).texture
        scene.environment = envTexture
      })

      // 物理世界 - 零重力
      const gravity = { x: 0.0, y: 0.0, z: 0.0 }
      const world = new RAPIER.World(gravity)

      const sceneMiddle = new THREE.Vector3(0, 0, 0)
      const metaOffset = new THREE.Vector3(0.5, 0.5, 0.5)

      // 边缘运动参数
      const orbitRadius = 2.5  // 轨道半径
      const orbitSpeed = 0.3   // 轨道速度

      // 创建物理球体 - 沿边缘分布
      const numBodies = 40
      interface Body {
        rigid: RAPIER.RigidBody
        color: THREE.Color
        angle: number      // 初始角度
        elevation: number  // 仰角
        phaseOffset: number // 相位偏移
        update: (time: number) => { x: number; y: number; z: number }
      }
      const bodies: Body[] = []

      for (let i = 0; i < numBodies; i++) {
        const size = 0.2
        const density = 0.5

        // 初始位置 - 均匀分布在球面边缘
        const angle = (i / numBodies) * Math.PI * 2 + Math.random() * 0.5
        const elevation = (Math.random() - 0.5) * Math.PI * 0.6 // 限制仰角范围
        const phaseOffset = Math.random() * Math.PI * 2

        const x = Math.cos(angle) * Math.cos(elevation) * orbitRadius
        const y = Math.sin(elevation) * orbitRadius * 0.5
        const z = Math.sin(angle) * Math.cos(elevation) * orbitRadius

        const rigidBodyDesc = RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z)
        const rigid = world.createRigidBody(rigidBodyDesc)
        const colliderDesc = RAPIER.ColliderDesc.ball(size).setDensity(density)
        world.createCollider(colliderDesc, rigid)

        const colorHex = colorPalette[Math.floor(Math.random() * colorPalette.length)]
        const color = new THREE.Color(colorHex)

        const update = (time: number) => {
          rigid.resetForces(true)
          const translation = rigid.translation()
          const pos = new THREE.Vector3(translation.x, translation.y, translation.z)

          // 计算当前距离中心的距离
          const dist = pos.length()

          // 1. 向心/离心力 - 保持在轨道半径附近
          const radialDir = pos.clone().normalize()
          const radialForce = (orbitRadius - dist) * 0.8
          rigid.addForce({
            x: radialDir.x * radialForce,
            y: radialDir.y * radialForce * 0.5, // Y 方向力减弱
            z: radialDir.z * radialForce
          }, true)

          // 2. 切向力 - 沿轨道运动
          const tangent = new THREE.Vector3(-pos.z, 0, pos.x).normalize()
          const tangentForce = orbitSpeed * (1 + Math.sin(time * 0.5 + phaseOffset) * 0.3)
          rigid.addForce({
            x: tangent.x * tangentForce,
            y: Math.sin(time * 0.3 + phaseOffset) * 0.1, // 轻微上下波动
            z: tangent.z * tangentForce
          }, true)

          // 3. 轻微的随机扰动
          rigid.addForce({
            x: (Math.random() - 0.5) * 0.02,
            y: (Math.random() - 0.5) * 0.02,
            z: (Math.random() - 0.5) * 0.02
          }, true)

          // 返回 metaball 坐标
          const result = pos.multiplyScalar(0.1).add(metaOffset)
          return { x: result.x, y: result.y, z: result.z }
        }

        bodies.push({ rigid, color, angle, elevation, phaseOffset, update })
      }

      // Metaballs - 玻璃材质
      const metaMaterial = new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        transmission: 1.0,
        thickness: 1.0,
        roughness: 0.0,
        metalness: 0.0,
        transparent: true,
      })

      const metaballs = new MarchingCubes(
        96,
        metaMaterial,
        true,
        true,
        90000
      )
      metaballs.scale.setScalar(5)
      metaballs.isolation = 1000
      scene.add(metaballs)

      // 灯光
      const hemiLight = new THREE.HemisphereLight(0x00bbff, 0xaa00ff)
      hemiLight.intensity = 0.2
      scene.add(hemiLight)

      // 动画循环
      const clock = new THREE.Clock()

      const animate = () => {
        animationId = requestAnimationFrame(animate)

        const elapsed = clock.getElapsedTime()

        // 物理步进
        world.step()

        // 相机缓慢旋转
        camera.position.x = Math.sin(elapsed * 0.15) * 5
        camera.position.z = Math.cos(elapsed * 0.15) * 5
        camera.position.y = Math.sin(elapsed * 0.1) * 1.5
        camera.lookAt(0, 0, 0)

        // 更新 metaballs
        metaballs.reset()
        const strength = 0.5
        const subtract = 10

        bodies.forEach((b) => {
          const pos = b.update(elapsed)
          metaballs.addBall(pos.x, pos.y, pos.z, strength, subtract, b.color)
        })
        metaballs.update()

        renderer.render(scene, camera)
      }

      animate()

      // 窗口调整
      const handleResize = () => {
        const w = container.clientWidth
        const h = container.clientHeight
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        renderer.setSize(w, h)
      }
      window.addEventListener("resize", handleResize)

      // 清理函数
      cleanup = () => {
        window.removeEventListener("resize", handleResize)
        cancelAnimationFrame(animationId)
        metaMaterial.dispose()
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
