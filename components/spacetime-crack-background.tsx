"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import gsap from "gsap";

// Vertex Shader for fragments
const vertexShader = `
uniform float iTime;
uniform vec2 uMouse;
uniform float uRandom;
uniform float uLayerId;

varying vec2 vUv;
varying vec3 vNormal;
varying vec4 vMvPosition;

mat2 rotation2d(float angle) {
    float s = sin(angle);
    float c = cos(angle);
    return mat2(c, -s, s, c);
}

mat4 rotation3d(vec3 axis, float angle) {
    axis = normalize(axis);
    float s = sin(angle);
    float c = cos(angle);
    float oc = 1.0 - c;

    return mat4(
        oc * axis.x * axis.x + c, oc * axis.x * axis.y - axis.z * s, oc * axis.z * axis.x + axis.y * s, 0.0,
        oc * axis.x * axis.y + axis.z * s, oc * axis.y * axis.y + c, oc * axis.y * axis.z - axis.x * s, 0.0,
        oc * axis.z * axis.x - axis.y * s, oc * axis.y * axis.z + axis.x * s, oc * axis.z * axis.z + c, 0.0,
        0.0, 0.0, 0.0, 1.0
    );
}

vec3 rotate3d(vec3 v, vec3 axis, float angle) {
    return (rotation3d(axis, angle) * vec4(v, 1.0)).xyz;
}

vec3 distort(vec3 p) {
    vec3 tx1 = vec3(-uMouse.x * uRandom * 0.05, -uMouse.y * uRandom * 0.02, 0.0);
    p += tx1;

    float angle = iTime * uRandom;
    p = rotate3d(p, vec3(0.0, 1.0, 0.0), angle);

    vec3 tx2 = vec3(-uMouse.x * uRandom * 0.5, -uMouse.y * uRandom * 0.2, 0.0);
    p += tx2;

    p *= (0.6 - uLayerId * 0.5);

    return p;
}

void main() {
    vec3 p = position;
    vec3 N = normal;

    p = distort(p);
    N = distort(N);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);

    vUv = uv;
    vNormal = N;
    vMvPosition = modelViewMatrix * vec4(p, 1.0);
}
`;

// Fragment Shader for fragments
const fragmentShader = `
uniform float iTime;
uniform sampler2D uTexture;
uniform vec3 uLightPosition;
uniform vec3 uLightColor;
uniform float uRandom;
uniform vec2 uMouse;

varying vec2 vUv;
varying vec3 vNormal;
varying vec4 vMvPosition;

mat2 rotation2d(float angle) {
    float s = sin(angle);
    float c = cos(angle);
    return mat2(c, -s, s, c);
}

float saturate(float a) {
    return clamp(a, 0.0, 1.0);
}

float diffuse(vec3 n, vec3 l) {
    return saturate(dot(n, l));
}

float specular(vec3 n, vec3 l, float shininess) {
    return pow(saturate(dot(n, l)), shininess);
}

float blendSoftLight(float base, float blend) {
    return (blend < 0.5) ? (2.0 * base * blend + base * base * (1.0 - 2.0 * blend)) : (sqrt(base) * (2.0 * blend - 1.0) + 2.0 * base * (1.0 - blend));
}

vec3 blendSoftLight(vec3 base, vec3 blend) {
    return vec3(blendSoftLight(base.r, blend.r), blendSoftLight(base.g, blend.g), blendSoftLight(base.b, blend.b));
}

vec2 distortUV(vec2 p) {
    p.x -= (uRandom - uMouse.x * 0.8) * 0.5;
    p.y -= uRandom * 0.1 - iTime * 0.1;
    p.x -= 0.25;
    p.y -= 0.5;
    p = rotation2d(uRandom) * p;
    p *= 2.0;
    return p;
}

vec3 distortNormal(vec3 p) {
    p *= vec3(-1.0 * uRandom * 15.0, -1.0 * uRandom * 15.0, 30.5);
    return p;
}

vec4 lighting(vec3 tex, vec3 normal) {
    vec4 viewLightPosition = viewMatrix * vec4(uLightPosition, 0.0);
    vec3 N = normalize(normal);
    vec3 L = normalize(viewLightPosition.xyz);

    vec3 dif = tex * uLightColor * diffuse(N, L);

    vec3 C = -normalize(vMvPosition.xyz);
    vec3 R = reflect(-L, N);

    vec3 spe = uLightColor * specular(R, C, 500.0);

    vec4 lightingColor = vec4(dif + spe, 0.5);

    vec3 softlight = blendSoftLight(tex, spe);
    float dotRC = dot(R, C);
    float theta = acos(clamp(dotRC / (length(R) * length(C)), -1.0, 1.0));
    float a = 1.0 - theta * 0.3;

    vec4 col = vec4(tex, a * 0.01) + vec4(softlight, 0.02) + (lightingColor * a);
    return col;
}

void main() {
    vec2 p = distortUV(vUv);
    vec3 N = distortNormal(vNormal);

    vec4 tex = texture2D(uTexture, p);
    vec4 col = lighting(tex.xyz, N);

    gl_FragColor = col;
}
`;

