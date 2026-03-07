# Change: Add High-Precision Electromagnetic Particle Motion Visualization

## Why

The current physics learning assistant lacks interactive electromagnetic field visualization capabilities. Students need to visualize charged particle motion in electric and magnetic fields (Lorentz force, cyclotron motion, velocity selector) with high numerical accuracy to understand electromagnetic principles. The existing visualization modules only cover mechanics and basic circuit simulations.

## What Changes

- **Backend Physics Engine**: Implement high-precision numerical integration (Boris Algorithm for magnetic fields, RK4 for combined fields) to calculate particle trajectories with minimal numerical drift (≤1e-6 for closed orbits)
- **World-to-Canvas Mapping**: Add coordinate transformation system with auto-zoom capability to display microscopic particles (e.g., electrons at 10^-31 kg) on 800px canvas with physical scale indicators
- **Frontend Form Refactor**: Completely rewrite `CustomForceDrawer.jsx` using @zhama/a2ui 0.13.0 components (InputNumber, Slider, Drawer) with no native HTML inputs or inline styles
- **Zustand Store Enhancement**: Create `useElectromagnetismStore` with derived state calculations (theoretical radius R=mv/(qB), period T=2πm/(qB)) that auto-update when parameters change
- **p5.js Visualization**: Implement field line rendering (uniform E-field parallel lines, B-field dots/crosses, point charge radial fields) and real-time force vector display (velocity, electric force, Lorentz force)
- **Performance Optimization**: Add frontend analytical solution preview during slider drag, with 150ms debounced backend request for high-precision trajectories
- **3D-Ready Architecture**: Structure data models and rendering logic to support future p5.WEBGL mode for 3D helical motion

**BREAKING**: None - this is a new capability addition

## Impact

- **Affected specs**:
  - NEW: `electromagnetic-particle-motion` (new capability)
  - MODIFIED: `visualization-data-generation` (extends backend visual_gen.py)
  - MODIFIED: `frontend-ui-components` (adds new a2ui-based drawer component)

- **Affected code**:
  - `backend/core/visual_gen.py` - Add `calculate_electromagnetic_path()` function
  - `backend/api/visual.py` - Add `/api/visual/electromagnetic-path` endpoint
  - `frontend/src/components/visual/CustomForceDrawer.jsx` - Complete rewrite with a2ui
  - `frontend/src/components/visual/ElectromagneticMotion.jsx` - New p5.js + ECharts component
  - `frontend/src/store/useElectromagnetismStore.js` - New Zustand store
  - `frontend/src/pages/visual/ElectromagnetismVisual.jsx` - Add new scenario routing
  - `frontend/src/utils/physicsCalculations.js` - New utility for analytical solutions

## Validation Scenarios

1. **Velocity Selector**: Proton (m=1.67e-27kg, q=1.6e-19C) with E=100N/C, B=0.1T, v=1000m/s → y-displacement deviation ≤1px after 1000 steps
2. **Cyclotron**: D-shaped box with 10kV voltage, B=1T → radius growth follows R ∝ √n pattern
3. **Magnetic Deflection**: Proton v=1e6m/s, B=0.1T → returns to initial position with ≤0.1% error after 10 periods
