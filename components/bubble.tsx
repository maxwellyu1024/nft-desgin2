"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"
import { OrbitControls } from "three/addons/controls/OrbitControls.js"

// Fresnel Shader - 实现气泡的折射和反射效果
const FresnelShader = {
  uniforms: {
    mRefractionRatio: { value: 1.02 },
    mFresnelBias: { value: 0.1 },
    mFresnelPower: { value: 2.0 },
    mFresnelScale: { value: 1.0 },
    tCube: { value: null },
  },

  vertexShader: /* glsl */ `
    uniform float mRefractionRatio;
    uniform float mFresnelBias;
    uniform float mFresnelScale;
    uniform float mFresnelPower;

    varying vec3 vReflect;
    varying vec3 vRefract[3];
    varying float vReflectionFactor;

    void main() {
      vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
      vec4 worldPosition = modelMatrix * vec4( position, 1.0 );

      vec3 worldNormal = normalize( mat3( modelMatrix[0].xyz, modelMatrix[1].xyz, modelMatrix[2].xyz ) * normal );

      vec3 I = worldPosition.xyz - cameraPosition;

      vReflect = reflect( I, worldNormal );
      vRefract[0] = refract( normalize( I ), worldNormal, mRefractionRatio );
      vRefract[1] = refract( normalize( I ), worldNormal, mRefractionRatio * 0.99 );
      vRefract[2] = refract( normalize( I ), worldNormal, mRefractionRatio * 0.98 );
      vReflectionFactor = mFresnelBias + mFresnelScale * pow( 1.0 + dot( normalize( I ), worldNormal ), mFresnelPower );

      gl_Position = projectionMatrix * mvPosition;
    }
  `,

  fragmentShader: /* glsl */ `
    uniform samplerCube tCube;

    varying vec3 vReflect;
    varying vec3 vRefract[3];
    varying float vReflectionFactor;

    void main() {
      vec4 reflectedColor = textureCube( tCube, vec3( -vReflect.x, vReflect.yz ) );
      vec4 refractedColor = vec4( 1.0 );

      refractedColor.r = textureCube( tCube, vec3( -vRefract[0].x, vRefract[0].yz ) ).r;
      refractedColor.g = textureCube( tCube, vec3( -vRefract[1].x, vRefract[1].yz ) ).g;
      refractedColor.b = textureCube( tCube, vec3( -vRefract[2].x, vRefract[2].yz ) ).b;

      gl_FragColor = mix( refractedColor, reflectedColor, clamp( vReflectionFactor, 0.0, 1.0 ) );
    }
  `,
}

