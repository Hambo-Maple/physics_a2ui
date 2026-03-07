# Tasks: Custom Force Interaction Rewrite

## Phase 1: Store Enhancement (Foundation)

### 1.1 Custom Force State Structure
- [ ] 1.1.1 Add `customForces: []` array to store (max 30 items)
- [ ] 1.1.2 Add `showForceInfo: boolean` toggle state
- [ ] 1.1.3 Add `editingForceId: string | null` for drawer management
- [ ] 1.1.4 Define force data structure with `components: {x, y}`

### 1.2 Coordinate Conversion Logic
- [ ] 1.2.1 Implement `convertForceForCoordinateSystem(force, from, to, inclineAngle)`
- [ ] 1.2.2 Implement `normalizeAngle(angle)` utility (0-360 range)
- [ ] 1.2.3 Add `getForcesForDisplay(system)` selector
- [ ] 1.2.4 Test conversion: ground 90° → inclined 60° (30° incline)

### 1.3 Custom Force CRUD Actions
- [ ] 1.3.1 Implement `addCustomForce(forceData)` with 30-force limit check
- [ ] 1.3.2 Implement `updateCustomForce(forceId, updates)` with component recalc
- [ ] 1.3.3 Implement `deleteCustomForce(forceId)` with cleanup
- [ ] 1.3.4 Implement `setShowForceInfo(show)` action
- [ ] 1.3.5 Implement `setEditingForceId(id)` action

### 1.4 Integration with Existing Physics
- [ ] 1.4.1 Modify `updateCalculations()` to include customForces
- [ ] 1.4.2 Ensure custom forces contribute to net force
- [ ] 1.4.3 Verify friction calculation includes custom forces
- [ ] 1.4.4 Test motion simulation with custom forces

---

## Phase 2: Canvas Interaction Layer

### 2.1 Hit Detection System
- [ ] 2.1.1 Implement `isMouseOnParticle(mx, my, originX, originY)`
- [ ] 2.1.2 Implement `isMouseOnForceArrow(mx, my, force, origin)`
- [ ] 2.1.3 Implement `pointToLineSegmentDistance(px, py, x1, y1, x2, y2)`
- [ ] 2.1.4 Implement `findForceAtPosition(mx, my)` returning force or null

### 2.2 Mouse Event Handlers - Creation
- [ ] 2.2.1 Enhance `mousePressed()` to detect particle click for force creation
- [ ] 2.2.2 Implement `mouseDragged()` creation mode (temp force follows cursor)
- [ ] 2.2.3 Implement `mouseReleased()` to finalize created force
- [ ] 2.2.4 Draw temp force (yellow ghost arrow) during drag

### 2.3 Mouse Event Handlers - Editing
- [ ] 2.3.1 Enhance `mousePressed()` to detect force arrow click for editing
- [ ] 2.3.2 Implement `mouseDragged()` editing mode (adjust arrow)
- [ ] 2.3.3 Implement `mouseReleased()` to finalize edited force
- [ ] 2.3.4 Add visual feedback during edit (highlight, cursor)

### 2.4 Angle Snap Implementation
- [ ] 2.4.1 Implement `snapAngle(rawAngle, increment=15, disabled=false)`
- [ ] 2.4.2 Track Shift key state (`interactionRef.shiftPressed`)
- [ ] 2.4.3 Apply snap during creation drag
- [ ] 2.4.4 Apply snap during editing drag
- [ ] 2.4.5 Visual indicator when snap is active (small tick marks)

### 2.5 Double-Click and Hover
- [ ] 2.5.1 Implement `doubleClicked()` handler for force arrows
- [ ] 2.5.2 Call `onForceEditStart(forceId)` callback
- [ ] 2.5.3 Track hover state in `interactionRef.isHovering`
- [ ] 2.5.4 Track hovered force ID for tooltip

### 2.6 Canvas Rendering Updates
- [ ] 2.6.1 Modify `drawForceVector()` to use custom force colors
- [ ] 2.6.2 Add hover effect (thick line, larger arrowhead)
- [ ] 2.6.3 Add temp force rendering (yellow, dashed if needed)
- [ ] 2.6.4 Implement force label visibility (respect `showForceInfo`)
- [ ] 2.6.5 Add snap angle visual indicators (small circles at snap points)

