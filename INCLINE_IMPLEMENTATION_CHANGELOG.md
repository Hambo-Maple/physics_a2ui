# 斜面可视化实现 - 完整变更记录

## 实现日期
2026-03-05

## 需求
用户要求：在斜面模式下，画布中能够体现地面的倾斜，而不是仅在计算中考虑斜面角度。

## 实现方案
通过旋转整个 p5.js 画布坐标系来实现地面的视觉倾斜效果。

---

## 文件变更清单

### 1. ForceCanvas.jsx

#### 变更 1：画布旋转（drawScene 函数）
**位置：** 第 417-420 行

**修改前：**
```javascript
// 移动到原点
p.translate(originX, originY);

// 绘制地面（在旋转后的坐标系中，地面始终是水平的）
drawGround(p);
```

**修改后：**
```javascript
// 移动到原点
p.translate(originX, originY);

// 如果是斜面模式，旋转整个画布
if (currentProps.coordinateSystem === 'inclined' && currentProps.inclineAngle > 0) {
  p.rotate(-currentProps.inclineAngle * Math.PI / 180);
}

// 绘制地面（在旋转后的坐标系中，地面始终是水平的）
drawGround(p);
```

**说明：**
- 使用 `p.rotate(-inclineAngle)` 顺时针旋转画布
- 旋转发生在 `p.translate()` 之后，以原点为中心旋转
- 只在斜面坐标系且角度 > 0 时旋转

---

#### 变更 2：坐标转换函数（screenToCanvas）
**位置：** 第 878-896 行

**新增函数：**
```javascript
/**
 * 将屏幕坐标转换为画布坐标（考虑旋转）
 *
 * 画布旋转：p.rotate(-inclineAngle) 顺时针旋转
 * 逆变换：需要逆时针旋转 +inclineAngle
 */
const screenToCanvas = (screenX, screenY, originX, originY, inclineAngle) => {
  // 相对于原点的坐标
  const dx = screenX - originX;
  const dy = screenY - originY;

  // 如果有旋转，需要反向旋转来得到画布坐标
  // 画布顺时针旋转了 -inclineAngle，所以逆变换需要逆时针旋转 +inclineAngle
  if (inclineAngle > 0) {
    const rad = inclineAngle * Math.PI / 180;
    return {
      x: dx * Math.cos(rad) + dy * Math.sin(rad),
      y: -dx * Math.sin(rad) + dy * Math.cos(rad)
    };
  }

  return { x: dx, y: dy };
};
```

**说明：**
- 实现屏幕坐标到画布坐标的逆变换
- 使用旋转矩阵：
  - x = dx·cos(θ) + dy·sin(θ)
  - y = -dx·sin(θ) + dy·cos(θ)
- 用于所有鼠标交互的坐标转换

---

#### 变更 3：质点命中检测（isMouseOnParticle）
**位置：** 第 901-924 行

**修改前：**
```javascript
const isMouseOnParticle = (p, originX, originY) => {
  const pixelScale = 3;
  const offsetX = (propsRef.current.particlePosition?.x || 0) * pixelScale;
  const offsetY = -(propsRef.current.particlePosition?.y || 0) * pixelScale;
  const ballRadius = 15;

  const particleX = offsetX;
  const particleY = offsetY - ballRadius;

  const dist = Math.sqrt((p.mouseX - originX - particleX) ** 2 + (p.mouseY - originY - particleY) ** 2);
  return dist <= PARTICLE_RADIUS;
};
```

