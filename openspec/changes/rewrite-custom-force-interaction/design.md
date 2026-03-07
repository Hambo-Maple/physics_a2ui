# Design: Custom Force Interaction Rewrite

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           ForceAnalysisInteractive                       │
│                              (Container Component)                       │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌─────────────────────┐    ┌─────────────────────────────────────────┐ │
│  │ ForceAnalysis       │    │         ForceCanvas (p5.js)             │ │
│  │ ControlPanel        │    │                                         │ │
│  │                     │    │  ┌─────────────────────────────────┐   │ │
│  │ ┌─────────────────┐ │    │  │                                 │   │ │
│  │ │ 自定义力列表     │ │    │  │    • Ground/Inclined Plane      │   │ │
│  │ │ • F₁: 50N @ 0°  │ │    │  │    • Particle at (x, y)          │   │ │
│  │ │ • F₂: 30N @ 90° │ │    │  │    • Force arrows (G, N, f, F₁..)│   │ │
│  │ │ • [+ 添加力]    │ │    │  │    • Net force arrow (dashed)   │   │ │
│  │ └─────────────────┘ │    │  │                                 │   │ │
│  │                     │    │  └─────────────────────────────────┘   │ │
│  │ ┌─────────────────┐ │    │                                         │ │
│  │ │ 环境参数控制     │ │    │  Interaction Layer:                    │ │
│  │ │ • 质量/摩擦/角度 │ │    │  • Click particle → create force       │ │
│  │ │ • 坐标系切换     │ │    │  • Drag arrowhead → adjust force       │ │
│  │ └─────────────────┘ │    │  • Hover → highlight + tooltip         │ │
│  │                     │    │  • Double-click → open drawer           │ │
│  │ ┌─────────────────┐ │    │                                         │ │
│  │ │ 数据监控         │ │    │                                         │ │
│  │ │ • 实时数值       │ │    │                                         │ │
│  │ │ • v-t/a-t 曲线   │ │    │                                         │ │
│  │ └─────────────────┘ │    │                                         │ │
│  └─────────────────────┘    └─────────────────────────────────────────┘ │
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐│
│  │               CustomForceDrawer (a2ui Drawer - right side)          ││
│  │  ┌────────────────────────────────────────────────────────────────┐ ││
│  │  │  编辑自定义力                                                 │ ││
│  │  │  ┌─────────────────────────────────────────────────────────┐  ││
│  │  │  │ 力名称: [F₁                                    ]        │  ││
│  │  │  │                                                         │  ││
│  │  │  │ 大小:  [====O====] 50 N                                │  ││
│  │  │  │                                                         │  ││
│  │  │  │ 角度:  [O=========] 0°   (0° - 360°)                   │  ││
│  │  │  │                                                         │  ││
│  │  │  │ 分量:  Fx = 50.00 N    Fy = 0.00 N                     │  ││
│  │  │  │                                                         │  ││
│  │  │  │  [取消]  [确认]  [删除]                               │  ││
│  │  │  └─────────────────────────────────────────────────────────┘  ││
│  │  └────────────────────────────────────────────────────────────────┘ ││
│  └─────────────────────────────────────────────────────────────────────┘│
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

## Component Structure

### 1. ForceCanvas.jsx Enhancements

```javascript
// New state for force interaction
const interactionRef = useRef({
  mode: 'idle',           // 'idle', 'creating', 'editing'
  targetForceId: null,    // Which force is being edited
  isHovering: false,      // For tooltip display
  hoveredForceId: null,   // Which force is hovered
  snapEnabled: true,      // 15° snap toggle
  shiftPressed: false     // Hold Shift to disable snap
});

// New props
interface ForceCanvasProps {
  // ... existing props
  onForceEditStart?: (forceId: string) => void;  // Double-click to open drawer
  onForceEditEnd?: (forceId: string, data: ForceData) => void;
  showForceInfo?: boolean;  // Show/hide magnitude/angle labels
}
```

