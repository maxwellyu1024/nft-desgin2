"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"

// Shaders
const basicVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const advectShader = /* glsl */ `
  uniform sampler2D velocity;
  uniform sampler2D advected;
  uniform vec2 gridSize;
  uniform float gridScale;
  uniform float timestep;
  uniform float dissipation;

  vec2 bilerp(sampler2D d, vec2 p) {
    vec4 ij;
    ij.xy = floor(p - 0.5) + 0.5;
    ij.zw = ij.xy + 1.0;
    vec4 uv = ij / gridSize.xyxy;
    vec2 d11 = texture2D(d, uv.xy).xy;
    vec2 d21 = texture2D(d, uv.zy).xy;
    vec2 d12 = texture2D(d, uv.xw).xy;
    vec2 d22 = texture2D(d, uv.zw).xy;
    vec2 a = p - ij.xy;
    return mix(mix(d11, d21, a.x), mix(d12, d22, a.x), a.y);
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / gridSize.xy;
    float scale = 1.0 / gridScale;
    vec2 p = gl_FragCoord.xy - timestep * scale * texture2D(velocity, uv).xy;
    gl_FragColor = vec4(dissipation * bilerp(advected, p), 0.0, 1.0);
  }
`

const divergenceShader = /* glsl */ `
  uniform sampler2D velocity;
  uniform vec2 gridSize;
  uniform float gridScale;

  void main() {
    vec2 uv = gl_FragCoord.xy / gridSize.xy;
    vec2 xOffset = vec2(1.0 / gridSize.x, 0.0);
    vec2 yOffset = vec2(0.0, 1.0 / gridSize.y);
    float vl = texture2D(velocity, uv - xOffset).x;
    float vr = texture2D(velocity, uv + xOffset).x;
    float vb = texture2D(velocity, uv - yOffset).y;
    float vt = texture2D(velocity, uv + yOffset).y;
    float scale = 0.5 / gridScale;
    float divergence = scale * (vr - vl + vt - vb);
    gl_FragColor = vec4(divergence, 0.0, 0.0, 1.0);
  }
`

const jacobiShader = /* glsl */ `
  uniform sampler2D pressure;
  uniform sampler2D divergence;
  uniform vec2 gridSize;
  uniform float alpha;
  uniform float beta;

  void main() {
    vec2 uv = gl_FragCoord.xy / gridSize.xy;
    vec2 xOffset = vec2(1.0 / gridSize.x, 0.0);
    vec2 yOffset = vec2(0.0, 1.0 / gridSize.y);

    float pl = texture2D(pressure, uv - xOffset).x;
    float pr = texture2D(pressure, uv + xOffset).x;
    float pb = texture2D(pressure, uv - yOffset).x;
    float pt = texture2D(pressure, uv + yOffset).x;
    float d = texture2D(divergence, uv).x;

    float result = (pl + pr + pb + pt + alpha * d) / beta;
    gl_FragColor = vec4(result, 0.0, 0.0, 1.0);
  }
`

const gradientShader = /* glsl */ `
  uniform sampler2D pressure;
  uniform sampler2D velocity;
  uniform vec2 gridSize;
  uniform float gridScale;

  void main() {
    vec2 uv = gl_FragCoord.xy / gridSize.xy;
    vec2 xOffset = vec2(1.0 / gridSize.x, 0.0);
    vec2 yOffset = vec2(0.0, 1.0 / gridSize.y);

    float pl = texture2D(pressure, uv - xOffset).x;
    float pr = texture2D(pressure, uv + xOffset).x;
    float pb = texture2D(pressure, uv - yOffset).x;
    float pt = texture2D(pressure, uv + yOffset).x;

    vec2 v = texture2D(velocity, uv).xy;
    float scale = 0.5 / gridScale;
    v -= scale * vec2(pr - pl, pt - pb);

    gl_FragColor = vec4(v, 0.0, 1.0);
  }
`

