## MODIFIED Requirements

### Requirement: Interactive Force Vector Creation

The system SHALL provide an interactive p5.js canvas for creating and editing force vectors through drag-to-create interaction.

#### Scenario: Create force via canvas drag
- **WHEN** user clicks on the particle and drags the mouse
- **THEN** the system SHALL create a new force vector
- **AND** the force magnitude SHALL be proportional to drag distance
- **AND** the force angle SHALL follow the drag direction
- **AND** a colored arrow SHALL be drawn in real-time during drag

#### Scenario: Edit existing force via canvas drag
- **WHEN** user clicks on an existing force arrow head and drags
- **THEN** the system SHALL update the force magnitude and angle
- **AND** the force arrow SHALL visually update during drag
- **AND** the force panel values SHALL sync in real-time

#### Scenario: Visual feedback during force creation
- **WHEN** user is dragging to create/edit a force
- **THEN** the system SHALL highlight the force arrow
- **AND** display a tooltip showing current magnitude and angle
- **AND** change cursor to crosshair

### Requirement: Force Vector Floating Labels

The system SHALL display floating labels at the end of each force vector arrow showing the force name and magnitude.

#### Scenario: Display force label with name and value
- **WHEN** a force vector is drawn on the canvas
- **THEN** the system SHALL display a label at the arrow end
- **AND** the label SHALL show force name (F₁, F₂, G, N, f)
- **AND** the label SHALL show magnitude in Newtons (e.g., "F₁: 50.0N")
- **AND** the label SHALL have a semi-transparent white background for readability

#### Scenario: Label colors match force colors
- **WHEN** multiple force vectors are displayed
- **THEN** each force label SHALL use the same color as its arrow
- **AND** the合力 (resultant force) label SHALL be red with dashed text

#### Scenario: Labels update in real-time
- **WHEN** force magnitude or angle changes via panel or drag
- **THEN** the corresponding label SHALL update immediately
- **AND** the update SHALL complete within 100ms of parameter change

### Requirement: Inclined Plane Physics Model

The system SHALL support inclined plane scenario with automatic normal force and friction force calculation.

#### Scenario: Switch to inclined plane mode
- **WHEN** user selects inclined plane mode or sets incline angle > 0
- **THEN** the system SHALL rotate the canvas to display inclined plane
- **AND** recalculate normal force as N = mg·cos(θ)
- **AND** automatically add/update friction force f = μN

#### Scenario: Adjust incline angle
- **WHEN** user changes incline angle θ via slider
- **THEN** the system SHALL update normal force N = mg·cos(θ)
- **AND** update friction force magnitude f = μN
- **AND** redraw the inclined plane at new angle

#### Scenario: Friction force direction
- **WHEN** object is moving or has tendency to move
- **THEN** friction force SHALL point opposite to velocity (or net force without friction)
- **AND** when static, friction SHALL oppose the net applied force along the plane

#### Scenario: Static to kinetic friction transition
- **WHEN** net applied force along plane exceeds μ·N
- **THEN** object SHALL begin to move
- **AND** friction force SHALL switch from static (f = F_applied) to kinetic (f = μ·N)
- **AND** the friction force label SHALL update to show "f (动)" or "f (静)"

#### Scenario: Friction visualization
- **WHEN** friction force is displayed
- **THEN** it SHALL use a distinct color (e.g., orange)
- **AND** shall show current state (static/kinetic) in the label
- **AND** shall display the formula f = μ·N when in kinetic mode

### Requirement: Coordinate System Toggle

The system SHALL provide toggle between ground coordinate system and inclined plane coordinate system.

#### Scenario: Ground coordinate system display
- **WHEN** ground coordinate system is selected
- **THEN** x-axis SHALL be horizontal (0°)
- **AND** y-axis SHALL be vertical (90°)
- **AND** all force angles SHALL be measured from x-axis
- **AND** formulas SHALL display F_x = F·cos(θ), F_y = F·sin(θ)

#### Scenario: Inclined plane coordinate system display
- **WHEN** inclined plane coordinate system is selected
- **THEN** x-axis SHALL be parallel to incline surface
- **AND** y-axis SHALL be perpendicular to incline surface
- **AND** gravity component SHALL be shown decomposed as mg·sin(θ) along x, mg·cos(θ) along -y
- **AND** formulas SHALL display F_∥ = F·cos(θ-θ_incline), F_⊥ = F·sin(θ-θ_incline)

#### Scenario: Coordinate system switch animation
- **WHEN** user switches between coordinate systems
- **THEN** the system SHALL smoothly animate the transformation
- **AND** force arrows SHALL maintain their physical direction
- **AND** only labels and grid lines SHALL rotate

### Requirement: Newton's Law Motion Simulation

The system SHALL provide motion simulation based on F_net = ma with Euler integration.

#### Scenario: Start simulation
- **WHEN** user clicks play button
- **THEN** the system SHALL calculate net force F_net = ΣF
- **AND** calculate acceleration a = F_net / m
- **AND** begin updating position using Euler integration
- **AND** show ghost trail of particle path

#### Scenario: Real-time trajectory tracking
- **WHEN** simulation is running
- **THEN** the system SHALL store trajectory points {x, y, vx, vy, t}
- **AND** display fading ghost trail (max 100 points)
- **AND** stop when particle reaches canvas boundary

#### Scenario: Pause and reset simulation
- **WHEN** user clicks pause
- **THEN** simulation SHALL freeze at current state
- **AND** trajectory SHALL be preserved
- **WHEN** user clicks reset
- **THEN** particle SHALL return to initial position
- **AND** velocity SHALL be reset to zero
- **AND** trajectory SHALL be cleared

### Requirement: a2ui Control Panel Integration

The system SHALL provide a2ui-based control panel for parameter adjustment and data monitoring.

#### Scenario: Parameter configuration tab
- **WHEN** parameter configuration tab is active
- **THEN** display force list with add/delete controls
- **AND** provide Slider for magnitude (0-200 N) and InputNumber for angle (0-360°)
- **AND** provide environment controls:
    - Mass: Slider/InputNumber (1-100 kg)
    - Friction μ: Slider (0.0-1.0, step 0.05)
    - Incline θ: Slider (0-60°, step 1°)

#### Scenario: Data monitoring tab
- **WHEN** data monitoring tab is active
- **THEN** display real-time values:
    - ΣFx, ΣFy (net force components)
    - F_net magnitude and direction
    - ax, ay (acceleration components)
    - v (velocity magnitude)
    - x, y (position)
- **AND** show ECharts v-t curve during simulation
- **AND** show ECharts a-t curve during simulation

#### Scenario: Real-time parameter sync
- **WHEN** user adjusts any parameter via panel
- **THEN** p5.js canvas SHALL immediately redraw
- **AND** calculated values SHALL update within 100ms