**Mouse Event Handlers:**

```javascript
// Enhanced mousePressed
p.mousePressed = () => {
  const mouseX = p.mouseX;
  const mouseY = p.mouseY;

  // Check: Clicking on force arrowhead?
  const clickedForce = findForceAtPosition(mouseX, mouseY);
  if (clickedForce && clickedForce.type === 'custom') {
    interactionRef.current = {
      mode: 'editing',
      targetForceId: clickedForce.id,
      startPos: { x: mouseX, y: mouseY }
    };
    return;
  }

  // Check: Clicking on particle?
  const distToParticle = distance(mouseX, mouseY, originX, originY);
  if (distToParticle < PARTICLE_RADIUS) {
    interactionRef.current = {
      mode: 'creating',
      tempForce: {
        id: 'temp',
        magnitude: 0,
        angle: 0
      }
    };
    return;
  }
};

// Enhanced mouseDragged
p.mouseDragged = () => {
  const { mode, targetForceId } = interactionRef.current;

  if (mode === 'creating') {
    // Update temp force from drag
    const dx = p.mouseX - originX;
    const dy = originY - p.mouseY;  // Y flip
    const magnitude = Math.sqrt(dx*dx + dy*dy) / PIXELS_PER_NEWTON;
    let angle = Math.atan2(dy, dx) * 180 / Math.PI;
    if (angle < 0) angle += 360;

    // Apply snap if enabled and Shift not pressed
    if (interactionRef.current.snapEnabled && !p.keyIsDown(p.SHIFT)) {
      angle = Math.round(angle / 15) * 15;
    }

    interactionRef.current.tempForce = { magnitude, angle };
  }

  if (mode === 'editing' && targetForceId) {
    // Update existing force
    // ... similar logic with snap
  }
};

// New doubleClicked handler
p.doubleClicked = () => {
  const clickedForce = findForceAtPosition(p.mouseX, p.mouseY);
  if (clickedForce && clickedForce.type === 'custom') {
    props.onForceEditStart?.(clickedForce.id);
  }
};
```

### 2. CustomForceDrawer.jsx (New Component)

```javascript
// a2ui Drawer integration
import { Drawer, Slider, InputNumber, Button, Space } from '@zhama/a2ui';

interface CustomForceDrawerProps {
  visible: boolean;
  force: Force | null;  // null = creating new, otherwise editing
  onClose: () => void;
  onSave: (data: ForceData) => void;
  onDelete?: (forceId: string) => void;
  coordinateSystem: 'ground' | 'inclined';
  inclineAngle: number;
}

function CustomForceDrawer({ visible, force, onClose, onSave, ... }) {
  const [name, setName] = useState(force?.name || `F${count + 1}`);
  const [magnitude, setMagnitude] = useState(force?.magnitude || 50);
  const [angle, setAngle] = useState(force?.angle || 0);

  // Real-time component calculation
  const fx = magnitude * Math.cos(angle * Math.PI / 180);
  const fy = magnitude * Math.sin(angle * Math.PI / 180);

  return (
    <Drawer
      visible={visible}
      onClose={onClose}
      width={400}
      placement="right"
      title={force ? "编辑自定义力" : "添加自定义力"}
    >
      <Form layout="vertical">
        <Form.Item label="力名称">
          <Input value={name} onChange={setName} />
        </Form.Item>

        <Form.Item label={`大小: ${magnitude} N`}>
          <Slider
            min={0}
            max={200}
            value={magnitude}
            onChange={setMagnitude}
            step={0.1}
          />
        </Form.Item>

        <Form.Item label={`角度: ${angle}°`}>
          <Slider
            min={0}
            max={360}
            value={angle}
            onChange={setAngle}
            step={1}
            marks={{ 0: '0°', 90: '90°', 180: '180°', 270: '270°', 360: '360°' }}
          />
        </Form.Item>

        <Alert type="info" message={
          <span>
            分量: Fx = {fx.toFixed(2)} N, Fy = {fy.toFixed(2)} N
          </span>
        } />

        <Space>
          <Button onClick={onClose}>取消</Button>
          <Button type="primary" onClick={() => onSave({ name, magnitude, angle })}>
            确认
          </Button>
          {force && (
            <Button danger onClick={() => onDelete(force.id)}>删除</Button>
          )}
        </Space>
      </Form>
    </Drawer>
  );
}
```

