# 斜面地面穿透问题修复

## 问题描述

在斜面模式下，物体会运动到斜面下方（穿透地面）。

## 根本原因

**坐标系不统一导致的问题：**

1. **画布渲染层**（ForceCanvas.jsx）
   - 使用 `p.rotate(-inclineAngle)` 旋转整个画布
   - 地面线在旋转后的坐标系中绘制为水平线
   - 视觉上：地面沿着斜面方向

2. **物理计算层**（useForceAnalysisStore.js + PhysicsEngine.js）
   - 所有力的计算在地面坐标系中进行
   - 位置更新在地面坐标系中进行
   - 没有检测物体是否低于斜面

3. **冲突**
   - 物体在地面坐标系中 y 坐标减小（向下运动）
   - 但画布已旋转，物体会穿过"视觉地面"
   - 原有的边界检测只检查画布边界，不检查地面约束

## 解决方案

在 `frontend/src/store/useForceAnalysisStore.js` 的 `simulationLoop` 函数中添加地面约束检测：

### 修改位置：第534-589行

```javascript
const newState = simulateStep(...);

// [新增] 地面约束检测
const inclineRad = state.inclineAngle * Math.PI / 180;

// 将地面坐标系的位置转换到斜面坐标系
// 旋转变换：顺时针旋转 inclineAngle
const posInIncline = {
  x: newState.position.x * Math.cos(inclineRad) + newState.position.y * Math.sin(inclineRad),
  y: -newState.position.x * Math.sin(inclineRad) + newState.position.y * Math.cos(inclineRad)
};

// 在斜面坐标系中，地面是 y = 0，物体不能低于地面
if (posInIncline.y < -0.01) {  // 允许小误差
  console.log('[ForceAnalysisStore] Object below ground, stopping simulation');
  get().pauseSimulation();
  return;
}

// 继续正常的状态更新...
```

### 工作原理

1. **坐标转换**：将物体位置从地面坐标系转换到斜面坐标系
   - 使用旋转矩阵：`[cos θ, sin θ; -sin θ, cos θ]`
   - 转换后的 y 坐标表示物体相对于斜面的垂直距离

2. **地面检测**：在斜面坐标系中，地面是 y = 0
   - 如果 `posInIncline.y < -0.01`，说明物体低于地面
   - 立即停止模拟，防止穿透

3. **误差容忍**：使用 -0.01 而不是 0，允许小的数值误差

## 测试步骤

### 测试场景 1：斜面上的静止物体

1. 打开受力分析页面：http://localhost:5173/visual/mechanics/force-interactive
2. 设置参数：
   - 质量：10 kg
   - 摩擦因数：0.3
   - 斜面角度：30°
3. 不添加任何自定义力
4. 点击"播放"
5. **预期结果**：物体应该静止在斜面上（重力、支持力、摩擦力平衡）

### 测试场景 2：斜面上的滑动物体

1. 设置参数：
   - 质量：10 kg
   - 摩擦因数：0.1（小摩擦）
   - 斜面角度：30°
2. 点击"播放"
3. **预期结果**：物体沿斜面向下滑动，但不会穿透地面

### 测试场景 3：施加向下的力

1. 设置参数：
   - 质量：10 kg
   - 摩擦因数：0.3
   - 斜面角度：30°
2. 按住 Shift，从质点拖动创建一个向下的力（角度约 270°，大小 50N）
3. 点击"播放"
4. **预期结果**：
   - 物体向下加速运动
   - 当物体接近地面时，模拟应该停止
   - 控制台输出：`[ForceAnalysisStore] Object below ground, stopping simulation`

### 测试场景 4：抛物线运动

1. 设置参数：
   - 质量：10 kg
   - 摩擦因数：0.0（无摩擦）
   - 斜面角度：0°（平面）
2. 按住 Shift，创建一个斜向上的力（角度 45°，大小 100N）
3. 点击"播放"
4. **预期结果**：
   - 物体做抛物线运动
   - 当物体落回地面（y ≈ 0）时，模拟停止

## 验证方法

1. **控制台日志**：
   - 打开浏览器开发者工具（F12）
   - 查看 Console 标签
   - 当物体穿透地面时，应该看到日志：
     ```
     [ForceAnalysisStore] Object below ground, stopping simulation. Position in incline: {x: ..., y: ...}
     ```

2. **视觉检查**：
   - 物体不应该出现在地面线下方
   - 轨迹线不应该穿过地面

3. **数值检查**：
   - 查看右上角的位置显示：`pos: (x, y) m`
   - 在斜面坐标系中，y 坐标不应该变成负数

## 其他可能的问题

如果修复后仍然有问题，可能是以下原因：

1. **支持力计算错误**：检查 `calculateNormalForce` 函数
2. **摩擦力方向错误**：检查 `calculateFriction` 函数
3. **合力计算错误**：检查 `calculateNetForce` 函数
4. **坐标转换错误**：检查旋转矩阵的符号

## 相关文件

- `frontend/src/store/useForceAnalysisStore.js` - 状态管理和模拟循环
- `frontend/src/utils/PhysicsEngine.js` - 物理计算引擎
- `frontend/src/components/visual/ForceCanvas.jsx` - 画布渲染
- `frontend/src/pages/visual/ForceAnalysisInteractive.jsx` - 主页面

## 修改日期

2026-03-05