**修改后：**
```javascript
const isMouseOnParticle = (p, originX, originY) => {
  const pixelScale = 3;
  const offsetX = (propsRef.current.particlePosition?.x || 0) * pixelScale;
  const offsetY = -(propsRef.current.particlePosition?.y || 0) * pixelScale;
  const ballRadius = 15;

  // 将鼠标坐标转换为画布坐标
  const currentProps = propsRef.current;
  const canvasCoord = screenToCanvas(
    p.mouseX, p.mouseY,
    originX, originY,
    currentProps.coordinateSystem === 'inclined' ? currentProps.inclineAngle : 0
  );

  // 小球中心位置（向上偏移了半径）
  const particleX = offsetX;
  const particleY = offsetY - ballRadius;

  const dist = Math.sqrt((canvasCoord.x - particleX) ** 2 + (canvasCoord.y - particleY) ** 2);
  return dist <= PARTICLE_RADIUS;
};
```

**说明：**
- 使用 `screenToCanvas` 转换鼠标坐标
- 在画布坐标系中计算距离
- 支持旋转后的正确点击检测

---

#### 变更 4：力箭头命中检测（isMouseOnForceArrow）
**位置：** 第 929-966 行

**修改前：**
```javascript
const isMouseOnForceArrow = (p, force, originX, originY) => {
  const ballRadius = 15;
  const pixelScale = 3;
  const offsetX = (propsRef.current.particlePosition?.x || 0) * pixelScale;
  const offsetY = -(propsRef.current.particlePosition?.y || 0) * pixelScale;

  const forceOriginX = offsetX;
  const forceOriginY = offsetY - ballRadius;

  const angleRad = force.angle * Math.PI / 180;
  const endX = forceOriginX + force.magnitude * PIXELS_PER_NEWTON * Math.cos(angleRad);
  const endY = forceOriginY - force.magnitude * PIXELS_PER_NEWTON * Math.sin(angleRad);

  // 检测箭头末端
  const distToArrowhead = Math.sqrt((p.mouseX - originX - endX) ** 2 + (p.mouseY - originY - endY) ** 2);
  if (distToArrowhead <= ARROW_HEAD_HIT_RADIUS) return true;

  // 检测箭头线
  const distToLine = pointToLineSegmentDistance(
    p.mouseX - originX, p.mouseY - originY,
    forceOriginX, forceOriginY,
    endX, endY
  );
  return distToLine <= ARROW_LINE_HIT_RADIUS;
};
```

**修改后：**
```javascript
const isMouseOnForceArrow = (p, force, originX, originY) => {
  const ballRadius = 15;
  const pixelScale = 3;
  const offsetX = (propsRef.current.particlePosition?.x || 0) * pixelScale;
  const offsetY = -(propsRef.current.particlePosition?.y || 0) * pixelScale;

  // 将鼠标坐标转换为画布坐标
  const currentProps = propsRef.current;
  const canvasCoord = screenToCanvas(
    p.mouseX, p.mouseY,
    originX, originY,
    currentProps.coordinateSystem === 'inclined' ? currentProps.inclineAngle : 0
  );

  // 力从小球球心出发（在画布坐标系中）
  const forceOriginX = offsetX;
  const forceOriginY = offsetY - ballRadius;

  // 计算箭头终点（在画布坐标系中）
  const angleRad = force.angle * Math.PI / 180;
  const endX = forceOriginX + force.magnitude * PIXELS_PER_NEWTON * Math.cos(angleRad);
  const endY = forceOriginY - force.magnitude * PIXELS_PER_NEWTON * Math.sin(angleRad);

  // 检测箭头末端
  const distToArrowhead = Math.sqrt((canvasCoord.x - endX) ** 2 + (canvasCoord.y - endY) ** 2);
  if (distToArrowhead <= ARROW_HEAD_HIT_RADIUS) return true;

  // 检测箭头线
  const distToLine = pointToLineSegmentDistance(
    canvasCoord.x, canvasCoord.y,
    forceOriginX, forceOriginY,
    endX, endY
  );
  return distToLine <= ARROW_LINE_HIT_RADIUS;
};
```

**说明：**
- 使用 `screenToCanvas` 转换鼠标坐标
- 在画布坐标系中计算箭头末端和线段距离
- 支持旋转后的正确悬停和点击检测

---

