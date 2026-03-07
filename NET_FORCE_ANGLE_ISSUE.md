# 光滑斜面合力计算验证

## 问题描述

在光滑斜面上（摩擦因数 μ = 0），合力不沿斜面向下。

## 理论分析

### 光滑斜面上的受力（无摩擦）

**已知条件：**
- 质量：m = 10 kg
- 斜面角度：θ = 30°
- 摩擦因数：μ = 0（光滑）
- 重力加速度：g = 9.8 m/s²

**受力分析（地面坐标系）：**

1. **重力 G**
   - 大小：G = mg = 10 × 9.8 = 98 N
   - 方向：270°（竖直向下）
   - 分量：Gx = 0, Gy = -98 N

2. **支持力 N**
   - 方向：垂直于斜面向上 = 90° + 30° = 120°
   - 大小：N = G·cos(θ) = 98 × cos(30°) = 98 × 0.866 = 84.87 N
   - 分量：
     - Nx = N × cos(120°) = 84.87 × (-0.5) = -42.44 N
     - Ny = N × sin(120°) = 84.87 × 0.866 = 73.50 N

3. **合力 F_net**
   - Fx = Gx + Nx = 0 + (-42.44) = -42.44 N
   - Fy = Gy + Ny = -98 + 73.50 = -24.50 N
   - 大小：|F_net| = sqrt(42.44² + 24.50²) = 49.0 N
   - 方向：atan2(-24.50, -42.44) = 210° (地面坐标系)

4. **验证：合力应该沿斜面向下**
   - 斜面向下的方向：30° + 180° = 210° ✓
   - 合力大小：G·sin(θ) = 98 × sin(30°) = 98 × 0.5 = 49.0 N ✓

## 当前实现检查

### 1. 支持力计算（PhysicsEngine.js 第116-135行）

```javascript
function calculateNormalForce(allForces, inclineAngle = 0) {
  const perpAngle = 90 + inclineAngle;  // 垂直于斜面的角度
  const perpAngleRad = Vector.degToRad(perpAngle);

  let perpForceSum = 0;
  for (const force of allForces) {
    const angleRad = Vector.degToRad(force.angle);
    const angleDiff = angleRad - perpAngleRad;
    perpForceSum += force.magnitude * Math.cos(angleDiff);
  }

  return Math.max(0, -perpForceSum);
}
```

**测试：斜面角度 30°**
- 输入：allForces = [{magnitude: 98, angle: 270}] (重力)
- perpAngle = 90 + 30 = 120°
- 重力在垂直方向的投影：
  - angleDiff = 270° - 120° = 150°
  - perpForceSum = 98 × cos(150°) = 98 × (-0.866) = -84.87
- 支持力：N = -(-84.87) = 84.87 N ✓

### 2. 合力计算（PhysicsEngine.js 第80-99行）

```javascript
function calculateNetForce(forces) {
  let netFx = 0;
  let netFy = 0;

  for (const force of forces) {
    const angleRad = Vector.degToRad(force.angle);
    netFx += force.magnitude * Math.cos(angleRad);
    netFy += force.magnitude * Math.sin(angleRad);
  }

  const magnitude = Math.sqrt(netFx * netFx + netFy * netFy);
  const angle = Vector.radToDeg(Math.atan2(netFy, netFx));

  return { fx: netFx, fy: netFy, magnitude, angle };
}
```

**测试：重力 + 支持力**
- 输入：forces = [
    {magnitude: 98, angle: 270},   // 重力
    {magnitude: 84.87, angle: 120} // 支持力
  ]
- 重力分量：
  - Gx = 98 × cos(270°) = 98 × 0 = 0
  - Gy = 98 × sin(270°) = 98 × (-1) = -98
- 支持力分量：
  - Nx = 84.87 × cos(120°) = 84.87 × (-0.5) = -42.44
  - Ny = 84.87 × sin(120°) = 84.87 × 0.866 = 73.50
- 合力：
  - Fx = 0 + (-42.44) = -42.44
  - Fy = -98 + 73.50 = -24.50
  - magnitude = sqrt(42.44² + 24.50²) = 49.0 N ✓
  - angle = atan2(-24.50, -42.44) = 210° ✓

## 可能的问题

### 问题 1：角度使用错误

**检查点：** store 中调用 calculateNormalForce 时，传入的力的角度是什么坐标系？

查看 `useForceAnalysisStore.js` 第604-622行：

```javascript
updateCalculations: () => {
  const state = get();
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

  // 计算支持力
  const N = calculateNormalForce(externalForces, state.inclineAngle);
```

**结论：** 角度使用正确，都是地面坐标系角度 ✓

### 问题 2：支持力角度错误

**检查点：** 支持力添加到力数组时，角度是否正确？

查看 `useForceAnalysisStore.js` 第625-636行：

```javascript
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
```

**结论：** 支持力角度正确 ✓

### 问题 3：显示角度转换错误

**检查点：** 显示时是否正确转换了角度？

查看 `useForceAnalysisStore.js` 第669-693行：

```javascript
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
```

**测试：斜面坐标系（inclineAngle = 30°）**
- 重力显示角度：convertAngleForDisplay(270, 'inclined', 30) = 270 - 30 = 240°
- 支持力显示角度：convertAngleForDisplay(120, 'inclined', 30) = 120 - 30 = 90°

**问题发现！** 在斜面坐标系中：
- 重力应该显示为 240°（向左下）
- 支持力应该显示为 90°（向上）
- 但这样的话，合力方向也会被转换

### 问题 4：合力显示角度

**检查点：** 合力的角度是否也需要转换？

查看 `useForceAnalysisStore.js` 第663行：

```javascript
// 计算最终合力
const finalNetForce = calculateNetForce(allForces);
```

**问题：** `finalNetForce.angle` 是地面坐标系的角度（210°），但显示时没有转换！

## 诊断结论

**问题所在：** 合力的角度没有根据坐标系进行转换。

在地面坐标系中，合力是 210°（正确）
在斜面坐标系中，合力应该显示为 210° - 30° = 180°（沿斜面向下）

但当前代码中，合力的角度没有转换，仍然使用地面坐标系的角度来绘制。

## 修复方案

在 `useForceAnalysisStore.js` 中，需要在设置 `netForce` 时也转换角度，或者在绘制合力时进行转换。

## 测试步骤

1. 设置参数：
   - 质量：10 kg
   - 摩擦因数：0（光滑）
   - 斜面角度：30°

2. 切换到斜面坐标系

3. 观察合力方向：
   - **当前（错误）**：合力不沿斜面向下
   - **预期（正确）**：合力应该沿斜面向下（180°方向）

## 相关文件

- `frontend/src/utils/PhysicsEngine.js` - 物理计算引擎
- `frontend/src/store/useForceAnalysisStore.js` - 状态管理和力的计算
- `frontend/src/components/visual/ForceCanvas.jsx` - 合力绘制

## 修改日期

2026-03-05