export function Bubble() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let animationId: number
    let cleanup: (() => void) | undefined

    const init = () => {
      const w = container.clientWidth
      const h = container.clientHeight
      const aspect = w / h

      // 场景
      const scene = new THREE.Scene()
      scene.background = new THREE.Color(0x1a1a2e)

      const camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 20000)
      camera.position.set(0, 150, 400)
      scene.add(camera)

      const renderer = new THREE.WebGLRenderer({ antialias: true })
      renderer.setSize(w, h)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      container.appendChild(renderer.domElement)

      // 控制器
      const controls = new OrbitControls(camera, renderer.domElement)
      controls.enableDamping = true
      controls.dampingFactor = 0.05

      // 灯光
      const light = new THREE.PointLight(0xffffff, 2, 1000)
      light.position.set(0, 250, 0)
      scene.add(light)

      const ambientLight = new THREE.AmbientLight(0x404040, 0.5)
      scene.add(ambientLight)

      // 创建渐变背景环境
      const gradientTexture = createGradientTexture()
      scene.background = gradientTexture

      // 创建简单的天空盒
      const cubeRenderTarget = new THREE.WebGLCubeRenderTarget(512, {
        format: THREE.RGBAFormat,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
      })

      // CubeCamera 用于捕获环境
      const cubeCamera = new THREE.CubeCamera(0.1, 5000, cubeRenderTarget)
      scene.add(cubeCamera)

      // 创建彩色背景球（提供折射内容）
      const bgGeometry = new THREE.SphereGeometry(3000, 32, 32)
      const bgMaterial = new THREE.ShaderMaterial({
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vPosition;
          void main() {
            vUv = uv;
            vPosition = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          varying vec2 vUv;
          varying vec3 vPosition;

          void main() {
            vec3 color1 = vec3(0.1, 0.1, 0.3);
            vec3 color2 = vec3(0.5, 0.2, 0.8);
            vec3 color3 = vec3(0.2, 0.6, 0.9);

            float pattern = sin(vPosition.x * 0.002 + uTime * 0.5) *
                           cos(vPosition.y * 0.002 + uTime * 0.3) *
                           sin(vPosition.z * 0.002 + uTime * 0.4);

            vec3 color = mix(color1, color2, vUv.y);
            color = mix(color, color3, pattern * 0.5 + 0.5);

            gl_FragColor = vec4(color, 1.0);
          }
        `,
        uniforms: {
          uTime: { value: 0 },
        },
        side: THREE.BackSide,
      })
      const bgSphere = new THREE.Mesh(bgGeometry, bgMaterial)
      scene.add(bgSphere)

      // 创建多个气泡
      interface Bubble {
        mesh: THREE.Mesh
        velocity: THREE.Vector3
        amplitude: number
        frequency: number
        phase: number
      }

      const bubbles: Bubble[] = []

      // 创建 8 个气泡
      for (let i = 0; i < 8; i++) {
        const size = Math.random() * 60 + 40
        const sphereGeometry = new THREE.SphereGeometry(size, 64, 32)

        // 为每个气泡创建独立的材质
        const bubbleMaterial = new THREE.ShaderMaterial({
          uniforms: {
            mRefractionRatio: { value: 1.02 },
            mFresnelBias: { value: 0.1 },
            mFresnelPower: { value: 2.0 },
            mFresnelScale: { value: 1.0 },
            tCube: { value: cubeCamera.renderTarget.texture },
          },
          vertexShader: FresnelShader.vertexShader,
          fragmentShader: FresnelShader.fragmentShader,
        })

        const bubble = new THREE.Mesh(sphereGeometry, bubbleMaterial)

        // 随机位置
        const angle = (i / 8) * Math.PI * 2
        const radius = 200 + Math.random() * 100
        bubble.position.set(
          Math.cos(angle) * radius,
          Math.random() * 200 - 100,
          Math.sin(angle) * radius
        )

        scene.add(bubble)

        bubbles.push({
          mesh: bubble,
          velocity: new THREE.Vector3(
            (Math.random() - 0.5) * 0.5,
            Math.random() * 0.3 + 0.2,
            (Math.random() - 0.5) * 0.5
          ),
          amplitude: Math.random() * 20 + 10,
          frequency: Math.random() * 0.5 + 0.5,
          phase: Math.random() * Math.PI * 2,
        })
      }

      // 动画
      const clock = new THREE.Clock()

      const animate = () => {
        animationId = requestAnimationFrame(animate)
        const elapsed = clock.getElapsedTime()

        // 更新背景
        bgMaterial.uniforms.uTime.value = elapsed

        // 更新气泡位置
        bubbles.forEach((bubbleData) => {
          const bubble = bubbleData.mesh

          // 上升运动
          bubble.position.y += bubbleData.velocity.y

          // 左右摆动
          bubble.position.x +=
            Math.sin(elapsed * bubbleData.frequency + bubbleData.phase) *
            bubbleData.amplitude * 0.01

          // 前后摆动
          bubble.position.z +=
            Math.cos(elapsed * bubbleData.frequency * 0.8 + bubbleData.phase) *
            bubbleData.amplitude * 0.01

          // 边界检查 - 循环
          if (bubble.position.y > 400) {
            bubble.position.y = -400
            bubble.position.x = (Math.random() - 0.5) * 400
            bubble.position.z = (Math.random() - 0.5) * 400
          }

          // 缓慢旋转
          bubble.rotation.x += 0.001
          bubble.rotation.y += 0.002
        })

        // 更新 CubeCamera（隐藏所有气泡，只捕获背景）
        bubbles.forEach((b) => (b.mesh.visible = false))
        cubeCamera.update(renderer, scene)
        bubbles.forEach((b) => (b.mesh.visible = true))

        controls.update()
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

      cleanup = () => {
        window.removeEventListener("resize", handleResize)
        cancelAnimationFrame(animationId)

        bubbles.forEach((b) => {
          b.mesh.geometry.dispose()
          if (b.mesh.material instanceof THREE.Material) {
            b.mesh.material.dispose()
          }
        })

        bgMaterial.dispose()
        bgGeometry.dispose()
        cubeRenderTarget.dispose()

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

// 创建渐变纹理
function createGradientTexture() {
  const size = 512
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size

  const context = canvas.getContext("2d")!
  const gradient = context.createLinearGradient(0, 0, 0, size)
  gradient.addColorStop(0, "#1a1a2e")
  gradient.addColorStop(0.5, "#16213e")
  gradient.addColorStop(1, "#0f3460")

  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)

  const texture = new THREE.CanvasTexture(canvas)
  return texture
}
