import * as THREE from "three";
import type { Layer, GeometryLayerConfig, GeometryDefinition } from "../types";
import { geometryVertexShader, geometryFragmentShader } from "../shaders";

/**
 * 几何体实例数据
 */
interface GeometryInstance {
  mesh: THREE.Mesh;
  edges?: THREE.LineSegments;
  initialPosition: THREE.Vector3;
  index: number;
}

/**
 * Layer 3: 浮动几何体层
 * 实现带 Fresnel 效果的玻璃质感几何体
 */
export class GeometryLayer implements Layer<GeometryLayerConfig> {
  private config: GeometryLayerConfig;
  private instances: GeometryInstance[] = [];
  private scene: THREE.Scene | null = null;

  constructor(config: GeometryLayerConfig) {
    this.config = config;
  }

  init(scene: THREE.Scene): void {
    this.scene = scene;
    this.createGeometries();
  }

  private createGeometries(): void {
    if (!this.scene) return;

    const { geometries } = this.config;

    geometries.forEach((def, index) => {
      const geometry = this.createGeometry(def);
      const material = this.createMaterial(def);

      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...def.position);

      // 添加边缘线
      let edges: THREE.LineSegments | undefined;
      if (def.showEdges && def.type !== "sphere") {
        const edgesGeometry = new THREE.EdgesGeometry(geometry);
        const edgesMaterial = new THREE.LineBasicMaterial({
          color: new THREE.Color(...def.edgeColor),
          transparent: true,
          opacity: 0.9,
        });
        edges = new THREE.LineSegments(edgesGeometry, edgesMaterial);
        mesh.add(edges);
      }

      this.scene!.add(mesh);

      this.instances.push({
        mesh,
        edges,
        initialPosition: mesh.position.clone(),
        index,
      });
    });
  }

  private createGeometry(def: GeometryDefinition): THREE.BufferGeometry {
    switch (def.type) {
      case "tetrahedron":
        return new THREE.TetrahedronGeometry(def.size);
      case "octahedron":
        return new THREE.OctahedronGeometry(def.size);
      case "icosahedron":
        return new THREE.IcosahedronGeometry(def.size);
      case "dodecahedron":
        return new THREE.DodecahedronGeometry(def.size);
      case "sphere":
        return new THREE.SphereGeometry(def.size, def.segments ?? 32, def.segments ?? 32);
      default:
        return new THREE.TetrahedronGeometry(def.size);
    }
  }

  private createMaterial(def: GeometryDefinition): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      vertexShader: geometryVertexShader,
      fragmentShader: geometryFragmentShader,
      uniforms: {
        uColor: { value: new THREE.Color(...def.color) },
        uTime: { value: 0 },
        uFresnelPower: { value: 3.0 },
        uGlowIntensity: { value: 1.5 },
        uFaceOpacity: { value: 0.1 },
        uEdgeOpacity: { value: 0.7 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }

  update(time: number): void {
    const { rotationSpeed, floatAmplitude, floatSpeed } = this.config;

    this.instances.forEach((instance) => {
      const { mesh, index, initialPosition } = instance;
      const speed = rotationSpeed + index * 0.03;
      const fSpeed = floatSpeed + index * 0.1;

      // 旋转动画
      mesh.rotation.x += 0.002 * speed;
      mesh.rotation.y += 0.004 * speed;
      mesh.rotation.z += 0.001 * speed;

      // 上下浮动
      mesh.position.y =
        initialPosition.y +
        Math.sin(time * fSpeed + index * 0.5) * floatAmplitude;

      // 更新材质时间
      if (mesh.material instanceof THREE.ShaderMaterial) {
        mesh.material.uniforms.uTime.value = time;
      }
    });
  }

  dispose(): void {
    this.instances.forEach((instance) => {
      instance.mesh.geometry.dispose();
      if (instance.mesh.material instanceof THREE.Material) {
        instance.mesh.material.dispose();
      }
      if (instance.edges) {
        instance.edges.geometry.dispose();
        if (instance.edges.material instanceof THREE.Material) {
          instance.edges.material.dispose();
        }
      }
      instance.mesh.parent?.remove(instance.mesh);
    });
    this.instances = [];
    this.scene = null;
  }

  setConfig(config: GeometryLayerConfig): void {
    this.config = config;
    // 更新运行时参数（旋转速度、浮动等）会在 update 中自动应用
    // 注意：更改 geometries 数组需要重建几何体，这里只支持运行时更新简单参数
  }
}
