# Change: Rewrite Custom Force Interaction Module

## Why

当前自定义力模块存在严重的易用性问题：
1. **表单输入不可靠**：输入框使用 `toFixed()` 绑定值，导致用户输入时被重置，无法正常编辑
2. **交互流程混乱**：展开/折叠状态管理复杂，用户需要多次点击才能编辑一个力
3. **缺少直观编辑方式**：无法直接拖拽力箭头调整大小和方向
4. **视觉反馈不足**：没有悬停高亮，没有信息显示开关，缺少悬浮提示
5. **坐标系统割裂**：自定义力与当前坐标系脱节，切换坐标系时角度不自动转换

需完全重写自定义力模块，实现：
- 表单+画布双模驱动（Drawer 侧边表单 + 画布拖拽）
- 力箭头直接拖拽编辑（支持角度吸附）
- 完善的视觉反馈（悬停高亮、悬浮提示、信息开关）
- 坐标系统自动跟随

## What Changes

- **ADDED** Custom force form drawer using a2ui Drawer component with real-time component calculation
- **ADDED** Canvas drag-to-create force interaction from particle with snap-to-grid (15°)
- **ADDED** Force arrow direct manipulation (drag arrowhead to adjust magnitude/angle with snap)
- **ADDED** Hover highlight with tooltip showing name, magnitude, angle, and components
- **ADDED** Force info toggle switch to show/hide magnitude and angle labels on canvas
- **ADDED** Double-click force arrow to open edit drawer
- **ADDED** Coordinate system auto-conversion for custom forces when switching ground/inclined frames
- **MODIFIED** ForceCanvas.jsx interaction logic (mousePressed, mouseDragged, mouseReleased, doubleClicked)
- **MODIFIED** ForceAnalysisControlPanel.jsx custom force list to use inline editor components
- **MODIFIED** useForceAnalysisStore.js to support coordinate-aware custom force management
- **REMOVED** Complex expand/collapse state management in force editor items

## Impact

- Affected specs:
  - `visualization-module` - MODIFIED: Enhanced custom force interaction features
- Affected code:
  - Frontend: `ForceCanvas.jsx` (modified), `ForceAnalysisControlPanel.jsx` (modified), `useForceAnalysisStore.js` (modified)
  - New: `CustomForceDrawer.jsx` (a2ui Drawer form), `ForceTooltip.jsx` (hover tooltip)
  - Dependencies: `@zhama/a2ui` (Drawer, Slider, InputNumber, Switch components)
- **NON-BREAKING**: Existing force data structure preserved, upgrade adds new interaction capabilities

## Key Technical Decisions

### 1. Form Container: Drawer vs Modal vs Inline
- **Choice**: a2ui Drawer (right side, 400px width)
- **Rationale**: Does not obscure canvas, allows simultaneous viewing of forces and form

### 2. Angle Snap Strategy
- **Choice**: Snap to 15° increments during drag, hold Shift for free drag
- **Rationale**: Balances precision with ease of use, common angles (0°, 30°, 45°, 60°, 90°) are easily accessible

### 3. Coordinate System Handling
- **Approach**: Store forces in ground frame internally, convert on-the-fly for display in inclined frame
- **Formula**: When switching to inclined: θ' = θ - θ_incline
- **Visualization**: Render with rotation transform, label shows "ground frame" or "inclined frame" prefix

### 4. Force Arrow Interaction Model
| Interaction | Action | Visual Feedback |
|-------------|--------|-----------------|
| Click particle + drag | Create new force | Yellow ghost arrow follows cursor |
| Drag arrowhead | Adjust magnitude/angle | Arrow stretches, angle snaps every 15° |
| Hover force arrow | Show tooltip | Arrow thickens, tooltip appears |
| Double-click force arrow | Open edit drawer | Drawer slides in from right |
| Click delete button | Remove force | Arrow fades out, list item removed |

### 5. Component Calculation (Real-time)
- **Formulas**:
  - Fx = F × cos(θ × π/180)
  - Fy = F × sin(θ × π/180)
- **Display**: Show in form and tooltip with 2 decimal places

### 6. Performance Optimization
- **Canvas redraw**: Only on force data changes, throttle drag updates to 60fps (~16ms)
- **Tooltip**: Update position on mouseMove, debounce content calculation to 100ms
- **Drawer animation**: Use CSS transform (GPU accelerated), not React state for position

## User Experience Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                          自定义力交互流程                              │
└─────────────────────────────────────────────────────────────────────┘

