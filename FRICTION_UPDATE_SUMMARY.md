# 摩擦力计算更新总结

## 问题描述

原有的摩擦力计算只考虑了水平方向（x 轴），在斜面上不正确。摩擦力应该：
- 沿着接触面方向（平行于地面）
- 角度应该是 `inclineAngle` 或 `inclineAngle + 180°`

## 物理原理

### 摩擦力方向
- **平面（inclineAngle = 0°）：** 摩擦力沿水平方向（0° 或 180°）
- **斜面（inclineAngle > 0°）：** 摩擦力沿地面方向（inclineAngle 或 inclineAngle + 180°）

### 摩擦力大小
- **静摩擦：** f ≤ μ·N，方向与平行外力相反
  - 若 |F_∥| ≤ μ·N：f = |F_∥|（物体保持静止）
  - 若 |F_∥| > μ·N：f = μ·N（物体开始滑动）
- **动摩擦：** f = μ·N，方向与速度相反

### 力的投影
计算外力在地面方向的分量：
```
地面方向单位矢量：(cos(θ), sin(θ))
外力平行分量：F_∥ = Fx·cos(θ) + Fy·sin(θ)
```

---

## 代码变更

### 1. PhysicsEngine.js - calculateFriction 函数

**修改前：**
```javascript
function calculateFriction(normalForce, mu, velocity = { x: 0, y: 0 }, appliedForceParallel = 0) {
  const velocityMag = Math.sqrt(velocity.x ** 2 + velocity.y ** 2);
  const maxFriction = mu * normalForce;

  if (velocityMag < 0.001) {
    // 静摩擦
    if (Math.abs(appliedForceParallel) <= maxFriction) {
      return {
        magnitude: Math.abs(appliedForceParallel),
        direction: appliedForceParallel >= 0 ? -1 : 1,
        type: 'static',
        label: 'f (静)'
      };
    } else {
      return {
        magnitude: maxFriction,
        direction: -Math.sign(appliedForceParallel),
        type: 'kinetic',
        label: 'f (动)'
      };
    }
  } else {
    // 动摩擦
    return {
      magnitude: maxFriction,
      direction: -Math.sign(velocity.x),  // ❌ 只考虑 x 方向
      type: 'kinetic',
      label: 'f (动)'
    };
  }
}
```

**修改后：**
```javascript
function calculateFriction(normalForce, mu, velocity = { x: 0, y: 0 }, netForceWithoutFriction = { fx: 0, fy: 0 }, inclineAngle = 0) {
  const velocityMag = Math.sqrt(velocity.x ** 2 + velocity.y ** 2);
  const maxFriction = mu * normalForce;

  // 地面方向（平行于接触面）
  const surfaceAngleRad = inclineAngle * Math.PI / 180;
  const surfaceUnitX = Math.cos(surfaceAngleRad);
  const surfaceUnitY = Math.sin(surfaceAngleRad);

  // 计算外力在地面方向的分量（投影）
  const forceParallel = netForceWithoutFriction.fx * surfaceUnitX + netForceWithoutFriction.fy * surfaceUnitY;

  if (velocityMag < 0.001) {
    // 静摩擦
    if (Math.abs(forceParallel) <= maxFriction) {
      const frictionAngle = forceParallel >= 0
        ? (inclineAngle + 180) % 360
        : inclineAngle;

      return {
        magnitude: Math.abs(forceParallel),
        angle: frictionAngle,  // ✓ 返回角度而不是方向
        type: 'static',
        label: 'f (静)'
      };
    } else {
      const frictionAngle = forceParallel >= 0
        ? (inclineAngle + 180) % 360
        : inclineAngle;

      return {
        magnitude: maxFriction,
        angle: frictionAngle,
        type: 'kinetic',
        label: 'f (动)'
      };
    }
  } else {
    // 动摩擦
    const velocityParallel = velocity.x * surfaceUnitX + velocity.y * surfaceUnitY;

    const frictionAngle = velocityParallel >= 0
      ? (inclineAngle + 180) % 360
      : inclineAngle;

    return {
      magnitude: maxFriction,
      angle: frictionAngle,  // ✓ 沿地面方向
      type: 'kinetic',
      label: 'f (动)'
    };
  }
}
```

**关键变更：**
1. 新增参数 `inclineAngle`（斜面角度）
2. 参数 `appliedForceParallel` 改为 `netForceWithoutFriction`（完整的合力对象）
3. 计算地面方向单位矢量
4. 通过投影计算外力和速度在地面方向的分量
5. 返回 `angle` 而不是 `direction`

---

### 2. useForceAnalysisStore.js - updateCalculations

