import type { NeonFluidConfig } from "../types";

/**
 * 默认配置
 * 与原始组件保持一致的视觉效果
 */
export const defaultConfig: NeonFluidConfig = {
  background: {
    centerColor: [0.02, 0.0, 0.08],
    edgeColor: [0.0, 0.0, 0.02],
    noiseIntensity: 0.02,
    planeSize: 30,
    zPosition: -15,
  },

  fluid: {
    speed: 0.12,
    glowIntensity: 1.0,
    edgeWidth: 0.35,
    waveAmplitude: 1.2,
    colorSaturation: 1.15,
    planeSize: 25,
    zPosition: -10,
  },

  particles: {
    count: 120,
    spread: [18, 18, 12],
    sizeRange: [0.5, 2.0],
    twinkleSpeed: 2.0,
    opacity: 0.4,
  },

  geometry: {
    geometries: [
      {
        type: "tetrahedron",
        size: 0.5,
        position: [-1.8, 1.2, -2],
        color: [0.66, 0.33, 0.97],
        edgeColor: [0.8, 0.5, 1.0],
        showEdges: true,
      },
      {
        type: "tetrahedron",
        size: 0.35,
        position: [2.2, -0.8, -3],
        color: [0.02, 0.71, 0.83],
        edgeColor: [0.1, 0.9, 1.0],
        showEdges: true,
      },
      {
        type: "octahedron",
        size: 0.4,
        position: [1.5, 1.0, -1.5],
        color: [0.93, 0.29, 0.6],
        edgeColor: [1.0, 0.4, 0.7],
        showEdges: true,
      },
      {
        type: "icosahedron",
        size: 0.38,
        position: [-1.5, -1.2, -2.5],
        color: [0.13, 0.77, 0.37],
        edgeColor: [0.2, 1.0, 0.5],
        showEdges: true,
      },
      {
        type: "sphere",
        size: 0.3,
        position: [0.3, -1.3, -1],
        color: [0.23, 0.51, 0.96],
        edgeColor: [0.3, 0.6, 1.0],
        showEdges: false,
        segments: 32,
      },
      {
        type: "sphere",
        size: 0.22,
        position: [-0.6, 0.5, -0.5],
        color: [0.8, 0.4, 0.9],
        edgeColor: [0.9, 0.5, 1.0],
        showEdges: false,
        segments: 24,
      },
      {
        type: "dodecahedron",
        size: 0.32,
        position: [1.9, 0.3, -3.5],
        color: [0.5, 0.3, 0.95],
        edgeColor: [0.6, 0.4, 1.0],
        showEdges: true,
      },
    ],
    rotationSpeed: 0.15,
    floatAmplitude: 0.15,
    floatSpeed: 0.4,
  },

  postProcessing: {
    bloom: {
      strength: 0.35,
      radius: 0.4,
      threshold: 0.7,
    },
    vignette: {
      darkness: 0.5,
      offset: 0.9,
    },
  },

  time: {
    speed: 1.0,
    autoPlay: true,
  },
};

/**
 * 获取默认配置的深拷贝
 */
export function getDefaultConfig(): NeonFluidConfig {
  return JSON.parse(JSON.stringify(defaultConfig));
}
