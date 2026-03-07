# 受力分析控制面板修复说明

## 问题描述
在画布上拖动力箭头改变大小和方向后，控制面板中的自定义力列表不会实时更新显示。

## 根本原因
`ForceAnalysisControlPanel.jsx` 使用了错误的 Zustand 订阅方式：
```javascript
// 错误方式（不会订阅状态变化）
const store = useForceAnalysisStore();
```

这种方式获取整个 store 对象，但**不会订阅状态变化**，导致：
1. 当 `customForces` 更新时，组件不会重新渲染
2. useEffect 不会触发
3. 控制台没有 `[ControlPanel] useEffect triggered` 日志

## 修复内容

### 1. 使用 Zustand 选择器模式（第 35-69 行）
```javascript
// 正确方式（会订阅状态变化）
const customForces = useForceAnalysisStore(state => state.customForces);
const coordinateSystem = useForceAnalysisStore(state => state.coordinateSystem);
const inclineAngle = useForceAnalysisStore(state => state.inclineAngle);
// ... 所有需要的状态
```

### 2. 修复的文件位置
- **文件**: `frontend/src/components/visual/ForceAnalysisControlPanel.jsx`
- **修改行数**: 35-69, 251-252, 472-852

### 3. 关键修复点
- ✅ 所有 `store.xxx` 改为直接使用选择器变量
- ✅ 添加缺失的状态订阅（isPaused, simulationTime, position, normalForce, trajectory）
- ✅ 修复 handleInputCommit 中的 store 引用（第 251-252 行）
- ✅ useEffect 依赖数组正确包含 customForces

## 测试步骤

### 1. 启动开发服务器
```bash
cd frontend
npm run dev
```

### 2. 打开浏览器
访问: http://localhost:5173/visual/mechanics/force-analysis

### 3. 测试拖动更新
1. 点击画布中的质点并拖拽创建一个力（例如 F1）
2. 观察右侧控制面板是否显示该力
3. **关键测试**: 拖动力箭头的末端改变大小和方向
4. 观察控制面板中的数值是否实时更新

### 4. 检查控制台日志
打开浏览器开发者工具，应该看到：
```
[Store] updateCustomForce called: custom-xxx {magnitude: 75.5, angle: 45}
[Store] Current customForces before update: [...]
[ControlPanel] useEffect triggered, currentIds: custom-xxx, prevIds: custom-xxx
[ControlPanel] Force custom-xxx: magDiff=25.50, angleDiff=45.00
[ControlPanel] Updating force custom-xxx: mag 50 -> 75.5, angle 0 -> 45
[Store] customForces after update: [...]
```

**重要**: 如果看到 `[ControlPanel] useEffect triggered` 日志，说明修复成功！

## 预期行为

### 修复前
- ❌ 拖动力箭头后，控制面板数值不变
- ❌ 控制台只有 `[Store]` 日志，没有 `[ControlPanel]` 日志
- ❌ 需要手动在控制面板输入框修改才能看到变化

### 修复后
- ✅ 拖动力箭头时，控制面板数值实时更新
- ✅ 控制台同时显示 `[Store]` 和 `[ControlPanel]` 日志
- ✅ 画布拖动和控制面板输入都能正常工作

## 技术细节

### Zustand 订阅机制
```javascript
// 方式 1: 不订阅（错误）
const store = useForceAnalysisStore();
// 组件不会在 store.customForces 变化时重新渲染

// 方式 2: 订阅（正确）
const customForces = useForceAnalysisStore(state => state.customForces);
// 组件会在 customForces 变化时重新渲染
```

### 数据流
1. 用户在画布拖动力箭头
2. `ForceCanvas.handleMouseDragged` → `onForceEditEnd`
3. `ForceAnalysisInteractive.handleForceEditEnd` → `updateCustomForce`
4. Store 更新 `customForces` 数组
5. **关键**: `ForceAnalysisControlPanel` 因为订阅了 `customForces`，触发重新渲染
6. useEffect 检测到 `customForces` 变化，更新 `editingStates`
7. 控制面板显示更新后的数值

## 故障排查

如果修复后仍然不工作：

1. **清除缓存并重新构建**
   ```bash
   rm -rf node_modules/.vite
   npm run build
   npm run dev
   ```

2. **检查浏览器控制台**
   - 是否有 React 错误？
   - 是否看到 `[ControlPanel] useEffect triggered` 日志？

3. **验证 store 更新**
   - 是否看到 `[Store] updateCustomForce called` 日志？
   - 日志中的数值是否正确？

4. **检查组件挂载**
   - 控制面板是否正常显示？
   - 是否能手动在输入框修改数值？

## 相关文件
- `frontend/src/components/visual/ForceAnalysisControlPanel.jsx` - 主要修复文件
- `frontend/src/store/useForceAnalysisStore.js` - Zustand store（已有调试日志）
- `frontend/src/components/visual/ForceCanvas.jsx` - 画布交互
- `frontend/src/pages/visual/ForceAnalysisInteractive.jsx` - 页面组件
