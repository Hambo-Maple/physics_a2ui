# Implementation Tasks

## 1. Verify and Fix API Integration
- [ ] 1.1 Verify `visualAPI.getProjectileMotion()` in `/frontend/src/api/index.js` has correct endpoint path `/api/visual/mechanics/projectile`
- [ ] 1.2 Ensure proper parameter passing (v0, angle, height, g)
- [ ] 1.3 Add error handling with meaningful error messages
- [ ] 1.4 Test API call directly with curl or browser dev tools

## 2. Verify CORS Configuration
- [ ] 2.1 Check `/frontend/vite.config.js` for proxy configuration
- [ ] 2.2 Add proxy rules if missing: `/api -> http://localhost:8000/api`
- [ ] 2.3 Verify backend CORS allows `http://localhost:5173`

## 3. Complete ProjectileChart Component
- [ ] 3.1 Verify ECharts data format matches backend response (trajectory array with x, y points)
- [ ] 3.2 Configure Y-axis as inverse for physics convention (height goes from h to 0)
- [ ] 3.3 Add proper axis labels (水平位移/m, 竖直位移/m)
- [ ] 3.4 Add loading state display
- [ ] 3.5 Add error state with a2ui Alert component

## 4. Complete MechanicsVisual Page
- [ ] 4.1 Verify parameter controls use a2ui InputNumber/Slider components
- [ ] 4.2 Ensure "Update" button triggers API call properly
- [ ] 4.3 Add parameter validation (v0>0, height>=0, g>0, 0<=angle<=90)
- [ ] 4.4 Connect parameter changes to Zustand store updates
- [ ] 4.5 Ensure component re-renders when data changes

## 5. Verify Zustand Store
- [ ] 5.1 Check `/frontend/src/store/index.js` has projectile motion state (parameters, visualizationData, loading, error)
- [ ] 5.2 Verify action functions properly update state
- [ ] 5.3 Ensure state persists across page navigations if needed

## 6. Testing and Validation
- [ ] 6.1 Start backend: `cd backend && python main.py`
- [ ] 6.2 Start frontend: `cd frontend && npm run dev`
- [ ] 6.3 Test case: v0=10m/s, angle=45°, height=50m, g=9.8m/s²
- [ ] 6.4 Verify: API returns data, ECharts renders trajectory, parameters update triggers re-render
- [ ] 6.5 Test error case: Stop backend and verify error message displays

## 7. Documentation
- [ ] 7.1 Add comments in Chinese marking key modification points
- [ ] 7.2 Document API endpoint and parameter format
- [ ] 7.3 Add troubleshooting guide for common issues (404, CORS, data format mismatch)
