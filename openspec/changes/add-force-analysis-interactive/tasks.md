# Tasks: Interactive Force Analysis Implementation

## 1. Project Setup & Dependencies
- [x] 1.1 Install `react-p5` and `p5` packages
- [x] 1.2 Create `frontend/src/utils/PhysicsEngine.js` file
- [x] 1.3 Create `frontend/src/components/visual/ForceCanvas.jsx` file
- [x] 1.4 Create `frontend/src/store/useForceAnalysisStore.js` file

## 2. Physics Engine (PhysicsEngine.js)
- [x] 2.1 Implement Vector class with add, sub, mult, mag, angle methods
- [x] 2.2 Implement `calculateNetForce(forces)` function
- [x] 2.3 Implement `calculateNormalForce(mass, g, inclineAngle)` function
- [x] 2.4 Implement `calculateFriction(N, mu, velocity, appliedForceParallel)` with static/kinetic switching
- [x] 2.5 Implement `simulateStep(state, dt)` function for Euler integration
- [x] 2.6 Implement `decomposeForce(force, angle)` for inclined frame
- [x] 2.7 Add detailed code comments for all physics formulas (required)
- [ ] 2.8 Add unit tests for vector operations

## 3. State Management (Zustand)
- [x] 3.1 Create `useForceAnalysisStore` with initial state
- [x] 3.2 Add forces array with CRUD actions (add, update, remove, select)
- [x] 3.3 Add environment parameters (mass, mu, inclineAngle) actions
- [x] 3.4 Add simulation state actions (start, pause, reset)
- [x] 3.5 Add trajectory data accumulation action
- [x] 3.6 Add coordinate system toggle action

## 4. p5.js Force Canvas Component
- [x] 4.1 Setup react-p5 wrapper in ForceCanvas.jsx
- [x] 4.2 Implement `setup()` - canvas initialization, origin positioning
- [x] 4.3 Implement `draw()` - clear background, draw ground/inclined plane
- [x] 4.4 Implement `drawParticle()` - draw circle at current position
- [x] 4.5 Implement `drawForceVector()` - draw arrow with color and label
- [x] 4.6 Implement `drawForceLabel()` - floating label with name and magnitude at arrow end
- [x] 4.7 Implement `drawNetForce()` - draw red dashed resultant arrow with label
- [x] 4.8 Implement `drawTrajectory()` - draw fading ghost trail (100 points max)
- [x] 4.9 Implement coordinate transformation for inclined frame with detailed comments
- [x] 4.10 Add `push()`, `translate()`, `rotate()`, `pop()` comments as per design requirements

## 5. Mouse Interaction (p5.js)
- [x] 5.1 Implement `mousePressed()` - detect if clicking on particle or empty space
- [x] 5.2 Implement `mouseDragged()` - update force vector angle/magnitude dynamically
- [x] 5.3 Implement `mouseReleased()` - finalize force creation or modification
- [x] 5.4 Add visual feedback during drag (highlight, cursor change)

## 6. a2ui Control Panel
- [x] 6.1 Create ForceAnalysisControlPanel.jsx component
- [x] 6.2 Implement a2ui Tabs for "参数配置" and "数据监控"
- [x] 6.3 Implement force list with add/delete buttons (max 10 custom forces)
- [x] 6.4 Implement force editor with Slider (magnitude: 0-200N) and InputNumber (angle: 0-360°)
- [x] 6.5 Implement environment controls with a2ui components:
    - Mass: Slider (1-100 kg, step 1) + InputNumber
    - Friction μ: Slider (0.0-1.0, step 0.05)
    - Incline θ: Slider (0-60°, step 1)
- [x] 6.6 Implement coordinate system toggle button (Ground / Inclined)
- [x] 6.7 Implement play/pause/reset buttons with a2ui Button
- [x] 6.8 Ensure slider changes trigger immediate p5.js canvas redraw (<100ms)

