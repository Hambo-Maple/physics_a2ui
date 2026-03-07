# Electromagnetic Particle Motion Visualization Specification

## ADDED Requirements

### Requirement: High-Precision Trajectory Calculation

The system SHALL calculate charged particle trajectories in electromagnetic fields using numerically stable integration algorithms that minimize drift errors.

#### Scenario: Magnetic field circular motion with minimal drift

- **WHEN** a charged particle moves in a uniform magnetic field perpendicular to its velocity
- **THEN** the trajectory SHALL form a closed circular orbit
- **AND** the position error after 10 complete periods SHALL be ≤0.1% of the gyroradius
- **AND** the numerical drift threshold SHALL be ≤1e-6 for closed orbits

#### Scenario: Velocity selector straight-line motion

- **WHEN** a proton (m=1.67e-27kg, q=1.6e-19C) enters crossed E=100N/C and B=0.1T fields with v=1000m/s
- **THEN** the particle SHALL maintain straight-line motion
- **AND** the y-displacement deviation SHALL be ≤1px after 1000 integration steps

#### Scenario: Cyclotron radius growth validation

- **WHEN** a particle is accelerated in a cyclotron with D-shaped box voltage 10kV and B=1T
- **THEN** the gyroradius SHALL increase with each acceleration
- **AND** the radius growth SHALL follow the pattern R ∝ √n where n is the number of accelerations

### Requirement: Boris Algorithm Integration

The system SHALL use the Boris Algorithm for calculating particle motion in pure magnetic fields to preserve gyroradius exactly.

#### Scenario: Boris algorithm preserves circular orbit

- **WHEN** integrating particle motion with only magnetic field present (E=0)
- **THEN** the Boris Algorithm SHALL be used with default time step dt=1e-9s
- **AND** the gyroradius SHALL remain constant within numerical precision (≤1e-6 relative error)

#### Scenario: Combined field uses RK4 integration

- **WHEN** both electric and magnetic fields are present (E≠0 and B≠0)
- **THEN** the system SHALL use 4th-order Runge-Kutta (RK4) integration
- **AND** the integration SHALL maintain 4th-order accuracy

### Requirement: World-to-Canvas Coordinate Mapping

The system SHALL provide coordinate transformation between physical world coordinates (meters) and canvas pixel coordinates with automatic scaling.

#### Scenario: Microscopic particle display scaling

- **WHEN** simulating an electron (m=9.11e-31kg) with gyroradius ~1e-6m on an 800px canvas
- **THEN** the system SHALL automatically scale the world coordinates to fit the canvas
- **AND** a physical scale indicator SHALL be displayed (e.g., "1px = 1e-6m")

#### Scenario: Auto-zoom when particle exits bounds

- **WHEN** a particle trajectory exceeds the current canvas bounds
- **THEN** the system SHALL automatically expand the world bounds by 20%
- **AND** the scale indicator SHALL update to reflect the new mapping (e.g., "1px = 1e-3m" → "1px = 1e-4m")

### Requirement: Field Visualization Rendering

The system SHALL render electromagnetic field lines and vectors using standard physics conventions with distinct visual styles.

#### Scenario: Uniform electric field rendering

