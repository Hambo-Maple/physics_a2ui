# 修复总结 - 斜面受力分析问题

## 修复日期
2026-03-05

## 问题列表与修复状态

### 1. ✅ 斜面运动穿透地面
**问题：** 物体在斜面上运动时会穿透地面，运动到斜面下方

**原因：** 坐标系不统一。物理计算在地面坐标系，但没有检测物体是否低于斜面

**修复：** `frontend/src/store/useForceAnalysisStore.js` (第545-563行)
- 在 `simulationLoop` 中添加地面约束检测
- 将物体位置从地面坐标系转换到斜面坐标系
- 检查物体是否低于地面（y < -0.01）
- 如果穿透则停止模拟

**文档：** `INCLINE_GROUND_FIX.md`

---

### 2. ✅ 标签不跟随坐标系旋转
**问题：** 切换到斜面坐标系后，力箭头旋转了，但力的标签（文字）没有旋转

**原因：** 标签在 `p.pop()` 之后绘制，坐标系已恢复，导致标签和箭头分离

**修复：** `frontend/src/components/visual/ForceCanvas.jsx`
- 第429行：将 `drawLabelsInRotatedSystem` 移到 `p.pop()` 之前
- 第730行：新增 `drawLabelsInRotatedSystem` 函数，在旋转坐标系中绘制标签

**文档：** `LABEL_ROTATION_FIX.md`

---

### 3. ✅ 合力方向不正确
**问题：** 在光滑斜面上（μ=0），合力不沿斜面向下

**原因：** 合力的角度没有根据坐标系进行转换，仍使用地面坐标系的角度绘制

**修复：** `frontend/src/store/useForceAnalysisStore.js` (第715-732行)
- 在设置 `netForce` 时，将角度转换到当前坐标系
- 创建 `netForceForDisplay` 对象，包含转换后的角度

**验证：**
- 地面坐标系：合力 210°（向左下）
- 斜面坐标系（30°）：合力 180°（沿斜面向下）✓

**文档：** `NET_FORCE_ANGLE_ISSUE.md`

---

### 4. 🔍 悬停检测问题（待测试）
**问题：** 切换到斜面坐标系后，鼠标悬停在力箭头上不显示tooltip

**状态：** 已添加调试日志，需要运行测试来诊断

**调试：** `frontend/src/components/visual/ForceCanvas.jsx` (第1011-1067行)
- 在 `isMouseOnForceArrow` 中添加详细的调试日志
- 输出鼠标坐标、画布坐标、箭头位置、距离等信息

**文档：** `HOVER_DETECTION_DEBUG.md`

**下一步：** 运行开发服务器，查看控制台日志，根据输出进一步诊断

---

## 测试验证

### 测试场景 1：光滑斜面（验证合力方向）

1. 设置参数：
   - 质量：10 kg
   - 摩擦因数：0（光滑）
   - 斜面角度：30°

2. 切换到斜面坐标系

3. **预期结果：**
   - 重力 G：240° 方向（向左下）
   - 支持力 N：90° 方向（向上）
   - 合力 F_net：180° 方向（沿斜面向下）✓
   - 合力大小：约 49 N (mg·sin30°)

4. 点击播放，物体应该沿斜面向下加速运动

### 测试场景 2：有摩擦斜面

1. 设置参数：
   - 质量：10 kg
   - 摩擦因数：0.3
   - 斜面角度：30°

2. 切换到斜面坐标系

3. **预期结果：**
   - 重力、支持力方向同上
   - 摩擦力：0° 方向（沿斜面向上，阻碍运动）
   - 合力：180° 方向，但大小减小

### 测试场景 3：标签旋转

1. 设置斜面角度 30°
2. 添加多个自定义力
3. 切换坐标系（地面 ↔ 斜面）

4. **预期结果：**
   - 标签始终紧贴箭头末端
   - 标签和箭头同步旋转
   - 无分离现象

### 测试场景 4：地面约束

1. 设置斜面角度 30°，摩擦因数 0.1
2. 点击播放
3. 观察物体运动

4. **预期结果：**
   - 物体沿斜面向下滑动
   - 不会穿透地面
   - 到达边界时停止

---

## 修改的文件

### 核心修复
1. `frontend/src/store/useForceAnalysisStore.js`
   - 第545-563行：地面约束检测
   - 第715-732行：合力角度转换

2. `frontend/src/components/visual/ForceCanvas.jsx`
   - 第429行：调整标签绘制顺序
   - 第730行：新增 `drawLabelsInRotatedSystem` 函数
   - 第1011-1067行：添加悬停检测调试日志

### 文档
- `INCLINE_GROUND_FIX.md` - 地面穿透问题
- `LABEL_ROTATION_FIX.md` - 标签旋转问题
- `NET_FORCE_ANGLE_ISSUE.md` - 合力角度问题
- `HOVER_DETECTION_DEBUG.md` - 悬停检测调试指南

---

## 运行测试

```bash
cd frontend
npm run dev
```

访问：http://localhost:5173/visual/mechanics/force-interactive

打开浏览器控制台（F12）查看调试日志

---

## 物理原理验证

### 光滑斜面（θ=30°，μ=0）

**理论计算：**
- 重力：G = mg = 98 N (270°)
- 支持力：N = G·cos(30°) = 84.87 N (120°)
- 合力：F = G·sin(30°) = 49 N (210° 地面系 = 180° 斜面系)
- 加速度：a = g·sin(30°) = 4.9 m/s²

**代码验证：**
```javascript
// PhysicsEngine.js
calculateNormalForce([{magnitude: 98, angle: 270}], 30)
// 返回：84.87 ✓

calculateNetForce([
  {magnitude: 98, angle: 270},
  {magnitude: 84.87, angle: 120}
])
// 返回：{fx: -42.44, fy: -24.50, magnitude: 49.0, angle: 210} ✓

// 转换到斜面坐标系
convertAngleForDisplay(210, 'inclined', 30)
// 返回：180 ✓
```

---

## 已知限制

1. **悬停检测**：需要进一步测试和调试
2. **碰撞检测**：物体到达边界时只是停止，没有反弹
3. **能量守恒**：使用欧拉积分法，长时间模拟可能有误差

---

## 后续优化建议

1. 使用更精确的积分方法（如 RK4）
2. 添加碰撞反弹效果
3. 优化悬停检测性能
4. 添加更多物理场景（弹簧、圆周运动等）
