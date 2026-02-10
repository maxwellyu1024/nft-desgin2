"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"

// 气泡顶点着色器
const bubbleVertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

// 气泡片段着色器 - 薄膜干涉 + 菲涅尔 + 高光
const bubbleFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uFilmThickness;
  uniform vec3 uLightDir;
  uniform float uRainbowIntensity;

  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  // 薄膜干涉色彩
  vec3 thinFilmInterference(float cosTheta, float thickness) {
    float delta = thickness * cosTheta * 2.0;
    float r = 0.5 + 0.5 * cos(delta * 12.0 + 0.0);
    float g = 0.5 + 0.5 * cos(delta * 12.0 + 2.094);
    float b = 0.5 + 0.5 * cos(delta * 12.0 + 4.189);
    return vec3(r, g, b);
  }

  // 菲涅尔
  float fresnel(vec3 normal, vec3 viewDir, float power) {
    return pow(1.0 - max(dot(normal, viewDir), 0.0), power);
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uLightDir);

    float fres = fresnel(N, V, 2.5);

    float cosTheta = dot(N, V);
    float thickness = uFilmThickness + sin(uTime * 0.5 + vWorldPos.y * 0.3) * 0.15;
    vec3 filmColor = thinFilmInterference(cosTheta, thickness);

    float skyFactor = N.y * 0.5 + 0.5;
    vec3 envColor = mix(
      vec3(0.05, 0.08, 0.15),
      vec3(0.15, 0.2, 0.4),
      skyFactor
    );

    vec3 H = normalize(L + V);
    float spec1 = pow(max(dot(N, H), 0.0), 120.0);
    float spec2 = pow(max(dot(N, H), 0.0), 30.0);

    vec3 L2 = normalize(vec3(-0.5, 0.3, -0.8));
    vec3 H2 = normalize(L2 + V);
    float spec3 = pow(max(dot(N, H2), 0.0), 80.0);

    vec3 baseColor = envColor * 0.3;
    vec3 rainbow = filmColor * uRainbowIntensity * (0.3 + fres * 0.7);
    vec3 specular = vec3(1.0) * (spec1 * 0.9 + spec2 * 0.15 + spec3 * 0.3);

    vec3 color = baseColor + rainbow + specular;

    float alpha = mix(0.06, 0.45, fres) + spec1 * 0.5 + spec2 * 0.1;
    alpha *= uOpacity;

    // 顶部高光斑点
    vec2 highlightPos = vUv - vec2(0.35, 0.72);
    float highlight = exp(-dot(highlightPos, highlightPos) * 30.0) * 0.6;
    color += vec3(highlight);
    alpha += highlight * 0.4;

    // 第二个小高光
    vec2 hl2Pos = vUv - vec2(0.55, 0.62);
    float hl2 = exp(-dot(hl2Pos, hl2Pos) * 80.0) * 0.3;
    color += vec3(hl2);
    alpha += hl2 * 0.2;

    gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
  }
`

// 背景着色器
const bgVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`

const bgFragmentShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  void main() {
    vec2 uv = vUv;

    // 深空渐变
    vec3 col = mix(
      vec3(0.02, 0.02, 0.06),
      vec3(0.06, 0.04, 0.12),
      uv.y
    );

    // 底部光晕
    float glow = exp(-pow((uv.y - 0.1) * 3.0, 2.0)) * 0.04;
    col += vec3(0.1, 0.15, 0.3) * glow;

    // 侧面光晕
    float sideGlow = exp(-pow((uv.x - 0.8) * 2.5, 2.0) - pow((uv.y - 0.6) * 2.0, 2.0)) * 0.025;
    col += vec3(0.2, 0.1, 0.25) * sideGlow;

    // 星星
    for (float i = 0.0; i < 3.0; i++) {
      vec2 gridUv = uv * (80.0 + i * 60.0);
      vec2 gridId = floor(gridUv);
      vec2 gridF = fract(gridUv) - 0.5;

      float h = hash(gridId + i * 100.0);
      if (h > 0.92) {
        float brightness = (h - 0.92) / 0.08;
        float twinkle = 0.6 + 0.4 * sin(uTime * (1.0 + h * 3.0) + h * 50.0);
        float star = exp(-dot(gridF, gridF) * (40.0 + i * 30.0));
        col += vec3(0.8, 0.85, 1.0) * star * brightness * twinkle * 0.6;
      }
    }

    gl_FragColor = vec4(col, 1.0);
  }
