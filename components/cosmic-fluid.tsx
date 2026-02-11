"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js"
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js"
import { RenderPass } from "three/addons/postprocessing/RenderPass.js"
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js"

// 彩虹渐变色调色板
const rainbowColors = [
  new THREE.Color(0x00ffff), // 青色
  new THREE.Color(0x0080ff), // 蓝色
  new THREE.Color(0x8000ff), // 紫色
  new THREE.Color(0xff00ff), // 洋红
  new THREE.Color(0xff0080), // 粉红
  new THREE.Color(0xff4000), // 橙红
  new THREE.Color(0xffaa00), // 橙黄
  new THREE.Color(0xffff00), // 黄色
]

export function CosmicFluid() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let animationId: number
    let cleanup: (() => void) | undefined

    const init = async () => {
      const RAPIER = await import("@dimforge/rapier3d-compat")
      await RAPIER.init()

      const w = container.clientWidth
      const h = container.clientHeight
      const aspect = w / h

      // 场景
      const scene = new THREE.Scene()
      scene.background = new THREE.Color(0x0a0a1a) // 深蓝黑色
      scene.fog = new THREE.Fog(0x0a0a1a, 5, 20)

      const camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000)
      camera.position.z = 5

      const renderer = new THREE.WebGLRenderer({ antialias: true })
      renderer.setSize(w, h)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.outputColorSpace = THREE.SRGBColorSpace
      container.appendChild(renderer.domElement)

      // 后期处理 - Bloom 发光效果
      const composer = new EffectComposer(renderer)
      const renderPass = new RenderPass(scene, camera)
      composer.addPass(renderPass)

      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(w, h),
        1.5,  // strength
        0.8,  // radius
        0.3   // threshold
      )
      composer.addPass(bloomPass)

      // 星空粒子
      const starsGeometry = new THREE.BufferGeometry()
      const starCount = 2000
      const positions = new Float32Array(starCount * 3)
      const sizes = new Float32Array(starCount)

      for (let i = 0; i < starCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 30
        positions[i * 3 + 1] = (Math.random() - 0.5) * 30
        positions[i * 3 + 2] = (Math.random() - 0.5) * 20 - 5
        sizes[i] = Math.random() * 2 + 0.5
      }

      starsGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      starsGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))

      const starsMaterial = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.05,
        transparent: true,
        opacity: 0.8,
        sizeAttenuation: true,
      })

      const stars = new THREE.Points(starsGeometry, starsMaterial)
      scene.add(stars)

      // 物理世界
      const gravity = { x: 0.0, y: 0.0, z: 0.0 }
      const world = new RAPIER.World(gravity)

      const metaOffset = new THREE.Vector3(0.5, 0.5, 0.5)

      // 页面边缘尺寸
      const edgeX = 5.5 * aspect
      const edgeY = 5.0
      const edgeZ = 1.0

      // 大块流体分布在四周
      const fluidBlobs = [
        { edge: 'top-left', particles: 12, size: 1.4, speed: 0.03, colorIndex: 0 },
        { edge: 'top-right', particles: 12, size: 1.4, speed: -0.025, colorIndex: 2 },
        { edge: 'bottom-left', particles: 12, size: 1.4, speed: 0.035, colorIndex: 4 },
        { edge: 'bottom-right', particles: 12, size: 1.4, speed: -0.03, colorIndex: 6 },
        { edge: 'left-top', particles: 10, size: 1.2, speed: 0.04, colorIndex: 7 },
        { edge: 'left-bottom', particles: 10, size: 1.2, speed: -0.035, colorIndex: 1 },
        { edge: 'right-top', particles: 10, size: 1.2, speed: 0.038, colorIndex: 3 },
        { edge: 'right-bottom', particles: 10, size: 1.2, speed: -0.032, colorIndex: 5 },
      ]

      interface Body {
        rigid: RAPIER.RigidBody
        edge: string
        basePos: number
        size: number
        speed: number
        offset: THREE.Vector3
        color: THREE.Color
        update: (time: number) => { x: number; y: number; z: number }
      }
      const bodies: Body[] = []

      fluidBlobs.forEach((blob) => {
        for (let i = 0; i < blob.particles; i++) {
          const size = blob.size
          const density = 2.5

          let x = 0, y = 0, z = (Math.random() - 0.5) * edgeZ
          const basePos = (i / blob.particles) * 2 - 1

          // 流体定位
          if (blob.edge === 'top-left') {
            x = -edgeX * 0.7 + basePos * 1.5
            y = edgeY * 0.8
          } else if (blob.edge === 'top-right') {
            x = edgeX * 0.7 + basePos * 1.5
            y = edgeY * 0.8
          } else if (blob.edge === 'bottom-left') {
            x = -edgeX * 0.7 + basePos * 1.5
            y = -edgeY * 0.8
          } else if (blob.edge === 'bottom-right') {
            x = edgeX * 0.7 + basePos * 1.5
            y = -edgeY * 0.8
          } else if (blob.edge === 'left-top') {
            x = -edgeX * 0.85
            y = edgeY * 0.4 + basePos * 1.2
          } else if (blob.edge === 'left-bottom') {
            x = -edgeX * 0.85
            y = -edgeY * 0.4 + basePos * 1.2
          } else if (blob.edge === 'right-top') {
            x = edgeX * 0.85
            y = edgeY * 0.4 + basePos * 1.2
          } else if (blob.edge === 'right-bottom') {
            x = edgeX * 0.85
            y = -edgeY * 0.4 + basePos * 1.2
          }

          const offset = new THREE.Vector3(
            (Math.random() - 0.5) * 0.8,
            (Math.random() - 0.5) * 0.8,
            (Math.random() - 0.5) * 0.5
          )

          const rigidBodyDesc = RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(x + offset.x, y + offset.y, z)
            .setLinearDamping(2.5)
            .setAngularDamping(2.0)
          const rigid = world.createRigidBody(rigidBodyDesc)
          const colliderDesc = RAPIER.ColliderDesc.ball(size).setDensity(density)
          world.createCollider(colliderDesc, rigid)

          // 彩虹色渐变
          const colorIndex = (blob.colorIndex + Math.floor(i * 3 / blob.particles)) % rainbowColors.length
          const nextColorIndex = (colorIndex + 1) % rainbowColors.length
          const colorLerp = (i % (blob.particles / 3)) / (blob.particles / 3)
          const color = rainbowColors[colorIndex].clone().lerp(rainbowColors[nextColorIndex], colorLerp)

          const update = (time: number) => {
            rigid.resetForces(true)
            const translation = rigid.translation()
            const pos = new THREE.Vector3(translation.x, translation.y, translation.z)

            // 缓慢波动运动
            let targetX = x + offset.x
            let targetY = y + offset.y
            const t = time * blob.speed + basePos * Math.PI

            if (blob.edge.startsWith('left') || blob.edge.startsWith('right')) {
              targetY += Math.sin(t) * 0.8
            }
            if (blob.edge.includes('top-') || blob.edge.includes('bottom-')) {
              targetX += Math.sin(t) * 0.8
            }

            const targetZ = offset.z + Math.sin(time * 0.08 + basePos * 1.5) * 0.3

            const forceStrength = 0.4
            rigid.addForce({
              x: (targetX - pos.x) * forceStrength,
              y: (targetY - pos.y) * forceStrength,
              z: (targetZ - pos.z) * forceStrength
            }, true)

            const result = pos.multiplyScalar(0.1).add(metaOffset)
            return { x: result.x, y: result.y, z: result.z }
          }

          bodies.push({ rigid, edge: blob.edge, basePos, size, speed: blob.speed, offset, color, update })
        }
      })

      // Metaballs - 发光流体材质
      const metaMaterial = new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        metalness: 0.1,
        roughness: 0.1,
        transmission: 0.2,
        thickness: 2.5,
        ior: 1.5,
        transparent: true,
        opacity: 0.95,
        emissive: 0xffffff,
        emissiveIntensity: 0.4,
        envMapIntensity: 1.0,
        clearcoat: 0.5,
        clearcoatRoughness: 0.1,
      })

      const metaballs = new MarchingCubes(
        80,
        metaMaterial,
        true,
        true,
        120000
      )
      metaballs.scale.setScalar(7.5)
      metaballs.isolation = 180 // 更低，更大的流体块
      scene.add(metaballs)

      // 漂浮几何体装饰
      const geometries = [
        new THREE.TetrahedronGeometry(0.3),
        new THREE.OctahedronGeometry(0.25),
        new THREE.TetrahedronGeometry(0.2),
      ]

      const floatingGems: Array<{ mesh: THREE.Mesh; speed: THREE.Vector3; basePos: THREE.Vector3 }> = []

      for (let i = 0; i < 12; i++) {
        const geom = geometries[Math.floor(Math.random() * geometries.length)]
        const colorIdx = Math.floor(Math.random() * rainbowColors.length)
        const nextColorIdx = (colorIdx + 1) % rainbowColors.length
        const gemColor = rainbowColors[colorIdx].clone().lerp(rainbowColors[nextColorIdx], Math.random())

        const gemMaterial = new THREE.MeshPhysicalMaterial({
          color: gemColor,
          metalness: 0.2,
          roughness: 0.15,
          transmission: 0.5,
          thickness: 0.5,
          ior: 1.8,
          transparent: true,
          opacity: 0.8,
          emissive: gemColor,
          emissiveIntensity: 0.3,
          clearcoat: 0.8,
          clearcoatRoughness: 0.1,
        })

        const gem = new THREE.Mesh(geom, gemMaterial)

        // 随机位置（避开中心区域）
        let x = (Math.random() - 0.5) * 10 * aspect
        let y = (Math.random() - 0.5) * 10

        // 确保在流体之间的空隙
        if (Math.abs(x) < 2 * aspect && Math.abs(y) < 2) {
          x *= 1.5
          y *= 1.5
        }

        gem.position.set(x, y, (Math.random() - 0.5) * 3)
        gem.rotation.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        )

        scene.add(gem)

        floatingGems.push({
          mesh: gem,
          speed: new THREE.Vector3(
            (Math.random() - 0.5) * 0.002,
            (Math.random() - 0.5) * 0.002,
            (Math.random() - 0.5) * 0.001
          ),
          basePos: gem.position.clone()
        })
      }

      // 灯光
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.4)
      scene.add(ambientLight)

      const pointLight1 = new THREE.PointLight(0x00ffff, 3, 40)
      pointLight1.position.set(-8, 8, 8)
      scene.add(pointLight1)

      const pointLight2 = new THREE.PointLight(0xff00ff, 3, 40)
      pointLight2.position.set(8, -8, 8)
      scene.add(pointLight2)

      const pointLight3 = new THREE.PointLight(0xffff00, 2.5, 35)
      pointLight3.position.set(0, 8, -8)
      scene.add(pointLight3)

      // 动画
      const clock = new THREE.Clock()

      const animate = () => {
        animationId = requestAnimationFrame(animate)
        const elapsed = clock.getElapsedTime()

        // 星星闪烁
        const starPositions = starsGeometry.attributes.position.array as Float32Array
        for (let i = 0; i < starCount; i++) {
          const i3 = i * 3
          starPositions[i3 + 2] += 0.002
          if (starPositions[i3 + 2] > 10) {
            starPositions[i3 + 2] = -10
          }
        }
        starsGeometry.attributes.position.needsUpdate = true

        // 物理步进
        world.step()

        // 更新 metaballs
        metaballs.reset()
        const strength = 1.5
        const subtract = 3

        bodies.forEach((b) => {
          const pos = b.update(elapsed)
          metaballs.addBall(pos.x, pos.y, pos.z, strength, subtract, b.color)
        })
        metaballs.update()

        // 更新漂浮几何体
        floatingGems.forEach((gem) => {
          gem.mesh.rotation.x += gem.speed.x
          gem.mesh.rotation.y += gem.speed.y
          gem.mesh.rotation.z += gem.speed.z

          // 轻微漂浮
          gem.mesh.position.y = gem.basePos.y + Math.sin(elapsed * 0.5 + gem.basePos.x) * 0.2
        })

        // 渲染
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
      }
      window.addEventListener("resize", handleResize)

      cleanup = () => {
        window.removeEventListener("resize", handleResize)
        cancelAnimationFrame(animationId)
        metaMaterial.dispose()
        starsMaterial.dispose()
        starsGeometry.dispose()
        geometries.forEach(g => g.dispose())
        floatingGems.forEach(gem => {
          if (gem.mesh.material instanceof THREE.Material) {
            gem.mesh.material.dispose()
          }
          gem.mesh.geometry.dispose()
        })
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