const splatShader = /* glsl */ `
  uniform sampler2D read;
  uniform vec2 gridSize;
  uniform vec3 color;
  uniform vec2 point;
  uniform float radius;

  float gauss(vec2 p, float r) {
    return exp(-dot(p, p) / r);
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / gridSize.xy;
    vec3 base = texture2D(read, uv).xyz;
    vec2 coord = point.xy - gl_FragCoord.xy;
    vec3 splat = color * gauss(coord, gridSize.x * radius);
    gl_FragColor = vec4(base + splat, 1.0);
  }
`

const displayShader = /* glsl */ `
  uniform sampler2D read;
  uniform vec3 scale;
  uniform vec3 bias;

  varying vec2 vUv;

  void main() {
    vec3 color = texture2D(read, vUv).xyz;
    gl_FragColor = vec4(color * scale + bias, 1.0);
  }
`

interface Slab {
  read: THREE.WebGLRenderTarget
  write: THREE.WebGLRenderTarget
  swap: () => void
}

function createSlab(width: number, height: number): Slab {
  const options = {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.FloatType,
    depthBuffer: false,
    stencilBuffer: false,
  }

  let read = new THREE.WebGLRenderTarget(width, height, options)
  let write = new THREE.WebGLRenderTarget(width, height, options)

  const slab: Slab = {
    get read() { return read },
    get write() { return write },
    swap: () => {
      const temp = read
      read = write
      write = temp
    }
  }

  return slab
}

