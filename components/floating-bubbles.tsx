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

// 气泡片段着色器 - 流动七彩油膜效果
const bubbleFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uFilmThickness;
  uniform vec3 uLightDir;
  uniform float uRainbowIntensity;
  uniform float uFlowSpeed;
  uniform float uFlowAngle;      // 流动方向角度
  uniform vec2 uFlowOffset;      // 流动偏移，让每个气泡不同
  uniform float uPatternScale;   // 图案缩放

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

  // 2D 噪声函数
  vec2 hash2(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);

    return mix(mix(dot(hash2(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0)),
                   dot(hash2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
               mix(dot(hash2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
                   dot(hash2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x), u.y);
  }

  // FBM 分形噪声
  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < 5; i++) {
      value += amplitude * noise(p);
      p *= 2.0;
      amplitude *= 0.5;
    }
    return value;
  }

  // 薄膜干涉 - 增强的七彩效果
  vec3 thinFilmInterference(float cosTheta, float thickness, float hueShift) {
    float delta = thickness * cosTheta * 2.0;

    // 七彩渐变 + 色相偏移让每个气泡颜色不同
    float r = 0.5 + 0.5 * cos(delta * 6.0 + hueShift + 0.0);
    float g = 0.5 + 0.5 * cos(delta * 6.0 + hueShift + 2.094);
    float b = 0.5 + 0.5 * cos(delta * 6.0 + hueShift + 4.189);

    vec3 color = vec3(r, g, b);
    float luminance = dot(color, vec3(0.299, 0.587, 0.114));
    color = mix(vec3(luminance), color, 1.6);

    return clamp(color, 0.0, 1.0);
  }

  // 菲涅尔效应
  float fresnel(vec3 normal, vec3 viewDir, float power) {
    return pow(1.0 - max(dot(normal, viewDir), 0.0), power);
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uLightDir);

    // 基于球面位置计算UV，加入旋转角度
    float theta = atan(vPosition.z, vPosition.x);
    float phi = acos(clamp(vPosition.y / length(vPosition), -1.0, 1.0));
    vec2 sphereUV = vec2(theta / (2.0 * PI) + 0.5, phi / PI);

    // 应用旋转，让每个气泡油膜方向不同
    sphereUV = rotate2D(sphereUV - 0.5, uFlowAngle) + 0.5;

    // 加入偏移，让每个气泡图案不同
    sphereUV += uFlowOffset;

    // 流动时间
    float flowTime = uTime * uFlowSpeed;

    // 流动方向向量（每个气泡方向不同）
    vec2 flowDir1 = rotate2D(vec2(1.0, 0.3), uFlowAngle);
    vec2 flowDir2 = rotate2D(vec2(-0.5, 0.8), uFlowAngle + 1.0);
    vec2 flowDir3 = rotate2D(vec2(0.7, -0.6), uFlowAngle + 2.5);

    // 多层流动扭曲 - 不同速度和方向
    float n1 = fbm(sphereUV * uPatternScale * 2.0 + flowDir1 * flowTime * 0.4);
    float n2 = fbm(sphereUV * uPatternScale * 3.0 + flowDir2 * flowTime * 0.3 + 50.0);
    float n3 = fbm(sphereUV * uPatternScale * 4.0 + flowDir3 * flowTime * 0.2 + 100.0);

    // 组合形成不规则流动图案
    vec2 distortion = vec2(
      n1 * 0.3 + n2 * 0.2,
      n2 * 0.25 + n3 * 0.15
    );
    vec2 distortedUV = sphereUV + distortion;

    // 菲涅尔
    float fres = fresnel(N, V, 2.0);

    // 色相偏移（每个气泡颜色基调不同）
    float hueShift = uFlowOffset.x * 6.28;

    // 动态厚度 - 模拟油膜流动，使用扭曲后的UV
    float baseThickness = uFilmThickness;
    float flowNoise = fbm(distortedUV * 3.0 + flowTime * 0.4);
    float flowNoise2 = fbm(distortedUV * 5.0 - flowTime * 0.3 + 30.0);
    float thickness = baseThickness + flowNoise * 0.5 + flowNoise2 * 0.3;

    // 视角相关的厚度变化（减弱，避免同心圆效果）
    float cosTheta = dot(N, V);
    thickness += (1.0 - cosTheta) * 0.2;

    // 计算干涉色 - 加入色相偏移
    vec3 filmColor = thinFilmInterference(cosTheta, thickness, hueShift);

    // 第二层干涉 - 不同的流动方向
    float thickness2 = thickness * 1.2 + fbm(distortedUV * 6.0 + flowDir2 * flowTime * 0.2) * 0.4;
    vec3 filmColor2 = thinFilmInterference(cosTheta * 0.9, thickness2, hueShift + 1.0);

    // 混合两层干涉色
    vec3 rainbow = mix(filmColor, filmColor2, 0.4) * uRainbowIntensity;

    // 边缘增强彩虹效果
    rainbow *= (0.5 + fres * 1.5);

    // 环境反射色
    vec3 envColor = mix(
      vec3(0.1, 0.15, 0.2),
      vec3(0.2, 0.25, 0.35),
      N.y * 0.5 + 0.5
    );

    // 多个高光点
    vec3 H = normalize(L + V);
    float spec1 = pow(max(dot(N, H), 0.0), 150.0);
    float spec2 = pow(max(dot(N, H), 0.0), 40.0);

    vec3 L2 = normalize(vec3(-0.5, 0.5, -0.8));
    vec3 H2 = normalize(L2 + V);
    float spec3 = pow(max(dot(N, H2), 0.0), 100.0);

    vec3 L3 = normalize(vec3(0.3, -0.4, 0.6));
    vec3 H3 = normalize(L3 + V);
    float spec4 = pow(max(dot(N, H3), 0.0), 80.0);

    // 组合颜色
    vec3 baseColor = envColor * 0.15;
    vec3 specular = vec3(1.0) * (spec1 * 1.0 + spec2 * 0.2 + spec3 * 0.4 + spec4 * 0.3);

    vec3 color = baseColor + rainbow + specular;

    // 透明度 - 边缘更不透明，中心更透明
    float alpha = mix(0.08, 0.6, fres) + spec1 * 0.6 + spec2 * 0.15;
    alpha *= uOpacity;

    // 顶部主高光斑点
    vec2 highlightPos = vUv - vec2(0.32, 0.75);
    float highlight = exp(-dot(highlightPos, highlightPos) * 25.0) * 0.7;
    color += vec3(highlight);
    alpha += highlight * 0.5;

    // 第二个小高光
    vec2 hl2Pos = vUv - vec2(0.52, 0.68);
    float hl2 = exp(-dot(hl2Pos, hl2Pos) * 60.0) * 0.35;
    color += vec3(hl2);
    alpha += hl2 * 0.25;

    // 底部微弱反光
    vec2 hl3Pos = vUv - vec2(0.45, 0.25);
    float hl3 = exp(-dot(hl3Pos, hl3Pos) * 40.0) * 0.15;
    color += filmColor * hl3;
    alpha += hl3 * 0.1;

    gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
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

    // Renderer - 透明背景
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(W, H)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)
    renderer.sortObjects = true
    container.appendChild(renderer.domElement)

    // Scene & Camera - 使用正交相机避免透视变形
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

    // Bubble geometry - 高精度球体保持圆形
    const bubbleSphereGeo = new THREE.SphereGeometry(1, 64, 48)
    const activeBubbles: Bubble[] = []
    const MAX_BUBBLES = 20

    function createBubbleMaterial() {
      // 每个气泡随机参数，确保看起来不同
      const flowAngle = Math.random() * Math.PI * 2  // 随机流动方向
      const flowOffsetX = Math.random() * 100        // 随机图案偏移
      const flowOffsetY = Math.random() * 100
      const patternScale = 0.8 + Math.random() * 0.6 // 随机图案大小

      return new THREE.ShaderMaterial({
        vertexShader: bubbleVertexShader,
        fragmentShader: bubbleFragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0 },
          uFilmThickness: { value: 0.5 + Math.random() * 0.6 },
          uLightDir: { value: new THREE.Vector3(0.5, 0.8, 0.6).normalize() },
          uRainbowIntensity: { value: 0.9 + Math.random() * 0.3 },
          uFlowSpeed: { value: 0.4 + Math.random() * 0.4 },
          uFlowAngle: { value: flowAngle },
          uFlowOffset: { value: new THREE.Vector2(flowOffsetX, flowOffsetY) },
          uPatternScale: { value: patternScale },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
      })
    }

    // initialY: 可选，用于初始化时在屏幕不同位置生成气泡
    function spawnBubble(initialY?: number) {
      // 限制最大气泡数量
      if (activeBubbles.length >= MAX_BUBBLES) return

      const size = 0.4 + Math.random() * 1.0
      const mat = createBubbleMaterial()
      const mesh = new THREE.Mesh(bubbleSphereGeo, mat)

      const x = (Math.random() - 0.5) * viewSize * aspect * 2
      // 如果提供了 initialY，使用它；否则从底部生成
      const y = initialY !== undefined ? initialY : -viewSize - 1 + Math.random() * 2
      const z = (Math.random() - 0.5) * 5

      mesh.position.set(x, y, z)

      // 初始化时直接显示完整大小，底部新生气泡从小变大
      const isInitial = initialY !== undefined
      const initialScale = isInitial ? size : 0.01

      mesh.scale.setScalar(initialScale)
      scene.add(mesh)

      // 初始化的气泡根据位置设置已存在的生命周期
      const lifeOffset = isInitial ? Math.random() * 300 : 0

      activeBubbles.push({
        mesh,
        targetScale: size,
        currentScale: initialScale,
        vx: (Math.random() - 0.5) * 0.015,
        vy: 0.015 + Math.random() * 0.025,
        vz: (Math.random() - 0.5) * 0.008,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleAmp: 0.004 + Math.random() * 0.008,
        wobbleSpeed: 0.015 + Math.random() * 0.025,
        rotSpeed: (Math.random() - 0.5) * 0.008,
        life: lifeOffset,
        maxLife: 600 + Math.random() * 500,
        opacity: isInitial ? 1 : 0,
      })
    }

    // 初始化时在屏幕各处生成气泡
    function initBubbles() {
      const initialCount = 15
      for (let i = 0; i < initialCount; i++) {
        // 在屏幕范围内随机分布
        const y = -viewSize + Math.random() * viewSize * 2
        spawnBubble(y)
      }
    }

    // 立即初始化气泡
    initBubbles()

    // Animation
    let animationId: number
    const clock = new THREE.Clock()
    let spawnTimer = 0

    const animate = () => {
      animationId = requestAnimationFrame(animate)
      const elapsed = clock.getElapsedTime()

      // 从底部自动生成气泡（保持数量不超过上限）
      spawnTimer++
      if (spawnTimer % 20 === 0 && activeBubbles.length < MAX_BUBBLES) {
        spawnBubble()
      }

      // 更新气泡
      for (let i = activeBubbles.length - 1; i >= 0; i--) {
        const b = activeBubbles[i]
        b.life++
        const lifeRatio = b.life / b.maxLife

        // 缩放渐入
        if (b.currentScale < b.targetScale) {
          b.currentScale += (b.targetScale - b.currentScale) * 0.05
        }
        b.mesh.scale.setScalar(b.currentScale)

        // 透明度
        if (lifeRatio < 0.1) {
          b.opacity = lifeRatio / 0.1
        } else if (lifeRatio > 0.8) {
          b.opacity = (1 - lifeRatio) / 0.2
        } else {
          b.opacity = 1
        }

        // 运动 - 只移动位置，不旋转，保持圆形
        b.wobblePhase += b.wobbleSpeed
        b.mesh.position.x += b.vx + Math.sin(b.wobblePhase) * b.wobbleAmp
        b.mesh.position.y += b.vy
        b.mesh.position.z += Math.cos(b.wobblePhase * 0.7) * b.wobbleAmp * 0.5

        // 减速
        b.vy *= 0.9998
        b.vx *= 0.9995

        // 更新 uniforms
        const mat = b.mesh.material as THREE.ShaderMaterial
        mat.uniforms.uTime.value = elapsed
        mat.uniforms.uOpacity.value = b.opacity

        // 移除
        if (b.life >= b.maxLife || b.mesh.position.y > viewSize + 2) {
          scene.remove(b.mesh)
          mat.dispose()
          activeBubbles.splice(i, 1)
        }
      }

      // 相机保持固定，避免气泡视觉变形
      camera.lookAt(0, 2, 0)

      // 渲染
      renderer.clear()
      renderer.render(scene, camera)
    }

    animate()

    // Resize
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

    // Cleanup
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
