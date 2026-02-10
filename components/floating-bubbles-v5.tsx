"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"

// 气泡顶点着色器 - 基于老代码 FresnelShader
const bubbleVertexShader = /* glsl */ `
  uniform float mRefractionRatio;
  uniform float mFresnelBias;
  uniform float mFresnelScale;
  uniform float mFresnelPower;

  varying vec3 vReflect;
  varying vec3 vRefract[3];
  varying float vReflectionFactor;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);

    vec3 worldNormal = normalize(mat3(modelMatrix[0].xyz, modelMatrix[1].xyz, modelMatrix[2].xyz) * normal);
    vec3 I = worldPosition.xyz - cameraPosition;

    vReflect = reflect(I, worldNormal);
    vRefract[0] = refract(normalize(I), worldNormal, mRefractionRatio);
    vRefract[1] = refract(normalize(I), worldNormal, mRefractionRatio * 0.99);
    vRefract[2] = refract(normalize(I), worldNormal, mRefractionRatio * 0.98);
    vReflectionFactor = mFresnelBias + mFresnelScale * pow(1.0 + dot(normalize(I), worldNormal), mFresnelPower);

    gl_Position = projectionMatrix * mvPosition;
  }
`

// 气泡片段着色器 - 基于老代码 FresnelShader，添加彩虹色
const bubbleFragmentShader = /* glsl */ `
  uniform samplerCube tCube;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uRainbowIntensity;

  varying vec3 vReflect;
  varying vec3 vRefract[3];
  varying float vReflectionFactor;

  // 薄膜干涉彩虹色
  vec3 thinFilmColor(float angle, float time) {
    float delta = angle * 6.0 + time * 0.5;
    return vec3(
      0.5 + 0.5 * cos(delta),
      0.5 + 0.5 * cos(delta + 2.094),
      0.5 + 0.5 * cos(delta + 4.189)
    );
  }

  void main() {
    // 折射颜色 - RGB 分离产生色散效果
    vec4 refractedColor = vec4(1.0);
    refractedColor.r = textureCube(tCube, vec3(-vRefract[0].x, vRefract[0].yz)).r;
    refractedColor.g = textureCube(tCube, vec3(-vRefract[1].x, vRefract[1].yz)).g;
    refractedColor.b = textureCube(tCube, vec3(-vRefract[2].x, vRefract[2].yz)).b;

    // 反射颜色
    vec4 reflectedColor = textureCube(tCube, vec3(-vReflect.x, vReflect.yz));

    // Fresnel 混合
    vec4 baseColor = mix(refractedColor, reflectedColor, clamp(vReflectionFactor, 0.0, 1.0));

    // 边缘彩虹效果
    vec3 rainbow = thinFilmColor(vReflectionFactor, uTime);
    float edgeFactor = pow(clamp(vReflectionFactor, 0.0, 1.0), 1.5);

    // 混合彩虹色
    vec3 finalColor = mix(baseColor.rgb, rainbow, edgeFactor * uRainbowIntensity);

    // 透明度基于 Fresnel
    float alpha = 0.3 + vReflectionFactor * 0.5;
    alpha = clamp(alpha * uOpacity, 0.0, 0.95);

    gl_FragColor = vec4(finalColor, alpha);
  }
`

