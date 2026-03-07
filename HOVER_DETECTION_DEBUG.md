# 悬停检测问题调试

## 问题描述

切换到斜面坐标系后，鼠标悬停在力箭头上时不显示tooltip，但在空白处有时会显示。

## 可能的原因

1. **坐标转换错误**：`screenToCanvas` 函数的旋转变换可能有误
2. **角度使用错误**：命中检测使用的角度与绘制使用的角度不一致
3. **坐标系混淆**：绘制在旋转坐标系，但检测在屏幕坐标系

## 调试步骤

### 1. 启动开发服务器

```bash
cd frontend
npm run dev
```

访问：http://localhost:5173/visual/mechanics/force-interactive

### 2. 打开浏览器控制台

按 F12 打开开发者工具，切换到 Console 标签

### 3. 测试场景

#### 场景 A：地面坐标系（基准测试）

1. 确保斜面角度为 0°（地面坐标系）
2. 添加一个自定义力：按住 Shift，从质点向右上方拖动（角度约 45°，大小 50N）
3. 移动鼠标到力箭头上
4. **预期**：应该显示 tooltip，控制台输出命中检测信息

#### 场景 B：斜面坐标系（问题场景）

1. 设置斜面角度为 30°
2. 点击"切换坐标系"按钮，切换到斜面坐标系
3. 添加一个自定义力：按住 Shift，从质点向右上方拖动
4. 移动鼠标到力箭头上
5. **当前问题**：tooltip 不显示或位置错误

### 4. 查看调试日志

当鼠标接近力箭头时，控制台会输出：

```javascript
[isMouseOnForceArrow] F1 {
  mouseScreen: { x: 500, y: 300 },      // 屏幕坐标
  canvasCoord: { x: 120, y: -50 },      // 转换后的画布坐标
  forceOrigin: { x: 0, y: -15 },        // 力的起点（小球中心）
  arrowEnd: { x: 70.7, y: -85.7 },      // 箭头终点
  distToArrowhead: 52.3,                // 鼠标到箭头末端的距离
  distToLine: 15.2,                     // 鼠标到箭头线的距离
  angle: 45,                            // 力的角度（显示角度）
  coordinateSystem: 'inclined',         // 当前坐标系
  inclineAngle: 30                      // 斜面角度
}
```

### 5. 分析日志

#### 检查点 1：坐标转换是否正确

- `mouseScreen` 是屏幕坐标（相对于画布左上角）
- `canvasCoord` 是转换后的画布坐标（相对于原点，考虑旋转）
- **验证方法**：
  - 在地面坐标系中，`canvasCoord` 应该约等于 `mouseScreen - origin`
  - 在斜面坐标系中，`canvasCoord` 应该是旋转后的坐标

#### 检查点 2：箭头位置是否正确

- `forceOrigin` 是力的起点（小球中心）
- `arrowEnd` 是箭头终点
- **验证方法**：
  - 箭头长度 = `sqrt((arrowEnd.x - forceOrigin.x)^2 + (arrowEnd.y - forceOrigin.y)^2)`
  - 应该等于 `magnitude * PIXELS_PER_NEWTON` (magnitude * 2.0)

#### 检查点 3：距离计算是否正确

- `distToArrowhead` 应该 ≤ 20 才能命中箭头末端
- `distToLine` 应该 ≤ 10 才能命中箭头线
- **如果距离很大**（如 > 100），说明坐标转换有问题

## 常见问题诊断

### 问题 1：distToArrowhead 和 distToLine 都很大

**原因**：坐标转换错误

**检查**：
- `screenToCanvas` 函数的旋转方向是否正确
- 画布旋转是 `p.rotate(-inclineAngle)`（顺时针）
- 逆变换应该是逆时针旋转 `+inclineAngle`

**修复**：检查 `screenToCanvas` 函数（第962-978行）

### 问题 2：在空白处显示 tooltip

**原因**：箭头终点位置计算错误

**检查**：
- `force.angle` 是显示角度还是存储角度？
- 绘制时使用的角度和检测时使用的角度是否一致？

**修复**：确保 `drawForceVector` 和 `isMouseOnForceArrow` 使用相同的角度

### 问题 3：地面坐标系正常，斜面坐标系异常

**原因**：角度转换问题

**检查**：
- `forces` 数组中的角度是否已经转换为显示角度？
- 检测时是否又进行了一次转换（双重转换）？

**修复**：确保只转换一次

## 预期的正确行为

### 地面坐标系（inclineAngle = 0）

```javascript
// 力：45°，大小 50N
[isMouseOnForceArrow] F1 {
  mouseScreen: { x: 630, y: 370 },
  canvasCoord: { x: 70, y: -30 },       // 约等于 mouseScreen - origin
  forceOrigin: { x: 0, y: -15 },
  arrowEnd: { x: 70.7, y: -85.7 },      // 45° 方向，长度 100px
  distToArrowhead: 15.2,                // < 20，应该命中
  distToLine: 8.5,                      // < 10，应该命中
  angle: 45,
  coordinateSystem: 'ground',
  inclineAngle: 0
}
```

### 斜面坐标系（inclineAngle = 30）

```javascript
// 力：地面坐标系 45°，显示角度 15°（45 - 30）
[isMouseOnForceArrow] F1 {
  mouseScreen: { x: 630, y: 370 },
  canvasCoord: { x: 85.6, y: -5.0 },    // 旋转后的坐标
  forceOrigin: { x: 0, y: -15 },
  arrowEnd: { x: 96.6, y: -41.0 },      // 15° 方向（在旋转坐标系中）
  distToArrowhead: 18.3,                // < 20，应该命中
  distToLine: 7.2,                      // < 10，应该命中
  angle: 15,                            // 显示角度
  coordinateSystem: 'inclined',
  inclineAngle: 30
}
```

## 下一步

根据控制台输出的调试信息，确定问题所在：

1. 如果 `canvasCoord` 明显错误 → 修复 `screenToCanvas`
2. 如果 `arrowEnd` 位置错误 → 检查角度使用
3. 如果距离计算正确但仍不命中 → 检查命中半径常量

## 相关文件

- `frontend/src/components/visual/ForceCanvas.jsx` - 画布和命中检测
  - `screenToCanvas` (第962行) - 坐标转换
  - `isMouseOnForceArrow` (第1011行) - 命中检测
  - `onMouseMove` (第1372行) - 鼠标移动处理

## 修改日期

2026-03-05