## 7. Data Monitoring Panel
- [x] 7.1 Display real-time values table: ΣFx, ΣFy, F_net, a_x, a_y, v, x, y
- [x] 7.2 Implement ECharts v-t curve component (ForceChart.jsx)
- [x] 7.3 Implement ECharts a-t curve component (ForceChart.jsx)
- [x] 7.4 Add toggle switch between v-t and a-t display
- [x] 7.5 Show friction force status indicator (Static / Kinetic)
- [x] 7.6 Display formulas with current values substituted (e.g., "N = 10kg × 9.8m/s² = 98N")

## 8. Mechanics Visual Page Integration
- [x] 8.1 Update MechanicsVisual.jsx to include new force analysis route
- [x] 8.2 Create ForceAnalysisInteractive.jsx combining canvas and control panel
- [x] 8.3 Add routing for /visual/mechanics/force-interactive
- [x] 8.4 Keep existing static force analysis at /visual/mechanics/force-analysis

## 9. Styling & Polish
- [x] 9.1 Apply a2ui class names for consistent styling
- [x] 9.2 Add force vector color palette (10 distinct colors)
- [x] 9.3 Implement ghost trail fade effect
- [x] 9.4 Add tooltips for force vector labels
- [x] 9.5 Responsive design for mobile (stack controls below canvas)

## 10. Testing
- [ ] 10.1 Test plane mode: add forces via drag, verify net force calculation
- [ ] 10.2 Test inclined mode: verify normal force N = mg·cosθ
- [ ] 10.3 Test friction: adjust μ, verify f = μN calculation
- [ ] 10.4 Test static friction: small force should not move object
- [ ] 10.5 Test static→kinetic transition: apply force > μN, verify object starts moving
- [ ] 10.6 Test simulation: play/pause/reset, verify trajectory
- [ ] 10.7 Test ghost trail: verify fade effect and 100 point limit
- [ ] 10.8 Test coordinate switch: ground → inclined, verify label updates
- [ ] 10.9 Test force labels: verify all forces show name and magnitude
- [ ] 10.10 Test boundary conditions: particle stops at canvas edge
- [ ] 10.11 Test real-time sync: slider changes update canvas within 100ms

## 11. Documentation
- [x] 11.1 Add inline comments explaining coordinate rotation (push/pop/rotate)
- [x] 11.2 Document force creation workflow in README
- [x] 11.3 Add physics formulas to control panel tooltips

## Dependencies and Parallelization

### Can run in parallel:
- Tasks 1-3 (Setup, Physics Engine, State Management)
- Task 4-5 (Canvas implementation) can overlap with 6-7 (UI Panel)
- Task 9 (Styling) during component development

### Must run sequentially:
- 1 → (2, 3) → 4 → 5 → (6, 7) → 8 → 9 → 10 → 11
- Task 4 depends on 2 (PhysicsEngine)
- Task 6 depends on 3 (Store)
- Task 8 depends on 4, 6 (Canvas + Panel complete)

### Critical Path:
1. Setup dependencies (1) ✓
2. Physics Engine implementation (2) ✓
3. State Management (3) ✓
4. Canvas Implementation (4-5) ✓
5. Control Panel (6-7) ✓
6. Page Integration (8) ✓
7. Styling (9) ✓

### Task Count Summary:
- Setup: 4/4 tasks ✓
- Physics Engine: 7/8 tasks (unit tests pending)
- State Management: 6/6 tasks ✓
- Canvas Component: 10/10 tasks ✓
- Mouse Interaction: 4/4 tasks ✓
- Control Panel: 8/8 tasks ✓
- Data Monitoring: 6/6 tasks ✓
- Page Integration: 4/4 tasks ✓
- Styling: 5/5 tasks ✓
- Testing: 0/11 tasks (manual testing required)
- Documentation: 3/3 tasks ✓
- **Total: 57/64 tasks completed (89%)**