interface Bubble {
  mesh: THREE.Mesh
  cubeCamera: THREE.CubeCamera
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

export function FloatingBubblesV5() {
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

    // 创建简单的渐变背景环境
    const envScene = new THREE.Scene()
    const envGeometry = new THREE.SphereGeometry(500, 32, 32)
    const envMaterial = new THREE.ShaderMaterial({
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

          // 渐变天空
          vec3 topColor = vec3(0.1, 0.15, 0.3);
          vec3 midColor = vec3(0.2, 0.25, 0.4);
          vec3 bottomColor = vec3(0.15, 0.1, 0.25);

          vec3 color;
          if (y > 0.5) {
            color = mix(midColor, topColor, (y - 0.5) * 2.0);
          } else {
            color = mix(bottomColor, midColor, y * 2.0);
          }

          // 添加一些动态变化
          float wave = sin(dir.x * 3.0 + uTime * 0.2) * 0.05;
          color += wave;

          gl_FragColor = vec4(color, 1.0);
        }
      `
    })
    const envMesh = new THREE.Mesh(envGeometry, envMaterial)
    envScene.add(envMesh)

    const aspect = W / H
    const viewSize = 12
    const camera = new THREE.OrthographicCamera(
      -viewSize * aspect,
      viewSize * aspect,
      viewSize,
      -viewSize,
      0.1,
      1000
    )
    camera.position.set(0, 0, 50)

    // 环境相机用于渲染环境
    const envCamera = new THREE.PerspectiveCamera(90, 1, 0.1, 1000)

    const bubbleSphereGeo = new THREE.SphereGeometry(1, 64, 48)
    const activeBubbles: Bubble[] = []
    const MAX_BUBBLES = 20

    function createBubbleMaterial(cubeRenderTarget: THREE.WebGLCubeRenderTarget) {
      return new THREE.ShaderMaterial({
        vertexShader: bubbleVertexShader,
        fragmentShader: bubbleFragmentShader,
        uniforms: {
          mRefractionRatio: { value: 1.02 },
          mFresnelBias: { value: 0.1 },
          mFresnelScale: { value: 1.0 },
          mFresnelPower: { value: 2.0 },
          tCube: { value: cubeRenderTarget.texture },
          uTime: { value: 0 },
          uOpacity: { value: 0 },
          uRainbowIntensity: { value: 0.4 + Math.random() * 0.3 },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
      })
    }

    function spawnBubble(initialY?: number) {
      if (activeBubbles.length >= MAX_BUBBLES) return

      const size = 0.5 + Math.random() * 1.2

      // 创建 CubeCamera
      const cubeRenderTarget = new THREE.WebGLCubeRenderTarget(128, {
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
      })
      const cubeCamera = new THREE.CubeCamera(0.1, 1000, cubeRenderTarget)

      const mat = createBubbleMaterial(cubeRenderTarget)
      const mesh = new THREE.Mesh(bubbleSphereGeo, mat)

      const x = (Math.random() - 0.5) * viewSize * aspect * 2
      const y = initialY !== undefined ? initialY : -viewSize - 1 + Math.random() * 2
      const z = (Math.random() - 0.5) * 5

      mesh.position.set(x, y, z)
      cubeCamera.position.copy(mesh.position)

      const isInitial = initialY !== undefined
      const initialScale = isInitial ? size : 0.01

      mesh.scale.setScalar(initialScale)
      scene.add(mesh)
      scene.add(cubeCamera)

      const lifeOffset = isInitial ? Math.random() * 300 : 0

      activeBubbles.push({
        mesh,
        cubeCamera,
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

      // 更新环境材质时间
      envMaterial.uniforms.uTime.value = elapsed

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

        // 更新 CubeCamera 位置
        b.cubeCamera.position.copy(b.mesh.position)

        const mat = b.mesh.material as THREE.ShaderMaterial
        mat.uniforms.uTime.value = elapsed
        mat.uniforms.uOpacity.value = b.opacity

        if (b.life >= b.maxLife || b.mesh.position.y > viewSize + 2) {
          scene.remove(b.mesh)
          scene.remove(b.cubeCamera)
          mat.dispose()
          ;(b.cubeCamera.renderTarget as THREE.WebGLCubeRenderTarget).dispose()
          activeBubbles.splice(i, 1)
        }
      }

      // 更新每个气泡的环境贴图
      for (const b of activeBubbles) {
        b.mesh.visible = false
        envCamera.position.copy(b.cubeCamera.position)
        b.cubeCamera.update(renderer, envScene)
        b.mesh.visible = true
      }

      camera.lookAt(0, 2, 0)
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
      envGeometry.dispose()
      envMaterial.dispose()
      activeBubbles.forEach((b) => {
        ;(b.mesh.material as THREE.ShaderMaterial).dispose()
        ;(b.cubeCamera.renderTarget as THREE.WebGLCubeRenderTarget).dispose()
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
