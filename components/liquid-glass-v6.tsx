"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js"

// neon-nebula-v3 背景 shader
const bgFragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec2 uResolution;
  varying vec2 vUv;

  vec2 hash(vec2 p) {
    p = vec2(
      dot(p, vec2(127.1, 311.7)),
      dot(p, vec2(269.5, 183.3))
    );
    return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
  }

  float noise(vec2 p) {
    const float K1 = 0.366025404;
    const float K2 = 0.211324865;

    vec2 i = floor(p + (p.x + p.y) * K1);
    vec2 a = p - i + (i.x + i.y) * K2;
    float m = step(a.y, a.x);
    vec2 o = vec2(m, 1.0 - m);
    vec2 b = a - o + K2;
    vec2 c = a - 1.0 + 2.0 * K2;

    vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
    vec3 n = h * h * h * h * vec3(
      dot(a, hash(i + 0.0)),
      dot(b, hash(i + o)),
      dot(c, hash(i + 1.0))
    );

    return dot(n, vec3(70.0));
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    float frequency = 1.0;
    for (int i = 0; i < 6; i++) {
      value += amplitude * noise(p * frequency);
      frequency *= 2.0;
      amplitude *= 0.5;
    }
    return value;
  }

  float domainWarp(vec2 p, float t) {
    vec2 q = vec2(
      fbm(p + vec2(1.7, 9.2) + t * 0.25),
      fbm(p + vec2(8.3, 2.8) + t * 0.18)
    );
    vec2 r = vec2(
      fbm(p + 3.5 * q + vec2(5.2, 1.3) + t * 0.12),
      fbm(p + 3.5 * q + vec2(2.8, 7.1) + t * 0.10)
    );
    return fbm(p + 3.5 * r);
  }

  float domainWarp2(vec2 p, float t) {
    vec2 q = vec2(
      fbm(p + vec2(4.1, 6.8) + t * 0.20),
      fbm(p + vec2(3.5, 1.2) + t * 0.28)
    );
    vec2 r = vec2(
      fbm(p + 3.0 * q + vec2(9.1, 4.7) + t * 0.08),
      fbm(p + 3.0 * q + vec2(0.3, 6.5) + t * 0.14)
    );
    return fbm(p + 3.0 * r);
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / uResolution.y;
    vec2 p = vec2(uv.x * aspect, uv.y) * 2.5;

    float t = uTime * 0.12;

    float f1 = domainWarp(p, t);
    float f2 = domainWarp2(p * 0.8 + vec2(3.0), t * 1.1);
    float f  = f1 * 0.6 + f2 * 0.4;

    vec3 deepBlack = vec3(0.01, 0.005, 0.03);
    vec3 deepPurple = vec3(0.05, 0.02, 0.12);

    vec3 hotPink = vec3(1.0, 0.08, 0.58);
    vec3 orange = vec3(1.0, 0.5, 0.1);
    vec3 yellow = vec3(1.0, 0.95, 0.2);
    vec3 green = vec3(0.2, 1.0, 0.4);
    vec3 cyan = vec3(0.0, 0.95, 0.95);
    vec3 blue = vec3(0.3, 0.5, 1.0);
    vec3 purple = vec3(0.6, 0.2, 1.0);

    vec3 base = mix(deepBlack, deepPurple, smoothstep(-0.5, 0.6, f));

    float hue = uv.x * 0.3 + uv.y * 0.2 + f * 0.2 + t * 0.08;
    hue = fract(hue);

    vec3 rainbowColor;
    if (hue < 0.14) {
      rainbowColor = mix(hotPink, orange, hue / 0.14);
    } else if (hue < 0.28) {
      rainbowColor = mix(orange, yellow, (hue - 0.14) / 0.14);
    } else if (hue < 0.42) {
      rainbowColor = mix(yellow, green, (hue - 0.28) / 0.14);
    } else if (hue < 0.57) {
      rainbowColor = mix(green, cyan, (hue - 0.42) / 0.15);
    } else if (hue < 0.71) {
      rainbowColor = mix(cyan, blue, (hue - 0.57) / 0.14);
    } else if (hue < 0.85) {
      rainbowColor = mix(blue, purple, (hue - 0.71) / 0.14);
    } else {
      rainbowColor = mix(purple, hotPink, (hue - 0.85) / 0.15);
    }

    float blobMask1 = smoothstep(0.15, 0.55, f1) * smoothstep(0.85, 0.45, f1);
    blobMask1 = pow(blobMask1, 0.8);
    base += rainbowColor * blobMask1 * 0.55;

    float hue2 = fract(hue + 0.5);
    vec3 rainbowColor2;
    if (hue2 < 0.14) {
      rainbowColor2 = mix(hotPink, orange, hue2 / 0.14);
    } else if (hue2 < 0.28) {
      rainbowColor2 = mix(orange, yellow, (hue2 - 0.14) / 0.14);
    } else if (hue2 < 0.42) {
      rainbowColor2 = mix(yellow, green, (hue2 - 0.28) / 0.14);
    } else if (hue2 < 0.57) {
      rainbowColor2 = mix(green, cyan, (hue2 - 0.42) / 0.15);
    } else if (hue2 < 0.71) {
      rainbowColor2 = mix(cyan, blue, (hue2 - 0.57) / 0.14);
    } else if (hue2 < 0.85) {
      rainbowColor2 = mix(blue, purple, (hue2 - 0.71) / 0.14);
    } else {
      rainbowColor2 = mix(purple, hotPink, (hue2 - 0.85) / 0.15);
    }

    float blobMask2 = smoothstep(0.1, 0.5, f2) * smoothstep(0.8, 0.4, f2);
    blobMask2 = pow(blobMask2, 0.9);
    base += rainbowColor2 * blobMask2 * 0.35;

    float overlapMask = blobMask1 * blobMask2;
    base += mix(rainbowColor, rainbowColor2, 0.5) * overlapMask * 0.5;

    float peakGlow = smoothstep(0.55, 0.85, f);
    base += rainbowColor * peakGlow * 0.2;

    float darkMask = 1.0 - smoothstep(-0.3, 0.2, f);
    base += vec3(0.03, 0.01, 0.08) * darkMask * 0.8;

    float lum = dot(base, vec3(0.299, 0.587, 0.114));
    base += vec3(0.02, 0.005, 0.05) * lum * 1.2;

    float dist = length(uv - 0.5);
    float vignette = 1.0 - smoothstep(0.35, 0.9, dist);
    base *= vignette;

    gl_FragColor = vec4(base, 1.0);
  }