### 3. ForceTooltip.jsx (New Component)

```javascript
function ForceTooltip({ force, position, visible }) {
  if (!visible || !force) return null;

  const fx = force.magnitude * Math.cos(force.angle * Math.PI / 180);
  const fy = force.magnitude * Math.sin(force.angle * Math.PI / 180);

  return (
    <div
      className="force-tooltip"
      style={{
        position: 'absolute',
        left: position.x + 15,
        top: position.y - 10,
        background: 'rgba(0, 0, 0, 0.8)',
        color: '#fff',
        padding: '8px 12px',
        borderRadius: '6px',
        fontSize: '12px',
        pointerEvents: 'none',
        zIndex: 1000,
        whiteSpace: 'pre-line'
      }}
    >
      <strong>{force.name}</strong>
      大小: {force.magnitude.toFixed(1)} N
      角度: {force.angle.toFixed(0)}°
      Fx: {fx.toFixed(2)} N
      Fy: {fy.toFixed(2)} N
    </div>
  );
}
```

### 4. Store Enhancements (useForceAnalysisStore.js)

```javascript
export const useForceAnalysisStore = create((set, get) => ({
  // ... existing state

  // New state for custom force management
  customForces: [],              // Max 30 items
  showForceInfo: false,          // Show/hide force info labels
  editingForceId: null,          // Currently editing force (for drawer)

  // Coordinate-aware force conversion
  convertForceForCoordinateSystem: (force, fromSystem, toSystem, inclineAngle) => {
    if (fromSystem === toSystem) return force;

    // Converting FROM ground TO inclined: subtract incline angle
    if (fromSystem === 'ground' && toSystem === 'inclined') {
      return {
        ...force,
        displayAngle: normalizeAngle(force.angle - inclineAngle)
      };
    }

    // Converting FROM inclined TO ground: add incline angle
    if (fromSystem === 'inclined' && toSystem === 'ground') {
      return {
        ...force,
        displayAngle: normalizeAngle(force.angle + inclineAngle)
      };
    }
  },

  // Actions
  setShowForceInfo: (show) => set({ showForceInfo: show }),
  setEditingForceId: (id) => set({ editingForceId: id }),

  // Enhanced addCustomForce
  addCustomForce: (forceData) => {
    set((state) => {
      if (state.customForces.length >= 30) {
        console.warn('Maximum 30 custom forces allowed');
        return state;
      }

      const newForce = {
        id: `custom-${Date.now()}`,
        name: forceData.name,
        type: 'custom',
        magnitude: forceData.magnitude,
        angle: forceData.angle,  // Always stored in ground frame
        colorIndex: state.customForces.length % 10,
        // Auto-calculate components
        components: {
          x: forceData.magnitude * Math.cos(forceData.angle * Math.PI / 180),
          y: forceData.magnitude * Math.sin(forceData.angle * Math.PI / 180)
        }
      };

      return {
        customForces: [...state.customForces, newForce]
      };
    });

    // Trigger recalculation
    get().updateCalculations();
  },

  // Enhanced updateCustomForce
  updateCustomForce: (forceId, updates) => {
    set((state) => ({
      customForces: state.customForces.map(f =>
        f.id === forceId
          ? {
              ...f,
              ...updates,
              components: {
                x: (updates.magnitude ?? f.magnitude) *
                    Math.cos((updates.angle ?? f.angle) * Math.PI / 180),
                y: (updates.magnitude ?? f.magnitude) *
                    Math.sin((updates.angle ?? f.angle) * Math.PI / 180)
              }
            }
          : f
      )
    }));
    get().updateCalculations();
  },

  // Delete custom force
  deleteCustomForce: (forceId) => {
    set((state) => ({
      customForces: state.customForces.filter(f => f.id !== forceId)
    }));
    get().updateCalculations();
  }
}));
```

