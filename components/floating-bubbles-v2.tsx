"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"

// 气泡顶点着色器
const bubbleVertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying vec3 vPosition;

  void main() {
    vUv = uv;
    vPosition = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

// 气泡片段着色器 - 基于 Fresnel + 真实气泡参考图的效果
const bubbleFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uLightDir;
  uniform float uFlowSpeed;
  uniform float uFlowAngle;
  uniform vec2 uFlowOffset;
  uniform float uPatternScale;
  uniform float uColorShift;
  uniform float uFresnelBias;
  uniform float uFresnelScale;
  uniform float uFresnelPower;

  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vPosition;

  #define PI 3.14159265359

  // 2D 旋转
  vec2 rotate2D(vec2 p, float angle) {
    float c = cos(angle);
    float s = sin(angle);
    return vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  }

  // 简单哈希
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  // 2D 噪声
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));

    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  // FBM
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.0;
      a *= 0.5;
    }
    return v;
  }

  // 薄膜干涉彩虹色 - 柔和版本
  vec3 thinFilmColor(float thickness, float cosAngle) {
    float delta = thickness * cosAngle;
    vec3 color = vec3(
      0.5 + 0.5 * cos(delta * 4.0 + 0.0),
      0.5 + 0.5 * cos(delta * 4.0 + 2.094),
      0.5 + 0.5 * cos(delta * 4.0 + 4.189)
    );
    float lum = dot(color, vec3(0.299, 0.587, 0.114));
    return mix(vec3(lum), color, 1.4);
  }

  // 模拟环境反射颜色
  vec3 envReflection(vec3 reflectDir) {
    float y = reflectDir.y * 0.5 + 0.5;
    vec3 skyTop = vec3(0.4, 0.6, 0.9);
    vec3 skyBottom = vec3(0.8, 0.85, 0.95);
    vec3 ground = vec3(0.3, 0.35, 0.4);

    if (y > 0.5) {
      return mix(skyBottom, skyTop, (y - 0.5) * 2.0);
    } else {
      return mix(ground, skyBottom, y * 2.0);
    }
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uLightDir);

    // Fresnel 计算
    float fresnelTerm = uFresnelBias + uFresnelScale * pow(1.0 - dot(N, V), uFresnelPower);
    fresnelTerm = clamp(fresnelTerm, 0.0, 1.0);

    // 反射方向
    vec3 reflectDir = reflect(-V, N);

    // 环境反射
    vec3 envColor = envReflection(reflectDir);

    // 球面UV
    float theta = atan(vPosition.z, vPosition.x);
    float phi = acos(clamp(vPosition.y / length(vPosition), -1.0, 1.0));
    vec2 sphereUV = vec2(theta / (2.0 * PI) + 0.5, phi / PI);

    sphereUV = rotate2D(sphereUV - 0.5, uFlowAngle) + 0.5;
    sphereUV += uFlowOffset;

    float flowTime = uTime * uFlowSpeed;

    // 油膜斑块 - 流动方向
    vec2 flowDir1 = rotate2D(vec2(1.0, 0.5), uFlowAngle);
    vec2 flowDir2 = rotate2D(vec2(-0.7, 0.8), uFlowAngle + 1.5);

    // 生成不规则油膜厚度分布
    float n1 = fbm(sphereUV * uPatternScale * 1.5 + flowDir1 * flowTime * 0.25);
    float n2 = fbm(sphereUV * uPatternScale * 2.0 - flowDir2 * flowTime * 0.18 + 10.0);
    float n3 = fbm(sphereUV * uPatternScale * 1.2 + flowTime * 0.12 + 20.0);

    // 油膜厚度变化
    float thickness = n1 * 1.5 + n2 * 1.0 + n3 * 0.8 + uColorShift * 2.0;
    thickness += sin(flowTime * 0.3) * 0.3;

    // 油膜可见区域
    float oilMask = smoothstep(0.35, 0.55, n1);
    oilMask = max(oilMask, smoothstep(0.4, 0.6, n2) * 0.7);
    oilMask *= (0.5 + fresnelTerm * 0.5);

    // 薄膜干涉色
    vec3 filmColor = thinFilmColor(thickness, 0.7 + n1 * 0.3);

    // 边缘彩虹
    float edgeRainbow = smoothstep(0.6, 0.95, fresnelTerm);
    vec3 edgeColor = thinFilmColor(theta / PI + flowTime * 0.2 + uColorShift, 0.5) * edgeRainbow;

    // 高光
    vec2 hl1Pos = vUv - vec2(0.30, 0.75);
    float hl1 = exp(-dot(hl1Pos, hl1Pos) * 40.0) * 0.95;

    vec2 hl2Pos = vUv - vec2(0.50, 0.70);
    float hl2 = exp(-dot(hl2Pos, hl2Pos) * 60.0) * 0.5;

    vec2 hl3Pos = vUv - vec2(0.38, 0.62);
    float hl3 = exp(-dot(hl3Pos, hl3Pos) * 100.0) * 0.3;

    vec3 H = normalize(L + V);
    float specular = pow(max(dot(N, H), 0.0), 256.0) * 0.9;

    float totalHighlight = hl1 + hl2 + hl3 + specular;

    // 组合颜色
    vec3 finalColor = vec3(0.0);

    // 环境反射
    finalColor += envColor * fresnelTerm * 0.15;

    // 油膜彩虹色块
    finalColor += filmColor * oilMask * 0.8;

    // 边缘彩虹
    finalColor += edgeColor * 0.9;

    // 高光
    finalColor += vec3(1.0) * totalHighlight;

    // 透明度
    float alpha = fresnelTerm * 0.4;
    alpha += oilMask * 0.2;
    alpha += edgeRainbow * 0.3;
    alpha += totalHighlight * 0.8;
    alpha = clamp(alpha * uOpacity, 0.0, 0.95);

    gl_FragColor = vec4(finalColor, alpha);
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
  life: number
  maxLife: number
  opacity: number
}

