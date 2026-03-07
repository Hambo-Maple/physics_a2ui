# Visualization Data Generation Specification (Delta)

## ADDED Requirements

### Requirement: Electromagnetic Path Calculation

The backend visualization data generator SHALL calculate charged particle trajectories in electromagnetic fields using high-precision numerical integration.

#### Scenario: Calculate trajectory with Boris Algorithm

- **WHEN** `calculate_electromagnetic_path()` is called with pure magnetic field (E=0, B≠0)
- **THEN** the function SHALL use Boris Algorithm for integration
- **AND** the function SHALL return trajectory points with [x, y, z] coordinates
- **AND** each point SHALL include velocity [vx, vy, vz] and force [Fx, Fy, Fz] vectors

#### Scenario: Calculate trajectory with RK4 integration

- **WHEN** `calculate_electromagnetic_path()` is called with combined fields (E≠0, B≠0)
- **THEN** the function SHALL use 4th-order Runge-Kutta (RK4) integration
- **AND** the integration time step SHALL default to dt=1e-9s
- **AND** the function SHALL detect and flag when particle exits bounds

#### Scenario: Drift correction for closed orbits

- **WHEN** calculating circular motion in a magnetic field
- **THEN** the function SHALL monitor position error after each complete period
- **AND** if drift exceeds threshold (>1e-6), correction logic SHALL be triggered
- **AND** the corrected trajectory SHALL maintain closed orbit within tolerance

### Requirement: Electromagnetic Path Parameters Model

The backend SHALL define a Pydantic model for electromagnetic path calculation parameters with validation.

#### Scenario: ElectromagneticPathParams validation

- **WHEN** creating an ElectromagneticPathParams instance
- **THEN** the model SHALL validate field_type is one of: 'uniform-electric', 'uniform-magnetic', 'combined', 'point-charge'
- **AND** the model SHALL validate E_vector and B_vector are 3-element lists of floats
- **AND** the model SHALL validate particle_q (charge), particle_m (mass), v0_vector (initial velocity) are physically valid
- **AND** the model SHALL validate dt (time step) is in range [1e-12s, 1e-6s]

#### Scenario: Parameter edge case validation

- **WHEN** particle_q=0 and field strength is non-zero
- **THEN** the validation SHALL pass with a warning flag
- **AND** when particle_m≤0, the validation SHALL raise ValidationException
- **AND** when velocity magnitude ≥0.1c, the validation SHALL pass with relativistic warning flag

### Requirement: Coordinate Transformation Utilities

The backend SHALL provide utilities for transforming between world coordinates (meters) and canvas coordinates (pixels).

#### Scenario: World-to-canvas mapping calculation

- **WHEN** `calculate_world_to_canvas_mapping()` is called with trajectory bounds and canvas dimensions
- **THEN** the function SHALL return scale factor (meters per pixel)
- **AND** the function SHALL return offset values for centering the trajectory
- **AND** the function SHALL ensure the entire trajectory fits within canvas with 10% margin

#### Scenario: Auto-zoom bounds calculation

- **WHEN** `calculate_auto_zoom_bounds()` is called with trajectory points
- **THEN** the function SHALL find min/max x, y, z coordinates
- **AND** the function SHALL expand bounds by 20% in all directions
- **AND** the function SHALL return updated world bounds and new scale factor

### Requirement: Physics Formula Annotations

All electromagnetic calculation functions SHALL include physics formula annotations in comments.

#### Scenario: Lorentz force formula annotation

- **WHEN** calculating Lorentz force in the code
- **THEN** the code SHALL include comment: "# Lorentz force: F = q(E + v × B)"
- **AND** each calculation step SHALL reference the corresponding physics equation

#### Scenario: Gyroradius formula annotation

- **WHEN** calculating theoretical gyroradius
- **THEN** the code SHALL include comment: "# Gyroradius: R = mv/(qB)"
- **AND** the code SHALL include comment: "# Period: T = 2πm/(qB)"
- **AND** the code SHALL include comment: "# Angular frequency: ω = qB/m"
