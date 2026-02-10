"use client";

import { useEffect, useRef } from "react";
import type {
  NeonFluidBackgroundProps,
  NeonFluidController,
} from "./types";
import { SceneManager } from "./core/SceneManager";
import { getPresetConfig } from "./configs/presets";

/**
 * NeonFluidBackground 组件
 *
 * 模块化的霓虹流体背景特效组件
 *
 * @example
 * // 基础使用
 * <NeonFluidBackground className="fixed inset-0 -z-10" />
 *
 * @example
 * // 使用预设主题
 * <NeonFluidBackground preset="cyberpunk" />
 *
 * @example
 * // 自定义配置
 * <NeonFluidBackground
 *   config={{
 *     particles: { count: 200, twinkleSpeed: 3 },
 *     postProcessing: { bloom: { strength: 0.8 } }
 *   }}
 * />
 *
 * @example
 * // 运行时控制
 * <NeonFluidBackground onReady={(ctrl) => {
 *   ctrl.pause();
 *   ctrl.setSpeed(0.5);
 * }} />
 */
export function NeonFluidBackground({
  className = "",
  config: customConfig,
  preset = "default",
  onReady,
}: NeonFluidBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const managerRef = useRef<SceneManager | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;

    // 合并配置
    const config = getPresetConfig(preset, customConfig);

    // 创建场景管理器
    const manager = new SceneManager(container, config);
    managerRef.current = manager;

    // 通知外部组件就绪
    if (onReady) {
      onReady(manager);
    }

    // 清理函数
    return () => {
      manager.dispose();
      managerRef.current = null;
    };
  }, [preset]); // 仅在 preset 变化时重建

  // 配置变化时更新（不重建）
  useEffect(() => {
    if (managerRef.current && customConfig) {
      managerRef.current.setConfig(customConfig);
    }
  }, [customConfig]);

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 -z-10 ${className}`}
      style={{ background: "#000005" }}
    />
  );
}

export default NeonFluidBackground;
