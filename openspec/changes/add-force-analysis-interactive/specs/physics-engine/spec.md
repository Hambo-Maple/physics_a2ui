## ADDED Requirements

### Requirement: Vector Operations

The physics engine SHALL provide a Vector class for 2D vector arithmetic operations.

#### Scenario: Vector addition and subtraction
- **WHEN** two vectors v1 = (x1, y1) and v2 = (x2, y2) are added
- **THEN** result SHALL be v1 + v2 = (x1+x2, y1+y2)
- **WHEN** v2 is subtracted from v1
- **THEN** result SHALL be v1 - v2 = (x1-x2, y1-y2)

#### Scenario: Vector magnitude and angle
- **WHEN** vector v = (x, y) magnitude is calculated
- **THEN** result SHALL be |v| = sqrt(x² + y²)
- **WHEN** vector angle is calculated
- **THEN** result SHALL be θ = atan2(y, x) in radians

#### Scenario: Scalar multiplication
- **WHEN** vector v = (x, y) is multiplied by scalar k
- **THEN** result SHALL be k·v = (k·x, k·y)

#### Scenario: Force decomposition
- **WHEN** force F with magnitude F_mag and angle θ is decomposed
- **THEN** x-component SHALL be F_x = F_mag·cos(θ)
- **AND** y-component SHALL be F_y = F_mag·sin(θ)

### Requirement: Net Force Calculation

The system SHALL calculate net force by vector sum of all active forces.

#### Scenario: Calculate net force on particle
- **WHEN** forces array contains {F1, F2, ..., Fn}
- **THEN** net force SHALL be F_net = ΣFi
- **AND** result SHALL include {fx, fy, magnitude, angle}

#### Scenario: Include friction in net force
- **WHEN** friction force f is active
- **THEN** f SHALL be included in net force calculation
- **AND** f direction SHALL oppose motion tendency
- **AND** f magnitude SHALL not exceed μN (static friction cap)

### Requirement: Normal Force Calculation

The system SHALL calculate normal force based on surface inclination.

#### Scenario: Flat surface normal force
- **WHEN** incline angle θ = 0°
- **THEN** normal force SHALL be N = m·g
- **AND** N SHALL be perpendicular to surface (vertical, up)

#### Scenario: Inclined plane normal force
- **WHEN** incline angle θ > 0°
- **THEN** normal force SHALL be N = m·g·cos(θ)
- **AND** N SHALL be perpendicular to inclined surface

#### Scenario: Normal force with additional vertical force
- **WHEN** external force F_ext has component perpendicular to surface
- **THEN** N SHALL be adjusted by F_⊥ component
- **AND** N SHALL always be ≥ 0 (surface can only push, not pull)

### Requirement: Friction Force Calculation

The system SHALL calculate friction force based on normal force and friction coefficient, with automatic switching between static and kinetic friction.

#### Scenario: Static friction calculation
- **WHEN** object is stationary (|v| < 0.001 m/s) and net applied force F_parallel < μ·N
- **THEN** friction force SHALL be f = F_parallel (opposing tendency)
- **AND** object shall remain stationary
- **AND** friction type SHALL be marked as "static"

#### Scenario: Static friction exceeded - transition to motion
- **WHEN** object is stationary and net applied force F_parallel ≥ μ·N
- **THEN** object SHALL begin to accelerate
- **AND** friction force SHALL switch to kinetic: f = μ·N
- **AND** friction type SHALL be marked as "kinetic"

#### Scenario: Kinetic friction calculation
- **WHEN** object is moving (|v| ≥ 0.001 m/s)
- **THEN** friction force SHALL be f = μ·N
- **AND** f SHALL oppose velocity direction
- **AND** f magnitude SHALL be constant during motion

#### Scenario: Friction direction determination
- **WHEN** friction force direction is calculated
- **THEN** direction SHALL be opposite to velocity (if moving)
- **OR** opposite to net parallel force (if stationary)

#### Scenario: Return to static friction
- **WHEN** moving object comes to rest (velocity becomes zero)
- **THEN** friction force SHALL switch back to static mode
- **AND** subsequent friction calculation SHALL use static logic

### Requirement: Motion Simulation (Euler Integration)

The system SHALL simulate particle motion using Euler integration method.

#### Scenario: Single simulation step
- **WHEN** simulation advances by time step Δt
- **THEN** acceleration SHALL be a = F_net / m
- **AND** velocity SHALL update: v_new = v_old + a·Δt
- **AND** position SHALL update: p_new = p_old + v_new·Δt

#### Scenario: Boundary condition handling
- **WHEN** particle position exceeds canvas boundaries
- **THEN** simulation SHALL stop
- **AND** final position SHALL be clamped to boundary
- **AND** velocity SHALL be set to zero

#### Scenario: Simulation state management
- **WHEN** simulation is in "playing" state
- **THEN** system SHALL continuously advance time by Δt = 1/60s
- **AND** update particle position each frame
- **AND** record trajectory points

### Requirement: Coordinate System Transformation

The physics engine SHALL support coordinate transformations for inclined plane reference frame.

#### Scenario: Transform force to inclined frame
- **WHEN** ground-frame force F with angle θ_F is transformed to incline frame
- **AND** incline has angle θ_incline
- **THEN** transformed angle SHALL be θ' = θ_F - θ_incline
- **AND** magnitude SHALL remain unchanged

#### Scenario: Transform gravity to inclined frame
- **WHEN** gravity g (vertical down) is viewed in incline frame
- **THEN** x-component (parallel to incline) SHALL be g_∥ = g·sin(θ)
- **AND** y-component (perpendicular) SHALL be g_⊥ = -g·cos(θ)

### Requirement: Trajectory Data Management

The system SHALL record and manage trajectory data for visualization.

#### Scenario: Record trajectory point
- **WHEN** simulation advances by one time step
- **THEN** system SHALL record {t, x, y, vx, vy}
- **AND** limit trajectory to 100 most recent points

#### Scenario: Clear trajectory data
- **WHEN** simulation is reset
- **THEN** trajectory array SHALL be cleared
- **AND** initial position SHALL be recorded as first point
