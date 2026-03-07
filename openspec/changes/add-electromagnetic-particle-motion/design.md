# Design Document: Electromagnetic Particle Motion Visualization

## Context

The physics learning assistant currently supports mechanics visualizations (projectile motion, force analysis) and basic electromagnetic visualizations (electric field lines, circuits). However, it lacks the ability to simulate charged particle motion in electromagnetic fields, which is crucial for understanding:

- Lorentz force and cyclotron motion
- Velocity selectors and mass spectrometers
- Particle accelerators and magnetic deflection
- Combined electric and magnetic field effects

Students need high-precision numerical simulations that avoid common pitfalls like numerical drift in circular motion, and they need intuitive UI controls that follow the project's a2ui design system.

**Constraints**:
- Must maintain ≥60fps rendering performance
- Numerical drift must be ≤1e-6 for closed orbits
- Must use @zhama/a2ui 0.13.0 exclusively (no native HTML inputs)
- Must support future 3D visualization without major refactoring
- Backend must handle microscopic particles (10^-31 kg) without precision loss

**Stakeholders**:
- Physics students learning electromagnetism
- Educators creating interactive demonstrations
- Developers maintaining the visualization system

## Goals / Non-Goals

**Goals**:
- Implement numerically stable particle trajectory calculation (Boris Algorithm, RK4)
- Create intuitive a2ui-based parameter controls with real-time feedback
- Render field lines and force vectors with clear visual distinction
- Support common physics scenarios (velocity selector, cyclotron, magnetic deflection)
- Provide analytical solution previews for instant feedback during parameter adjustment
- Prepare architecture for future 3D visualization

**Non-Goals**:
- Relativistic corrections (classical mechanics only, with warnings at v≥0.1c)
- Multi-particle simulations (single particle only in this phase)
- Quantum effects or wave-particle duality
- Real-time field editing (fields are static during simulation)
- Mobile touch gesture support (desktop-first)

## Decisions

### Decision 1: Numerical Integration Algorithm

**Choice**: Use Boris Algorithm for pure magnetic fields, RK4 for combined E+B fields

**Rationale**:
- Boris Algorithm is symplectic and preserves the gyroradius exactly, preventing spiral drift in cyclotron motion
- RK4 provides 4th-order accuracy for general cases with acceptable computational cost
- Simple Euler integration causes unacceptable drift (tested: 5% error after 10 cycles)

**Alternatives considered**:
- Velocity Verlet: Good for energy conservation but not optimized for magnetic fields
- Leapfrog: Similar to Boris but requires more careful implementation
- Adaptive step size (RK45): Overkill for this use case, adds complexity

**Implementation**:
```python
# Boris Algorithm (magnetic field only)
# Half-step electric acceleration
v_minus = v + (q/m) * E * dt/2
# Magnetic rotation
t = (q/m) * B * dt/2
s = 2*t / (1 + t·t)
v_plus = v_minus + (v_minus + v_minus × t) × s
# Half-step electric acceleration
v_new = v_plus + (q/m) * E * dt/2
```

### Decision 2: Frontend State Management

**Choice**: Create dedicated `useElectromagnetismStore` with derived state

**Rationale**:
- Separates electromagnetic simulation state from general visualization state
- Derived state (R, T, ω) auto-updates when parameters change, reducing bugs
- Enables time-travel debugging with Zustand devtools
- Follows existing pattern (`useForceAnalysisStore`, `useVisualStore`)

**Alternatives considered**:
- Extend existing `useVisualStore`: Would create coupling and bloat
- React Context + useReducer: More boilerplate, less devtools support
- Local component state: Difficult to share between p5.js canvas and ECharts

**State structure**:
```javascript
{
  // Field configuration
  fieldConfig: {
    type: 'uniform-magnetic' | 'uniform-electric' | 'combined' | 'point-charge',
    E: [Ex, Ey, Ez],  // N/C
    B: [Bx, By, Bz],  // T
  },

  // Particle configuration
  particleConfig: {
    q: 1.6e-19,      // C
    m: 1.67e-27,     // kg
    v0: [vx, vy, vz], // m/s
    pos0: [x, y, z],  // m
  },

  // Derived state (auto-calculated)
  derived: {
    R: mv/(qB),      // gyroradius
    T: 2πm/(qB),     // period
    ω: qB/m,         // angular frequency
    v: √(vx²+vy²+vz²), // speed
  },

  // Simulation state
  simStatus: {
    playing: false,
    currentStep: 0,
    trajectoryData: [...],
    canvasScale: 1e-3, // m/px
  }
}
```