---

## Phase 3: UI Components

### 3.1 CustomForceDrawer Component
- [ ] 3.1.1 Create `CustomForceDrawer.jsx` with a2ui Drawer
- [ ] 3.1.2 Implement form with: name input, magnitude slider, angle slider
- [ ] 3.1.3 Add real-time component display (Fx, Fy)
- [ ] 3.1.4 Add coordinate system indicator (ground/inclined)
- [ ] 3.1.5 Implement create mode (empty form) vs edit mode (pre-filled)
- [ ] 3.1.6 Add Cancel/Confirm/Delete buttons
- [ ] 3.1.7 Validate input (magnitude > 0, angle 0-360)
- [ ] 3.1.8 Handle coordinate system conversion when saving

### 3.2 ForceTooltip Component
- [ ] 3.2.1 Create `ForceTooltip.jsx` component
- [ ] 3.2.2 Position tooltip near hovered arrow (avoid edge overflow)
- [ ] 3.2.3 Display: name, magnitude, angle, Fx, Fy
- [ ] 3.2.4 Style with semi-transparent dark background
- [ ] 3.2.5 Hide when not hovering (opacity transition)
- [ ] 3.2.6 Z-index handling (above canvas, below drawer)

### 3.3 ForceInfoToggle Switch
- [ ] 3.3.1 Add a2ui Switch component to control panel
- [ ] 3.3.2 Label: "显示力信息"
- [ ] 3.3.3 Connect to `setShowForceInfo` store action
- [ ] 3.3.4 Persist preference to localStorage

### 3.4 Control Panel Custom Force List
- [ ] 3.4.1 Redesign force list item (no expand/collapse)
- [ ] 3.4.2 Always-show editor: name input, magnitude, angle
- [ ] 3.4.3 Add quick angle buttons (0°, 45°, 90°, 135°, 180°, 225°, 270°, 315°)
- [ ] 3.4.4 Add delete button with confirmation
- [ ] 3.4.5 Color-code border by force color
- [ ] 3.4.6 Show component calculation in list item

### 3.5 "Add Force" Button
- [ ] 3.5.1 Place in custom forces section header
- [ ] 3.5.2 Button text: "+ 添加力"
- [ ] 3.5.3 Disable when 30 forces reached (show tooltip)
- [ ] 3.5.4 Click opens drawer in create mode

---

## Phase 4: Integration

### 4.1 Canvas to Drawer Integration
- [ ] 4.1.1 Wire double-click → open drawer with force data
- [ ] 4.1.2 Handle edit mode vs create mode in drawer
- [ ] 4.1.3 Sync drawer changes to canvas (real-time)
- [ ] 4.1.4 Close drawer on Cancel/Confirm/Delete

### 4.2 Drawer to List Sync
- [ ] 4.2.1 Drawer save → update list item immediately
- [ ] 4.2.2 List edit → update drawer if open for same force
- [ ] 4.2.3 Handle deletion from both locations

### 4.3 Canvas to List Sync
- [ ] 4.3.1 Canvas drag creation → add to list
- [ ] 4.3.2 Canvas drag edit → update list values
- [ ] 4.3.3 Ensure no stale data in list

### 4.4 Coordinate System Integration
- [ ] 4.4.1 Toggle coordinate system → convert all display angles
- [ ] 4.4.2 Update drawer angle marks (relative to current system)
- [ ] 4.4.3 Update force labels to show coordinate context
- [ ] 4.4.4 Preserve stored ground-frame values

---

## Phase 5: Visual Polish

### 5.1 Force Arrow Styling
- [ ] 5.1.1 Define 10 custom force colors (distinct, accessible)
- [ ] 5.1.2 Normal state: 3px line, 12px arrowhead
- [ ] 5.1.3 Hover state: 5px line, 16px arrowhead, shadow
- [ ] 5.1.4 Drag state: 4px line, yellow color
- [ ] 5.1.5 Test color contrast ratios