export function Fluids2D() {
  const containerRef = useRef<HTMLDivElement>(null)
  const mouseRef = useRef({
    down: false,
    px: 0,
    py: 0,
    x: 0,
    y: 0,
    button: 0
  })

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let animationId: number
    let cleanup: (() => void) | undefined

    const init = () => {
      const w = container.clientWidth
      const h = container.clientHeight

      // 设置
      const gridSize = new THREE.Vector2(512, 256)
      const gridScale = 1.0
      const timestep = 1.0
      const dissipation = 0.998

      // 渲染器
      const renderer = new THREE.WebGLRenderer({ antialias: false })
      renderer.setSize(w, h)
      renderer.setPixelRatio(1)
      renderer.autoClear = false
      container.appendChild(renderer.domElement)

      // 场景和相机
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
      const scene = new THREE.Scene()
      const geometry = new THREE.PlaneGeometry(2, 2)

      // Slabs
      const velocity = createSlab(gridSize.x, gridSize.y)
      const density = createSlab(gridSize.x, gridSize.y)
      const divergence = createSlab(gridSize.x, gridSize.y)
      const pressure = createSlab(gridSize.x, gridSize.y)

      // Materials
      const advectMaterial = new THREE.ShaderMaterial({
        vertexShader: basicVertexShader,
        fragmentShader: advectShader,
        uniforms: {
          velocity: { value: null },
          advected: { value: null },
          gridSize: { value: gridSize },
          gridScale: { value: gridScale },
          timestep: { value: timestep },
          dissipation: { value: dissipation }
        }
      })

      const divergenceMaterial = new THREE.ShaderMaterial({
        vertexShader: basicVertexShader,
        fragmentShader: divergenceShader,
        uniforms: {
          velocity: { value: null },
          gridSize: { value: gridSize },
          gridScale: { value: gridScale }
        }
      })

      const jacobiMaterial = new THREE.ShaderMaterial({
        vertexShader: basicVertexShader,
        fragmentShader: jacobiShader,
        uniforms: {
          pressure: { value: null },
          divergence: { value: null },
          gridSize: { value: gridSize },
          alpha: { value: -(gridScale * gridScale) },
          beta: { value: 4.0 }
        }
      })

      const gradientMaterial = new THREE.ShaderMaterial({
        vertexShader: basicVertexShader,
        fragmentShader: gradientShader,
        uniforms: {
          pressure: { value: null },
          velocity: { value: null },
          gridSize: { value: gridSize },
          gridScale: { value: gridScale }
        }
      })

      const splatMaterial = new THREE.ShaderMaterial({
        vertexShader: basicVertexShader,
        fragmentShader: splatShader,
        uniforms: {
          read: { value: null },
          gridSize: { value: gridSize },
          color: { value: new THREE.Vector3() },
          point: { value: new THREE.Vector2() },
          radius: { value: 0.01 }
        }
      })

      const displayMaterial = new THREE.ShaderMaterial({
        vertexShader: basicVertexShader,
        fragmentShader: displayShader,
        uniforms: {
          read: { value: null },
          scale: { value: new THREE.Vector3(1, 1, 1) },
          bias: { value: new THREE.Vector3(0, 0, 0) }
        }
      })

      const quad = new THREE.Mesh(geometry, displayMaterial)
      scene.add(quad)

      // 辅助函数
      function compute(material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget) {
        const oldMaterial = quad.material
        quad.material = material
        renderer.setRenderTarget(target)
        renderer.render(scene, camera)
        quad.material = oldMaterial
      }

      // 自动添加流体源（演示用）
      let autoSplatTime = 0
      const autoSplatInterval = 0.3 // 每0.3秒

      // 求解器步骤
      function step() {
        // 自动添加流体源
        autoSplatTime += 0.016 // 假设 60fps
        if (autoSplatTime > autoSplatInterval) {
          autoSplatTime = 0

          // 随机位置添加染料和力
          const angle = Math.random() * Math.PI * 2
          const radius = Math.min(w, h) * 0.3
          const px = (w / 2 + Math.cos(angle) * radius) / w * gridSize.x
          const py = (h / 2 + Math.sin(angle) * radius) / h * gridSize.y

          // 添加染料
          splatMaterial.uniforms.read.value = density.read.texture
          splatMaterial.uniforms.color.value.set(
            Math.random() * 0.5 + 0.5,
            Math.random() * 0.5 + 0.5,
            Math.random() * 0.5 + 0.5
          )
          splatMaterial.uniforms.point.value.set(px, py)
          splatMaterial.uniforms.radius.value = 0.015
          compute(splatMaterial, density.write)
          density.swap()

          // 添加力
          splatMaterial.uniforms.read.value = velocity.read.texture
          const forceAngle = angle + Math.PI / 2
          splatMaterial.uniforms.color.value.set(
            Math.cos(forceAngle) * 100,
            Math.sin(forceAngle) * 100,
            0
          )
          splatMaterial.uniforms.point.value.set(px, py)
          splatMaterial.uniforms.radius.value = 0.02
          compute(splatMaterial, velocity.write)
          velocity.swap()
        }

        // Advect velocity
        advectMaterial.uniforms.velocity.value = velocity.read.texture
        advectMaterial.uniforms.advected.value = velocity.read.texture
        advectMaterial.uniforms.dissipation.value = 1.0
        compute(advectMaterial, velocity.write)
        velocity.swap()

        // Advect density
        advectMaterial.uniforms.velocity.value = velocity.read.texture
        advectMaterial.uniforms.advected.value = density.read.texture
        advectMaterial.uniforms.dissipation.value = dissipation
        compute(advectMaterial, density.write)
        density.swap()

        // Add forces from mouse
        const mouse = mouseRef.current
        if (mouse.down) {
          const dx = mouse.x - mouse.px
          const dy = mouse.y - mouse.py

          const px = (mouse.x / w) * gridSize.x
          const py = ((h - mouse.y) / h) * gridSize.y

          if (mouse.button === 0) {
            // Left click - add force
            splatMaterial.uniforms.read.value = velocity.read.texture
            splatMaterial.uniforms.color.value.set(dx * 50, -dy * 50, 0)
            splatMaterial.uniforms.point.value.set(px, py)
            compute(splatMaterial, velocity.write)
            velocity.swap()
          } else if (mouse.button === 2) {
            // Right click - add dye
            splatMaterial.uniforms.read.value = density.read.texture
            splatMaterial.uniforms.color.value.set(0.0, 0.6, 0.9)
            splatMaterial.uniforms.point.value.set(px, py)
            compute(splatMaterial, density.write)
            density.swap()
          }

          mouse.px = mouse.x
          mouse.py = mouse.y
        }

        // Compute divergence
        divergenceMaterial.uniforms.velocity.value = velocity.read.texture
        compute(divergenceMaterial, divergence.read)

        // Clear pressure
        renderer.setRenderTarget(pressure.write)
        renderer.clear()
        pressure.swap()

        // Solve pressure (Jacobi iterations)
        for (let i = 0; i < 40; i++) {
          jacobiMaterial.uniforms.pressure.value = pressure.read.texture
          jacobiMaterial.uniforms.divergence.value = divergence.read.texture
          compute(jacobiMaterial, pressure.write)
          pressure.swap()
        }

        // Subtract gradient
        gradientMaterial.uniforms.pressure.value = pressure.read.texture
        gradientMaterial.uniforms.velocity.value = velocity.read.texture
        compute(gradientMaterial, velocity.write)
        velocity.swap()
      }

      // 渲染
      function render() {
        displayMaterial.uniforms.read.value = density.read.texture
        displayMaterial.uniforms.scale.value.set(1, 1, 1)
        displayMaterial.uniforms.bias.value.set(0, 0, 0)
        renderer.setRenderTarget(null)
        renderer.render(scene, camera)
      }

      // 动画循环
      function animate() {
        animationId = requestAnimationFrame(animate)
        step()
        render()
      }

      animate()

      // 鼠标事件
      const handleMouseDown = (e: MouseEvent) => {
        const mouse = mouseRef.current
        mouse.down = true
        mouse.button = e.button
        mouse.x = mouse.px = e.clientX
        mouse.y = mouse.py = e.clientY
      }

      const handleMouseMove = (e: MouseEvent) => {
        const mouse = mouseRef.current
        if (mouse.down) {
          mouse.x = e.clientX
          mouse.y = e.clientY
        }
      }

      const handleMouseUp = () => {
        mouseRef.current.down = false
      }

      const handleContextMenu = (e: Event) => {
        e.preventDefault()
      }

      renderer.domElement.addEventListener('mousedown', handleMouseDown)
      renderer.domElement.addEventListener('mousemove', handleMouseMove)
      renderer.domElement.addEventListener('mouseup', handleMouseUp)
      renderer.domElement.addEventListener('contextmenu', handleContextMenu)

      // 窗口调整
      const handleResize = () => {
        const w = container.clientWidth
        const h = container.clientHeight
        renderer.setSize(w, h)
      }
      window.addEventListener("resize", handleResize)

      cleanup = () => {
        window.removeEventListener("resize", handleResize)
        renderer.domElement.removeEventListener('mousedown', handleMouseDown)
        renderer.domElement.removeEventListener('mousemove', handleMouseMove)
        renderer.domElement.removeEventListener('mouseup', handleMouseUp)
        renderer.domElement.removeEventListener('contextmenu', handleContextMenu)
        cancelAnimationFrame(animationId)

        velocity.read.dispose()
        velocity.write.dispose()
        density.read.dispose()
        density.write.dispose()
        divergence.read.dispose()
        divergence.write.dispose()
        pressure.read.dispose()
        pressure.write.dispose()

        advectMaterial.dispose()
        divergenceMaterial.dispose()
        jacobiMaterial.dispose()
        gradientMaterial.dispose()
        splatMaterial.dispose()
        displayMaterial.dispose()
        geometry.dispose()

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
    <>
      <div
        ref={containerRef}
        className="fixed inset-0 -z-20"
        aria-hidden="true"
      />
      <div className="fixed top-4 left-4 text-white text-sm bg-black/50 p-4 rounded z-10 backdrop-blur-sm">
        <div className="mb-2 font-bold">2D 流体模拟</div>
        <div><strong>鼠标左键:</strong> 添加力</div>
        <div><strong>鼠标右键:</strong> 添加染料</div>
        <div className="mt-2 text-xs opacity-70">
          基于 Navier-Stokes 方程的实时流体模拟
        </div>
      </div>
    </>
  )
}
