"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js"
import { OrbitControls } from "three/addons/controls/OrbitControls.js"
import { UltraHDRLoader } from "three/addons/loaders/UltraHDRLoader.js"

// 颜色调色板 - 与示例一致
const colorPalette = [
  0x0067b1, 0x4e99ce, 0x9bcbeb, 0x55d7e2,
  0xffffff, 0x9ca9b2, 0x4e6676, 0xf69230, 0xf5d81f
]

export function LiquidGlass() {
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

      // 场景设置 - 与示例一致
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

      // OrbitControls - 与示例一致
      const controls = new OrbitControls(camera, renderer.domElement)
      controls.enableDamping = true
      controls.enableZoom = false

      // 加载 UltraHDR 环境贴图 - 与示例一致
      const hdrLoader = new UltraHDRLoader()
      hdrLoader.load('/envs/studio_garden_4k.jpg', (hdr) => {
        hdr.mapping = THREE.EquirectangularReflectionMapping
        scene.background = hdr
        scene.environment = hdr
      }, undefined, (error) => {
        console.warn('HDR 加载失败，使用备用环境:', error)
        // 备用：创建简单渐变背景
        const pmremGenerator = new THREE.PMREMGenerator(renderer)
        const envTexture = pmremGenerator.fromScene(new THREE.Scene()).texture
        scene.environment = envTexture
      })

      // 物理世界 - 与示例一致
      const gravity = { x: 0.0, y: 0.0, z: 0.0 }
      const world = new RAPIER.World(gravity)

      const sceneMiddle = new THREE.Vector3(0, 0, 0)
      const metaOffset = new THREE.Vector3(0.5, 0.5, 0.5)

      // 创建物理球体 - 与示例一致
      const numBodies = 40
      interface Body {
        rigid: RAPIER.RigidBody
        color: THREE.Color
        update: () => { x: number; y: number; z: number }
      }
      const bodies: Body[] = []

      for (let i = 0; i < numBodies; i++) {
        const size = 0.2
        const range = 6
        const density = 0.5

        const x = Math.random() * range - range * 0.5
        const y = Math.random() * range - range * 0.5 + 3
        const z = Math.random() * range - range * 0.5

        const rigidBodyDesc = RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z)
        const rigid = world.createRigidBody(rigidBodyDesc)
        const colliderDesc = RAPIER.ColliderDesc.ball(size).setDensity(density)
        world.createCollider(colliderDesc, rigid)

        const colorHex = colorPalette[Math.floor(Math.random() * colorPalette.length)]
        const color = new THREE.Color(colorHex)

        const update = () => {
          rigid.resetForces(true)
          const translation = rigid.translation()
          const pos = new THREE.Vector3(translation.x, translation.y, translation.z)
          const dir = pos.clone().sub(sceneMiddle).normalize()
          rigid.addForce(dir.multiplyScalar(-0.5), true)
          const result = pos.multiplyScalar(0.1).add(metaOffset)
          return { x: result.x, y: result.y, z: result.z }
        }

        bodies.push({ rigid, color, update })
      }

      // 鼠标交互球 - 与示例一致
      const mouseSize = 0.25
      const mouseGeometry = new THREE.IcosahedronGeometry(mouseSize, 8)
      const mouseMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
      })
      const mouseMesh = new THREE.Mesh(mouseGeometry, mouseMaterial)
      scene.add(mouseMesh)

      const mouseBodyDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 0, 0)
      const mouseRigid = world.createRigidBody(mouseBodyDesc)
      const mouseColliderDesc = RAPIER.ColliderDesc.ball(mouseSize * 6.0)
      world.createCollider(mouseColliderDesc, mouseRigid)

      // Metaballs - 与示例完全一致
      const metaMaterial = new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        transmission: 1.0,
        thickness: 1.0,
        roughness: 0.0,
        metalness: 0.0,
        transparent: true,
      })

      const metaballs = new MarchingCubes(
        96, // resolution
        metaMaterial,
        true, // enableUVs
        true, // enableColors
        90000 // max poly count
      )
      metaballs.scale.setScalar(5)
      metaballs.isolation = 1000
      scene.add(metaballs)

      // 灯光 - 与示例一致
      const hemiLight = new THREE.HemisphereLight(0x00bbff, 0xaa00ff)
      hemiLight.intensity = 0.2
      scene.add(hemiLight)

      // 鼠标交互 - 与示例一致
      const raycaster = new THREE.Raycaster()
      const pointerPos = new THREE.Vector2(0, 0)
      const mousePos = new THREE.Vector3(0, 0, 0)

      const mousePlaneGeo = new THREE.PlaneGeometry(48, 48, 48, 48)
      const mousePlaneMat = new THREE.MeshBasicMaterial({
        wireframe: true,
        color: 0x00ff00,
        transparent: true,
        opacity: 0.0
      })
      const mousePlane = new THREE.Mesh(mousePlaneGeo, mousePlaneMat)
      mousePlane.position.set(0, 0, 0.2)
      scene.add(mousePlane)

      const handleMouseMove = (evt: MouseEvent) => {
        pointerPos.set(
          (evt.clientX / window.innerWidth) * 2 - 1,
          -(evt.clientY / window.innerHeight) * 2 + 1
        )
      }
      window.addEventListener("mousemove", handleMouseMove)

      // 触摸支持
      const handleTouchMove = (evt: TouchEvent) => {
        if (evt.touches.length > 0) {
          pointerPos.set(
            (evt.touches[0].clientX / window.innerWidth) * 2 - 1,
            -(evt.touches[0].clientY / window.innerHeight) * 2 + 1
          )
        }
      }
      window.addEventListener("touchmove", handleTouchMove)

      const cameraDirection = new THREE.Vector3()

      const handleRaycast = () => {
        // 让鼠标平面朝向相机
        camera.getWorldDirection(cameraDirection)
        cameraDirection.multiplyScalar(-1)
        mousePlane.lookAt(cameraDirection)

        raycaster.setFromCamera(pointerPos, camera)
        const intersects = raycaster.intersectObjects([mousePlane], false)
        if (intersects.length > 0) {
          mousePos.copy(intersects[0].point)
        }
      }

      // 动画循环 - 与示例一致
      const animate = () => {
        animationId = requestAnimationFrame(animate)

        // 物理步进
        world.step()

        // 鼠标交互
        handleRaycast()
        mouseRigid.setTranslation({ x: mousePos.x, y: mousePos.y, z: mousePos.z }, true)
        const mouseTranslation = mouseRigid.translation()
        mouseMesh.position.set(mouseTranslation.x, mouseTranslation.y, mouseTranslation.z)

        // OrbitControls 更新
        controls.update()

        // 更新 metaballs - 与示例一致
        metaballs.reset()
        const strength = 0.5
        const subtract = 10

        bodies.forEach((b) => {
          const pos = b.update()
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
        window.removeEventListener("mousemove", handleMouseMove)
        window.removeEventListener("touchmove", handleTouchMove)
        cancelAnimationFrame(animationId)

        metaMaterial.dispose()
        mouseGeometry.dispose()
        mouseMaterial.dispose()
        mousePlaneGeo.dispose()
        mousePlaneMat.dispose()
        controls.dispose()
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
