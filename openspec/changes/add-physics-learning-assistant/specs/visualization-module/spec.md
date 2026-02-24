## ADDED Requirements

### Requirement: Independent Visualization Access

The system SHALL provide independent routes for visualization modules that can be accessed directly without chat context.

#### Scenario: Direct navigation to visualization home
- **WHEN** a user navigates to /visual
- **THEN** the system SHALL display the visualization module home page
- **AND** show category cards for Mechanics and Electromagnetism
- **AND** no chat context or authentication SHALL be required

#### Scenario: Direct navigation to mechanics visualization
- **WHEN** a user navigates to /visual/mechanics
- **THEN** the system SHALL display the mechanics visualization page
- **AND** load default visualization scenario
- **AND** the page SHALL function independently without any chat context

#### Scenario: Direct navigation to electromagnetism visualization
- **WHEN** a user navigates to /visual/electromagnetism
- **THEN** the system SHALL display the electromagnetism visualization page
- **AND** load default visualization scenario
- **AND** the page SHALL function independently without any chat context

#### Scenario: Shareable visualization URLs
- **WHEN** a user shares a visualization URL with parameters
- **THEN** the recipient SHALL be able to view the visualization
- **AND** see the same configuration as the sender
- **AND** without requiring any login or chat history

### Requirement: Mechanics Visualization Scenarios

The system SHALL provide interactive visualization for mechanics physics concepts.

#### Scenario: Force analysis visualization
- **WHEN** a user selects force analysis scenario
- **THEN** the system SHALL display an object with force vectors
- **AND** allow users to add/remove forces with magnitude and direction
- **AND** display the net force vector
- **AND** show force components (Fx, Fy)
- **AND** support dragging to change force direction

#### Scenario: Projectile motion animation
- **WHEN** a user selects projectile motion scenario
- **THEN** the system SHALL display an animated trajectory
- **AND** allow adjustment of:
  - Initial velocity (v0)
  - Launch angle (θ)
  - Initial height (h)
  - Gravitational acceleration (g)
- **AND** display real-time position (x, y) and velocity values
- **AND** show trajectory path
- **AND** support play/pause/reset controls

#### Scenario: Newton's laws demonstration
- **WHEN** a user selects Newton's laws scenario
- **THEN** the system SHALL provide demonstrations for:
  - First Law: Object at rest stays at rest
  - Second Law: F = ma with adjustable force and mass
  - Third Law: Action-reaction force pairs
- **AND** allow users to modify parameters and observe changes

### Requirement: Electromagnetism Visualization Scenarios

The system SHALL provide interactive visualization for electromagnetism concepts.

#### Scenario: Electric field line visualization
- **WHEN** a user selects electric field scenario
- **THEN** the system SHALL display electric field lines
- **AND** allow users to add/remove charges with magnitude and position
- **AND** show field direction with arrows
- **AND** indicate field strength with line density or color
- **AND** display equipotential lines (optional toggle)
- **AND** support dragging charges to reposition

#### Scenario: Circuit simulation
- **WHEN** a user selects circuit simulation scenario
- **THEN** the system SHALL display an interactive circuit diagram
- **AND** allow adjustment of:
  - Voltage source value
  - Resistor values
  - Circuit topology (series/parallel)
- **AND** display real-time current and voltage values
- **AND** show electron flow animation
- **AND** indicate power dissipation in each component

#### Scenario: Ohm's law demonstration
- **WHEN** a user selects Ohm's law scenario
- **THEN** the system SHALL demonstrate I = V/R relationship
- **AND** provide sliders for Voltage and Resistance
- **AND** display resulting Current with live updates
- **AND** show a graph of I vs V or I vs R
- **AND** display the formula with current values substituted

### Requirement: Visualization Parameter Controls

The system SHALL provide comprehensive parameter adjustment controls for all visualizations.

#### Scenario: Parameter adjustment form
- **WHEN** a visualization is displayed
- **THEN** the system SHALL show a parameter control panel
- **AND** provide appropriate input types (sliders, number inputs, dropdowns)
- **AND** display current parameter values
- **AND** validate parameter ranges before applying

#### Scenario: Real-time parameter update
- **WHEN** a user changes a parameter value
- **THEN** the visualization SHALL update in real-time
- **AND** maintain smooth animation during updates
- **AND** not require page refresh

