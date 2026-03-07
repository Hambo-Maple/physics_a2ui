# Spec Delta: Visualization Module - Custom Force Interaction

## MODIFIED Requirements

### Requirement: Custom Force Creation via Form

The system SHALL provide a drawer-based form for creating custom forces with a2ui components.

#### Scenario: Open force creation drawer
- **WHEN** user clicks "+ 添加力" button in control panel
- **THEN** a2ui Drawer SHALL slide in from right side (400px width)
- **AND** drawer SHALL display form with: name input, magnitude slider (0-200N), angle slider (0-360°)
- **AND** drawer SHALL show real-time component calculation (Fx, Fy)
- **AND** form SHALL be in "create mode" (empty/default values)

#### Scenario: Create custom force via form
- **GIVEN** drawer is open in create mode
- **WHEN** user enters force name (default: Fₙ), magnitude > 0, and angle 0-360°
- **AND** user clicks "确认" button
- **THEN** new custom force SHALL be added to `customForces` array
- **AND** force SHALL appear on canvas as colored arrow
- **AND** force SHALL appear in control panel list
- **AND** drawer SHALL close
- **AND** net force SHALL be recalculated

#### Scenario: Cancel force creation
- **GIVEN** drawer is open in create mode
- **WHEN** user clicks "取消" button or clicks outside drawer
- **THEN** drawer SHALL close without creating force
- **AND** no changes SHALL be made to customForces

#### Scenario: Validation errors
- **WHEN** user enters magnitude ≤ 0
- **THEN** error message SHALL display "大小必须大于 0"
- **AND** "确认" button SHALL be disabled
- **WHEN** user enters angle outside 0-360°
- **THEN** angle SHALL be clamped to valid range automatically

### Requirement: Custom Force Creation via Canvas Drag

The system SHALL allow users to create custom forces by dragging from the particle.

#### Scenario: Start force creation drag
- **GIVEN** canvas is displayed and custom forces < 30
- **WHEN** user clicks on particle (circle center)
- **AND** holds mouse button and drags
- **THEN** temporary yellow arrow SHALL appear following cursor
- **AND** interaction mode SHALL be "creating"

#### Scenario: Update temp force during drag
- **GIVEN** user is dragging to create force
- **WHEN** mouse position changes
- **THEN** temp force magnitude SHALL be calculated as distance(particle, mouse) / PIXELS_PER_NEWTON
- **AND** temp force angle SHALL be calculated as atan2(mouseY, mouseX) converted to degrees
- **AND** angle SHALL snap to nearest 15° increment (unless Shift key held)
- **AND** temp force label SHALL show real-time magnitude and angle

#### Scenario: Finalize force creation
- **GIVEN** user is dragging to create force
- **WHEN** user releases mouse button
- **AND** final magnitude > 1 N (minimum threshold)
- **THEN** new custom force SHALL be created with calculated magnitude and angle
- **AND** force SHALL be assigned name Fₙ (next available number)
- **AND** force SHALL be added to canvas and list
- **AND** temp arrow SHALL disappear

#### Scenario: Cancel force creation (too small)
- **GIVEN** user is dragging to create force
- **WHEN** user releases mouse button
- **AND** final magnitude < 1 N
- **THEN** force SHALL NOT be created
- **AND** temp arrow SHALL disappear
- **AND** no action SHALL be taken

### Requirement: Force Arrow Direct Manipulation

The system SHALL allow users to adjust custom forces by dragging the arrow directly.

#### Scenario: Start force edit via drag
- **GIVEN** canvas displays custom forces
- **WHEN** user clicks on force arrowhead (within 20px hit radius)
- **AND** holds mouse button and drags
- **THEN** interaction mode SHALL be "editing"
- **AND** target force ID SHALL be set
- **AND** arrow SHALL highlight (thickened, shadow)

#### Scenario: Update force during edit drag
- **GIVEN** user is editing force via drag
- **WHEN** mouse position changes
- **THEN** force magnitude SHALL be updated based on new distance
- **AND** force angle SHALL be updated based on new direction
- **AND** angle SHALL snap to 15° increments (unless Shift held)
- **AND** canvas SHALL redraw updated arrow
- **AND** control panel list SHALL update force values in real-time

#### Scenario: Finalize force edit
- **GIVEN** user is editing force via drag
- **WHEN** user releases mouse button
- **THEN** force SHALL retain new magnitude and angle
- **AND** store SHALL be updated with new values
- **AND** components (Fx, Fy) SHALL be recalculated
- **AND** net force SHALL be recalculated

### Requirement: Force Hover and Tooltip

The system SHALL display tooltip when hovering over custom force arrows.

#### Scenario: Show force tooltip
- **GIVEN** canvas displays custom forces
- **WHEN** user hovers mouse over custom force arrow
- **THEN** force arrow SHALL highlight (5px line, larger arrowhead, shadow)
- **AND** tooltip SHALL appear near arrow position
- **AND** tooltip SHALL display:
  - Force name (e.g., "F₁")
  - Magnitude (e.g., "50 N")
  - Angle (e.g., "0°")
  - X component (e.g., "Fx: 50.00 N")
  - Y component (e.g., "Fy: 0.00 N")

