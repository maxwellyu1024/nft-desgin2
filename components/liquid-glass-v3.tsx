"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js"
import { UltraHDRLoader } from "three/addons/loaders/UltraHDRLoader.js"

// 颜色调色板
const colorPalette = [
  0x0067b1, 0x4e99ce, 0x9bcbeb, 0x55d7e2,
  0xffffff, 0x9ca9b2, 0xf69230, 0xf5d81f
]

export function LiquidGlassV3() {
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

      const metaOffset = new THREE.Vector3(0.5, 0.5, 0.5)

      // 页面边缘参数（基于相机视锥）
      const edgeDistance = 3.5  // 距离中心的距离
      const moveSpeed = 0.2     // 移动速度

      // 定义几个大块流体的路径点（沿页面边缘）
      // 每个流体块有自己的运动路径
      const fluidBlocks = [
        {
          // 左上角区域
          startAngle: Math.PI * 0.75,
          particles: 8,
          baseSize: 0.35,
          speedMult: 1.0,
          zOffset: 0,
        },
        {
          // 右上角区域
          startAngle: Math.PI * 0.25,
          particles: 10,
          baseSize: 0.3,
          speedMult: 0.8,
          zOffset: 0.5,
        },
        {
          // 右下角区域
          startAngle: -Math.PI * 0.25,
          particles: 7,
          baseSize: 0.38,
          speedMult: 1.2,
          zOffset: -0.3,
        },
        {
          // 左下角区域
          startAngle: -Math.PI * 0.75,
          particles: 9,
          baseSize: 0.32,
          speedMult: 0.9,
          zOffset: 0.2,
        },
      ]

      interface Body {
        rigid: RAPIER.RigidBody
        color: THREE.Color
        blockIndex: number
        localOffset: THREE.Vector3
        strength: number
        update: (time: number) => { x: number; y: number; z: number }
      }
      const bodies: Body[] = []

      // 为每个流体块创建粒子
      fluidBlocks.forEach((block, blockIndex) => {
        for (let i = 0; i < block.particles; i++) {
          const size = block.baseSize + Math.random() * 0.1
          const density = 1.0

          // 初始位置 - 在块的起始位置附近
          const angleOffset = (i / block.particles) * 0.5 - 0.25
          const angle = block.startAngle + angleOffset
          const radiusVar = edgeDistance + (Math.random() - 0.5) * 0.8

          const x = Math.cos(angle) * radiusVar
          const y = Math.sin(angle) * radiusVar * 0.6 // 压扁 Y 轴适应屏幕比例
          const z = block.zOffset + (Math.random() - 0.5) * 0.5

          const rigidBodyDesc = RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z)
          const rigid = world.createRigidBody(rigidBodyDesc)
          const colliderDesc = RAPIER.ColliderDesc.ball(size).setDensity(density)
          world.createCollider(colliderDesc, rigid)

          const colorHex = colorPalette[Math.floor(Math.random() * colorPalette.length)]
          const color = new THREE.Color(colorHex)

          // 粒子在块内的局部偏移
          const localOffset = new THREE.Vector3(
            (Math.random() - 0.5) * 0.3,
            (Math.random() - 0.5) * 0.3,
            (Math.random() - 0.5) * 0.2
          )

          const strength = 0.6 + Math.random() * 0.3 // 较大的 strength 让流体更大块

          const update = (time: number) => {
            rigid.resetForces(true)
            const translation = rigid.translation()
            const pos = new THREE.Vector3(translation.x, translation.y, translation.z)

            // 计算当前块的目标位置（沿边缘缓慢移动）
            const blockAngle = block.startAngle + time * moveSpeed * block.speedMult
            const targetX = Math.cos(blockAngle) * edgeDistance + localOffset.x
            const targetY = Math.sin(blockAngle) * edgeDistance * 0.6 + localOffset.y
            const targetZ = block.zOffset + localOffset.z + Math.sin(time * 0.5 + blockIndex) * 0.2

            // 向目标位置施加力
            const forceStrength = 0.5
            rigid.addForce({
              x: (targetX - pos.x) * forceStrength,
              y: (targetY - pos.y) * forceStrength,
              z: (targetZ - pos.z) * forceStrength * 0.5
            }, true)

            // 块内粒子之间的聚合力（让同一块的粒子靠近）
            const cohesionForce = 0.1
            bodies.forEach(other => {
              if (other.blockIndex === blockIndex && other.rigid !== rigid) {
                const otherPos = other.rigid.translation()
                const diff = new THREE.Vector3(
                  otherPos.x - pos.x,
                  otherPos.y - pos.y,
                  otherPos.z - pos.z
                )
                const dist = diff.length()
                if (dist > 0.3 && dist < 1.5) {
                  diff.normalize().multiplyScalar(cohesionForce)
                  rigid.addForce({ x: diff.x, y: diff.y, z: diff.z }, true)
                }
              }
            })

            // 返回 metaball 坐标
            const result = pos.multiplyScalar(0.1).add(metaOffset)
            return { x: result.x, y: result.y, z: result.z }
          }

          bodies.push({ rigid, color, blockIndex, localOffset, strength, update })
        }
      })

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
      metaballs.isolation = 800 // 降低隔离值让流体更大块
      scene.add(metaballs)

      // 灯光
      const hemiLight = new THREE.HemisphereLight(0x00bbff, 0xaa00ff)
      hemiLight.intensity = 0.2
      scene.add(hemiLight)

      // 动画循环 - 相机固定
      const clock = new THREE.Clock()

      const animate = () => {
        animationId = requestAnimationFrame(animate)

        const elapsed = clock.getElapsedTime()

        // 物理步进
        world.step()

        // 更新 metaballs
        metaballs.reset()
        const subtract = 8 // 降低 subtract 让颜色更亮

        bodies.forEach((b) => {
          const pos = b.update(elapsed)
          metaballs.addBall(pos.x, pos.y, pos.z, b.strength, subtract, b.color)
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