#### 变更 5：拖拽处理（handleMouseDragged）
**位置：** 第 1090-1172 行

**修改前：**
```javascript
const handleMouseDragged = (p) => {
  if (!interactionRef.current.isDragging) return;

  const currentProps = propsRef.current;
  const originX = width * 0.45;
  const originY = height * 0.55;
  const mode = interactionRef.current.mode;
  const snapDisabled = interactionRef.current.shiftPressed;

  const ballRadius = 15;
  const pixelScale = 3;
  const offsetX = (currentProps.particlePosition?.x || 0) * pixelScale;
  const offsetY = -(currentProps.particlePosition?.y || 0) * pixelScale;

  const forceOriginX = offsetX;
  const forceOriginY = offsetY - ballRadius;

  // 计算力的方向和大小
  const mouseX = p.mouseX - originX - forceOriginX;
  const mouseY = forceOriginY - (p.mouseY - originY);

  const magnitude = Math.max(0, Math.sqrt(mouseX * mouseX + mouseY * mouseY) / PIXELS_PER_NEWTON);
  let rawAngle = (Math.atan2(mouseY, mouseX) * 180 / Math.PI + 360) % 360;

  const angle = snapAngle(rawAngle, snapDisabled);

  // ... 后续处理
};
```

**修改后：**
```javascript
const handleMouseDragged = (p) => {
  if (!interactionRef.current.isDragging) return;

  // [关键修复] 排除控制面板区域的拖拽
  const PANEL_WIDTH = 280;
  if (p.mouseX < PANEL_WIDTH) {
    return;
  }

  const currentProps = propsRef.current;
  const originX = width * 0.45;
  const originY = height * 0.55;
  const mode = interactionRef.current.mode;
  const snapDisabled = interactionRef.current.shiftPressed;

  const ballRadius = 15;
  const pixelScale = 3;
  const offsetX = (currentProps.particlePosition?.x || 0) * pixelScale;
  const offsetY = -(currentProps.particlePosition?.y || 0) * pixelScale;

  // 将鼠标坐标转换为画布坐标（考虑旋转）
  const canvasCoord = screenToCanvas(
    p.mouseX, p.mouseY,
    originX, originY,
    currentProps.coordinateSystem === 'inclined' ? currentProps.inclineAngle : 0
  );

  // 力从小球球心出发（在画布坐标系中）
  const forceOriginX = offsetX;
  const forceOriginY = offsetY - ballRadius;

  // 计算力的方向和大小（在画布坐标系中）
  const mouseX = canvasCoord.x - forceOriginX;
  const mouseY = forceOriginY - canvasCoord.y;  // 注意y轴方向

  const magnitude = Math.max(0, Math.sqrt(mouseX * mouseX + mouseY * mouseY) / PIXELS_PER_NEWTON);
  let rawAngle = (Math.atan2(mouseY, mouseX) * 180 / Math.PI + 360) % 360;

  const angle = snapAngle(rawAngle, snapDisabled);

  // ... 后续处理
};
```

**说明：**
- 使用 `screenToCanvas` 转换鼠标坐标
- 在画布坐标系中计算力的方向和大小
- 确保拖拽创建/编辑力时角度正确

---

#### 变更 6：悬停检测（onMouseMove）
**位置：** 第 1294-1339 行

**修改前：**
```javascript
onMouseMove={(e) => {
  const rect = wrapperRef.current?.getBoundingClientRect();
  if (!rect) return;

  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;

  const originX = width * 0.45;
  const originY = height * 0.55;

  if (interactionRef.current.shiftPressed) {
    setHoveredForce(null);
    setTooltipPos(null);
    return;
  }

  let foundHovered = null;
  const currentProps = propsRef.current;

  for (const force of currentProps.forces || []) {
    const displayAngle = force.angle;

    if (isMouseOnForceArrow({ mouseX, mouseY }, { ...force, angle: displayAngle }, originX, originY)) {
      foundHovered = force;
      break;
    }
  }

  // ... 后续处理
}}
```