- **WHEN** displaying a uniform electric field
- **THEN** the system SHALL render parallel arrows in red (#ff4d4f)
- **AND** arrow spacing SHALL be proportional to field strength
- **AND** arrows SHALL point in the direction of the field

#### Scenario: Uniform magnetic field rendering

- **WHEN** displaying a uniform magnetic field perpendicular to the viewing plane
- **THEN** the system SHALL render dots (⊙) in blue (#1890ff) for field pointing out of the page
- **AND** the system SHALL render crosses (⊗) in blue (#1890ff) for field pointing into the page
- **AND** symbols SHALL be arranged in a regular grid pattern

#### Scenario: Point charge electric field rendering

- **WHEN** displaying the electric field of a point charge
- **THEN** the system SHALL render radial arrows in red (#ff4d4f)
- **AND** arrow density SHALL decrease with distance from the charge
- **AND** arrows SHALL point outward for positive charges and inward for negative charges

### Requirement: Real-Time Force Vector Display

The system SHALL display velocity, electric force, and magnetic force vectors on the particle in real-time with color-coded arrows.

#### Scenario: Force vector rendering with dynamic scaling

- **WHEN** a charged particle is in motion within electromagnetic fields
- **THEN** the velocity vector SHALL be displayed as a green (#22c55e) arrow
- **AND** the electric force vector SHALL be displayed as a yellow (#facc15) arrow
- **AND** the Lorentz force vector SHALL be displayed as a purple (#a855f7) arrow
- **AND** arrow lengths SHALL scale dynamically based on vector magnitudes

#### Scenario: Particle charge visualization

- **WHEN** rendering a charged particle
- **THEN** positive charges SHALL be displayed as red solid circles
- **AND** negative charges SHALL be displayed as green hollow circles
- **AND** particle size SHALL remain constant regardless of zoom level

### Requirement: a2ui Component Integration

The system SHALL use @zhama/a2ui 0.13.0 components exclusively for all form inputs and controls, with no native HTML input elements or inline styles.

#### Scenario: InputNumber for parameter entry

- **WHEN** users need to input numerical parameters (charge, mass, velocity)
- **THEN** the system SHALL use a2ui.InputNumber components
- **AND** each InputNumber SHALL have configured step, precision, min, and max values
- **AND** validation SHALL prevent invalid inputs (e.g., negative mass)

#### Scenario: Slider with debounced backend fetch

- **WHEN** users adjust parameters using sliders
- **THEN** the system SHALL use a2ui.Slider components
- **AND** the onChange handler SHALL trigger instant preview with analytical solutions
- **AND** the onAfterChange handler SHALL trigger backend fetch after 150ms delay
- **AND** this SHALL prevent request spam during continuous slider dragging

#### Scenario: Drawer for parameter editing

- **WHEN** users edit electromagnetic field or particle parameters
- **THEN** the system SHALL use a2ui.Drawer component
- **AND** the Drawer SHALL have mask={false}, placement="right", width={320}
- **AND** the Drawer SHALL close on Esc key press via onEscKeydown handler
- **AND** the Drawer SHALL have destroyOnClose={true} to reset state

### Requirement: Derived State Auto-Calculation

The system SHALL automatically calculate and update derived physical quantities when base parameters change.

#### Scenario: Gyroradius auto-calculation

- **WHEN** magnetic field strength B, particle mass m, velocity v, or charge q changes
- **THEN** the theoretical gyroradius R = mv/(qB) SHALL be automatically recalculated
- **AND** the updated value SHALL be displayed in the UI immediately
- **AND** the calculation SHALL handle edge cases (B=0, q=0) with appropriate warnings

#### Scenario: Period and frequency auto-calculation

- **WHEN** magnetic field strength B, particle mass m, or charge q changes
- **THEN** the period T = 2πm/(qB) SHALL be automatically recalculated
- **AND** the angular frequency ω = qB/m SHALL be automatically recalculated
- **AND** both values SHALL update in the UI synchronously

### Requirement: Performance Optimization

The system SHALL maintain ≥60fps rendering performance and ≤16ms per frame computation time.

#### Scenario: Trajectory downsampling for long paths

- **WHEN** a trajectory contains more than 10,000 points
- **THEN** the system SHALL automatically downsample by rendering every Nth point
- **AND** the downsampling factor N SHALL be calculated to keep rendered points ≤10,000
- **AND** the full trajectory data SHALL be preserved for export

#### Scenario: Analytical solution preview during interaction

- **WHEN** users drag sliders to adjust parameters
- **THEN** the system SHALL render an analytical solution preview (if available) immediately
- **AND** the preview SHALL use closed-form solutions (e.g., x=R·cos(ωt), y=R·sin(ωt) for circular motion)
- **AND** the preview rendering SHALL complete in ≤16ms per frame

### Requirement: Edge Case Handling

The system SHALL detect and warn users about edge cases and invalid parameter combinations.

#### Scenario: Neutral particle warning

- **WHEN** particle charge q=0 and field strength is non-zero (E≠0 or B≠0)
- **THEN** the system SHALL display warning "中性粒子不受电磁力影响"
- **AND** the trajectory SHALL show uniform straight-line motion

#### Scenario: Relativistic velocity warning

- **WHEN** particle velocity v ≥ 0.1c (where c is speed of light)
- **THEN** the system SHALL display warning "当前为经典力学模型，未考虑相对论"
- **AND** the simulation SHALL continue using classical mechanics

#### Scenario: Extreme magnetic field warning

- **WHEN** magnetic field strength B > 10T
- **THEN** the system SHALL display warning "数值不稳定，建议降低场强"
- **AND** the simulation SHALL continue with increased monitoring for numerical instability

### Requirement: 3D-Ready Architecture

The system SHALL structure data models and rendering logic to support future 3D visualization without major refactoring.

#### Scenario: 3D vector data structure

- **WHEN** storing trajectory points, velocities, or field vectors
- **THEN** all vectors SHALL be stored as 3-element arrays [x, y, z]
- **AND** for 2D simulations, the z-component SHALL be set to 0
- **AND** the data structure SHALL support seamless transition to 3D

#### Scenario: Separated 2D/3D rendering logic

- **WHEN** rendering the visualization
- **THEN** the system SHALL have separate render2D() and render3D() functions
- **AND** an is3D state flag SHALL control which renderer is active
- **AND** a toggle3D button placeholder SHALL be present (disabled) bound to is3D state

### Requirement: Preset Scenario Support

The system SHALL provide preset configurations for common electromagnetic physics scenarios.

#### Scenario: Velocity selector preset

- **WHEN** user selects "Velocity Selector" preset
- **THEN** the system SHALL configure E=100N/C, B=0.1T, particle=proton, v=1000m/s
- **AND** the simulation SHALL demonstrate straight-line motion for particles with v=E/B

#### Scenario: Cyclotron preset

- **WHEN** user selects "Cyclotron" preset
- **THEN** the system SHALL configure D-shaped box voltage=10kV, B=1T, particle=proton
- **AND** the simulation SHALL demonstrate increasing gyroradius with each acceleration

#### Scenario: Magnetic deflection preset

- **WHEN** user selects "Magnetic Deflection" preset
- **THEN** the system SHALL configure B=0.1T, particle=proton, v=1e6m/s
- **AND** the simulation SHALL demonstrate circular motion with closed orbit

### Requirement: Trajectory Trail Visualization

The system SHALL render particle trajectory trails with optional motion blur effect.

#### Scenario: Configurable trail length

- **WHEN** rendering particle motion
- **THEN** the system SHALL display the last N trajectory points as a trail
- **AND** N SHALL be configurable (default: 100 points)
- **AND** older trail segments SHALL fade in opacity

#### Scenario: Motion blur effect

- **WHEN** motion blur is enabled
- **THEN** trail segments SHALL have decreasing opacity from newest (100%) to oldest (10%)
- **AND** the blur effect SHALL create smooth visual continuity
- **AND** the effect SHALL be toggleable via UI control

### Requirement: Backend API Endpoint

The system SHALL provide a REST API endpoint for calculating electromagnetic particle trajectories.

#### Scenario: Electromagnetic path calculation endpoint

- **WHEN** a POST request is sent to `/api/visual/electromagnetic-path`
- **THEN** the endpoint SHALL accept parameters: field_type, E_vector, B_vector, particle_q, particle_m, v0_vector, dt
- **AND** the endpoint SHALL return JSON with: points [x,y,z], velocities, forces, is_out_of_bounds
- **AND** the response SHALL include metadata: integration_method, total_time, num_steps

#### Scenario: API error handling

- **WHEN** invalid parameters are provided (e.g., negative mass, invalid field_type)
- **THEN** the endpoint SHALL return HTTP 400 with detailed error message
- **AND** the error message SHALL specify which parameter is invalid and why
- **AND** the endpoint SHALL handle edge cases gracefully (q=0, B=0, etc.)
