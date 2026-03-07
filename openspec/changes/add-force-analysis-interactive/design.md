# Design: Interactive Force Analysis Visualization

## Context

现有 ForceAnalysisChart.jsx 使用 ECharts 静态绘制力矢量，用户无法交互。新的需求要求：
- 画布拖拽创建力矢量
- 平面/斜面模式切换
- 实时运动模拟
- a2ui 参数控制面板

## Goals / Non-Goals

### Goals
- 实现基于 p5.js 的交互式力矢量编辑器
- 支持平面和斜面两种场景模式
- 实时计算合力、加速度、运动轨迹
- 使用 a2ui 组件构建参数控制面板
- 提供坐标系切换功能

### Non-Goals
- 3D 渲染（保持 2D 平面）
- 多体相互作用（单质点）
- 碰撞检测（简化为边界停止）
- 旋转参考系（科氏力等）

## Decisions

### Decision 1: Data Structure for Forces

**What**: 使用数组存储力矢量，每个力包含唯一 ID

**Why**: 支持增删改查，便于面板选择和编辑

```javascript
{
  id: 'force-1',
  type: 'custom', // or 'gravity', 'normal', 'friction'
  magnitude: 50,  // N
  angle: 0,       // degrees from x-axis
  color: '#3b82f6'
}
```

### Decision 2: Coordinate System Rotation

**What**: 存储原始力数据，渲染时应用 p5.js 变换

**Why**: 单一数据源，避免转换误差

```javascript
// 斜面坐标系渲染
function drawInclinedFrame() {
  push();
  translate(originX, originY);
  rotate(inclineAngle);  // 关键：旋转画布
  drawAxes();
  drawForces();
  pop();
}
```

### Decision 3: Physics Simulation Time Step

**What**: 使用固定时间步长 Δt = 1/60s，欧拉积分

**Why**: 简单稳定，满足教学演示需求

```javascript
// 欧拉积分
ax = F_net_x / m;
ay = F_net_y / m;
vx += ax * dt;
vy += ay * dt;
x += vx * dt;
y += vy * dt;
```

### Decision 4: Friction Force Calculation

**What**: 根据场景模式自动计算摩擦力

**Why**: 教学正确性，用户只需调整 μ

```javascript
// 平面：N = mg
// 斜面：N = mg·cosθ
// f = μN (direction opposite to velocity/tendency)
```

### Decision 5: a2ui Panel Structure

**What**: 使用 Tabs 分离"参数配置"和"数据监控"

**Why**: 避免界面拥挤，符合 a2ui 设计模式

