# Change: Add Interactive Force Analysis Visualization

## Why

当前受力分析模块使用静态 ECharts 图表，缺乏交互性。用户无法直观地通过拖拽添加力矢量，无法实时观察物体在斜面上的运动模拟，也无法在平面和斜面坐标系之间切换。需要实现一个高度交互的 p5.js 力学模拟器，支持直观的力矢量编辑和牛顿定律运动模拟，同时提供完整的教学辅助功能（静/动摩擦切换、力的悬浮标注、坐标系实时转换）。

## What Changes

- **ADDED** Interactive force canvas using p5.js with drag-to-create force vectors
- **ADDED** Physics engine utility (`PhysicsEngine.js`) with vector operations and motion simulation
- **ADDED** Dual-mode coordinate system (ground frame vs inclined plane frame) with one-tap toggle
- **ADDED** Real-time friction force calculation with adjustable μ coefficient (0.0-1.0)
- **ADDED** Static/kinetic friction switching based on motion state
- **ADDED** Newton's law motion simulator with Euler integration
- **ADDED** Force vector floating labels showing name (F₁, G, f, etc.) and magnitude
- **ADDED** Resultant force (F_net) rendered as red dashed arrow with real-time calculation
- **ADDED** Ghost trail trajectory during motion simulation with fade-out effect
- **ADDED** Force management panel with a2ui Tabs for parameters and data monitoring
- **ADDED** ECharts v-t and a-t curve visualization during simulation
- **MODIFIED** Existing force analysis component to integrate new interactive canvas

## Impact

- Affected specs:
  - `visualization-module` - MODIFIED: Enhanced force analysis with interactive features
  - New spec: `physics-engine` - ADDED: Physics calculation and simulation utilities
- Affected code:
  - Frontend: `ForceCanvas.jsx` (new), `PhysicsEngine.js` (new), `useForceAnalysisStore` (new)
  - Dependencies: `react-p5` (new), `p5` (new)
- **BREAKING**: Force analysis route changes from static chart to interactive canvas

## Key Technical Decisions

### 1. p5.js vs pure Canvas API
- **Choice**: p5.js with react-p5 wrapper
- **Rationale**: Simplifies vector drawing, coordinate transformations, and mouse interaction

### 2. Client-side vs Server-side Physics
- **Choice**: Pure client-side physics engine
- **Rationale**: Real-time responsiveness (60fps), no API latency, educational transparency

### 3. Coordinate System Strategy
- **Approach**: Store all forces in ground frame, render with rotation transform for inclined frame
- **Visualization**: `push()` → `translate(origin)` → `rotate(θ)` → draw → `pop()`
- **Note**: Coordinate rotation must be thoroughly commented in code

### 4. Force Interaction Model (双模驱动)
1. **Canvas drag**: Click particle → drag → creates force vector with magnitude/angle
2. **Panel control**: Select force → adjust via a2ui Slider (magnitude) + InputNumber (angle)

### 5. Friction Force Logic
- **Static friction**: f ≤ μₛ·N, opposes tendency of motion
- **Kinetic friction**: f = μₖ·N, opposes velocity direction
- **Auto-switch**: System automatically switches based on motion state

## User Experience Flow

```
用户打开受力分析页面
    ↓
选择平面/斜面模式（设置斜面角度 θ: 0°-60°）
    ↓
[模式1] 画布拖拽：点击质点 → 拖拽鼠标 → 生成力箭头
[模式2] 面板控制：添加力 → 设置大小和角度
    ↓
拖动摩擦因数 μ 滑块 (0.0-1.0)，实时更新
    ↓
自动计算正压力：
  - 平面: N = mg
  - 斜面: N = mg·cosθ
自动计算摩擦力：
  - 静止: f = min(μ·N, F_∥)
  - 运动: f = μ·N
    ↓
实时显示：
  - 所有力的箭头（带悬浮标签：名称+数值）
  - 合力 F_net = ΣF (红色虚线箭头)
  - ΣFx, ΣFy 实时数值
    ↓
点击"播放" → 运动模拟开始
  - 基于 a = F_net / m
  - 欧拉积分更新位置
  - 物体留下淡出残影轨迹（最多100点）
  - 到达边界自动停止
    ↓
ECharts 实时显示 v-t / a-t 曲线（可切换）
```

## Success Criteria

1. **交互创建力**: 拖拽生成力矢量，箭头长度和方向准确反映数值
2. **坐标系切换**: 平面/斜面坐标系一键切换，公式和标签同步更新
3. **运动模拟**: 基于 F=ma 的欧拉积分，残影轨迹流畅淡出
4. **摩擦力逻辑**: 根据 μ 和 θ 自动计算 f = μN，静/动摩擦自动切换
5. **力的标注**: 每个力箭头末端悬浮显示名称（F₁, G, f, N）和数值
6. **合力显示**: 红色虚线箭头实时显示合力方向和大小
7. **a2ui 集成**: 滑块拖动时 p5.js 画布实时重绘（<100ms 延迟）
