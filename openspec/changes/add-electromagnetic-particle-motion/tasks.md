# Implementation Tasks

## 1. Backend Physics Engine
- [ ] 1.1 Implement Boris Algorithm for magnetic field integration in `visual_gen.py`
- [ ] 1.2 Implement RK4 integration for combined E+B fields in `visual_gen.py`
- [ ] 1.3 Add `ElectromagneticPathParams` Pydantic model with validation
- [ ] 1.4 Implement `calculate_electromagnetic_path()` function with drift correction
- [ ] 1.5 Add coordinate mapping utilities (world-to-canvas, auto-zoom)
- [ ] 1.6 Add boundary detection and relativistic velocity warnings

## 2. Backend API Endpoint
- [ ] 2.1 Create `/api/visual/electromagnetic-path` POST endpoint in `visual.py`
- [ ] 2.2 Add request/response models for electromagnetic simulation
- [ ] 2.3 Implement error handling for edge cases (q=0, v≥0.1c, B>10T)
- [ ] 2.4 Add API documentation and example requests

## 3. Frontend Store (Zustand)
- [ ] 3.1 Create `useElectromagnetismStore.js` with state structure
- [ ] 3.2 Implement derived state calculations (R, T, ω) with auto-update
- [ ] 3.3 Add field configuration state (field_type, E_vector, B_vector)
- [ ] 3.4 Add particle configuration state (q, m, v0_vector)
- [ ] 3.5 Add simulation status state (playing, paused, step, trajectory_data)
- [ ] 3.6 Implement actions for parameter updates and simulation control

## 4. Frontend Form Component (a2ui Refactor)
- [ ] 4.1 Rewrite `CustomForceDrawer.jsx` structure with a2ui.Drawer
- [ ] 4.2 Replace all inputs with a2ui.InputNumber (step, precision, min, max)
- [ ] 4.3 Replace all sliders with a2ui.Slider (onChange, onAfterChange)
- [ ] 4.4 Implement Enter key trigger and Esc key close handlers
- [ ] 4.5 Add real-time component display (Fx, Fy) with derived calculations
- [ ] 4.6 Remove all native HTML inputs, buttons, and inline styles
- [ ] 4.7 Implement slider drag preview with 150ms debounced backend fetch

## 5. Frontend Visualization Component (p5.js)
- [ ] 5.1 Create `ElectromagneticMotion.jsx` with p5.js sketch setup
- [ ] 5.2 Implement field line rendering (uniform E-field parallel lines)
- [ ] 5.3 Implement B-field rendering (dots for ⊙, crosses for ⊗)
- [ ] 5.4 Implement point charge radial field rendering
- [ ] 5.5 Add particle rendering (red solid for +q, green hollow for -q)
- [ ] 5.6 Add real-time force vector rendering (v, Fe, FB with color coding)
- [ ] 5.7 Implement trajectory trail with motion blur effect
- [ ] 5.8 Add playback controls (play, pause, reset, speed adjustment)
- [ ] 5.9 Implement canvas coordinate system with scale indicator

## 6. Frontend Charts (ECharts)
- [ ] 6.1 Create velocity-time chart component (vx, vy vs t)
- [ ] 6.2 Create position-time chart component (x, y vs t)
- [ ] 6.3 Create energy chart component (kinetic energy vs t)
- [ ] 6.4 Integrate charts with simulation state updates

## 7. Frontend Utilities
- [ ] 7.1 Create `physicsCalculations.js` with analytical solutions
- [ ] 7.2 Implement circular motion preview (x=R·cos(ωt), y=R·sin(ωt))
- [ ] 7.3 Implement straight-line motion preview for velocity selector
- [ ] 7.4 Add coordinate transformation utilities
- [ ] 7.5 Add vector math utilities (magnitude, angle, components)

## 8. Frontend Page Integration
- [ ] 8.1 Add electromagnetic-motion scenario to `ElectromagnetismVisual.jsx`
- [ ] 8.2 Create route configuration in `router.jsx`
- [ ] 8.3 Add navigation link in `VisualHome.jsx`
- [ ] 8.4 Implement parameter panel with field and particle controls
- [ ] 8.5 Add preset scenarios (velocity selector, cyclotron, magnetic deflection)

## 9. 3D Architecture Preparation
- [ ] 9.1 Structure trajectory data as [x, y, z] arrays
- [ ] 9.2 Structure field vectors as [Ex, Ey, Ez] / [Bx, By, Bz]
- [ ] 9.3 Separate 2D/3D rendering logic with is3D state flag
- [ ] 9.4 Add toggle3D button placeholder (disabled, bound to is3D state)

## 10. Testing & Validation
- [ ] 10.1 Test velocity selector scenario (verify straight-line motion)
- [ ] 10.2 Test cyclotron scenario (verify R ∝ √n growth)
- [ ] 10.3 Test magnetic deflection (verify closed orbit with ≤0.1% error)
- [ ] 10.4 Test numerical stability (dt=1e-9s, drift threshold ≤1e-6)
- [ ] 10.5 Test edge cases (q=0, v≥0.1c, B>10T warnings)
- [ ] 10.6 Test performance (≥60fps rendering, ≤16ms per frame)
- [ ] 10.7 Test auto-zoom when particle exits canvas bounds
- [ ] 10.8 Test a2ui component interactions (keyboard, slider, validation)

## 11. Documentation
- [ ] 11.1 Add physics formula comments to all calculation steps
- [ ] 11.2 Document Boris Algorithm implementation details
- [ ] 11.3 Document RK4 integration implementation details
- [ ] 11.4 Add API endpoint documentation with curl examples
- [ ] 11.5 Create user guide for electromagnetic visualization features
- [ ] 11.6 Document a2ui component configuration patterns