**修改前：**
```javascript
if (N > 0.01) {
  friction = calculateFriction(
    N,
    state.mu,
    state.velocity,
    netForceWithoutFriction.fx  // ❌ 只传递 x 分量
  );

  frictionAngle = (friction.magnitude > 0.01)
    ? (friction.direction < 0 ? 180 : 0)  // ❌ 固定为水平方向
    : 0;

  if (friction.magnitude > 0.01) {
    allForces.push({
      magnitude: friction.magnitude,
      angle: frictionAngle
    });
  }
}
```

**修改后：**
```javascript
if (N > 0.01 && state.mu > 0) {
  friction = calculateFriction(
    N,
    state.mu,
    state.velocity,
    netForceWithoutFriction,  // ✓ 传递完整合力对象
    state.inclineAngle        // ✓ 传递斜面角度
  );

  if (friction.magnitude > 0.01) {
    allForces.push({
      magnitude: friction.magnitude,
      angle: friction.angle  // ✓ 直接使用返回的角度
    });
  }
}
```

**关键变更：**
1. 传递完整的 `netForceWithoutFriction` 对象
2. 传递 `state.inclineAngle`
3. 直接使用返回的 `friction.angle`
4. 添加 `state.mu > 0` 检查（优化）

---

### 3. useForceAnalysisStore.js - simulationLoop

**修改前：**
```javascript
if (N > 0.01 && state.mu > 0) {
  const friction = calculateFriction(
    N,
    state.mu,
    state.velocity,
    netForceWithoutFriction.fx  // ❌ 只传递 x 分量
  );

  if (friction.magnitude > 0.01) {
    const frictionAngle = friction.direction < 0 ? 180 : 0;  // ❌ 固定为水平
    forcesForPhysics.push({
      magnitude: friction.magnitude,
      angle: frictionAngle
    });
  }
}
```

**修改后：**
```javascript
if (N > 0.01 && state.mu > 0) {
  const friction = calculateFriction(
    N,
    state.mu,
    state.velocity,
    netForceWithoutFriction,  // ✓ 传递完整合力对象
    state.inclineAngle        // ✓ 传递斜面角度
  );

  if (friction.magnitude > 0.01) {
    forcesForPhysics.push({
      magnitude: friction.magnitude,
      angle: friction.angle  // ✓ 直接使用返回的角度
    });
  }
}
```

**关键变更：**
与 `updateCalculations` 相同的修改

---

## 测试场景

### 场景 1：平面（inclineAngle = 0°）
- 添加一个向右的力（0°，50N）
- 预期：摩擦力向左（180°）
- 大小：min(50N, μ·mg)

### 场景 2：斜面（inclineAngle = 30°）
- 只有重力和支持力
- 预期：摩擦力沿斜面向上（30°）
- 大小：μ·N（如果物体下滑）

### 场景 3：斜面 + 自定义力
- 斜面角度 30°
- 添加沿斜面向下的力（210°，50N）
- 预期：摩擦力沿斜面向上（30°）
- 大小：取决于合力和最大静摩擦力

### 场景 4：运动中的摩擦
- 物体在斜面上运动
- 预期：摩擦力方向与速度方向相反
- 大小：μ·N

---

## 物理验证

### 平面情况（θ = 0°）
```
地面方向：(1, 0)
外力平行分量：Fx·1 + Fy·0 = Fx
摩擦力角度：Fx > 0 ? 180° : 0°
```
✓ 与原逻辑一致

### 斜面情况（θ = 30°）
```
地面方向：(cos(30°), sin(30°)) = (0.866, 0.5)
重力：(0, -mg)
外力平行分量：0·0.866 + (-mg)·0.5 = -0.5mg
摩擦力角度：-0.5mg < 0 ? 30° : 210°
```
✓ 摩擦力沿斜面向上（30°），阻止下滑

---

## 角度约定

- **0°：** 水平向右
- **90°：** 垂直向上
- **180°：** 水平向左
- **270°：** 垂直向下
- **inclineAngle：** 地面向右上倾斜的角度
- **inclineAngle + 180°：** 地面向左下倾斜的方向

---

## 注意事项

1. **摩擦力只在有支持力时存在：** `N > 0.01`
2. **摩擦因数为 0 时无摩擦：** `mu > 0`
3. **静摩擦和动摩擦的判断：** 速度阈值 0.001 m/s
4. **角度归一化：** 使用 `% 360` 确保角度在 [0, 360) 范围内

---

## 相关文件

- `frontend/src/utils/PhysicsEngine.js` - 物理引擎核心计算
- `frontend/src/store/useForceAnalysisStore.js` - 状态管理和物理更新

---

## 更新日期

2026-03-05

## 更新者

Claude (Sonnet 4.6)
