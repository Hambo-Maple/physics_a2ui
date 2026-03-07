## MODIFIED Requirements

### Requirement: Projectile motion animation

The system SHALL display an animated trajectory for projectile motion visualization.

#### Scenario: Parameter input and chart rendering
- **WHEN** a user navigates to `/visual/mechanics?scenario=projectile`
- **THEN** the system SHALL display the projectile motion visualization
- **AND** show parameter controls for:
  - Initial velocity (v0): range 1-50 m/s, default 10 m/s
  - Launch angle (θ): range 0-90 degrees, default 45 degrees
  - Initial height (h): range 0-100 m, default 0 m
  - Gravitational acceleration (g): range 1-20 m/s², default 9.8 m/s²
- **AND** use a2ui InputNumber and Slider components for parameter input
- **AND** include an "Update" button to fetch new trajectory data
- **AND** include a "Reset" button to restore default values

#### Scenario: API data fetching and binding
- **WHEN** the user clicks the "Update" button or changes parameters
- **THEN** the system SHALL call `GET /api/visual/mechanics/projectile` with current parameters
- **AND** display a loading indicator while fetching data
- **AND** parse the backend JSON response containing:
  - `trajectory`: array of points with {t, x, y, vx, vy, v}
  - `flight_time`: total flight duration in seconds
  - `max_height`: maximum height reached in meters
  - `range`: horizontal distance traveled in meters
  - `formulas`: physics formulas with substituted values
- **AND** bind the trajectory data to the ECharts chart component

#### Scenario: ECharts chart configuration
- **WHEN** trajectory data is successfully loaded
- **THEN** the system SHALL render an ECharts line chart
- **AND** configure the X-axis as:
  - Type: value
  - Name: "水平位移 (m)"
  - Range: auto-calculated from trajectory data
- **AND** configure the Y-axis as:
  - Type: value
  - Name: "竖直位移 (m)"
  - **Inverse: true** (so y=0 is at bottom, representing ground level)
  - Range: auto-calculated from trajectory data
- **AND** plot the trajectory as a smooth line with area fill
- **AND** display tooltips showing (t, x, y, vx, vy) for hovered points
- **AND** show info cards displaying:
  - Flight time (飞行时间)
  - Maximum height (最大高度)
  - Range (射程)

#### Scenario: Error handling and user feedback
- **WHEN** the backend API is unreachable or returns an error
- **THEN** the system SHALL display an a2ui Alert component with error message
- **AND** show the error in the visualization area (not a browser alert)
- **AND** allow the user to retry by clicking the "Update" button again
- **AND** not crash or leave the chart in a broken state

#### Scenario: Play/pause/reset controls
- **WHEN** a user clicks the play/pause button in the chart header
- **THEN** the system SHALL toggle the animation state
- **AND** update the button label between "播放" and "暂停"
- **WHEN** a user clicks the reset button
- **THEN** all parameters SHALL return to their default values
- **AND** the visualization SHALL fetch new data with default parameters
- **AND** the chart SHALL re-render with the new trajectory

### Requirement: Visualization Parameter Controls

The system SHALL provide comprehensive parameter adjustment controls for all visualizations.

#### Scenario: Parameter adjustment form with a2ui components
- **WHEN** a visualization is displayed
- **THEN** the system SHALL show a parameter control panel using a2ui components
- **AND** provide InputNumber and Slider controls for numeric parameters
- **AND** synchronize slider and number input values
- **AND** display current parameter values in real-time
- **AND** validate parameter ranges before applying (v0>0, height>=0, g>0, 0<=angle<=90)

#### Scenario: Manual parameter update trigger
- **WHEN** a user changes a parameter value via slider or input
- **THEN** the system SHALL update the internal parameter state
- **AND** NOT automatically trigger an API call (to avoid excessive requests)
- **WHEN** the user clicks the "Update" button
- **THEN** the system SHALL fetch new visualization data with current parameters
- **AND** maintain smooth animation during updates
- **AND** not require page refresh

### Requirement: Visualization API Endpoints

The system SHALL provide RESTful API endpoints for visualization data generation.

#### Scenario: Mechanics projectile motion data with correct parameters
- **WHEN** a GET request is made to `/api/visual/mechanics/projectile`
- **AND** query parameters include:
  - `v0`: number (default 10) - Initial velocity in m/s
  - `angle`: number (default 45) - Launch angle in degrees (0-90)
  - `height`: number (default 0) - Initial height in meters
  - `g`: number (default 9.8) - Gravitational acceleration in m/s²