// RGB Shift post-processing shader
const RGBShiftShader = {
  uniforms: {
    tDiffuse: { value: null },
    iTime: { value: 0 },
    uRGBShift: { value: 1 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float iTime;
    uniform float uRGBShift;
    varying vec2 vUv;

    highp float random(vec2 co) {
      highp float a = 12.9898;
      highp float b = 78.233;
      highp float c = 43758.5453;
      highp float dt = dot(co.xy, vec2(a, b));
      highp float sn = mod(dt, 3.14);
      return fract(sin(sn) * c);
    }

    void main() {
      vec2 p = vUv;
      float n = random(p + mod(iTime, 1.0)) * 0.1 + 0.5;
      vec2 offset = vec2(cos(n), sin(n)) * 0.0025 * uRGBShift;

      vec4 cr = texture2D(tDiffuse, p + offset);
      vec4 cg = texture2D(tDiffuse, p);
      vec4 cb = texture2D(tDiffuse, p - offset);

      gl_FragColor = vec4(cr.r, cg.g, cb.b, cg.a);
    }
  `,
};

// Sort polygon points
function polySort(points: { x: number; y: number }[]) {
  const center = points.reduce(
    (acc, p) => ({ x: acc.x + p.x / points.length, y: acc.y + p.y / points.length }),
    { x: 0, y: 0 }
  );
  return [...points].sort((a, b) => {
    const angleA = Math.atan2(a.y - center.y, a.x - center.x);
    const angleB = Math.atan2(b.y - center.y, b.x - center.x);
    return angleA - angleB;
  });
}

// Create polygon shape
function createPolygonShape(points: { x: number; y: number }[], scale: number) {
  const shape = new THREE.Shape();
  const sorted = polySort(points);
  sorted.forEach((p, i) => {
    if (i === 0) {
      shape.moveTo(p.x * scale, p.y * scale);
    } else {
      shape.lineTo(p.x * scale, p.y * scale);
    }
  });
  shape.closePath();
  return shape;
}

// Generate random polygons
function generatePolygons(gridX = 10, gridY = 20, maxX = 9, maxY = 9) {
  const polygons: { x: number; y: number }[][] = [];

  for (let i = 0; i < gridX; i++) {
    for (let j = 0; j < gridY; j++) {
      const points: { x: number; y: number }[] = [];
      let edgeCount = 3;
      const rand = Math.random();

      if (rand <= 0.2) edgeCount = 3;
      else if (rand <= 0.55) edgeCount = 4;
      else if (rand <= 0.9) edgeCount = 5;
      else if (rand <= 0.95) edgeCount = 6;
      else edgeCount = 7;

      const firstPoint = { x: (i % maxX) * 10, y: (j % maxY) * 10 };
      let angle = Math.random() * Math.PI * 2;

      for (let k = 0; k < edgeCount; k++) {
        if (k === 0) {
          points.push(firstPoint);
        } else {
          angle += Math.random() * Math.PI / 2;
          points.push({
            x: firstPoint.x + 10 * Math.cos(angle),
            y: firstPoint.y + 10 * Math.sin(angle),
          });
        }
      }
      polygons.push(points);
    }
  }

  return polygons;
}

interface SpacetimeCrackBackgroundProps {
  className?: string;
}

export function SpacetimeCrackBackground({ className = "" }: SpacetimeCrackBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    composer: EffectComposer;
    totalGroup: THREE.Group;
    meshes: THREE.Mesh[];
    mouse: THREE.Vector2;
    floatDistance: number;
    floatSpeed: number;
    animationId: number;
  } | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Scene setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(10, width / height, 0.01, 10000);
    camera.position.set(0, 0, 1.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Post-processing
    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    const rgbShiftPass = new ShaderPass(RGBShiftShader);
    composer.addPass(rgbShiftPass);

    // Load texture
    const textureLoader = new THREE.TextureLoader();
    const texture = textureLoader.load("https://s2.loli.net/2022/11/19/cqOho3ZKCXfTdzw.jpg");
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;

    // Create fragments
    const polygons = generatePolygons();
    const meshes: THREE.Mesh[] = [];
    const totalGroup = new THREE.Group();

    for (let layerId = 0; layerId < 2; layerId++) {
      const layerGroup = new THREE.Group();
      layerGroup.position.z = 2 - 1.5 * layerId;

      polygons.forEach((points) => {
        const shape = createPolygonShape(points, 0.01);
        const geometry = new THREE.ExtrudeGeometry(shape, {
          steps: 1,
          depth: 0.0001,
          bevelEnabled: true,
          bevelThickness: 0.0005,
          bevelSize: 0.0005,
          bevelSegments: 1,
        });
        geometry.center();

        const material = new THREE.ShaderMaterial({
          vertexShader,
          fragmentShader,
          side: THREE.DoubleSide,
          transparent: true,
          uniforms: {
            iTime: { value: 0 },
            uTexture: { value: texture },
            uLightPosition: { value: new THREE.Vector3(-0.2, -0.2, 3) },
            uLightColor: { value: new THREE.Color("#eeeeee") },
            uRandom: { value: 0.1 + Math.random() },
            uMouse: { value: new THREE.Vector2(0.5, 0.5) },
            uLayerId: { value: layerId },
          },
        });

        const mesh = new THREE.Mesh(geometry, material);
        const sorted = polySort(points);
        mesh.position.set(
          sorted[0].x * 0.01,
          sorted[0].y * -0.01,
          -1 - Math.random() * 2
        );

        layerGroup.add(mesh);
        meshes.push(mesh);
      });

      const fgsContainer = new THREE.Group();
      fgsContainer.position.set(-0.36, 0.36, 0.1);
      fgsContainer.add(layerGroup);

      totalGroup.add(fgsContainer);
    }

    // Clone for infinite loop
    const clone = totalGroup.clone();
    clone.position.y = -1;

    const finalGroup = new THREE.Group();
    finalGroup.add(totalGroup);
    finalGroup.add(clone);
    scene.add(finalGroup);

    // Mouse tracking
    const mouse = new THREE.Vector2(0.5, 0.5);
    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX / width;
      mouse.y = 1 - e.clientY / height;
    };
    window.addEventListener("mousemove", handleMouseMove);

    // Animation state
    let floatDistance = 0;
    let floatSpeed = 1;
    const startTime = Date.now();

    sceneRef.current = {
      scene,
      camera,
      renderer,
      composer,
      totalGroup: finalGroup,
      meshes,
      mouse,
      floatDistance,
      floatSpeed,
      animationId: 0,
    };

    // Animation loop
    const animate = () => {
      const ref = sceneRef.current;
      if (!ref) return;

      const elapsed = (Date.now() - startTime) / 1000;

      // Update uniforms
      ref.meshes.forEach((mesh) => {
        const mat = mesh.material as THREE.ShaderMaterial;
        mat.uniforms.iTime.value = elapsed;

        gsap.to(mat.uniforms.uMouse.value, {
          x: ref.mouse.x,
          y: ref.mouse.y,
          duration: 0.5,
        });

        const lp = elapsed * 0.01;
        mat.uniforms.uLightPosition.value.set(Math.cos(lp), Math.sin(lp), 10);
      });

      // Update post-processing
      rgbShiftPass.uniforms.iTime.value = elapsed;

      // Float animation
      ref.floatDistance += ref.floatSpeed;
      const y = ref.floatDistance * 0.001;
      if (y > 1) ref.floatDistance = 0;
      ref.totalGroup.position.y = y;

      ref.composer.render();
      ref.animationId = requestAnimationFrame(animate);
    };

    animate();

    // Resize handler
    const handleResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    // Cleanup
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", handleResize);

      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);
      }

      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 -z-10 ${className}`}
      style={{ background: "black" }}
    />
  );
}
