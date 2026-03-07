// ========================================
// useForceAnalysisStore - 受力分析状态管理
// 功能：使用 Zustand 管理受力分析模块的所有状态
//
// [Phase 1 增强] - 自定义力交互重写
// - 独立的 customForces 数组管理
// - 坐标系自动转换逻辑
// - 力的分量实时计算
// ========================================

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import {
  calculateNetForce,
  calculateNormalForce,
  calculateFriction,
  simulateStep,
  PARAMETER_RANGES
} from '@utils/PhysicsEngine';

// ========================================
// 工具函数
// ========================================

/**
 * 角度归一化到 [0, 360) 范围
 * @param {number} angle - 原始角度（可能为负或超过360）
 * @returns {number} 归一化后的角度
 */
function normalizeAngle(angle) {
  let result = angle % 360;
  if (result < 0) result += 360;
  return result;
}

/**
 * 计算力的 x/y 分量
 * @param {number} magnitude - 力的大小 (N)
 * @param {number} angle - 力的角度 (度，地面坐标系)
 * @returns {{x: number, y: number}} 分量 {Fx, Fy}
 */
function calculateComponents(magnitude, angle) {
  const angleRad = angle * Math.PI / 180;
  return {
    x: magnitude * Math.cos(angleRad),
    y: magnitude * Math.sin(angleRad)
  };
}

/**
 * 坐标系角度转换
 *
 * 存储原则: 所有自定义力始终在地面坐标系中存储
 * 显示原则: 根据当前坐标系转换显示角度
 *
 * @param {number} angle - 存储的角度（地面坐标系）
 * @param {string} targetSystem - 目标坐标系 'ground' | 'inclined'
 * @param {number} inclineAngle - 斜面角度（度）
 * @returns {number} 显示角度
 */
function convertAngleForDisplay(angle, targetSystem, inclineAngle) {
  if (targetSystem === 'ground') {
    // 地面坐标系：直接返回原始角度
    return angle;
  } else {
    // 斜面坐标系：减去斜面角度
    // 例如：地面中 90° (向上)，斜面30°时显示 60°
    return normalizeAngle(angle - inclineAngle);
  }
}

/**
 * 将显示角度转换回存储角度（地面坐标系）
 * @param {number} displayAngle - 显示角度（当前坐标系）
 * @param {string} currentSystem - 当前坐标系 'ground' | 'inclined'
 * @param {number} inclineAngle - 斜面角度（度）
 * @returns {number} 存储角度（地面坐标系）
 */
function convertAngleToStorage(displayAngle, currentSystem, inclineAngle) {
  if (currentSystem === 'ground') {
    return displayAngle;
  } else {
    // 从斜面坐标系转换到地面坐标系：加上斜面角度
    return normalizeAngle(displayAngle + inclineAngle);
  }
}

// ========================================
// 自定义力颜色序列（10种循环）
// ========================================
const CUSTOM_FORCE_COLORS = [
  '#3b82f6', // 0: 蓝色
  '#06b6d4', // 1: 青色
  '#14b8a6', // 2: 青绿色
  '#84cc16', // 3: 绿色
  '#eab308', // 4: 黄色
  '#f97316', // 5: 橙色
  '#ec4899', // 6: 粉色
  '#8b5cf6', // 7: 紫色
  '#6366f1', // 8: 靛蓝
  '#0ea5e9'  // 9: 天蓝
];

/**
 * 获取自定义力的颜色（10种循环）
 * @param {number} index - 力的索引
 * @returns {string} 颜色值
 */
function getCustomForceColor(index) {
  return CUSTOM_FORCE_COLORS[index % CUSTOM_FORCE_COLORS.length];
}

