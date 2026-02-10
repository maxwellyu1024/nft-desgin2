"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js"
import { RGBELoader } from "three/addons/loaders/RGBELoader.js"

// 颜色调色板
const colorPalette = [
  0x0067b1, 0x4e99ce, 0x9bcbeb, 0x55d7e2,
  0xffffff, 0x9ca9b2, 0x4e6676, 0xf69230, 0xf5d81f
]

interface PhysicsBody {
  position: THREE.Vector3
  velocity: THREE.Vector3
  color: THREE.Color
  size: number
}

export function LiquidGlass() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let animationId: number
    let RAPIER: typeof import("@dimforge/rapier3d-compat")

    const init = async () => {
      // 动态导入 RAPIER
      RAPIER = await import("@dimforge/rapier3d-compat")
      await RAPIER.init()

      const w = container.clientWidth
      const h = container.clientHeight

      // 场景设置
      const scene = new THREE.Scene()
      scene.backgroundBlurriness = 0.05

      const camera = new THREE.PerspectiveCamera(75, w / h, 0.1, 1000)
      camera.position.z = 5

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      renderer.setSize(w, h)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.outputColorSpace = THREE.SRGBColorSpace
      container.appendChild(renderer.domElement)

      // 创建渐变背景
      const bgGeometry = new THREE.SphereGeometry(50, 32, 32)
      const bgMaterial = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: {
          uTime: { value: 0 }
        },
        vertexShader: `
          varying vec3 vWorldPosition;
          void main() {
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorldPosition = worldPos.xyz;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          varying vec3 vWorldPosition;

          void main() {
            vec3 dir = normalize(vWorldPosition);
            float y = dir.y * 0.5 + 0.5;

            // 渐变颜色
            vec3 topColor = vec3(0.05, 0.08, 0.15);
            vec3 midColor = vec3(0.1, 0.12, 0.2);
            vec3 bottomColor = vec3(0.08, 0.05, 0.12);

            vec3 color;
            if (y > 0.5) {
              color = mix(midColor, topColor, (y - 0.5) * 2.0);
            } else {
              color = mix(bottomColor, midColor, y * 2.0);
            }

            gl_FragColor = vec4(color, 1.0);
          }
        `
      })
      const bgMesh = new THREE.Mesh(bgGeometry, bgMaterial)
      scene.add(bgMesh)

      // 创建环境贴图（用于反射）
      const pmremGenerator = new THREE.PMREMGenerator(renderer)
      pmremGenerator.compileEquirectangularShader()

      // 创建一个简单的环境贴图
      const envScene = new THREE.Scene()
      const envCamera = new THREE.CubeCamera(0.1, 100, new THREE.WebGLCubeRenderTarget(256))

      // 环境光
      const envLight1 = new THREE.PointLight(0x00bbff, 100, 50)
      envLight1.position.set(10, 10, 10)
      envScene.add(envLight1)

      const envLight2 = new THREE.PointLight(0xff00aa, 100, 50)
      envLight2.position.set(-10, -5, 10)
      envScene.add(envLight2)

      const envLight3 = new THREE.PointLight(0xffaa00, 100, 50)
      envLight3.position.set(0, 10, -10)
      envScene.add(envLight3)

      // 渲染环境贴图
      envCamera.position.set(0, 0, 0)
      envCamera.update(renderer, envScene)
      const envMap = pmremGenerator.fromCubemap(envCamera.renderTarget.texture).texture
      scene.environment = envMap

      // 物理世界
      const gravity = { x: 0.0, y: 0.0, z: 0.0 }
      const world = new RAPIER.World(gravity)

      const sceneMiddle = new THREE.Vector3(0, 0, 0)
      const metaOffset = new THREE.Vector3(0.5, 0.5, 0.5)

      // 创建物理球体
      const numBodies = 40
      interface Body {
        rigid: RAPIER.RigidBody
        color: THREE.Color
        update: () => THREE.Vector3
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
          return pos.multiplyScalar(0.1).add(metaOffset)
        }

        bodies.push({ rigid, color, update })
      }

      // 鼠标交互球
      const mouseSize = 0.25
      const mouseGeometry = new THREE.IcosahedronGeometry(mouseSize, 8)
      const mouseMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 0.5
      })
      const mouseMesh = new THREE.Mesh(mouseGeometry, mouseMaterial)
      scene.add(mouseMesh)

      const mouseBodyDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 0, 0)
      const mouseRigid = world.createRigidBody(mouseBodyDesc)
      const mouseColliderDesc = RAPIER.ColliderDesc.ball(mouseSize * 6.0)
      world.createCollider(mouseColliderDesc, mouseRigid)

      // Metaballs (MarchingCubes)
      const metaMaterial = new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        transmission: 1.0,
        thickness: 1.0,
        roughness: 0.0,
        metalness: 0.0,
        transparent: true,
        ior: 1.5,
        envMapIntensity: 1.0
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

      // 灯光
      const hemiLight = new THREE.HemisphereLight(0x00bbff, 0xaa00ff, 0.3)
      scene.add(hemiLight)

      const pointLight1 = new THREE.PointLight(0x00bbff, 2, 20)
      pointLight1.position.set(5, 5, 5)
      scene.add(pointLight1)

      const pointLight2 = new THREE.PointLight(0xff00aa, 2, 20)
      pointLight2.position.set(-5, -3, 5)
      scene.add(pointLight2)

      // 鼠标交互
      const raycaster = new THREE.Raycaster()
      const pointerPos = new THREE.Vector2(0, 0)
      const mousePos = new THREE.Vector3(0, 0, 0)

      const mousePlaneGeo = new THREE.PlaneGeometry(48, 48)
      const mousePlaneMat = new THREE.MeshBasicMaterial({
        visible: false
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
        camera.getWorldDirection(cameraDirection)
        cameraDirection.multiplyScalar(-1)
        mousePlane.lookAt(cameraDirection)

        raycaster.setFromCamera(pointerPos, camera)
        const intersects = raycaster.intersectObjects([mousePlane], false)
        if (intersects.length > 0) {
          mousePos.copy(intersects[0].point)
        }
      }

      // 动画
      const clock = new THREE.Clock()

      const animate = () => {
        animationId = requestAnimationFrame(animate)

        const elapsed = clock.getElapsedTime()
        bgMaterial.uniforms.uTime.value = elapsed

        // 物理步进
        world.step()

        // 鼠标交互
        handleRaycast()
        mouseRigid.setTranslation({ x: mousePos.x, y: mousePos.y, z: mousePos.z }, true)
        const mouseTranslation = mouseRigid.translation()
        mouseMesh.position.set(mouseTranslation.x, mouseTranslation.y, mouseTranslation.z)

        // 更新 metaballs
        metaballs.reset()
        const strength = 0.5
        const subtract = 10

        bodies.forEach((b) => {
          const pos = b.update()
          metaballs.addBall(pos.x, pos.y, pos.z, strength, subtract, b.color)
        })
        metaballs.update()

        // 相机轻微运动
        camera.position.x = Math.sin(elapsed * 0.1) * 0.3
        camera.position.y = Math.cos(elapsed * 0.15) * 0.2
        camera.lookAt(0, 0, 0)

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
      return () => {
        window.removeEventListener("resize", handleResize)
        window.removeEventListener("mousemove", handleMouseMove)
        window.removeEventListener("touchmove", handleTouchMove)
        cancelAnimationFrame(animationId)

        metaMaterial.dispose()
        mouseGeometry.dispose()
        mouseMaterial.dispose()
        bgGeometry.dispose()
        bgMaterial.dispose()
        mousePlaneGeo.dispose()
        mousePlaneMat.dispose()
        pmremGenerator.dispose()
        renderer.dispose()
        container.removeChild(renderer.domElement)
      }
    }

    let cleanup: (() => void) | undefined

    init().then((cleanupFn) => {
      cleanup = cleanupFn
    })

    return () => {
      if (cleanup) cleanup()
      if (animationId) cancelAnimationFrame(animationId)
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