#### Scenario: Hide force tooltip
- **GIVEN** tooltip is displayed for a force
- **WHEN** user moves mouse away from force arrow
- **THEN** tooltip SHALL fade out and disappear
- **AND** arrow highlight SHALL be removed

### Requirement: Force Double-Click to Edit

The system SHALL open edit drawer when user double-clicks a custom force arrow.

#### Scenario: Open edit drawer via double-click
- **GIVEN** canvas displays custom forces
- **WHEN** user double-clicks on custom force arrow
- **THEN** drawer SHALL slide in from right side
- **AND** drawer SHALL be in "edit mode"
- **AND** form SHALL be pre-filled with current force data:
  - Name (e.g., "F₁")
  - Magnitude (e.g., 50)
  - Angle (e.g., 0)
- **AND** delete button SHALL be visible

#### Scenario: Update force via drawer
- **GIVEN** drawer is open in edit mode for a force
- **WHEN** user modifies magnitude or angle
- **AND** clicks "确认" button
- **THEN** force SHALL be updated with new values
- **AND** canvas SHALL redraw force arrow
- **AND** control panel list SHALL update
- **AND** drawer SHALL close

#### Scenario: Delete force via drawer
- **GIVEN** drawer is open in edit mode for a force
- **WHEN** user clicks "删除" button
- **THEN** confirmation dialog SHALL appear with message "确定要删除力 {name} 吗？"
- **WHEN** user confirms deletion
- **THEN** force SHALL be removed from customForces array
- **AND** force arrow SHALL disappear from canvas
- **AND** list item SHALL be removed
- **AND** drawer SHALL close
- **WHEN** user cancels deletion
- **THEN** drawer SHALL remain open
- **AND** no changes SHALL be made

### Requirement: Force Info Toggle

The system SHALL provide toggle to show/hide force magnitude and angle on canvas.

#### Scenario: Enable force info display
- **GIVEN** force info toggle is OFF (default)
- **WHEN** user toggles switch to ON
- **THEN** all force labels SHALL display:
  - Format: "{name}: {magnitude}N" (仅显示大小，不显示角度)
  - Background: semi-transparent white box
  - Position: near arrow end, avoiding overlap

#### Scenario: Disable force info display
- **GIVEN** force info toggle is ON
- **WHEN** user toggles switch to OFF
- **THEN** force labels SHALL show only force name (e.g., "F₁")
- **AND** magnitude and angle SHALL be hidden
- **AND** preference SHALL be persisted

### Requirement: Custom Force Quantity Limit

The system SHALL limit custom forces to maximum 30.

#### Scenario: Prevent adding beyond limit
- **GIVEN** 30 custom forces exist
- **WHEN** user attempts to add another force (via button or canvas)
- **THEN** "+ 添加力" button SHALL be disabled
- **AND** tooltip SHALL show "已达到最大数量 (30个自定义力)"
- **AND** canvas drag from particle SHALL show visual indicator (shake animation)
- **AND** no new force SHALL be created

#### Scenario: Re-enable add after deletion
- **GIVEN** 30 custom forces exist and add is disabled
- **WHEN** user deletes one force
- **THEN** "+ 添加力" button SHALL be enabled
- **AND** canvas drag creation SHALL work again

### Requirement: Coordinate System Auto-Conversion

The system SHALL automatically convert custom force angles when switching coordinate systems.

#### Scenario: Convert forces when switching to inclined frame
- **GIVEN** custom forces exist in ground frame (e.g., F₁: 50N @ 90° - straight up)
- **AND** incline angle is 30°
- **WHEN** user switches to inclined coordinate system
- **THEN** force display angle SHALL be converted: 90° - 30° = 60° (perpendicular to incline)
- **AND** arrow SHALL be rotated to match inclined frame
- **AND** stored angle (ground frame) SHALL remain 90°
- **AND** label SHALL indicate coordinate context

#### Scenario: Convert forces when switching to ground frame
- **GIVEN** custom forces exist with inclined frame display angles
- **WHEN** user switches back to ground coordinate system
- **THEN** force display SHALL revert to original ground frame angles
- **AND** arrows SHALL be rotated back

#### Scenario: Edit force in inclined frame
- **GIVEN** coordinate system is inclined (30°)
- **AND** user opens drawer to edit F₁ showing 60°
- **WHEN** user changes angle to 90° (in inclined frame)
- **AND** saves
- **THEN** stored ground frame angle SHALL be 90° + 30° = 120°
- **AND** display SHALL remain 90° while in inclined frame

### Requirement: Angle Snap During Drag

The system SHALL snap force angles to 15° increments during drag operations.

#### Scenario: Snap during force creation
- **GIVEN** user is dragging to create force
- **AND** Shift key is NOT pressed
- **WHEN** force angle would be 23°
- **THEN** angle SHALL snap to 15°
- **WHEN** force angle would be 38°
- **THEN** angle SHALL snap to 45°
- **AND** snap SHALL apply to all multiples of 15°