export function FloatingBubblesV2() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const W = container.clientWidth
    const H = container.clientHeight

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(W, H)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)
    renderer.sortObjects = true
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const aspect = W / H
    const viewSize = 12
    const camera = new THREE.OrthographicCamera(
      -viewSize * aspect,
      viewSize * aspect,
      viewSize,
      -viewSize,
      0.1,
      100
    )
    camera.position.set(0, 0, 50)

    const bubbleSphereGeo = new THREE.SphereGeometry(1, 64, 48)
    const activeBubbles: Bubble[] = []
    const MAX_BUBBLES = 20

    function createBubbleMaterial() {
      const flowAngle = Math.random() * Math.PI * 2
      const flowOffsetX = Math.random() * 50
      const flowOffsetY = Math.random() * 50
      const patternScale = 1.2 + Math.random() * 0.8
      const colorShift = Math.random()

      return new THREE.ShaderMaterial({
        vertexShader: bubbleVertexShader,
        fragmentShader: bubbleFragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0 },
          uLightDir: { value: new THREE.Vector3(0.4, 0.8, 0.5).normalize() },
          uFlowSpeed: { value: 0.25 + Math.random() * 0.25 },
          uFlowAngle: { value: flowAngle },
          uFlowOffset: { value: new THREE.Vector2(flowOffsetX, flowOffsetY) },
          uPatternScale: { value: patternScale },
          uColorShift: { value: colorShift },
          uFresnelBias: { value: 0.1 },
          uFresnelScale: { value: 1.0 },
          uFresnelPower: { value: 2.0 + Math.random() * 0.5 },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    }

    function spawnBubble(initialY?: number) {
      if (activeBubbles.length >= MAX_BUBBLES) return

      const size = 0.5 + Math.random() * 1.2
      const mat = createBubbleMaterial()
      const mesh = new THREE.Mesh(bubbleSphereGeo, mat)

      const x = (Math.random() - 0.5) * viewSize * aspect * 2
      const y = initialY !== undefined ? initialY : -viewSize - 1 + Math.random() * 2
      const z = (Math.random() - 0.5) * 5

      mesh.position.set(x, y, z)

      const isInitial = initialY !== undefined
      const initialScale = isInitial ? size : 0.01

      mesh.scale.setScalar(initialScale)
      scene.add(mesh)

      const lifeOffset = isInitial ? Math.random() * 300 : 0

      activeBubbles.push({
        mesh,
        targetScale: size,
        currentScale: initialScale,
        vx: (Math.random() - 0.5) * 0.012,
        vy: 0.012 + Math.random() * 0.02,
        vz: (Math.random() - 0.5) * 0.006,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleAmp: 0.003 + Math.random() * 0.006,
        wobbleSpeed: 0.012 + Math.random() * 0.02,
        life: lifeOffset,
        maxLife: 700 + Math.random() * 600,
        opacity: isInitial ? 1 : 0,
      })
    }

    function initBubbles() {
      const initialCount = 15
      for (let i = 0; i < initialCount; i++) {
        const y = -viewSize + Math.random() * viewSize * 2
        spawnBubble(y)
      }
    }

    initBubbles()

    let animationId: number
    const clock = new THREE.Clock()
    let spawnTimer = 0

    const animate = () => {
      animationId = requestAnimationFrame(animate)
      const elapsed = clock.getElapsedTime()

      spawnTimer++
      if (spawnTimer % 25 === 0 && activeBubbles.length < MAX_BUBBLES) {
        spawnBubble()
      }

      for (let i = activeBubbles.length - 1; i >= 0; i--) {
        const b = activeBubbles[i]
        b.life++
        const lifeRatio = b.life / b.maxLife

        if (b.currentScale < b.targetScale) {
          b.currentScale += (b.targetScale - b.currentScale) * 0.04
        }
        b.mesh.scale.setScalar(b.currentScale)

        if (lifeRatio < 0.1) {
          b.opacity = lifeRatio / 0.1
        } else if (lifeRatio > 0.85) {
          b.opacity = (1 - lifeRatio) / 0.15
        } else {
          b.opacity = 1
        }

        b.wobblePhase += b.wobbleSpeed
        b.mesh.position.x += b.vx + Math.sin(b.wobblePhase) * b.wobbleAmp
        b.mesh.position.y += b.vy
        b.mesh.position.z += Math.cos(b.wobblePhase * 0.7) * b.wobbleAmp * 0.5

        b.vy *= 0.9998
        b.vx *= 0.9995

        const mat = b.mesh.material as THREE.ShaderMaterial
        mat.uniforms.uTime.value = elapsed
        mat.uniforms.uOpacity.value = b.opacity

        if (b.life >= b.maxLife || b.mesh.position.y > viewSize + 2) {
          scene.remove(b.mesh)
          mat.dispose()
          activeBubbles.splice(i, 1)
        }
      }

      camera.lookAt(0, 2, 0)

      renderer.clear()
      renderer.render(scene, camera)
    }

    animate()

    const handleResize = () => {
      const w = container.clientWidth
      const h = container.clientHeight
      const newAspect = w / h
      renderer.setSize(w, h)
      camera.left = -viewSize * newAspect
      camera.right = viewSize * newAspect
      camera.top = viewSize
      camera.bottom = -viewSize
      camera.updateProjectionMatrix()
    }
    window.addEventListener("resize", handleResize)

    return () => {
      window.removeEventListener("resize", handleResize)
      cancelAnimationFrame(animationId)
      bubbleSphereGeo.dispose()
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