## Coordinate System Conversion Logic

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    坐标系转换算法 (核心)                                  │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  存储原则:                                                               │
│    - 所有自定义力始终在"地面坐标系"中存储                                │
│    - angle 是相对于水平向右 (X+) 的角度，逆时针为正                      │
│                                                                          │
│  显示原则:                                                               │
│    - 在地面坐标系中: 显示原始 angle                                      │
│    - 在斜面坐标系中: 显示 angle - inclineAngle                          │
│                                                                          │
│  转换公式:                                                               │
│                                                                          │
│    ground → inclined:                                                   │
│      θ_display = θ_stored - θ_incline                                    │
│      例如: 地面中 90° (向上)，斜面30°时显示 60°                         │
│                                                                          │
│    inclined → ground:                                                   │
│      θ_stored = θ_display + θ_incline                                    │
│      例如: 斜面中 0° (沿斜面上)，斜面30°时存储为 30°                   │
│                                                                          │
│  归一化函数:                                                             │
│    normalizeAngle(angle) =>                                             │
│      let result = angle % 360;                                           │
│      if (result < 0) result += 360;                                     │
│      return result;                                                      │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

## Angle Snap Algorithm

```javascript
/**
 * 计算吸附后的角度
 * @param {number} rawAngle - 原始角度 (0-360)
 * @param {number} snapIncrement - 吸附增量 (默认15°)
 * @param {boolean} disabled - 是否禁用吸附 (Shift键)
 * @returns {number} 吸附后的角度
 */
function snapAngle(rawAngle, snapIncrement = 15, disabled = false) {
  if (disabled) return rawAngle;

  const snapped = Math.round(rawAngle / snapIncrement) * snapIncrement;

  // 处理 360° 边界情况
  if (snapped >= 360) return 0;
  if (snapped < 0) return snapped + 360;

  return snapped;
}

// 常用角度的吸附效果:
// 0-7°  → 0°    (水平向右)
// 8-22° → 15°
// 23-37°→ 30°
// 38-52°→ 45°   (对角线)
// 53-67°→ 60°
// 68-82°→ 75°
// 83-97°→ 90°   (竖直向上)
// ...
```

## Hit Detection Algorithm

```javascript
/**
 * 检测鼠标位置是否命中力箭头
 * @param {number} mx, my - 鼠标坐标
 * @param {Force} force - 力数据
 * @param {number} originX, originY - 原点坐标
 * @returns {boolean} 是否命中
 */
function isMouseOnForceArrow(mx, my, force, originX, originY) {
  const angleRad = force.angle * Math.PI / 180;
  const endX = originX + force.magnitude * PIXELS_PER_NEWTON * Math.cos(angleRad);
  const endY = originY - force.magnitude * PIXELS_PER_NEWTON * Math.sin(angleRad);

  // 检测是否在箭头末端附近 (20px 半径)
  const distToArrowhead = Math.sqrt((mx - endX) ** 2 + (my - endY) ** 2);
  if (distToArrowhead < 20) return true;

  // 检测是否在箭头线上 (点到线段距离 < 10px)
  const distToLine = pointToLineSegmentDistance(
    mx, my, originX, originY, endX, endY
  );
  return distToLine < 10;
}

/**
 * 点到线段的距离计算
 */
function pointToLineSegmentDistance(px, py, x1, y1, x2, y2) {
  const A = px - x1;
  const B = py - y1;
  const C = x2 - x1;
  const D = y2 - y1;

  const dot = A * C + B * D;
  const lenSq = C * C + D * D;
  let param = -1;

  if (lenSq !== 0) param = dot / lenSq;

  let xx, yy;

  if (param < 0) {
    xx = x1; yy = y1;
  } else if (param > 1) {
    xx = x2; yy = y2;
  } else {
    xx = x1 + param * C;
    yy = y1 + param * D;
  }

  const dx = px - xx;
  const dy = py - yy;
  return Math.sqrt(dx * dx + dy * dy);
}
```

