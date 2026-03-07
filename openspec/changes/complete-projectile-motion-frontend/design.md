# Design: Projectile Motion Frontend Integration

## Context

The physics learning assistant has a complete backend implementation for projectile motion visualization:
- FastAPI endpoint: `GET /api/visual/mechanics/projectile`
- NumPy-based data generator in `/backend/core/visual_gen.py`
- Returns JSON with trajectory points (x, y coordinates), flight time, max height, range

The frontend framework exists but has integration gaps:
- React 18 + Vite + a2ui UI library
- ECharts 5.5 for chart rendering
- Zustand for state management
- MechanicsVisual page and ProjectileChart component exist

### Constraints

- Must use existing dependencies: a2ui 0.13.0, echarts-for-react 3.0.2, Zustand 4.5.0
- Backend data format is fixed (cannot modify)
- Focus on single scenario (projectile motion) first

## Goals / Non-Goals

**Goals:**
- Complete frontend-backend integration for projectile motion
- Ensure smooth parameter-to-chart data flow
- Add proper error handling and loading states
- Provide a working template for other visualization scenarios

**Non-Goals:**
- Modifying backend API or data format
- Adding new physics scenarios
- Implementing advanced animation (frame-by-frame)
- Real-time parameter updates (manual refresh is acceptable)

## Decisions

### Decision 1: ECharts Configuration for Physics Coordinates

**Choice**: Configure Y-axis with `inverse: true` to match physics convention where y represents height starting from initial value and decreasing to 0.

**Rationale**: In projectile motion physics, we typically show y as height above ground. The ground is at y=0, and the projectile starts at y=h and falls to y=0.

**Alternatives considered**:
- Keep standard coordinates (y increases upward) - Confusing for physics students
- Transform data before passing to ECharts - Unnecessary complexity

### Decision 2: Error Display Strategy

**Choice**: Use a2ui Alert component for inline error display within the visualization area.

**Rationale**: Keeps error context close to the action. Less disruptive than page-level alerts.

**Code location**: `/frontend/src/components/visual/ProjectileChart.jsx`

### Decision 3: Parameter Update Flow

**Choice**: Manual "Update" button rather than real-time updates.

**Rationale**: Prevents excessive API calls while dragging sliders. Backend calculation is fast enough that manual refresh feels responsive.

**Future consideration**: Could add debounced real-time updates in a follow-up change.

### Decision 4: State Management Approach

**Choice**: Keep existing Zustand store structure, ensure it properly handles projectile motion state.

**Rationale**: Store already exists and is integrated. Just needs verification and potential fixes.

**Store structure**:
```javascript
{
  parameters: { v0, angle, height, g },
  visualizationData: { trajectory, flight_time, max_height, range },
  loading: boolean,
  error: string | null
}
```

## Data Flow Diagram

```
User adjusts parameter (slider/input)
        ↓
    onChange handler
        ↓
    Zustand store.updateParameters()
        ↓
    User clicks "Update" button
        ↓
    updateVisualization() function
        ↓
    visualAPI.getProjectileMotion(params)
        ↓
    [Loading state displayed]
        ↓
    Backend returns JSON data
        ↓
    setVisualizationData(data)
        ↓
    ProjectileChart receives new data prop
        ↓
    ECharts re-renders with new trajectory
```

## Backend Data Contract

**Endpoint**: `GET /api/visual/mechanics/projectile`

**Query Parameters**:
- `v0`: number (default 10) - Initial velocity in m/s
- `angle`: number (default 45) - Launch angle in degrees
- `height`: number (default 0) - Initial height in meters
- `g`: number (default 9.8) - Gravitational acceleration in m/s²

**Response Format**:
```json
{
  "trajectory": [
    { "t": 0.0, "x": 0.0, "y": 0.0, "vx": 7.07, "vy": 7.07, "v": 10.0 },
    { "t": 0.01, "x": 0.071, "y": 0.07, "vx": 7.07, "vy": 7.0, "v": 9.99 }
  ],
  "flight_time": 1.44,
  "max_height": 2.55,
  "range": 10.2,
  "initial_values": { "v0": 10, "angle": 45, "height": 0, "vx0": 7.07, "vy0": 7.07 },
  "formulas": {
    "x": "x = v₀·cos(θ)·t = 7.07·t",
    "y": "y = h + v₀·sin(θ)·t - ½gt² = 0.0 + 7.07·t - ½·9.8·t²"
  }
}
```

## Frontend Component Structure

```
MechanicsVisual.jsx (Page)
├── ParameterPanel (a2ui controls)
│   ├── InputNumber/Slider: v0 (1-50 m/s)
│   ├── InputNumber/Slider: angle (0-90°)
│   ├── InputNumber/Slider: height (0-100 m)
│   ├── InputNumber/Slider: g (1-20 m/s²)
│   └── Button: Update / Reset / Export
└── ProjectileChart.jsx (Component)
    ├── Loading indicator (while fetching)
    ├── Error alert (if API fails)
    ├── ECharts chart (trajectory visualization)
    └── Info cards (flight_time, max_height, range)
```

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| CORS errors blocking API calls | Verify Vite proxy config and backend CORS settings |
| Data format mismatch causing empty charts | Log backend response and verify field names match |
| Chart not updating after parameter change | Ensure data prop change triggers ECharts setOption() |
| Animation performance with large trajectory | Limit trajectory points to ~1000 (backend already does this) |

## Migration Plan

No migration needed - this is a fix/new feature addition.

## Open Questions

- [ ] Should we add a "Play" button for frame-by-frame animation? (Deferred to future change)
- [ ] Do we need to export trajectory data as CSV? (Existing export may be sufficient)
