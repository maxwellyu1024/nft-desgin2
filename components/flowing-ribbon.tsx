"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"

// Vertex Shader - 彩带波动变形
const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uFrequency;
  uniform float uAmplitude;
  uniform float uSpeed;
  uniform float uPhaseOffset;

  varying vec2 vUv;
  varying float vElevation;
  varying float vDistortion;

  // Simplex noise
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0))
      + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }

  void main() {
    vUv = uv;
    vec3 pos = position;
    float t = uTime * uSpeed + uPhaseOffset;

    // 多层波浪变形
    float wave1 = sin(pos.x * uFrequency + t) * uAmplitude;
    float wave2 = sin(pos.x * uFrequency * 1.5 + t * 1.3) * uAmplitude * 0.5;
    float wave3 = cos(pos.x * uFrequency * 0.7 + t * 0.8) * uAmplitude * 0.3;

    // 噪声扰动
    float noise1 = snoise(vec3(pos.x * 0.5, pos.y * 0.5, t * 0.3)) * 0.4;
    float noise2 = snoise(vec3(pos.x * 1.2, pos.y * 0.8, t * 0.2 + 10.0)) * 0.2;

    float elevation = wave1 + wave2 + wave3 + noise1 + noise2;
    pos.y += elevation;

    // 侧向摆动
    pos.z += snoise(vec3(pos.x * 0.8, pos.y * 0.3, t * 0.25 + 5.0)) * 0.3;

    vElevation = elevation;
    vDistortion = noise1;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

// Fragment Shader - 渐变色彩
const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uOpacity;

  varying vec2 vUv;
  varying float vElevation;
  varying float vDistortion;

  void main() {
    // 横向渐变
    float mixFactor = vUv.x;
    float elevInfluence = vElevation * 0.3 + 0.5;

    vec3 color;
    if (mixFactor < 0.5) {
      color = mix(uColorA, uColorB, mixFactor * 2.0);
    } else {
      color = mix(uColorB, uColorC, (mixFactor - 0.5) * 2.0);
    }

    // 扰动产生的亮度变化
    color += vDistortion * 0.08;

    // 边缘渐隐
    float edgeFade = smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.85, vUv.y);

    // 闪烁高光
    float shimmer = pow(max(0.0, sin(vUv.x * 20.0 + uTime * 0.5) * 0.5 + 0.5), 4.0) * 0.15;
    color += shimmer;

    float alpha = uOpacity * edgeFade;

    gl_FragColor = vec4(color, alpha);
  }
`

// 彩带配置
const ribbonConfigs = [
  {
    colorA: new THREE.Color(0x40d4ff), // 青色
    colorB: new THREE.Color(0x7b68ee), // 中紫
    colorC: new THREE.Color(0xda70d6), // 兰花粉
    opacity: 0.35,
    frequency: 1.8,
    amplitude: 0.35,
    speed: 0.4,
    phase: 0.0,
    yOffset: 0.0,
    zOffset: 0.0,
    widthSegs: 256,
    heightSegs: 32,
    scaleY: 0.8,
  },
  {
    colorA: new THREE.Color(0x6ec6ff), // 浅蓝
    colorB: new THREE.Color(0x9370db), // 紫色
    colorC: new THREE.Color(0xff69b4), // 热粉
    opacity: 0.28,
    frequency: 2.2,
    amplitude: 0.3,
    speed: 0.35,
    phase: 1.2,
    yOffset: 0.05,
    zOffset: -0.15,
    widthSegs: 256,
    heightSegs: 32,
    scaleY: 0.7,
  },
  {
    colorA: new THREE.Color(0x87ceeb), // 天蓝
    colorB: new THREE.Color(0x8a5cf5), // 鲜紫
    colorC: new THREE.Color(0xc77dba), // 柔粉
    opacity: 0.22,
    frequency: 1.5,
    amplitude: 0.4,
    speed: 0.45,
    phase: 2.5,
    yOffset: -0.08,
    zOffset: 0.1,
    widthSegs: 256,
    heightSegs: 32,
    scaleY: 0.9,
  },
  {
    colorA: new THREE.Color(0x00bfff), // 深天蓝
    colorB: new THREE.Color(0x6a0dad), // 深紫
    colorC: new THREE.Color(0xe75480), // 深粉
    opacity: 0.18,
    frequency: 2.5,
    amplitude: 0.25,
    speed: 0.5,
    phase: 3.8,
    yOffset: 0.12,
    zOffset: -0.08,
    widthSegs: 256,
    heightSegs: 24,
    scaleY: 0.6,
  },
  {
    colorA: new THREE.Color(0x73c2fb), // 玛雅蓝
    colorB: new THREE.Color(0xb19cd9), // 淡紫
    colorC: new THREE.Color(0xf4a7b9), // 粉彩
    opacity: 0.4,
    frequency: 1.3,
    amplitude: 0.32,
    speed: 0.3,
    phase: 5.0,
    yOffset: -0.15,
    zOffset: 0.2,
    widthSegs: 256,
    heightSegs: 32,
    scaleY: 1.0,
  },
  {
    colorA: new THREE.Color(0x5bcefa), // 跨性别蓝
    colorB: new THREE.Color(0x7851a9), // 皇家紫
    colorC: new THREE.Color(0xd473d4), // 中兰花
    opacity: 0.15,
    frequency: 3.0,
    amplitude: 0.2,
    speed: 0.55,
    phase: 6.5,
    yOffset: 0.2,
    zOffset: -0.25,
    widthSegs: 200,
    heightSegs: 20,
    scaleY: 0.5,
  },
]

export function FlowingRibbon() {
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
      scene.background = new THREE.Color(0xf5eef2) // 淡粉白背景

      const camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 100)
      camera.position.set(0, 0, 5)

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      renderer.setSize(w, h)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      container.appendChild(renderer.domElement)

      // 创建彩带层
      const meshes: THREE.Mesh[] = []

      ribbonConfigs.forEach((cfg) => {
        const geometry = new THREE.PlaneGeometry(
          8,
          1.2 * cfg.scaleY,
          cfg.widthSegs,
          cfg.heightSegs
        )

        const material = new THREE.ShaderMaterial({
          vertexShader,
          fragmentShader,
          uniforms: {
            uTime: { value: 0 },
            uFrequency: { value: cfg.frequency },
            uAmplitude: { value: cfg.amplitude },
            uSpeed: { value: cfg.speed },
            uPhaseOffset: { value: cfg.phase },
            uColorA: { value: cfg.colorA },
            uColorB: { value: cfg.colorB },
            uColorC: { value: cfg.colorC },
            uOpacity: { value: cfg.opacity },
          },
          transparent: true,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.NormalBlending,
        })

        const mesh = new THREE.Mesh(geometry, material)
        mesh.position.y = cfg.yOffset
        mesh.position.z = cfg.zOffset
        scene.add(mesh)
        meshes.push(mesh)
      })

      // 动画
      const clock = new THREE.Clock()

      const animate = () => {
        animationId = requestAnimationFrame(animate)
        const elapsed = clock.getElapsedTime()

        meshes.forEach((mesh) => {
          if (mesh.material instanceof THREE.ShaderMaterial) {
            mesh.material.uniforms.uTime.value = elapsed
          }
        })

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
        meshes.forEach((mesh) => {
          if (mesh.material instanceof THREE.Material) {
            mesh.material.dispose()
          }
          mesh.geometry.dispose()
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