- **THEN** the system SHALL return JSON with:
  - `trajectory`: array of trajectory points, each containing:
    - `t`: time in seconds
    - `x`: horizontal position in meters
    - `y`: vertical position in meters (height above ground)
    - `vx`: horizontal velocity in m/s
    - `vy`: vertical velocity in m/s
    - `v`: total velocity magnitude in m/s
  - `flight_time`: total flight duration in seconds
  - `max_height`: maximum height reached in meters
  - `range`: horizontal distance traveled in meters
  - `initial_values`: object with {v0, angle, height, vx0, vy0}
  - `formulas`: object with x and y motion formulas

### Requirement: Error Handling in Visualization

The system SHALL handle errors gracefully in visualization module.

#### Scenario: Backend API unavailable
- **WHEN** the backend API at `/api/visual/mechanics/projectile` is unreachable
- **THEN** the system SHALL display an a2ui Alert component in the visualization area
- **AND** show error message: "无法连接到后端服务，请确认后端已启动"
- **AND** provide a "重试" button to re-attempt the API call
- **AND** not crash the application or leave it in an undefined state

#### Scenario: Invalid parameter values
- **WHEN** a user inputs invalid parameter values (v0 <= 0, angle < 0 or > 90)
- **THEN** the system SHALL display a validation error using a2ui validation
- **AND** prevent API call with invalid values
- **AND** show acceptable range hints below each input field
- **AND** disable the "Update" button until valid parameters are entered

#### Scenario: Calculation or data format errors
- **WHEN** the backend returns an error or unexpected data format
- **THEN** the system SHALL display an error message with technical details
- **AND** log the full error response to console for debugging
- **AND** suggest checking the API endpoint and parameter values
- **AND** not crash the application

## ADDED Requirements

### Requirement: Frontend-Backend Data Contract for Projectile Motion

The system SHALL enforce a strict data contract between frontend and backend for projectile motion visualization.

#### Scenario: Expected backend response format
- **WHEN** the frontend calls the projectile motion API
- **THEN** the backend SHALL return a JSON object with the following structure:
```json
{
  "trajectory": [
    {"t": number, "x": number, "y": number, "vx": number, "vy": number, "v": number}
  ],
  "flight_time": number,
  "max_height": number,
  "range": number,
  "initial_values": {
    "v0": number,
    "angle": number,
    "height": number,
    "vx0": number,
    "vy0": number
  },
  "formulas": {
    "x": string,
    "y": string
  }
}
```
- **AND** all numeric values SHALL be in SI units (meters, seconds, m/s)

#### Scenario: Frontend error handling for data format issues
- **WHEN** the backend returns data in an unexpected format
- **THEN** the frontend SHALL log the actual response structure
- **AND** display a user-friendly error message
- **AND** provide debugging information for developers

### Requirement: CORS and Vite Proxy Configuration

The frontend SHALL properly configure CORS and Vite proxy to access the backend API.

#### Scenario: Vite proxy configuration
- **WHEN** the frontend development server starts
- **THEN** Vite SHALL proxy `/api` requests to `http://localhost:8000/api`
- **AND** the proxy configuration SHALL be in `vite.config.js`
- **AND** the frontend SHALL use relative URLs like `/api/visual/mechanics/projectile`

#### Scenario: Backend CORS configuration
- **WHEN** the frontend makes a request to the backend
- **THEN** the backend SHALL allow requests from `http://localhost:5173`
- **AND** the CORS configuration SHALL be in FastAPI middleware
- **AND** allowed origins SHALL include the frontend development URL

### Requirement: Zustand State Management for Projectile Motion

The system SHALL use Zustand to manage projectile motion visualization state.

#### Scenario: State structure
- **WHEN** the projectile motion visualization loads
- **THEN** the Zustand store SHALL contain:
  - `parameters`: { v0, angle, height, g } - current parameter values
  - `visualizationData`: trajectory data object or null
  - `loading`: boolean - true during data fetch
  - `error`: string or null - error message if applicable
- **AND** provide action functions:
  - `setParameters(params)` - update parameter values
  - `setVisualizationData(data)` - store fetched trajectory data
  - `setLoading(bool)` - update loading state
  - `setError(msg)` - set or clear error message
  - `resetParameters()` - restore default parameter values

#### Scenario: State updates trigger re-renders
- **WHEN** visualizationData changes in the store
- **THEN** the ProjectileChart component SHALL re-render with new data
- **AND** ECharts SHALL update with the new trajectory
- **WHEN** loading changes to true
- **THEN** the component SHALL display a loading indicator
- **WHEN** error is set
- **THEN** the component SHALL display the error message