`

// 荧光七彩色调色板
const neonColors = [
  new THREE.Color(0xff0080), // 粉红
  new THREE.Color(0xff4000), // 橙红
  new THREE.Color(0xffff00), // 黄色
  new THREE.Color(0x00ff80), // 青绿
  new THREE.Color(0x00ffff), // 青色
  new THREE.Color(0x0080ff), // 蓝色
  new THREE.Color(0x8000ff), // 紫色
  new THREE.Color(0xff00ff), // 洋红
]

export function LiquidGlassV6() {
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

      // 主场景
      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000)
      camera.position.z = 5

      const renderer = new THREE.WebGLRenderer({ antialias: true })
      renderer.setSize(w, h)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.autoClear = false
      container.appendChild(renderer.domElement)

      // 背景场景 (neon-nebula-v3)
      const bgScene = new THREE.Scene()
      const bgCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

      const bgUniforms = {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(w, h) }
      }

      const bgMaterial = new THREE.ShaderMaterial({
        fragmentShader: bgFragmentShader,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        uniforms: bgUniforms
      })

      const bgPlane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMaterial)
      bgScene.add(bgPlane)

      // 物理世界
      const gravity = { x: 0.0, y: 0.0, z: 0.0 }
      const world = new RAPIER.World(gravity)

      const metaOffset = new THREE.Vector3(0.5, 0.5, 0.5)

      // 页面边缘尺寸 - 更大范围
      const edgeX = 4.5 * aspect
      const edgeY = 4.0
      const edgeZ = 0.8

      // 4 大团流体 + 4 个角落，更多粒子，更大尺寸，稍快速度
      const fluidBlobs = [
        { edge: 'top', particles: 12, size: 0.8, speed: 0.08, colorIndex: 0 },
        { edge: 'bottom', particles: 12, size: 0.8, speed: -0.07, colorIndex: 2 },
        { edge: 'left', particles: 10, size: 0.85, speed: 0.09, colorIndex: 4 },
        { edge: 'right', particles: 10, size: 0.85, speed: -0.085, colorIndex: 6 },
        // 四个角落额外的流体
        { edge: 'corner-tl', particles: 6, size: 0.75, speed: 0.06, colorIndex: 1 },
        { edge: 'corner-tr', particles: 6, size: 0.75, speed: -0.055, colorIndex: 3 },
        { edge: 'corner-bl', particles: 6, size: 0.75, speed: 0.065, colorIndex: 5 },
        { edge: 'corner-br', particles: 6, size: 0.75, speed: -0.06, colorIndex: 7 },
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
          const density = 2.0

          let x = 0, y = 0, z = (Math.random() - 0.5) * edgeZ
          const basePos = (i / blob.particles) * 2 - 1

          if (blob.edge === 'top') {
            x = basePos * edgeX
            y = edgeY
          } else if (blob.edge === 'bottom') {
            x = basePos * edgeX
            y = -edgeY
          } else if (blob.edge === 'left') {
            x = -edgeX
            y = basePos * edgeY
          } else if (blob.edge === 'right') {
            x = edgeX
            y = basePos * edgeY
          } else if (blob.edge === 'corner-tl') {
            x = -edgeX * 0.85
            y = edgeY * 0.85
          } else if (blob.edge === 'corner-tr') {
            x = edgeX * 0.85
            y = edgeY * 0.85
          } else if (blob.edge === 'corner-bl') {
            x = -edgeX * 0.85
            y = -edgeY * 0.85
          } else if (blob.edge === 'corner-br') {
            x = edgeX * 0.85
            y = -edgeY * 0.85
          }

          const offset = new THREE.Vector3(
            (Math.random() - 0.5) * 0.6,
            (Math.random() - 0.5) * 0.6,
            (Math.random() - 0.5) * 0.4
          )

          const rigidBodyDesc = RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(x + offset.x, y + offset.y, z)
            .setLinearDamping(2.0) // 稍低阻尼，运动更流畅
            .setAngularDamping(1.5)
          const rigid = world.createRigidBody(rigidBodyDesc)
          const colliderDesc = RAPIER.ColliderDesc.ball(size).setDensity(density)
          world.createCollider(colliderDesc, rigid)

          // 根据位置分配渐变颜色
          const colorIndex = (blob.colorIndex + Math.floor(i * 2 / blob.particles)) % neonColors.length
          const nextColorIndex = (colorIndex + 1) % neonColors.length
          const colorLerp = (i % (blob.particles / 2)) / (blob.particles / 2)
          const color = neonColors[colorIndex].clone().lerp(neonColors[nextColorIndex], colorLerp)

          const update = (time: number) => {
            rigid.resetForces(true)
            const translation = rigid.translation()
            const pos = new THREE.Vector3(translation.x, translation.y, translation.z)

            // 计算目标位置
            let targetX = 0, targetY = 0
            const t = time * blob.speed + basePos * Math.PI

            if (blob.edge === 'top') {
              targetX = Math.sin(t) * edgeX * 0.8
              targetY = edgeY
            } else if (blob.edge === 'bottom') {
              targetX = Math.sin(t) * edgeX * 0.8
              targetY = -edgeY
            } else if (blob.edge === 'left') {
              targetX = -edgeX
              targetY = Math.sin(t) * edgeY * 0.8
            } else if (blob.edge === 'right') {
              targetX = edgeX
              targetY = Math.sin(t) * edgeY * 0.8
            } else if (blob.edge === 'corner-tl') {
              targetX = -edgeX * 0.85 + Math.sin(t * 1.2) * 0.5
              targetY = edgeY * 0.85 + Math.cos(t * 1.2) * 0.5
            } else if (blob.edge === 'corner-tr') {
              targetX = edgeX * 0.85 + Math.sin(t * 1.2) * 0.5
              targetY = edgeY * 0.85 + Math.cos(t * 1.2) * 0.5
            } else if (blob.edge === 'corner-bl') {
              targetX = -edgeX * 0.85 + Math.sin(t * 1.2) * 0.5
              targetY = -edgeY * 0.85 + Math.cos(t * 1.2) * 0.5
            } else if (blob.edge === 'corner-br') {
              targetX = edgeX * 0.85 + Math.sin(t * 1.2) * 0.5
              targetY = -edgeY * 0.85 + Math.cos(t * 1.2) * 0.5
            }

            targetX += offset.x
            targetY += offset.y
            const targetZ = offset.z + Math.sin(time * 0.15 + basePos * 2) * 0.2

            // 稍强的力，运动更快
            const forceStrength = 0.5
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

      // Metaballs - 半透明荧光材质
      const metaMaterial = new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        metalness: 0.2,
        roughness: 0.15,
        transmission: 0.3, // 适度透明
        thickness: 2.0,
        ior: 1.4,
        transparent: true,
        opacity: 0.9,
        emissive: 0x000000, // 让顶点颜色决定发光
        emissiveIntensity: 0,
        envMapIntensity: 0.5,
        clearcoat: 0.3,
        clearcoatRoughness: 0.2,
      })

      const metaballs = new MarchingCubes(
        64,
        metaMaterial,
        true,
        true, // 启用顶点颜色
        80000 // 更多三角形容量
      )
      metaballs.scale.setScalar(7) // 更大比例
      metaballs.isolation = 280 // 更低，流体面积更大
      scene.add(metaballs)

      // 灯光
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
      scene.add(ambientLight)

      const pointLight1 = new THREE.PointLight(0xff00ff, 2.5, 35)
      pointLight1.position.set(6, 6, 6)
      scene.add(pointLight1)

      const pointLight2 = new THREE.PointLight(0x00ffff, 2.5, 35)
      pointLight2.position.set(-6, -6, 6)
      scene.add(pointLight2)

      const pointLight3 = new THREE.PointLight(0xffff00, 2, 30)
      pointLight3.position.set(0, 6, -6)
      scene.add(pointLight3)

      const pointLight4 = new THREE.PointLight(0x00ff80, 2, 30)
      pointLight4.position.set(0, -6, -6)
      scene.add(pointLight4)

      // 动画
      const clock = new THREE.Clock()

      const animate = () => {
        animationId = requestAnimationFrame(animate)
        const elapsed = clock.getElapsedTime()

        bgUniforms.uTime.value = elapsed

        // 物理步进
        world.step()

        // 更新 metaballs
        metaballs.reset()
        const strength = 1.2 // 更强的融合
        const subtract = 4

        bodies.forEach((b) => {
          const pos = b.update(elapsed)
          metaballs.addBall(pos.x, pos.y, pos.z, strength, subtract, b.color)
        })
        metaballs.update()

        // 渲染背景
        renderer.clear()
        renderer.render(bgScene, bgCamera)

        // 渲染流体
        renderer.clearDepth()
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
        bgUniforms.uResolution.value.set(w, h)
      }
      window.addEventListener("resize", handleResize)

      cleanup = () => {
        window.removeEventListener("resize", handleResize)
        cancelAnimationFrame(animationId)
        metaMaterial.dispose()
        bgMaterial.dispose()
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