**修改后：**
```javascript
onMouseMove={(e) => {
  const rect = wrapperRef.current?.getBoundingClientRect();
  if (!rect) return;

  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;

  const originX = width * 0.45;
  const originY = height * 0.55;

  if (interactionRef.current.shiftPressed) {
    console.log('[ForceCanvas] onMouseMove: Shift pressed, clearing hover');
    setHoveredForce(null);
    setTooltipPos(null);
    return;
  }

  let foundHovered = null;
  const currentProps = propsRef.current;

  for (const force of currentProps.forces || []) {
    const displayAngle = force.angle;

    // 创建模拟的 p5 对象用于命中检测
    const mockP5 = { mouseX, mouseY };

    if (isMouseOnForceArrow(mockP5, { ...force, angle: displayAngle }, originX, originY)) {
      foundHovered = force;
      break;
    }
  }

  // ... 后续处理
}}
```

**说明：**
- 修复：创建模拟的 p5 对象 `{ mouseX, mouseY }` 传递给检测函数
- 确保悬停检测使用正确的坐标转换

---

## 技术细节

### 旋转矩阵数学

**正向旋转（画布坐标 → 屏幕坐标）：**
```
画布旋转角度：-θ（顺时针）
x' = x·cos(-θ) - y·sin(-θ) = x·cos(θ) + y·sin(θ)
y' = x·sin(-θ) + y·cos(-θ) = -x·sin(θ) + y·cos(θ)
```

**逆向旋转（屏幕坐标 → 画布坐标）：**
```
逆变换角度：+θ（逆时针）
x = x'·cos(θ) + y'·sin(θ)
y = -x'·sin(θ) + y'·cos(θ)
```

### 坐标系层次

1. **物理坐标系（米）：** 物理量的实际单位
2. **存储坐标系（地面）：** 所有力的角度存储格式
3. **画布坐标系（像素）：** p5.js 绘制坐标系，可能旋转
4. **屏幕坐标系（像素）：** 浏览器窗口坐标系

### 角度约定

- **0°：** 水平向右
- **90°：** 垂直向上
- **180°：** 水平向左
- **270°：** 垂直向下

---

## 测试建议

1. **基础功能测试：**
   - 设置斜面角度为 30°
   - 切换到斜面坐标系
   - 验证地面倾斜显示
   - 验证重力垂直向下，支持力垂直于地面

2. **交互测试：**
   - 点击质点（应该能正确响应）
   - 悬停在力箭头上（应该显示 tooltip）
   - 按住 Shift 从质点拖拽创建力（角度应该正确）
   - 选中力后拖拽编辑（方向应该正确）

3. **边界测试：**
   - 斜面角度 = 0°（应该完全水平）
   - 斜面角度 = 60°（应该正确倾斜）
   - 切换坐标系（应该平滑过渡）

---

## 已知限制

1. **吸附指示器：** 目前在屏幕坐标系中绘制，显示的是地面坐标系的角度网格
2. **极端角度：** 接近 90° 的斜面角度可能导致视觉上的困难
3. **性能：** 每次鼠标移动都进行坐标转换，大量力时可能有轻微性能影响

---

## 后续改进建议

1. 调整吸附指示器以匹配旋转后的坐标系
2. 添加斜面纹理或阴影增强视觉效果
3. 优化坐标转换性能（缓存计算结果）
4. 添加平滑的旋转动画过渡
5. 支持更大的斜面角度范围（0-90°）

---

## 相关文档

- `INCLINE_VISUALIZATION_SUMMARY.md` - 实现总结
- `INCLINE_TEST_CHECKLIST.md` - 测试清单
- `CLAUDE.md` - 项目文档

---

## 变更审核

- 实现者：Claude (Sonnet 4.6)
- 审核状态：待测试
- 部署状态：开发环境
