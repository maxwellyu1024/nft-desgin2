/**
 * Layer 4: 后处理 - Vignette Shader
 * 实现暗角效果
 */

import type * as THREE from "three";

export interface VignetteUniforms {
  tDiffuse: THREE.IUniform<THREE.Texture | null>;
  darkness: THREE.IUniform<number>;
  offset: THREE.IUniform<number>;
}

export const VignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    darkness: { value: 0.5 },
    offset: { value: 1.0 },
  } as VignetteUniforms,

  vertexShader: /* glsl */ `
    varying vec2 vUv;

    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,

  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float darkness;
    uniform float offset;

    varying vec2 vUv;

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec2 uv = (vUv - 0.5) * 2.0;
      float vignette = 1.0 - smoothstep(offset - 0.5, offset + 0.5, length(uv));
      texel.rgb = mix(texel.rgb * (1.0 - darkness), texel.rgb, vignette);
      gl_FragColor = texel;
    }
  `,
};

/**
 * 创建 Vignette Shader 配置副本
 */
export function createVignetteShader(darkness = 0.5, offset = 1.0) {
  return {
    uniforms: {
      tDiffuse: { value: null },
      darkness: { value: darkness },
      offset: { value: offset },
    },
    vertexShader: VignetteShader.vertexShader,
    fragmentShader: VignetteShader.fragmentShader,
  };
}