#### Scenario: Reset to defaults
- **WHEN** a user clicks reset button
- **THEN** all parameters SHALL return to default values
- **AND** the visualization SHALL restart with default configuration

### Requirement: Visualization Export

The system SHALL allow users to export visualization results.

#### Scenario: Export as image
- **WHEN** a user clicks export image button
- **THEN** the system SHALL capture the current visualization state
- **AND** generate a PNG image file
- **AND** trigger download with appropriate filename

#### Scenario: Export data as CSV
- **WHEN** a user clicks export data button
- **THEN** the system SHALL export current parameter values
- **AND** include calculated results (if applicable)
- **AND** generate a CSV file for download

#### Scenario: Export configuration
- **WHEN** a user clicks save configuration button
- **THEN** the system SHALL generate a JSON with current parameters
- **AND** allow users to save/share the configuration
- **AND** support importing saved configurations

### Requirement: Visualization API Endpoints

The system SHALL provide RESTful API endpoints for visualization data generation.

#### Scenario: Mechanics projectile motion data
- **WHEN** a GET request is made to /api/visual/mechanics/projectile
- **AND** query parameters include v0, angle, height, g
- **THEN** the system SHALL return trajectory data points
- **AND** include time, x, y, vx, vy for each point
- **AND** calculate flight time and max height

#### Scenario: Electric field calculation
- **WHEN** a GET request is made to /api/visual/electromagnetism/electric-field
- **AND** query parameters include charges array
- **THEN** the system SHALL return field vector data
- **AND** include E field magnitude and direction at grid points
- **AND** calculate potential values

#### Scenario: Circuit calculation
- **WHEN** a GET request is made to /api/visual/electromagnetism/circuit
- **AND** query parameters include circuit topology and component values
- **THEN** the system SHALL return calculated currents and voltages
- **AND** include power values for each component
- **AND** validate circuit connectivity

### Requirement: Visualization Rendering Technologies

The system SHALL use appropriate rendering technologies for different visualization types.

#### Scenario: Chart rendering with ECharts
- **WHEN** a visualization requires standard charts or graphs
- **THEN** the system SHALL use ECharts for rendering
- **AND** support interactive tooltips
- **AND** enable zoom and pan where appropriate

#### Scenario: Dynamic animation with p5.js
- **WHEN** a visualization requires custom animation or physics simulation
- **THEN** the system SHALL use p5.js for rendering
- **AND** maintain smooth 60 FPS animation
- **AND** handle canvas resizing responsively

#### Scenario: Formula rendering with MathJax
- **WHEN** a visualization displays physics formulas
- **THEN** the system SHALL use MathJax for rendering
- **AND** support LaTeX notation
- **AND** ensure proper font sizing

### Requirement: Visualization Navigation from Chat

The system SHALL support navigation from chat to relevant visualizations when suggested by the LLM.

#### Scenario: Chat suggests visualization
- **WHEN** the LLM determines a visualization is relevant
- **THEN** the chat response SHALL include a navigation button
- **AND** the button label SHALL indicate the specific scenario
- **AND** clicking SHALL navigate to /visual/{category}/{scenario} with pre-configured parameters

#### Scenario: Visualization parameters from chat
- **WHEN** navigation occurs from a chat suggestion
- **THEN** the visualization SHALL be pre-configured with relevant parameters
- **AND** users SHALL be able to adjust parameters after navigation

### Requirement: Responsive Design

The system SHALL ensure visualizations work on various screen sizes.

#### Scenario: Desktop visualization
- **WHEN** a visualization is viewed on a desktop screen
- **THEN** controls SHALL be visible on the side
- **AND** the visualization SHALL use maximum available space

#### Scenario: Mobile visualization
- **WHEN** a visualization is viewed on a mobile device
- **THEN** controls SHALL be collapsible or stacked below
- **AND** the visualization SHALL remain interactive
- **AND** touch gestures SHALL work for parameter adjustment

### Requirement: Error Handling in Visualization

The system SHALL handle errors gracefully in visualization module.

#### Scenario: Invalid parameter values
- **WHEN** a user inputs invalid parameter values
- **THEN** the system SHALL display validation error
- **AND** prevent calculation with invalid values
- **AND** show acceptable range hints

#### Scenario: Calculation failure
- **WHEN** a visualization calculation fails
- **THEN** the system SHALL display an error message
- **AND** suggest valid parameter ranges
- **AND** not crash the application