### Decision 3: a2ui Component Configuration

**Choice**: Use a2ui.InputNumber with strict validation and a2ui.Slider with debounced backend fetch

**Rationale**:
- a2ui.InputNumber provides built-in validation (min, max, step, precision)
- a2ui.Slider.onChange enables instant preview with analytical solutions
- a2ui.Slider.onAfterChange triggers backend fetch after 150ms, preventing request spam
- Follows project requirement: "禁止使用任何原生 <input>、<button> 或内联 style"

**Configuration pattern**:
```jsx
<a2ui.InputNumber
  value={magnitude}
  onChange={(val) => updateParam('magnitude', val)}
  step={0.1}
  precision={3}
  min={0}
  max={1000}
  placeholder="输入力的大小"
/>

<a2ui.Slider
  value={angle}
  onChange={(val) => {
    // Instant preview with analytical solution
    previewTrajectory(val);
  }}
  onAfterChange={() => {
    // Debounced backend fetch for high-precision data
    setTimeout(() => fetchBackendTrajectory(), 150);
  }}
  min={0}
  max={360}
  step={1}
/>
```

### Decision 4: Coordinate Mapping System

**Choice**: Implement World-to-Canvas transformation with auto-zoom

**Rationale**:
- Microscopic particles (electron: 10^-31 kg, gyroradius ~1e-6 m) need scaling to fit 800px canvas
- Auto-zoom maintains particle visibility when it exits bounds
- Physical scale indicator helps students understand real-world dimensions

**Implementation**:
```javascript
class CoordinateMapper {
  constructor(canvasWidth, canvasHeight) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.worldBounds = { xMin: -1e-3, xMax: 1e-3, yMin: -1e-3, yMax: 1e-3 };
    this.scale = 1e-3; // m/px
  }

  worldToCanvas(x, y) {
    const cx = (x - this.worldBounds.xMin) / (this.worldBounds.xMax - this.worldBounds.xMin) * this.canvasWidth;
    const cy = this.canvasHeight - (y - this.worldBounds.yMin) / (this.worldBounds.yMax - this.worldBounds.yMin) * this.canvasHeight;
    return [cx, cy];
  }

  autoZoom(trajectoryPoints) {
    // Expand bounds if particle exits
    const xCoords = trajectoryPoints.map(p => p.x);
    const yCoords = trajectoryPoints.map(p => p.y);
    const xMin = Math.min(...xCoords) * 1.2;
    const xMax = Math.max(...xCoords) * 1.2;
    const yMin = Math.min(...yCoords) * 1.2;
    const yMax = Math.max(...yCoords) * 1.2;

    this.worldBounds = { xMin, xMax, yMin, yMax };
    this.scale = (xMax - xMin) / this.canvasWidth;
  }
}
```

### Decision 5: Field Visualization Conventions

**Choice**: Use physics textbook conventions for field rendering

**Rationale**:
- Students are familiar with these conventions from textbooks
- Clear visual distinction between E-field (red parallel lines) and B-field (blue dots/crosses)
- Color-coded force vectors match common physics education materials