```jsx
<Tabs>
  <Tab label="参数配置">
    <!-- 力列表、环境参数 -->
  </Tab>
  <Tab label="数据监控">
    <!-- 实时数值、曲线图 -->
  </Tab>
</Tabs>
```

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    ForceAnalysisPage                         │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌─────────────────────┐  ┌─────────────────────────────┐  │
│  │   ForceCanvas       │  │   a2ui Control Panel        │  │
│  │   (p5.js)           │  │                             │  │
│  │                     │  │  ┌─────────────────────────┐ │  │
│  │  ┌───┐              │  │  │ Tabs                    │ │  │
│  │  │ ● │ F1           │  │  ├─ 参数配置              │ │  │
│  │  └───┘              │  │  │  ├─ 力列表 (添加/删除)  │ │  │
│  │     F_net (dashed)   │  │  │  ├─ 环境参数 (μ, θ, m) │ │  │
│  │                     │  │  │  ├─ 坐标系切换          │ │  │
│  │  斜面 / 平面         │  │  ├─ 数据监控              │ │  │
│  │                     │  │  │  ├─ 实时数值表          │ │  │
│  │  [▶] [⏸] [↺]      │  │  │  └─ v-t / a-t 图表      │ │  │
│  └─────────────────────┘  └─────────────────────────────┘  │
│                                                               │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │              TrajectoryChart (ECharts)                   │ │
│  │              v-t / a-t curve                             │ │
│  └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    PhysicsEngine.js                         │
├─────────────────────────────────────────────────────────────┤
│  Vector class (add, sub, mult, mag, angle)                  │
│  calculateNetForce(forces)                                   │
│  calculateFriction(normalForce, mu, velocity)                │
│  simulateStep(state, dt) → newState                         │
│  isInclinedMode() → boolean                                  │
└─────────────────────────────────────────────────────────────┘
```

## State Management (Zustand)

```javascript
useForceAnalysisStore = {
  // 环境参数
  mass: 10,           // kg
  mu: 0.3,            // friction coefficient
  inclineAngle: 30,   // degrees

  // 模式
  isInclinedMode: false,
  coordinateSystem: 'ground', // 'ground' | 'inclined'

  // 力数组
  forces: [
    { id: 'gravity', type: 'gravity', magnitude: 98, angle: 270 },
    { id: 'force-1', type: 'custom', magnitude: 50, angle: 0 }
  ],
  selectedForceId: null,

  // 运动状态
  isPlaying: false,
  simulationTime: 0,
  trajectory: [{x, y, vx, vy, t}],

  // 计算结果
  netForce: { fx, fy, magnitude, angle },
  acceleration: { ax, ay, magnitude, angle },
}
```

### Decision 6: Static/Kinetic Friction Switching

**What**: 系统根据运动状态自动切换静摩擦和动摩擦

**Why**: 教学正确性，真实反映物理行为

```javascript
// 静/动摩擦切换逻辑
function calculateFriction(N, mu, velocity, appliedForceParallel) {
  const velocityMag = Math.sqrt(velocity.x**2 + velocity.y**2);

  if (velocityMag < 0.001) {
    // 静止状态：静摩擦
    const maxStaticFriction = mu * N;
    if (appliedForceParallel <= maxStaticFriction) {
      // 静摩擦力等于外力，物体保持静止
      return {
        magnitude: appliedForceParallel,
        direction: -Math.sign(appliedForceParallel),
        type: 'static'
      };
    } else {
      // 超过最大静摩擦，开始滑动
      return {
        magnitude: maxStaticFriction,
        direction: -Math.sign(velocity.x || appliedForceParallel),
        type: 'kinetic'
      };
    }
  } else {
    // 运动状态：动摩擦
    return {
      magnitude: mu * N,
      direction: -Math.sign(velocity.x),
      type: 'kinetic'
    };
  }
}
```

### Decision 7: Force Vector Floating Labels

**What**: 每个力箭头末端显示悬浮标签（名称 + 数值）

**Why**: 帮助学生识别不同类型的力，直观理解大小

```javascript
// 力标签绘制
function drawForceLabel(force, x, y) {
  const label = `${force.name}: ${force.magnitude.toFixed(1)}N`;

  push();
  fill(0);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(14);

  // 背景（半透明白色，提高可读性）
  fill(255, 255, 255, 200);
  rectMode(CENTER);
  rect(x + 20, y - 10, textWidth(label) + 10, 20, 4);

  // 文字
  fill(force.color);
  text(label, x + 20, y - 10);
  pop();
}
```

### Decision 8: Parameter Ranges and Precision

**What**: 定义所有参数的取值范围和精度

```javascript
const PARAMETER_RANGES = {
  mass: { min: 1, max: 100, default: 10, step: 1, unit: 'kg' },
  mu: { min: 0.0, max: 1.0, default: 0.3, step: 0.05, unit: '' },
  inclineAngle: { min: 0, max: 60, default: 0, step: 1, unit: '°' },
  forceMagnitude: { min: 0, max: 200, default: 50, step: 1, unit: 'N' },
  forceAngle: { min: 0, max: 360, default: 0, step: 1, unit: '°' }
};
```

### Decision 9: Ghost Trail Rendering

**What**: 运动模拟时绘制淡出残影轨迹

**Why**: 帮助学生理解运动路径和速度变化

```javascript
// 残影轨迹绘制（越新的点越不透明）
function drawGhostTrail(trajectory) {
  noFill();

  for (let i = 1; i < trajectory.length; i++) {
    const point = trajectory[i];
    const prevPoint = trajectory[i - 1];

    // 透明度随索引递增（新的点更不透明）
    const alpha = (i / trajectory.length) * 200;

    push();
    stroke(100, 150, 255, alpha);
    strokeWeight(2);
    line(prevPoint.x, prevPoint.y, point.x, point.y);
    pop();
  }
}
```

## Open Questions

1. **Q**: 力矢量的最大数量限制？
   **A**: 限制 10 个自定义力（不含重力、支持力、摩擦力），避免界面混乱

2. **Q**: 斜面角度范围？
   **A**: 0° - 60°，超过 60° 后物理意义变弱

3. **Q**: 残影轨迹的最大长度？
   **A**: 100 个点，超出后移除旧点（FIFO）

4. **Q**: 静摩擦和动摩擦是否使用不同的 μ 值？
   **A**: 简化为单一 μ 值，教学场景下足够精确

## Dependencies

```json
{
  "react-p5": "^1.4.0",
  "p5": "^1.9.0"
}
```

**Note**: p5.js 已在 package.json 中，仅需添加 react-p5

## CSS Classes (a2ui)

```css
/* 力矢量箭头样式（p5.js 内部绘制，此处仅供参考）*/
.force-arrow-stroke { stroke-width: 3; }
.force-net-dashed { stroke-dasharray: 8,4; stroke: #ef4444; }

/* 画布容器 */
.force-canvas-wrapper {
  position: relative;
  width: 100%;
  height: 450px;
  background: #f8fafc;
  border-radius: 8px;
  overflow: hidden;
}

/* 控制面板 */
.force-control-panel {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-height: 450px;
  overflow-y: auto;
}
```

## Code Comment Requirements

### Coordinate Rotation Comments (Required)

所有涉及坐标系旋转的代码必须添加详细注释：

```javascript
// ========================================
// 斜面坐标系渲染
// ========================================
// 斜面坐标系的特点：
//   - x 轴沿斜面向下/上
//   - y 轴垂直于斜面向上
//   - 重力需要分解：Gx = mg·sin(θ), Gy = -mg·cos(θ)
//
// 坐标变换步骤：
//   1. push() - 保存当前绘图状态
//   2. translate(originX, originY) - 将原点移到斜面底端
//   3. rotate(angle * PI / 180) - 旋转画布到斜面角度
//   4. 绘制所有元素（此时坐标已相对于斜面）
//   5. pop() - 恢复原始坐标系
// ========================================
function drawInclinedFrame(angle) {
  push();                    // 保存状态
  translate(originX, originY); // 移动原点
  rotate(angle * PI / 180);  // 旋转画布
  // ... 绘制内容
  pop();                     // 恢复状态
}
```

### Physics Calculation Comments (Required)

所有物理计算公式必须添加注释说明：

```javascript
// ========================================
// 摩擦力计算
// ========================================
// 输入：
//   N - 正压力 (N)
//   mu - 摩擦因数 (无量纲)
//   velocity - 速度矢量 {x, y}
//   appliedForceParallel - 平行于接触面的外力分量
// 输出：
//   摩擦力矢量 {magnitude, direction, type}
//
// 物理原理：
//   - 静摩擦：f ≤ μs·N，方向与外力相反
//   - 动摩擦：f = μk·N，方向与速度相反
// ========================================
```