`

interface Bubble {
  mesh: THREE.Mesh
  targetScale: number
  currentScale: number
  vx: number
  vy: number
  vz: number
  wobblePhase: number
  wobbleAmp: number
  wobbleSpeed: number
  rotSpeed: number
  life: number
  maxLife: number
  opacity: number
}

export function FloatingBubbles() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const W = container.clientWidth
    const H = container.clientHeight

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    renderer.setSize(W, H)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.sortObjects = true
    container.appendChild(renderer.domElement)

    // Scene & Camera
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 200)
    camera.position.set(0, 0, 18)

    // Background
    const bgUniforms = { uTime: { value: 0 } }
    const bgMaterial = new THREE.ShaderMaterial({
      vertexShader: bgVertexShader,
      fragmentShader: bgFragmentShader,
      uniforms: bgUniforms,
      depthWrite: false,
      depthTest: false,
    })
    const bgQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMaterial)
    bgQuad.frustumCulled = false
    bgQuad.renderOrder = -1000
    const bgScene = new THREE.Scene()
    const bgCamera = new THREE.Camera()
    bgScene.add(bgQuad)

    // Bubble geometry
    const bubbleSphereGeo = new THREE.SphereGeometry(1, 48, 32)
    const activeBubbles: Bubble[] = []

    function createBubbleMaterial() {
      return new THREE.ShaderMaterial({
        vertexShader: bubbleVertexShader,
        fragmentShader: bubbleFragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0 },
          uFilmThickness: { value: 0.8 + Math.random() * 0.8 },
          uLightDir: { value: new THREE.Vector3(0.6, 0.8, 0.5).normalize() },
          uRainbowIntensity: { value: 0.4 + Math.random() * 0.4 },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
      })
    }

    function spawnBubble() {
      const size = 0.3 + Math.random() * 0.8
      const mat = createBubbleMaterial()
      const mesh = new THREE.Mesh(bubbleSphereGeo, mat)

      // 从底部随机位置生成
      const x = (Math.random() - 0.5) * 20
      const y = -12 + Math.random() * 2
      const z = (Math.random() - 0.5) * 8

      mesh.position.set(x, y, z)
      mesh.scale.setScalar(0.01)
      scene.add(mesh)

      activeBubbles.push({
        mesh,
        targetScale: size,
        currentScale: 0.01,
        vx: (Math.random() - 0.5) * 0.02,
        vy: 0.02 + Math.random() * 0.03,
        vz: (Math.random() - 0.5) * 0.01,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleAmp: 0.005 + Math.random() * 0.01,
        wobbleSpeed: 0.02 + Math.random() * 0.03,
        rotSpeed: (Math.random() - 0.5) * 0.01,
        life: 0,
        maxLife: 500 + Math.random() * 400,
        opacity: 0,
      })
    }

    // Animation
    let animationId: number
    const clock = new THREE.Clock()
    let spawnTimer = 0

    const animate = () => {
      animationId = requestAnimationFrame(animate)
      const elapsed = clock.getElapsedTime()

      bgUniforms.uTime.value = elapsed

      // 自动生成气泡
      spawnTimer++
      if (spawnTimer % 15 === 0) {
        spawnBubble()
      }

      // 更新气泡
      for (let i = activeBubbles.length - 1; i >= 0; i--) {
        const b = activeBubbles[i]
        b.life++
        const lifeRatio = b.life / b.maxLife

        // 缩放渐入
        if (b.currentScale < b.targetScale) {
          b.currentScale += (b.targetScale - b.currentScale) * 0.06
        }
        b.mesh.scale.setScalar(b.currentScale)

        // 透明度
        if (lifeRatio < 0.08) {
          b.opacity = lifeRatio / 0.08
        } else if (lifeRatio > 0.75) {
          b.opacity = (1 - lifeRatio) / 0.25
        } else {
          b.opacity = 1
        }

        // 运动
        b.wobblePhase += b.wobbleSpeed
        b.mesh.position.x += b.vx + Math.sin(b.wobblePhase) * b.wobbleAmp
        b.mesh.position.y += b.vy
        b.mesh.position.z += Math.cos(b.wobblePhase * 0.7) * b.wobbleAmp * 0.5
        b.mesh.rotation.y += b.rotSpeed

        // 减速
        b.vy *= 0.9995
        b.vx *= 0.999

        // 更新 uniforms
        const mat = b.mesh.material as THREE.ShaderMaterial
        mat.uniforms.uTime.value = elapsed
        mat.uniforms.uOpacity.value = b.opacity

        // 移除
        if (b.life >= b.maxLife || b.mesh.position.y > 15) {
          scene.remove(b.mesh)
          mat.dispose()
          activeBubbles.splice(i, 1)
        }
      }

      // 相机轻微摇摆
      camera.position.x = Math.sin(elapsed * 0.15) * 0.3
      camera.position.y = Math.cos(elapsed * 0.1) * 0.15
      camera.lookAt(0, 2, 0)

      // 渲染
      renderer.autoClear = false
      renderer.clear()
      renderer.render(bgScene, bgCamera)
      renderer.render(scene, camera)
    }

    animate()

    // Resize
    const handleResize = () => {
      const w = container.clientWidth
      const h = container.clientHeight
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    window.addEventListener("resize", handleResize)

    // Cleanup
    return () => {
      window.removeEventListener("resize", handleResize)
      cancelAnimationFrame(animationId)
      bubbleSphereGeo.dispose()
      bgMaterial.dispose()
      activeBubbles.forEach((b) => {
        ;(b.mesh.material as THREE.ShaderMaterial).dispose()
      })
      renderer.dispose()
      container.removeChild(renderer.domElement)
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