### 5.2 Label Typography
- [ ] 5.2.1 Force name label: 12px, bold, matching force color
- [ ] 5.2.2 Info label (when enabled): 11px, regular
- [ ] 5.2.3 Label background: semi-transparent white
- [ ] 5.2.4 Label positioning (avoid overlap with other labels)

### 5.3 Responsive Considerations
- [ ] 5.3.1 Drawer width: 400px (desktop), 90% (mobile)
- [ ] 5.3.2 Canvas interaction works on touch devices
- [ ] 5.3.3 Tooltip positioning adapts to screen edges

---

## Phase 6: Testing

### 6.1 Unit Tests
- [ ] 6.1.1 Test `snapAngle()` with edge cases (359°, negative values)
- [ ] 6.1.2 Test `normalizeAngle()` (handles any input)
- [ ] 6.1.3 Test `convertForceForCoordinateSystem()` (roundtrip)
- [ ] 6.1.4 Test component calculation (Fx, Fy)

### 6.2 Integration Tests
- [ ] 6.2.1 Test: Create force via drawer → appears on canvas
- [ ] 6.2.2 Test: Create force via drag → appears in list
- [ ] 6.2.3 Test: Edit force via drawer → canvas updates
- [ ] 6.2.4 Test: Edit force via list → canvas updates
- [ ] 6.2.5 Test: Drag arrow → list values update
- [ ] 6.2.6 Test: Delete force → removed from all views
- [ ] 6.2.7 Test: 30-force limit (button disabled, warning shown)
- [ ] 6.2.8 Test: Coordinate switch → angles convert correctly
- [ ] 6.2.9 Test: Hover → tooltip shows correct data
- [ ] 6.2.10 Test: Double-click → drawer opens with correct data

### 6.3 Performance Tests
- [ ] 6.3.1 Measure canvas drag response time (<100ms)
- [ ] 6.3.2 Measure drawer open animation (smooth)
- [ ] 6.3.3 Test with 30 forces (no lag)
- [ ] 6.3.4 Verify 60fps during force creation drag

### 6.4 Edge Cases
- [ ] 6.4.1 Force with magnitude = 0 (handle gracefully)
- [ ] 6.4.2 Angle exactly 360° (normalize to 0°)
- [ ] 6.4.3 Delete force while drawer is open for that force
- [ ] 6.4.4 Create force, then immediately switch coordinate system
- [ ] 6.4.5 Drag arrow off canvas (clamp to valid range)

---

## Phase 7: Documentation

### 7.1 Code Comments
- [ ] 7.1.1 Comment coordinate conversion formula in store
- [ ] 7.1.2 Comment snap algorithm with examples
- [ ] 7.1.3 Comment hit detection logic
- [ ] 7.1.4 Document force data structure

### 7.2 User Documentation
- [ ] 7.2.1 Add "Custom Forces" section to user guide
- [ ] 7.2.2 Document all three creation methods
- [ ] 7.2.3 Explain coordinate system behavior
- [ ] 7.2.4 Add screenshots of each interaction mode

---

## Task Count Summary

| Phase | Tasks | Completed | Progress |
|-------|-------|-----------|----------|
| 1. Store Enhancement | 13 | 0 | 0% |
| 2. Canvas Interaction | 25 | 0 | 0% |
| 3. UI Components | 26 | 0 | 0% |
| 4. Integration | 12 | 0 | 0% |
| 5. Visual Polish | 9 | 0 | 0% |
| 6. Testing | 24 | 0 | 0% |
| 7. Documentation | 5 | 0 | 0% |
| **Total** | **114** | **0** | **0%** |

---

## Dependencies

### Critical Path:
```
Phase 1 (Store) → Phase 2 (Canvas) → Phase 3 (UI) → Phase 4 (Integration)
```

### Can Run in Parallel:
- Phase 5 (Visual Polish) - during Phase 3-4
- Phase 6.1 (Unit Tests) - during Phase 1-2
- Phase 7.1 (Code Comments) - during implementation

### Estimated Timeline:
- Phase 1-2: 3 days (core functionality)
- Phase 3-4: 3 days (UI and integration)
- Phase 5-6: 2 days (polish and testing)
- Phase 7: 1 day (documentation)
- **Total: ~9 days** for one developer