【模式1：表单添加力】
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│ 点击"添加力"  │ → │ Drawer滑出   │ → │ 输入大小/角度 │
│   按钮       │    │  (右侧)      │ → │  (实时分量)  │
└──────────────┘    └──────────────┘    └──────────────┘
         │                                      │
         └──────────────┬───────────────────────┘
                        ↓
                ┌──────────────┐    ┌──────────────┐
                │ 点击确认     │ → │ 画布显示箭头 │
                │             │    │ 列表同步新增 │
                └──────────────┘    └──────────────┘

【模式2：画布拖拽创建力】
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│ 点击质点     │ → │ 按住拖拽     │ → │ 松开鼠标     │
│   (圆心)     │    │ (箭头跟随)   │ → │ (自动创建)   │
└──────────────┘    └──────────────┘    └──────────────┘
         │                                      │
         └──────────────┬───────────────────────┘
                        ↓
                ┌──────────────┐    ┌──────────────┐
                │ 自动计算     │ → │ 列表显示参数 │
                │ (大小/角度)  │    │ 可继续编辑   │
                └──────────────┘    └──────────────┘

【模式3：拖拽编辑力】
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│ 悬停力箭头   │ → │ 拖拽箭头末端 │ → │ 实时更新     │
│  (高亮)      │ → │ (15°吸附)    │ → │ (表单同步)   │
└──────────────┘    └──────────────┘    └──────────────┘

【模式4：双击编辑力】
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│ 双击力箭头   │ → │ Drawer滑出   │ → │ 修改参数     │
│             │ → │ (预填数据)   │ → │ (实时生效)   │
└──────────────┘    └──────────────┘    └──────────────┘

【辅助功能】
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│ 悬停力箭头   │ → │ 显示悬浮提示 │ → │ 显示详细信息 │
│ (Tooltip)    │    │ (名称/分量)  │    │             │
└──────────────┘    └──────────────┘    └──────────────┘

┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│ 切换信息开关 │ → │ 显示/隐藏    │ → │ 标签更新     │
│ (Switch)     │    │ 大小/角度    │    │             │
└──────────────┘    └──────────────┘    └──────────────┘

【坐标系切换】
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│ 切换坐标系   │ → │ 自动转换角度 │ → │ 箭头重绘     │
│ (地面/斜面)  │    │ θ' = θ - θi  │    │ (保持物理)   │
└──────────────┘    └──────────────┘    └──────────────┘
```

## Color Scheme

| Force Type | Color | Hex | Usage |
|------------|-------|-----|-------|
| Gravity (G) | Green | `#22c55e` | System force, always present |
| Normal (N) | Purple | `#8b5cf6` | System force, always present |
| Friction (f) | Orange | `#f97316` | Auto-calculated |
| **Custom (F₁-F₃₀)** | **Blue series** | `#3b82f6` base | **10 distinct colors** |
| Temp force | Yellow | `#fbbf24` | Dragging state |
| Net force (F_net) | Red | `#ef4444` | Resultant, dashed |

Custom force color rotation:
```
#3b82f6 (blue) → #06b6d4 (cyan) → #14b8a6 (teal) → #84cc16 (lime) →
#eab308 (yellow) → #f97316 (orange) → #ec4899 (pink) →
#8b5cf6 (purple) → #6366f1 (indigo) → #0ea5e9 (sky) → [repeat]
```

## Success Criteria

1. **表单输入可靠**: 输入框可正常输入，不被重置，支持 0.1N 精度
2. **画布拖拽创建**: 点击质点拖拽生成力，误差 < 5%
3. **箭头直接编辑**: 拖拽箭头调整，响应延迟 < 100ms
4. **角度吸附**: 15° 吸附正常，按 Shift 可禁用
5. **悬停提示**: Tooltip 显示正确信息，位置不超出画布
6. **双击编辑**: Drawer 打开，预填当前力数据
7. **坐标转换**: 切换坐标系时，自定义力角度正确转换
8. **数量限制**: 达到 30 个时禁用添加按钮，提示友好
9. **分量计算**: Fx/Fy 计算正确，实时显示
10. **状态同步**: 表单/画布/列表 三者数据一致
11. **颜色循环**: 10 种颜色循环使用，第 11 个力重复第 1 种颜色
12. **删除确认**: 删除前弹出确认对话框，防止误操作

## Dependencies

### Must complete first:
- Existing `add-force-analysis-interactive` change (provides base canvas and store)

### Can run in parallel:
- Drawer component integration
- Tooltip component development

### Blocks:
- None (this is a standalone enhancement)

## Related Changes

- `add-force-analysis-interactive` - Base implementation being enhanced
- Future: `add-force-type-presets` - For拉力/推力/弹力 presets (not in scope)
- Future: `add-batch-force-operations` - For multi-select/copy-paste (not in scope)