#### Scenario: Disable snap with Shift key
- **GIVEN** user is dragging to create force
- **AND** Shift key IS pressed
- **WHEN** user drags to any angle
- **THEN** angle SHALL NOT snap
- **AND** any angle value SHALL be allowed

#### Scenario: Snap during force editing
- **GIVEN** user is dragging force arrowhead to edit
- **AND** Shift key is NOT pressed
- **WHEN** force angle changes
- **THEN** angle SHALL snap to 15° increments
- **AND** visual feedback SHALL indicate snap (small circle at snap point)

### Requirement: Custom Force Color Coding

The system SHALL assign colors to custom forces using a 10-color cycle.

#### Scenario: Assign colors to new forces (cycle of 10)
- **WHEN** first custom force (F₁) is created
- **THEN** force SHALL have color #3b82f6 (blue)
- **WHEN** second custom force (F₂) is created
- **THEN** force SHALL have color #06b6d4 (cyan)
- **AND** colors SHALL cycle through 10 predefined colors
- **WHEN** eleventh custom force (F₁₁) is created
- **THEN** force SHALL have color #3b82f6 (blue, same as F₁)
- **AND** color index SHALL be (forceIndex % 10)

#### Scenario: Distinguish custom from system forces
- **GIVEN** canvas displays gravity (G), normal (N), friction (f), and custom forces
- **THEN** gravity SHALL be green (#22c55e)
- **AND** normal SHALL be purple (#8b5cf6)
- **AND** friction SHALL be orange (#f97316)
- **AND** custom forces SHALL have colors from blue series (10-color cycle)

### Requirement: Inline Force List Editing

The system SHALL provide inline editing for custom forces in the control panel list.

#### Scenario: Display custom force in list
- **GIVEN** custom forces exist
- **THEN** each force SHALL appear as list item with:
  - Colored border matching force color
  - Name input field
  - Magnitude input (0-200N, 0.1 step)
  - Angle input (0-360°)
  - Quick angle buttons (0°, 45°, 90°, 135°, 180°, 225°, 270°, 315°)
  - Delete button

#### Scenario: Edit force via list
- **GIVEN** force is displayed in list
- **WHEN** user changes magnitude or angle input
- **THEN** force SHALL update immediately (on blur or Enter)
- **AND** canvas SHALL redraw with new values
- **AND** components SHALL be recalculated

#### Scenario: Quick angle selection
- **GIVEN** force is displayed in list
- **WHEN** user clicks quick angle button (e.g., "90°")
- **THEN** force angle SHALL be set to clicked value
- **AND** button SHALL highlight if angle matches
- **AND** canvas SHALL update immediately

## ADDED Requirements

### Requirement: Force Component Calculation

The system SHALL automatically calculate x and y components for all custom forces.

#### Scenario: Calculate components for ground frame force
- **GIVEN** custom force has magnitude = 50N and angle = 0° (along +X)
- **THEN** components SHALL be: Fx = 50.00 N, Fy = 0.00 N
- **GIVEN** custom force has magnitude = 50N and angle = 90° (along +Y)
- **THEN** components SHALL be: Fx = 0.00 N, Fy = 50.00 N
- **GIVEN** custom force has magnitude = 50√2 ≈ 70.71N and angle = 45°
- **THEN** components SHALL be: Fx ≈ 50.00 N, Fy ≈ 50.00 N

#### Scenario: Display components in form and tooltip
- **WHEN** drawer is open for a force
- **THEN** components SHALL be displayed: "Fx: XX.XX N, Fy: XX.XX N"
- **AND** components SHALL update in real-time as magnitude/angle changes
- **WHEN** tooltip is displayed for a force
- **THEN** components SHALL be included in tooltip content

### Requirement: Temporary Force Visualization

The system SHALL display temporary force during creation drag.

#### Scenario: Show ghost arrow during creation
- **GIVEN** user is dragging from particle to create force
- **THEN** yellow ghost arrow SHALL be drawn
- **AND** arrow SHALL originate from particle center
- **AND** arrow SHALL extend to current mouse position
- **AND** arrow SHALL display real-time magnitude and angle label
- **AND** arrow SHALL be dashed (to distinguish from real forces)

### Requirement: Force List Synchronization

The system SHALL keep force list, canvas, and drawer synchronized.

#### Scenario: Bidirectional sync between list and canvas
- **WHEN** force is added via list (drawer)
- **THEN** force SHALL appear on canvas immediately
- **WHEN** force is added via canvas (drag)
- **THEN** force SHALL appear in list immediately
- **WHEN** force is modified via list
- **THEN** canvas SHALL update immediately
- **WHEN** force is modified via canvas (drag)
- **THEN** list SHALL update immediately

#### Scenario: Drawer sync with list and canvas
- **WHEN** drawer is opened for a force
- **THEN** drawer SHALL show current force values
- **WHEN** values are changed in drawer and saved
- **THEN** list and canvas SHALL update
- **WHEN** values are changed in list while drawer is open
- **THEN** drawer values SHALL update if showing same force