## Visual Design Specifications

### Force Arrow Rendering

```
┌──────────────────────────────────────────────────────────────────────────┐
│                          力箭头渲染规范                                   │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  正常状态:                                                               │
│    • 线宽: 3px                                                           │
│    • 箭头大小: 12px (边长)                                               │
│    • 颜色: 按 customForces 顺序循环                                      │
│                                                                          │
│  悬停状态:                                                               │
│    • 线宽: 5px (加粗)                                                    │
│    • 箭头大小: 16px (放大)                                               │
│    • 阴影: drop-shadow(0 2px 8px rgba(0,0,0,0.3))                        │
│                                                                          │
│  拖拽状态:                                                               │
│    • 线宽: 4px                                                           │
│    • 颜色: #fbbf24 (黄色)                                                │
│    • 实时显示 magnitude/angle 标签                                       │
│                                                                          │
│  标签显示 (当 showForceInfo = true):                                    │
│    • 位置: 箭头末端偏移 (15, -10)                                        │
│    • 格式: "F₁: 50N" 或 "F₁: 50N @ 0°"                                   │
│    • 背景: 半透明白色 rgba(255,255,255,0.9)                              │
│    • 圆角: 4px                                                           │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
```

### Tooltip Styling

```css
.force-tooltip {
  position: absolute;
  background: rgba(31, 41, 55, 0.95);
  color: #fff;
  padding: 12px;
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.6;
  pointer-events: none;
  z-index: 1000;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  min-width: 150px;
}

.force-tooltip strong {
  display: block;
  font-size: 14px;
  margin-bottom: 4px;
  color: #60a5fa;
}

.force-tooltip .row {
  display: flex;
  justify-content: space-between;
}

.force-tooltip .label {
  color: #9ca3af;
}

.force-tooltip .value {
  font-family: monospace;
  font-weight: 600;
}
```

## Performance Considerations

1. **Canvas redraw optimization**:
   - Only redraw when force data actually changes
   - Use `requestAnimationFrame` for smooth drag updates
   - Throttle tooltip position updates to 60fps

2. **Store updates**:
   - Batch force updates during drag (update on mouseReleased, not every frame)
   - Use shallow comparison in selectors to prevent unnecessary re-renders

3. **Drawer animation**:
   - Use CSS `transform: translateX()` with `will-change`
   - Avoid React state for position during animation

4. **Hit testing**:
   - Pre-calculate arrow bounding boxes on force change
   - Use simple distance checks before precise line-segment tests

## Testing Strategy

1. **Unit tests**:
   - Angle snap algorithm (all edge cases)
   - Coordinate conversion (ground ↔ inclined)
   - Component calculation (Fx, Fy)
   - Hit detection (mouse position → force)

2. **Integration tests**:
   - Drawer form → store update → canvas redraw
   - Canvas drag → store update → form sync
   - Coordinate system switch → angle conversion

3. **Manual tests**:
   - Create 30 forces (verify limit)
   - Drag arrow to all 8 snap points
   - Hover over all force types
   - Double-click to edit, verify drawer opens
   - Switch coordinate systems, verify angles update

## Future Extensions

1. **Force type presets**: Add preset types (拉力, 推力, 弹力) with smart defaults
2. **Batch operations**: Multi-select with Ctrl+click, bulk delete
3. **Copy/paste**: Duplicate forces with offset
4. **Undo/redo**: Command pattern for force operations
5. **Force groups**: Group related forces, toggle visibility
6. **Import/export**: JSON force configuration sharing
