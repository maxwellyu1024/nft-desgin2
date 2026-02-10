import type { TimeControllerConfig } from "../types";

/**
 * 统一时间控制器
 * 管理所有动画的时间同步
 */
export class TimeController {
  private startTime: number = 0;
  private pausedTime: number = 0;
  private lastFrameTime: number = 0;
  private elapsedTime: number = 0;
  private deltaTime: number = 0;
  private speed: number = 1.0;
  private isRunning: boolean = false;
  private animationId: number | null = null;
  private updateCallbacks: Set<(time: number, deltaTime: number) => void> =
    new Set();

  constructor(config?: Partial<TimeControllerConfig>) {
    this.speed = config?.speed ?? 1.0;
    if (config?.autoPlay !== false) {
      this.play();
    }
  }

  /**
   * 开始播放
   */
  play(): void {
    if (this.isRunning) return;

    this.isRunning = true;
    if (this.pausedTime > 0) {
      // 从暂停处恢复
      this.startTime = performance.now() - this.pausedTime;
    } else {
      this.startTime = performance.now();
    }
    this.lastFrameTime = performance.now();
    this.tick();
  }

  /**
   * 暂停播放
   */
  pause(): void {
    if (!this.isRunning) return;

    this.isRunning = false;
    this.pausedTime = this.elapsedTime * 1000;
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  /**
   * 重置时间
   */
  reset(): void {
    this.pause();
    this.startTime = 0;
    this.pausedTime = 0;
    this.elapsedTime = 0;
    this.deltaTime = 0;
    this.lastFrameTime = 0;
  }

  /**
   * 设置速度倍率
   */
  setSpeed(speed: number): void {
    this.speed = Math.max(0, speed);
  }

  /**
   * 获取当前速度
   */
  getSpeed(): number {
    return this.speed;
  }

  /**
   * 获取当前时间 (秒)
   */
  getTime(): number {
    return this.elapsedTime;
  }

  /**
   * 获取上一帧间隔时间 (秒)
   */
  getDeltaTime(): number {
    return this.deltaTime;
  }

  /**
   * 是否正在播放
   */
  playing(): boolean {
    return this.isRunning;
  }

  /**
   * 注册更新回调
   */
  onUpdate(callback: (time: number, deltaTime: number) => void): () => void {
    this.updateCallbacks.add(callback);
    return () => {
      this.updateCallbacks.delete(callback);
    };
  }

  /**
   * 销毁控制器
   */
  dispose(): void {
    this.pause();
    this.updateCallbacks.clear();
  }

  /**
   * 内部更新循环
   */
  private tick = (): void => {
    if (!this.isRunning) return;

    const now = performance.now();
    const rawDelta = (now - this.lastFrameTime) / 1000;
    this.deltaTime = rawDelta * this.speed;
    this.lastFrameTime = now;
    this.elapsedTime += this.deltaTime;

    // 通知所有回调
    this.updateCallbacks.forEach((callback) => {
      callback(this.elapsedTime, this.deltaTime);
    });

    this.animationId = requestAnimationFrame(this.tick);
  };
}

/**
 * 创建时间控制器实例
 */
export function createTimeController(
  config?: Partial<TimeControllerConfig>
): TimeController {
  return new TimeController(config);
}
