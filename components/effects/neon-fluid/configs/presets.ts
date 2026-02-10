import type { NeonFluidConfig, PresetType, DeepPartial } from "../types";
import { defaultConfig, getDefaultConfig } from "./defaultConfig";

/**
 * Cyberpunk 主题预设
 * 强烈的霓虹色彩，高对比度
 */
const cyberpunkPreset: DeepPartial<NeonFluidConfig> = {
  fluid: {
    speed: 0.2,
    glowIntensity: 2.2,
    edgeWidth: 0.3,
    waveAmplitude: 0.2,
    colorSaturation: 1.5,
  },
  postProcessing: {
    bloom: {
      strength: 1.5,
      radius: 0.9,
      threshold: 0.2,
    },
    vignette: {
      darkness: 0.8,
      offset: 0.8,
    },
  },
};

/**
 * Nature 主题预设
 * 自然、柔和的绿色调
 */
const naturePreset: DeepPartial<NeonFluidConfig> = {
  background: {
    centerColor: [0.0, 0.05, 0.02],
    edgeColor: [0.0, 0.02, 0.0],
  },
  fluid: {
    speed: 0.1,
    glowIntensity: 1.4,
    edgeWidth: 0.3,
    waveAmplitude: 0.12,
    colorSaturation: 1.1,
  },
  postProcessing: {
    bloom: {
      strength: 0.8,
      radius: 0.7,
      threshold: 0.5,
    },
    vignette: {
      darkness: 0.5,
      offset: 0.95,
    },
  },
};

/**
 * Sunset 主题预设
 * 温暖的橙红色调
 */
const sunsetPreset: DeepPartial<NeonFluidConfig> = {
  background: {
    centerColor: [0.08, 0.02, 0.02],
    edgeColor: [0.03, 0.0, 0.02],
  },
  fluid: {
    speed: 0.12,
    glowIntensity: 1.6,
    edgeWidth: 0.28,
    waveAmplitude: 0.14,
    colorSaturation: 1.2,
  },
  geometry: {
    geometries: [
      {
        type: "tetrahedron",
        size: 0.5,
        position: [-1.8, 1.2, -2],
        color: [1.0, 0.5, 0.2],
        edgeColor: [1.0, 0.7, 0.3],
        showEdges: true,
      },
      {
        type: "octahedron",
        size: 0.4,
        position: [1.5, 1.0, -1.5],
        color: [1.0, 0.3, 0.3],
        edgeColor: [1.0, 0.5, 0.4],
        showEdges: true,
      },
      {
        type: "sphere",
        size: 0.35,
        position: [0.0, -0.5, -2],
        color: [0.9, 0.6, 0.3],
        edgeColor: [1.0, 0.7, 0.4],
        showEdges: false,
        segments: 32,
      },
      {
        type: "dodecahedron",
        size: 0.32,
        position: [-1.2, -1.0, -2.5],
        color: [0.8, 0.4, 0.5],
        edgeColor: [0.9, 0.5, 0.6],
        showEdges: true,
      },
    ],
  },
  postProcessing: {
    bloom: {
      strength: 0.5,
      radius: 0.6,
      threshold: 0.6,
    },
    vignette: {
      darkness: 0.5,
      offset: 0.95,
    },
  },
};

/**
 * Ocean 主题预设
 * 深邃的蓝色调
 */
const oceanPreset: DeepPartial<NeonFluidConfig> = {
  background: {
    centerColor: [0.0, 0.02, 0.08],
    edgeColor: [0.0, 0.0, 0.03],
  },
  fluid: {
    speed: 0.1,
    glowIntensity: 1.5,
    edgeWidth: 0.3,
    waveAmplitude: 0.18,
    colorSaturation: 1.2,
  },
  particles: {
    count: 150,
    opacity: 0.5,
  },
  geometry: {
    geometries: [
      {
        type: "icosahedron",
        size: 0.45,
        position: [-1.5, 0.8, -2],
        color: [0.1, 0.5, 0.9],
        edgeColor: [0.2, 0.6, 1.0],
        showEdges: true,
      },
      {
        type: "sphere",
        size: 0.35,
        position: [1.8, -0.5, -2.5],
        color: [0.0, 0.7, 0.85],
        edgeColor: [0.1, 0.8, 0.95],
        showEdges: false,
        segments: 32,
      },
      {
        type: "octahedron",
        size: 0.38,
        position: [0.5, 1.2, -1.5],
        color: [0.2, 0.4, 0.9],
        edgeColor: [0.3, 0.5, 1.0],
        showEdges: true,
      },
      {
        type: "tetrahedron",
        size: 0.4,
        position: [-0.8, -1.0, -3],
        color: [0.3, 0.6, 0.85],
        edgeColor: [0.4, 0.7, 0.95],
        showEdges: true,
      },
      {
        type: "dodecahedron",
        size: 0.28,
        position: [1.2, 0.3, -2],
        color: [0.15, 0.45, 0.9],
        edgeColor: [0.25, 0.55, 1.0],
        showEdges: true,
      },
    ],
  },
  postProcessing: {
    bloom: {
      strength: 0.55,
      radius: 0.5,
      threshold: 0.65,
    },
    vignette: {
      darkness: 0.55,
      offset: 0.9,
    },
  },
};

/**
 * 预设配置映射
 */
const presets: Record<PresetType, DeepPartial<NeonFluidConfig>> = {
  default: {},
  cyberpunk: cyberpunkPreset,
  nature: naturePreset,
  sunset: sunsetPreset,
  ocean: oceanPreset,
};

/**
 * 深度合并配置
 */
function deepMerge<T extends object>(target: T, source: DeepPartial<T>): T {
  const result = { ...target };

  for (const key in source) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      const sourceValue = source[key as keyof typeof source];
      const targetValue = target[key as keyof T];

      if (
        sourceValue !== undefined &&
        sourceValue !== null &&
        typeof sourceValue === "object" &&
        !Array.isArray(sourceValue) &&
        typeof targetValue === "object" &&
        !Array.isArray(targetValue)
      ) {
        (result as Record<string, unknown>)[key] = deepMerge(
          targetValue as object,
          sourceValue as DeepPartial<object>
        );
      } else if (sourceValue !== undefined) {
        (result as Record<string, unknown>)[key] = sourceValue;
      }
    }
  }

  return result;
}

/**
 * 获取预设配置
 * @param preset 预设类型
 * @param customConfig 自定义配置（会覆盖预设）
 * @returns 完整配置
 */
export function getPresetConfig(
  preset: PresetType = "default",
  customConfig?: DeepPartial<NeonFluidConfig>
): NeonFluidConfig {
  // 从默认配置开始
  let config = getDefaultConfig();

  // 应用预设
  if (preset !== "default" && presets[preset]) {
    config = deepMerge(config, presets[preset]);
  }

  // 应用自定义配置
  if (customConfig) {
    config = deepMerge(config, customConfig);
  }

  return config;
}

/**
 * 获取所有可用预设名称
 */
export function getAvailablePresets(): PresetType[] {
  return Object.keys(presets) as PresetType[];
}

export { presets };
