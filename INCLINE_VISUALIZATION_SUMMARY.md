# 斜面可视化实现总结

## 概述
实现了斜面模式下地面的视觉倾斜显示，通过旋转整个画布坐标系来实现。

## 主要修改

### 1. ForceCanvas.jsx - 画布旋转

**drawScene 函数修改：**
```javascript
// 如果是斜面模式，旋转整个画布
if (currentProps.coordinateSystem === 'inclined' && currentProps.inclineAngle > 0) {
  p.rotate(-currentProps.inclineAngle * Math.PI / 180);
}
```

- 使用 `p.rotate(-inclineAngle)` 顺时针旋转画布
- 旋转后，地面在视觉上呈现倾斜效果
- 所有绘制（地面、坐标轴、质点、力矢量）都在旋转后的坐标系中进行

### 2. 坐标转换函数

**screenToCanvas 函数：**
```javascript
const screenToCanvas = (screenX, screenY, originX, originY, inclineAngle) => {
  const dx = screenX - originX;
  const dy = screenY - originY;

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

**功能：**
- 将屏幕坐标（鼠标位置）转换为画布坐标
- 考虑画布旋转，进行逆变换
- 用于鼠标交互（点击、拖拽、悬停检测）

### 3. 鼠标交互更新

**isMouseOnParticle 和 isMouseOnForceArrow：**
- 使用 `screenToCanvas` 转换鼠标坐标
- 在画布坐标系中进行命中检测
- 支持旋转后的正确交互

**handleMouseDragged：**
- 在画布坐标系中计算力的方向和大小
- 确保拖拽创建/编辑力时角度正确

**onMouseMove 悬停检测：**
- 修复：创建模拟的 p5 对象 `{ mouseX, mouseY }` 传递给检测函数
- 使用坐标转换后的位置进行悬停检测

### 4. 标签位置计算

**calculateLabelPositions 函数：**
```javascript
// 如果是斜面坐标系，需要旋转标签位置
if (props.coordinateSystem === 'inclined' && props.inclineAngle > 0) {
  const rad = -props.inclineAngle * Math.PI / 180;  // 注意是负角度
  screenX = originX + physicalX * Math.cos(rad) - physicalY * Math.sin(rad);
  screenY = originY - (physicalX * Math.sin(rad) + physicalY * Math.cos(rad));
}
```

- 将力标签从画布坐标转换到屏幕坐标
- 使用 `-inclineAngle` 进行正向旋转变换
- 确保标签显示在正确的屏幕位置

## 坐标系说明

### 存储坐标系（地面坐标系）
- 所有力的角度始终存储为地面坐标系角度
- 0° = 水平向右，90° = 垂直向上，270° = 垂直向下

### 显示坐标系
- **地面模式：** 显示角度 = 存储角度
- **斜面模式：** 显示角度 = 存储角度 - 斜面角度

### 画布旋转
- 画布旋转角度：`-inclineAngle`（顺时针）
- 逆变换角度：`+inclineAngle`（逆时针）

## 旋转矩阵

### 正向旋转（画布坐标 → 屏幕坐标）
```
x' = x * cos(-θ) - y * sin(-θ)
y' = x * sin(-θ) + y * cos(-θ)
```

### 逆向旋转（屏幕坐标 → 画布坐标）
```
x = x' * cos(θ) + y' * sin(θ)
y = -x' * sin(θ) + y' * cos(θ)
```

## 测试要点

1. **视觉效果：**
   - 地面应该呈现倾斜角度
   - 坐标轴应该随地面旋转
   - 质点和力矢量应该正确显示

2. **鼠标交互：**
   - 点击质点应该正确响应
   - 悬停在力箭头上应该显示 tooltip
   - 拖拽创建力应该角度正确
   - 拖拽编辑力应该方向正确

3. **力的显示：**
   - 重力始终垂直向下（270°）
   - 支持力垂直于地面向上（90° + inclineAngle）
   - 自定义力按照存储角度显示

4. **标签位置：**
   - 力标签应该显示在正确的屏幕位置
   - 标签不应该重叠（除非力方向接近）

## 已知问题和注意事项

1. **坐标转换一致性：**
   - 确保所有鼠标事件处理都使用 `screenToCanvas` 转换
   - 确保标签位置使用正确的旋转方向

2. **角度吸附：**
   - 吸附指示器目前在屏幕坐标系中绘制
   - 可能需要调整以匹配旋转后的坐标系

3. **性能：**
   - 每次鼠标移动都进行坐标转换
   - 对于大量力的情况，可能需要优化

## 下一步改进

1. 调整吸附指示器以匹配旋转坐标系
2. 优化鼠标事件处理性能
3. 添加视觉提示（如斜面纹理、阴影等）
4. 测试极端角度（接近 90°）的情况