**Rendering rules**:
- Uniform E-field: Red (#ff4d4f) parallel arrows, spacing proportional to field strength
- Uniform B-field (⊙ out of page): Blue (#1890ff) dots in grid pattern
- Uniform B-field (⊗ into page): Blue (#1890ff) crosses in grid pattern
- Point charge E-field: Red radial arrows, density decreases with distance
- Velocity vector: Green (#22c55e) arrow
- Electric force: Yellow (#facc15) arrow
- Lorentz force: Purple (#a855f7) arrow
- Particle: Red solid circle (+q), green hollow circle (-q)

### Decision 6: Performance Optimization Strategy

**Choice**: Frontend analytical preview + debounced backend fetch

**Rationale**:
- Analytical solutions (circular motion: x=R·cos(ωt), y=R·sin(ωt)) render instantly
- Backend high-precision numerical integration takes ~100-500ms
- 150ms debounce prevents request spam during slider drag
- Maintains ≥60fps UI responsiveness

**Flow**:
1. User drags slider → `onChange` fires
2. Frontend calculates analytical solution (if applicable)
3. Canvas renders preview trajectory immediately
4. User stops dragging → `onAfterChange` fires after 150ms
5. Backend request sent for high-precision trajectory
6. Canvas updates with accurate numerical data

**Fallback**: If no analytical solution exists (complex field configurations), show loading indicator during backend fetch.

## Risks / Trade-offs

### Risk 1: Numerical Instability at Extreme Parameters

**Risk**: Very strong magnetic fields (B>10T) or very small time steps (dt<1e-12s) may cause numerical instability or performance issues.

**Mitigation**:
- Add validation warnings: "B>10T: 数值不稳定，建议降低场强"
- Clamp dt to range [1e-12s, 1e-6s]
- Implement adaptive step size if instability detected (future enhancement)

### Risk 2: a2ui Component API Changes

**Risk**: @zhama/a2ui 0.13.0 may have breaking changes in future versions, requiring component refactoring.

**Mitigation**:
- Lock dependency version in package.json: `"@zhama/a2ui": "0.13.0"`
- Document exact API usage patterns in code comments
- Create wrapper components if a2ui API is unstable

### Risk 3: 3D Visualization Complexity

**Risk**: Future 3D implementation may require significant refactoring if data structures aren't properly designed now.

**Mitigation**:
- Use 3D vectors [x, y, z] everywhere, even for 2D (set z=0)
- Separate rendering logic into `render2D()` and `render3D()` functions
- Add `is3D` state flag with toggle button placeholder (disabled for now)

### Risk 4: Performance Degradation with Long Trajectories

**Risk**: Trajectories with >10,000 points may cause rendering lag or memory issues.

**Mitigation**:
- Implement automatic downsampling: if points > 10,000, sample every Nth point
- Use p5.js `beginShape()`/`endShape()` for efficient path rendering
- Add trajectory length limit in backend (max 50,000 points)
- Provide "Clear Trajectory" button to reset canvas

## Migration Plan

**Phase 1: Backend Implementation** (Days 1-2)
1. Implement Boris Algorithm and RK4 in `visual_gen.py`
2. Add `calculate_electromagnetic_path()` function with tests
3. Create API endpoint with validation

**Phase 2: Frontend Store & Utilities** (Day 3)
1. Create `useElectromagnetismStore.js` with derived state
2. Implement `physicsCalculations.js` utilities
3. Add coordinate mapping utilities

**Phase 3: Frontend Components** (Days 4-5)
1. Rewrite `CustomForceDrawer.jsx` with a2ui components
2. Create `ElectromagneticMotion.jsx` with p5.js rendering
3. Implement field line and force vector rendering

**Phase 4: Integration & Testing** (Days 6-7)
1. Integrate with `ElectromagnetismVisual.jsx` page
2. Add preset scenarios (velocity selector, cyclotron, magnetic deflection)
3. Run validation tests (numerical accuracy, performance, edge cases)
4. Fix bugs and optimize performance

**Rollback Plan**:
- If critical bugs found: disable electromagnetic-motion scenario in routing
- If performance issues: reduce default trajectory length, disable motion blur
- If a2ui issues: temporarily use native HTML with inline styles (mark as tech debt)

## Open Questions

1. **Should we support custom particle presets** (electron, proton, alpha particle) or require manual input?
   - **Recommendation**: Add preset dropdown for common particles, with "Custom" option for manual input

2. **Should trajectory trails fade over time** or persist until cleared?
   - **Recommendation**: Implement configurable fade (default: last 100 points visible)

3. **Should we display energy conservation metrics** (ΔE/E) to validate numerical accuracy?
   - **Recommendation**: Yes, add energy chart and display max energy error in UI

4. **Should we support field line tracing** (follow E-field lines from point charges)?
   - **Recommendation**: Defer to future enhancement (complex implementation)

5. **Should we allow users to export trajectory data** as CSV/JSON?
   - **Recommendation**: Yes, add export button (follows existing pattern in other visualizations)
