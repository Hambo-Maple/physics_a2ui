# Frontend UI Components Specification (Delta)

## MODIFIED Requirements

### Requirement: CustomForceDrawer Component

The CustomForceDrawer component SHALL be completely rewritten to use @zhama/a2ui 0.13.0 components exclusively, with no native HTML input elements or inline styles.

#### Scenario: a2ui.Drawer configuration

- **WHEN** rendering the CustomForceDrawer component
- **THEN** the component SHALL use a2ui.Drawer with mask={false}
- **AND** the Drawer SHALL have placement="right" and width={320}
- **AND** the Drawer SHALL implement onEscKeydown handler to close on Esc key
- **AND** the Drawer SHALL have destroyOnClose={true} to reset state on close

#### Scenario: a2ui.InputNumber for numerical parameters

- **WHEN** users input numerical parameters (magnitude, charge, mass, velocity)
- **THEN** the component SHALL use a2ui.InputNumber exclusively
- **AND** each InputNumber SHALL have step, precision, min, max configured
- **AND** example configuration: `{ step: 0.1, precision: 3, min: 0, max: 1000 }`
- **AND** NO native `<input type="number">` elements SHALL be used

#### Scenario: a2ui.Slider with dual binding

- **WHEN** users adjust parameters via sliders
- **THEN** the component SHALL use a2ui.Slider exclusively
- **AND** the Slider SHALL implement onChange for instant preview: `onChange={(val) => preRender(val)}`
- **AND** the Slider SHALL implement onAfterChange for debounced backend fetch: `onAfterChange={() => setTimeout(fetchBackend, 150)}`
- **AND** NO native `<input type="range">` elements SHALL be used

#### Scenario: Keyboard event handling

- **WHEN** the drawer is open and user presses Enter key
- **THEN** the component SHALL trigger simulation start/update
- **AND** when user presses Esc key, the drawer SHALL close
- **AND** keyboard handlers SHALL be attached to the drawer container

#### Scenario: Real-time component calculation display

- **WHEN** users adjust force magnitude or angle
- **THEN** the component SHALL display calculated Fx and Fy components in real-time
- **AND** the calculation SHALL use formulas: Fx = F·cos(θ), Fy = F·sin(θ)
- **AND** the display SHALL update synchronously with parameter changes

#### Scenario: No inline styles or native buttons

- **WHEN** rendering any UI element in CustomForceDrawer
- **THEN** NO inline style attributes SHALL be used
- **AND** NO native `<button>` elements SHALL be used (use a2ui.Button)
- **AND** all styling SHALL be done via CSS classes or a2ui component props

## ADDED Requirements

### Requirement: ElectromagneticMotion Component

The system SHALL provide an ElectromagneticMotion component that renders particle motion using p5.js and displays charts using ECharts.

#### Scenario: p5.js sketch initialization

- **WHEN** the ElectromagneticMotion component mounts
- **THEN** a p5.js sketch SHALL be initialized with 800x600 canvas
- **AND** the sketch SHALL implement setup() function for canvas initialization
- **AND** the sketch SHALL implement draw() function for animation loop

#### Scenario: Field line rendering in p5.js

- **WHEN** rendering electromagnetic fields
- **THEN** uniform E-fields SHALL be rendered as red parallel arrows
- **AND** uniform B-fields SHALL be rendered as blue dots (⊙) or crosses (⊗)
- **AND** point charge E-fields SHALL be rendered as red radial arrows
- **AND** field rendering SHALL update when field configuration changes

#### Scenario: Particle and force vector rendering

- **WHEN** rendering the particle and its forces
- **THEN** the particle SHALL be rendered as a circle (red solid for +q, green hollow for -q)
- **AND** velocity vector SHALL be rendered as green arrow
- **AND** electric force SHALL be rendered as yellow arrow
- **AND** Lorentz force SHALL be rendered as purple arrow
- **AND** arrow lengths SHALL scale dynamically based on magnitudes

#### Scenario: Trajectory trail rendering

- **WHEN** rendering particle trajectory
- **THEN** the last 100 trajectory points SHALL be rendered as a trail
- **AND** trail opacity SHALL decrease from 100% (newest) to 10% (oldest)
- **AND** trail rendering SHALL use p5.js beginShape()/endShape() for efficiency

#### Scenario: Playback controls

- **WHEN** users interact with playback controls
- **THEN** play/pause button SHALL toggle simulation animation
- **AND** reset button SHALL clear trajectory and reset particle to initial position
- **AND** speed slider SHALL adjust animation playback speed (0.1x to 5x)

#### Scenario: ECharts velocity-time graph

- **WHEN** displaying velocity data
- **THEN** an ECharts line chart SHALL show vx and vy vs time
- **AND** the chart SHALL update in real-time as simulation progresses
- **AND** the chart SHALL have labeled axes with units (m/s, s)

### Requirement: useElectromagnetismStore Zustand Store

The system SHALL provide a Zustand store for managing electromagnetic simulation state with derived calculations.

#### Scenario: Store state structure

- **WHEN** the store is initialized
- **THEN** it SHALL contain fieldConfig state (type, E, B)
- **AND** it SHALL contain particleConfig state (q, m, v0, pos0)
- **AND** it SHALL contain simStatus state (playing, currentStep, trajectoryData)
- **AND** it SHALL contain derived state (R, T, ω, v)

#### Scenario: Derived state auto-calculation

- **WHEN** particleConfig or fieldConfig changes
- **THEN** derived.R (gyroradius) SHALL auto-recalculate as mv/(qB)
- **AND** derived.T (period) SHALL auto-recalculate as 2πm/(qB)
- **AND** derived.ω (angular frequency) SHALL auto-recalculate as qB/m
- **AND** derived.v (speed) SHALL auto-recalculate as √(vx²+vy²+vz²)
- **AND** all derived values SHALL update synchronously

#### Scenario: Store actions

- **WHEN** calling store actions
- **THEN** updateFieldConfig() SHALL update field parameters and trigger derived recalculation
- **AND** updateParticleConfig() SHALL update particle parameters and trigger derived recalculation
- **AND** setSimulationPlaying() SHALL toggle play/pause state
- **AND** resetSimulation() SHALL clear trajectory and reset to initial conditions

### Requirement: Physics Calculation Utilities

The system SHALL provide utility functions for analytical physics calculations used in previews.

#### Scenario: Circular motion analytical solution

- **WHEN** `calculateCircularMotion()` is called with R, ω, t
- **THEN** the function SHALL return position [x, y] = [R·cos(ωt), R·sin(ωt)]
- **AND** the function SHALL return velocity [vx, vy] = [-Rω·sin(ωt), Rω·cos(ωt)]

#### Scenario: Straight-line motion analytical solution

- **WHEN** `calculateStraightLineMotion()` is called with v0, t
- **THEN** the function SHALL return position [x, y] = [v0x·t, v0y·t]
- **AND** the function SHALL return velocity [vx, vy] = [v0x, v0y]

#### Scenario: Vector math utilities

- **WHEN** using vector utilities
- **THEN** `vectorMagnitude([x, y, z])` SHALL return √(x²+y²+z²)
- **AND** `vectorAngle([x, y])` SHALL return atan2(y, x) in degrees
- **AND** `vectorComponents(magnitude, angle)` SHALL return [x, y] = [mag·cos(θ), mag·sin(θ)]