// ========================================
// Force Analysis Store
// ========================================
export const useForceAnalysisStore = create(
  devtools(
    (set, get) => ({
      // ========================================
      // 环境参数
      // ========================================
      mass: PARAMETER_RANGES.mass.default,          // 质量 (kg)
      mu: PARAMETER_RANGES.mu.default,               // 摩擦因数
      inclineAngle: PARAMETER_RANGES.inclineAngle.default, // 斜面角度 (度)

      // ========================================
      // 模式状态
      // ========================================
      isInclinedMode: false,              // 是否为斜面模式
      coordinateSystem: 'ground',         // 坐标系: 'ground' | 'inclined'

      // ========================================
      // [Phase 1 新增] 自定义力管理
      // ========================================
      customForces: [],                   // 自定义力数组（最多30个）
      showForceInfo: false,               // 是否显示力信息（大小/角度标签）
      editingForceId: null,               // 当前正在编辑的力ID（用于Drawer）
      maxCustomForces: 30,                // 最大自定义力数量

      // ========================================
      // 兼容旧版：力数组（包含系统力）
      // ========================================
      forces: [],                         // 所有力（包括G, N, f, 自定义力）
      selectedForceId: null,              // 当前选中的力 ID（已废弃，保留兼容）
      nextCustomForceIndex: 0,            // 下一个自定义力的颜色索引（已废弃）

      // ========================================
      // 运动状态
      // ========================================
      isPlaying: false,                   // 是否正在模拟
      isPaused: false,                    // 是否暂停
      simulationTime: 0,                  // 模拟时间 (s)
      animationFrameId: null,             // 动画帧 ID

      // ========================================
      // 质点状态
      // ========================================
      initialPosition: { x: 0, y: 0 },   // 初始位置 (m) - 地面上
      position: { x: 0, y: 0 },          // 当前位置 (m)
      velocity: { x: 0, y: 0 },           // 当前速度 (m/s)
      acceleration: { x: 0, y: 0 },       // 当前加速度 (m/s²)

      // ========================================
      // 轨迹数据
      // ========================================
      trajectory: [],                     // 轨迹点数组 [{x, y, vx, vy, t}]
      maxTrajectoryPoints: 100,           // 最大轨迹点数

      // ========================================
      // 计算结果
      // ========================================
      netForce: null,                     // 合力 {fx, fy, magnitude, angle}
      normalForce: 0,                     // 正压力 (N)
      frictionForce: null,                // 摩擦力 {magnitude, direction, type, label}

      // ========================================
      // Actions - 环境参数
      // ========================================

      // 设置质量
      setMass: (mass) => {
        console.log('[ForceAnalysisStore] setMass:', mass);
        set({ mass });
        get().updateCalculations();
      },

      // 设置摩擦因数
      setMu: (mu) => {
        console.log('[ForceAnalysisStore] setMu:', mu);
        set({ mu });
        get().updateCalculations();
      },

      // 设置斜面角度
      setInclineAngle: (inclineAngle) => {
        console.log('[ForceAnalysisStore] setInclineAngle:', inclineAngle);
        set({
          inclineAngle,
          isInclinedMode: inclineAngle > 0.1
        });
        get().updateCalculations();
      },

      // 切换坐标系
      toggleCoordinateSystem: () => {
        const current = get().coordinateSystem;
        set({ coordinateSystem: current === 'ground' ? 'inclined' : 'ground' });
      },

      // ========================================
      // [Phase 1 新增] 自定义力管理 Actions
      // ========================================

      /**
       * 设置力信息显示开关
       * @param {boolean} show - 是否显示力信息
       */
      setShowForceInfo: (show) => {
        set({ showForceInfo: show });
      },

      /**
       * 设置当前编辑的力ID
       * @param {string|null} forceId - 力的ID，null表示关闭编辑
       */
      setEditingForceId: (forceId) => {
        set({ editingForceId: forceId });
      },

      /**
       * 添加自定义力
       * @param {Object} forceData - 力的数据 {name, magnitude, angle}
       * @returns {boolean} 是否添加成功
       */
      addCustomForce: (forceData) => {
        const state = get();

        // 检查数量限制
        if (state.customForces.length >= state.maxCustomForces) {
          console.warn('[ForceAnalysisStore] 已达到最大自定义力数量:', state.maxCustomForces);
          return false;
        }

        // 计算分量
        const components = calculateComponents(forceData.magnitude, forceData.angle);

        // 创建新力对象
        const newForce = {
          id: `custom-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          name: forceData.name || `F${state.customForces.length + 1}`,
          type: 'custom',
          magnitude: forceData.magnitude,
          angle: forceData.angle,  // 始终存储为地面坐标系角度
          components: components,
          colorIndex: state.customForces.length % 10,  // 10种颜色循环
          color: getCustomForceColor(state.customForces.length)
        };

        console.log('[ForceAnalysisStore] addCustomForce:', newForce);

        set((state) => ({
          customForces: [...state.customForces, newForce]
        }));

        // 触发重新计算
        get().updateCalculations();
        return true;
      },

      /**
       * 更新自定义力
       * @param {string} forceId - 力的ID
       * @param {Object} updates - 更新的数据 {name?, magnitude?, angle?}
       */
      updateCustomForce: (forceId, updates) => {
        const state = get();

        console.log('[Store] updateCustomForce called:', forceId, updates);
        console.log('[Store] Current customForces before update:', state.customForces);

        set((prevState) => ({
          customForces: prevState.customForces.map(f => {
            if (f.id !== forceId) return f;

            // 计算新的分量
            const newMagnitude = updates.magnitude !== undefined ? updates.magnitude : f.magnitude;
            const newAngle = updates.angle !== undefined ? updates.angle : f.angle;
            const components = calculateComponents(newMagnitude, newAngle);

            console.log('[Store] Updating force:', f.id, 'from', { mag: f.magnitude, angle: f.angle }, 'to', { mag: newMagnitude, angle: newAngle });

            return {
              ...f,
              ...updates,
              components: components
            };
          })
        }));

        console.log('[Store] customForces after update:', get().customForces);
        get().updateCalculations();
      },

      /**
       * 删除自定义力
       * @param {string} forceId - 力的ID
       */
      deleteCustomForce: (forceId) => {
        set((prevState) => ({
          customForces: prevState.customForces.filter(f => f.id !== forceId),
          // 如果正在编辑的力被删除，关闭编辑状态
          editingForceId: prevState.editingForceId === forceId ? null : prevState.editingForceId
        }));

        console.log('[ForceAnalysisStore] deleteCustomForce:', forceId);
        get().updateCalculations();
      },

      /**
       * 获取用于显示的力数组（包含坐标转换）
       * @returns {Array} 用于显示的力数组
       */
      getForcesForDisplay: () => {
        const state = get();

        // 自定义力：根据当前坐标系转换角度
        const displayCustomForces = state.customForces.map(f => ({
          ...f,
          displayAngle: convertAngleForDisplay(f.angle, state.coordinateSystem, state.inclineAngle)
        }));

        // 构建外力数组（用于计算支持力）
        const externalForces = [
          ...state.customForces.map(f => ({
            magnitude: f.magnitude,
            angle: f.angle  // 地面坐标系角度
          })),
          {
            magnitude: state.mass * PARAMETER_RANGES.gravity,
            angle: 270  // 重力向下
          }
        ];

        // 计算支持力（约束力）
        const N = calculateNormalForce(externalForces, state.inclineAngle);
        const normalAngle = 90 + state.inclineAngle;

        // 系统力：重力
        const gravityForce = {
          id: 'gravity-auto',
          name: 'G',
          type: 'gravity',
          magnitude: state.mass * PARAMETER_RANGES.gravity,
          angle: 270,
          displayAngle: convertAngleForDisplay(270, state.coordinateSystem, state.inclineAngle)
        };

        // 支持力（只有大于0时才显示）
        const forces = [...displayCustomForces, gravityForce];

        if (N > 0.01) {
          forces.push({
            id: 'normal-auto',
            name: 'N',
            type: 'normal',
            magnitude: N,
            angle: normalAngle,
            displayAngle: convertAngleForDisplay(normalAngle, state.coordinateSystem, state.inclineAngle)
          });
        }

        return forces;
      },

      /**
       * 清空所有自定义力
       */
      clearCustomForces: () => {
        set({
          customForces: [],
          editingForceId: null
        });
        get().updateCalculations();
      },

      // ========================================
      // 兼容旧版 Actions（保留但标记为废弃）
      // ========================================

      // [已废弃] 请使用 addCustomForce 代替
      addForce: (force) => {
        console.warn('[ForceAnalysisStore] addForce 已废弃，请使用 addCustomForce');
        return get().addCustomForce(force);
      },

      // [已废弃] 请使用 updateCustomForce 代替
      updateForce: (forceId, updates) => {
        console.warn('[ForceAnalysisStore] updateForce 已废弃，请使用 updateCustomForce');
        get().updateCustomForce(forceId, updates);
      },

      // [已废弃] 请使用 deleteCustomForce 代替
      removeForce: (forceId) => {
        console.warn('[ForceAnalysisStore] removeForce 已废弃，请使用 deleteCustomForce');
        get().deleteCustomForce(forceId);
      },

      // 初始化力的数组（兼容旧版）
      initializeForces: () => {
        const state = get();
        // customForces 已独立管理，无需额外处理
        console.log('[ForceAnalysisStore] initializeForces - custom forces count:', state.customForces.length);
        get().updateCalculations();
      },

      // 选择力（兼容旧版）
      selectForce: (forceId) => {
        console.warn('[ForceAnalysisStore] selectForce 已废弃，请使用 setEditingForceId');
        set({ selectedForceId: forceId });
      },

      // ========================================
      // Actions - 模拟控制
      // ========================================

      // 开始模拟
      startSimulation: () => {
        const state = get();
        if (state.isPlaying) return;

        set({
          isPlaying: true,
          isPaused: false,
          simulationTime: 0,
          position: { ...state.initialPosition },
          velocity: { x: 0, y: 0 },
          trajectory: [{ ...state.initialPosition, vx: 0, vy: 0, t: 0 }]
        });

        get().simulationLoop();
      },

      // 暂停模拟
      pauseSimulation: () => {
        set({ isPaused: true });
        if (get().animationFrameId) {
          cancelAnimationFrame(get().animationFrameId);
          set({ animationFrameId: null });
        }
      },

      // 恢复模拟
      resumeSimulation: () => {
        set({ isPaused: false });
        get().simulationLoop();
      },

      // 重置模拟
      resetSimulation: () => {
        const state = get();
        if (state.animationFrameId) {
          cancelAnimationFrame(state.animationFrameId);
        }

        set({
          isPlaying: false,
          isPaused: false,
          simulationTime: 0,
          position: { ...state.initialPosition },
          velocity: { x: 0, y: 0 },
          acceleration: { x: 0, y: 0 },
          trajectory: [],
          animationFrameId: null
        });

        get().updateCalculations();
      },

      // 模拟循环
      simulationLoop: () => {
        const state = get();
        if (!state.isPlaying || state.isPaused) return;

        const dt = 1 / 60; // 60 FPS

        // 构建外力数组（不包括支持力和摩擦力）
        const externalForces = [
          ...state.customForces.map(f => ({
            magnitude: f.magnitude,
            angle: f.angle  // 地面坐标系角度
          })),
          {
            magnitude: state.mass * PARAMETER_RANGES.gravity,
            angle: 270  // 重力向下
          }
        ];

        // 计算支持力
        const N = calculateNormalForce(externalForces, state.inclineAngle);
        const normalAngle = 90 + state.inclineAngle;

        // 构建完整力数组
        const forcesForPhysics = [...externalForces];

        // 添加支持力
        if (N > 0.01) {
          forcesForPhysics.push({
            magnitude: N,
            angle: normalAngle
          });
        }

        // 计算合力（不含摩擦力）
        const netForceWithoutFriction = calculateNetForce(forcesForPhysics);

        // 添加摩擦力（只有在有支持力时才有摩擦力）
        if (N > 0.01 && state.mu > 0) {
          const friction = calculateFriction(
            N,
            state.mu,
            state.velocity,
            netForceWithoutFriction,
            state.inclineAngle
          );

          if (friction.magnitude > 0.01) {
            forcesForPhysics.push({
              magnitude: friction.magnitude,
              angle: friction.angle
            });
          }
        }

        const newState = simulateStep(
          {
            position: state.position,
            velocity: state.velocity,
            mass: state.mass,
            forces: forcesForPhysics,
            inclineAngle: state.inclineAngle
          },
          dt
        );

        // [修复] 地面约束检测：物体不能低于地面
        // 在地面坐标系中，地面沿着斜面方向
        // 需要将物体位置转换到斜面坐标系来判断是否在地面上方
        const inclineRad = state.inclineAngle * Math.PI / 180;

        // 将地面坐标系的位置转换到斜面坐标系
        // 旋转变换：顺时针旋转 inclineAngle（与画布旋转方向一致）
        const posInIncline = {
          x: newState.position.x * Math.cos(inclineRad) + newState.position.y * Math.sin(inclineRad),
          y: -newState.position.x * Math.sin(inclineRad) + newState.position.y * Math.cos(inclineRad)
        };

        // 在斜面坐标系中，地面是 y = 0，物体不能低于地面
        if (posInIncline.y < -0.01) {  // 允许小误差
          // 物体穿透地面，停止模拟
          console.log('[ForceAnalysisStore] Object below ground, stopping simulation. Position in incline:', posInIncline);
          get().pauseSimulation();
          return;
        }

        // 更新状态
        set({
          position: newState.position,
          velocity: newState.velocity,
          acceleration: newState.acceleration,
          simulationTime: state.simulationTime + dt
        });

        // 添加轨迹点
        set((state) => {
          const newTrajectory = [
            ...state.trajectory,
            {
              x: newState.position.x,
              y: newState.position.y,
              vx: newState.velocity.x,
              vy: newState.velocity.y,
              t: state.simulationTime + dt
            }
          ];

          // 限制轨迹点数量
          if (newTrajectory.length > state.maxTrajectoryPoints) {
            newTrajectory.shift();
          }

          return { trajectory: newTrajectory };
        });

        // 检查边界条件（画布边界）
        // 画布约 1200x700，原点在 (420, 385)
        const canvasWidth = 1200;
        const canvasHeight = 700;
        const originX = 420;
        const originY = 385;
        const scale = 3; // 像素/米

        const pixelX = originX + newState.position.x * scale;
        const pixelY = originY - newState.position.y * scale;

        if (pixelX < 0 || pixelX > canvasWidth || pixelY < 0 || pixelY > canvasHeight) {
          // 到达边界，停止模拟
          get().pauseSimulation();
          return;
        }

        // 继续下一帧
        const frameId = requestAnimationFrame(() => get().simulationLoop());
        set({ animationFrameId: frameId });
      },

      // ========================================
      // Actions - 计算更新
      // ========================================

      // 更新所有计算结果
      updateCalculations: () => {
        const state = get();

        // 构建外力数组（不包括支持力和摩擦力）
        const externalForces = [];

        // 添加自定义力（使用地面坐标系角度）
        state.customForces.forEach(f => {
          externalForces.push({
            magnitude: f.magnitude,
            angle: f.angle  // 存储的就是地面坐标系角度
          });
        });

        // 添加重力（始终向下，270°）
        externalForces.push({
          magnitude: state.mass * PARAMETER_RANGES.gravity,
          angle: 270
        });

        // 计算支持力（约束力，防止物体穿透地面）
        const N = calculateNormalForce(externalForces, state.inclineAngle);

        // 支持力角度（垂直于地面向上）
        const normalAngle = 90 + state.inclineAngle;

        // 构建完整力数组（用于计算合力）
        const allForces = [...externalForces];

        // 添加支持力
        if (N > 0.01) {
          allForces.push({
            magnitude: N,
            angle: normalAngle
          });
        }

        // 计算合力（不含摩擦力）
        const netForceWithoutFriction = calculateNetForce(allForces);

        // 计算摩擦力（只有在有支持力时才有摩擦力）
        let friction = { magnitude: 0, angle: 0, type: 'static', label: 'f' };

        if (N > 0.01 && state.mu > 0) {
          friction = calculateFriction(
            N,
            state.mu,
            state.velocity,
            netForceWithoutFriction,
            state.inclineAngle
          );

          // 添加摩擦力到物理计算
          if (friction.magnitude > 0.01) {
            allForces.push({
              magnitude: friction.magnitude,
              angle: friction.angle
            });
          }
        }

        // 计算最终合力
        const finalNetForce = calculateNetForce(allForces);

        // 计算加速度 a = F/m
        const ax = finalNetForce.fx / state.mass;
        const ay = finalNetForce.fy / state.mass;

        // 构建用于显示的力数组（转换到当前坐标系）
        const completeForces = [
          ...state.customForces.map(f => ({
            ...f,
            angle: convertAngleForDisplay(f.angle, state.coordinateSystem, state.inclineAngle)
          })),
          {
            id: 'gravity-auto',
            name: 'G',
            type: 'gravity',
            magnitude: state.mass * PARAMETER_RANGES.gravity,
            angle: convertAngleForDisplay(270, state.coordinateSystem, state.inclineAngle)
          }
        ];

        // 只有支持力大于0时才显示
        if (N > 0.01) {
          completeForces.push({
            id: 'normal-auto',
            name: 'N',
            type: 'normal',
            magnitude: N,
            angle: convertAngleForDisplay(normalAngle, state.coordinateSystem, state.inclineAngle)
          });
        }

        // 添加摩擦力到显示数组
        if (friction.magnitude > 0.01) {
          completeForces.push({
            id: 'friction-auto',
            name: friction.label,
            type: 'friction',
            magnitude: friction.magnitude,
            angle: convertAngleForDisplay(friction.angle, state.coordinateSystem, state.inclineAngle)
          });
        }

        // [修复] 合力角度也需要转换到当前坐标系
        const netForceForDisplay = {
          ...finalNetForce,
          angle: convertAngleForDisplay(finalNetForce.angle, state.coordinateSystem, state.inclineAngle)
        };

        set({
          forces: completeForces,  // 兼容旧版
          netForce: netForceForDisplay,  // [修复] 使用转换后的角度
          normalForce: N,
          frictionForce: friction,
          acceleration: { x: ax, y: ay }
        });

        console.log('[ForceAnalysisStore] Updated calculations:', {
          customForces: state.customForces.length,
          coordinateSystem: state.coordinateSystem,
          normalForce: N,
          netForce: finalNetForce
        });
      },

      // ========================================
      // Actions - 重置
      // ========================================

      // 重置所有状态
      resetAll: () => {
        const state = get();
        if (state.animationFrameId) {
          cancelAnimationFrame(state.animationFrameId);
        }

        set({
          mass: PARAMETER_RANGES.mass.default,
          mu: PARAMETER_RANGES.mu.default,
          inclineAngle: PARAMETER_RANGES.inclineAngle.default,
          isInclinedMode: false,
          coordinateSystem: 'ground',
          customForces: [],
          showForceInfo: false,
          editingForceId: null,
          forces: [],
          selectedForceId: null,
          nextCustomForceIndex: 0,
          isPlaying: false,
          isPaused: false,
          simulationTime: 0,
          initialPosition: { x: 0, y: 0 },
          position: { x: 0, y: 0 },
          velocity: { x: 0, y: 0 },
          acceleration: { x: 0, y: 0 },
          trajectory: [],
          netForce: null,
          normalForce: 0,
          frictionForce: null,
          animationFrameId: null
        });

        get().updateCalculations();
      }
    }),
    { name: 'ForceAnalysisStore' }
  )
);

export default useForceAnalysisStore;
