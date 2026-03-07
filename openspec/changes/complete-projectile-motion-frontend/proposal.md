# Change: Complete Projectile Motion Frontend Integration

## Why

The projectile motion visualization scenario has a complete backend (FastAPI API and NumPy data generator) and frontend framework (React + a2ui + ECharts), but the frontend is not properly integrated with the backend API. The visualization module cannot render because:

1. The API client may not be correctly configured to call the backend endpoint
2. The frontend component may not properly handle the backend data format
3. Error handling and loading states are incomplete
4. Parameter updates may not trigger proper re-renders

This change focuses on completing the frontend integration for the projectile motion scenario as the first verification scenario before extending to other visualization modules.

## What Changes

- **Fix API integration**: Ensure frontend correctly calls `GET /api/visual/mechanics/projectile` with proper parameters
- **Complete parameter controls**: Add a2ui InputNumber/Slider components for v0, angle, height, g parameters
- **Fix data binding**: Ensure backend response format (trajectory array with x, y coordinates) matches ECharts configuration
- **Add error handling**: Display a2ui Alert/Message when backend is unavailable
- **Optimize ECharts rendering**: Configure Y-axis as inverse (for physics convention where height decreases) and add proper labels
- **Add loading states**: Show loading indicator during data fetch
- **Verify CORS configuration**: Ensure Vite proxy allows frontend to access backend API

## Impact

- Affected specs: `specs/visualization-module/spec.md`
- Affected code:
  - `/frontend/src/api/index.js` - Verify visualAPI.getProjectileMotion()
  - `/frontend/src/components/visual/ProjectileChart.jsx` - Fix ECharts data binding
  - `/frontend/src/pages/visual/MechanicsVisual.jsx` - Complete parameter controls integration
  - `/frontend/vite.config.js` - Verify CORS proxy configuration
