# 力标签旋转问题修复

## 问题描述

切换到斜面坐标系后，力的箭头正确旋转了，但力的标签（文字标注）没有跟随旋转，仍然保持在原来的位置。

## 根本原因

**标签绘制在错误的坐标系中：**

1. **力箭头绘制**（第409-430行）
   - 在 `p.push()` 和 `p.pop()` 之间
   - 画布已旋转：`p.rotate(-inclineAngle)`
   - 箭头在旋转后的坐标系中绘制 ✓

2. **标签绘制**（第438行，修复前）
   - 在 `p.pop()` 之后调用 `drawLabels()`
   - 坐标系已恢复到未旋转状态
   - 标签在未旋转的坐标系中绘制 ✗

3. **问题表现**
   - 箭头跟随坐标系旋转
   - 标签位置虽然经过了旋转变换计算，但绘制时坐标系已恢复
   - 导致标签和箭头分离

## 解决方案

### 修改 1：调整绘制顺序

**文件：** `frontend/src/components/visual/ForceCanvas.jsx`

**位置：** 第422-440行

```javascript
// 修复前：
drawAllForceVectors(p, currentProps.forces, currentProps.customForces);
drawTempForceVector(p);
drawNetForceVector(p, currentProps.netForce);

p.pop();  // 恢复坐标系

drawLabels(p, originX, originY, currentProps);  // 标签在未旋转坐标系中绘制

// 修复后：
drawAllForceVectors(p, currentProps.forces, currentProps.customForces);
drawTempForceVector(p);
drawNetForceVector(p, currentProps.netForce);

drawLabelsInRotatedSystem(p, currentProps);  // 标签在旋转坐标系中绘制

p.pop();  // 恢复坐标系
```

### 修改 2：新增旋转坐标系标签绘制函数

**文件：** `frontend/src/components/visual/ForceCanvas.jsx`

**位置：** 第727行之前插入

```javascript
/**
 * 在旋转后的坐标系中绘制标签（跟随箭头旋转）
 * 这个函数在 p.push()/p.pop() 之间调用，坐标系已经旋转
 */
const drawLabelsInRotatedSystem = (p, props) => {
  if (labelsRef.current.length === 0) return;

  // 在旋转后的坐标系中，直接使用力的角度和大小计算位置
  const labelsWithPositions = labelsRef.current.map((lbl, idx) => {
    const angleRad = lbl.angle * Math.PI / 180;
    const x = lbl.magnitude * PIXELS_PER_NEWTON * Math.cos(angleRad);
    const y = -lbl.magnitude * PIXELS_PER_NEWTON * Math.sin(angleRad);
    return { ...lbl, originalIndex: idx, x, y };
  });

  // 按角度分组，避免标签重叠
  // ... (分组逻辑)

  // 绘制标签
  for (let i = 0; i < labelsRef.current.length; i++) {
    const label = labelsRef.current[i];
    const pos = offsets[i];

    // 直接在旋转后的坐标系中绘制
    p.rect(pos.x + 6, pos.y - 7, textWidth, 14, 3);
    p.text(label.text, pos.x + 8, pos.y);
  }
};
```

## 关键改进

1. **简化坐标计算**
   - 旧方法：在未旋转坐标系中绘制，需要手动计算旋转变换
   - 新方法：在旋转坐标系中绘制，直接使用力的角度和大小

2. **统一坐标系**
   - 箭头和标签都在同一个旋转后的坐标系中绘制
   - 避免了坐标系不一致导致的问题

3. **保持功能完整**
   - 标签分组避免重叠的逻辑保持不变
   - 标签样式和颜色保持不变

## 测试验证

### 测试步骤

1. 打开受力分析页面：http://localhost:5173/visual/mechanics/force-interactive
2. 设置斜面角度为 30°
3. 添加一些自定义力（按住 Shift 从质点拖动）
4. 点击"切换坐标系"按钮

### 预期结果

- **地面坐标系**：标签在正常位置
- **斜面坐标系**：
  - 整个画布旋转 30°
  - 力箭头跟随旋转 ✓
  - 力标签也跟随旋转 ✓（修复后）
  - 标签紧贴箭头末端，不会分离

### 视觉检查

- 标签应该始终在对应箭头的末端附近
- 标签方向应该与箭头方向一致
- 切换坐标系时，标签和箭头应该同步旋转

## 相关文件

- `frontend/src/components/visual/ForceCanvas.jsx` - 画布渲染组件（主要修改）
- `frontend/src/store/useForceAnalysisStore.js` - 状态管理
- `frontend/src/pages/visual/ForceAnalysisInteractive.jsx` - 主页面

## 修改日期

2026-03-05

## 相关问题

- [INCLINE_GROUND_FIX.md] - 斜面地面穿透问题修复
