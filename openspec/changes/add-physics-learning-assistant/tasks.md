# Tasks: Physics Learning Assistant Implementation

## 1. Project Initialization
- [ ] 1.1 Create backend directory structure (api/, core/, config/, utils/)
- [ ] 1.2 Initialize frontend with Vite + React + a2ui
- [ ] 1.3 Configure .gitignore and .env templates
- [ ] 1.4 Create requirements.txt and package.json with dependencies

## 2. Backend Configuration
- [ ] 2.1 Implement config/settings.py with all configurable parameters
  - Zhipu AI API key
  - Context memory length (default: 5)
  - RAG toggle state
  - Visualization default parameters
- [ ] 2.2 Create utils/logger.py for logging configuration
- [ ] 2.3 Create utils/exceptions.py for custom exception classes

## 3. LLM Client Module
- [ ] 3.1 Implement core/llm_client.py with Zhipu AI integration
- [ ] 3.2 Implement context memory management (configurable length)
- [ ] 3.3 Add RAG result integration logic
- [ ] 3.4 Implement visualization suggestion generation

## 4. RAG Interface Layer
- [ ] 4.1 Create abstract RAGInterface class (core/rag_interface.py)
- [ ] 4.2 Implement RESTfulRAG placeholder (api/rag_service.py)
- [ ] 4.3 Implement manual toggle logic
- [ ] 4.4 Implement knowledge base upload handling
- [ ] 4.5 Add parameter validation and error handling

## 5. Visualization Data Generator
- [ ] 5.1 Create core/visual_gen.py module
- [ ] 5.2 Implement mechanics data generation functions
  - Force analysis data structure
  - Projectile motion trajectory data
  - Newton's laws demonstration data
- [ ] 5.3 Implement electromagnetism data generation functions
  - Electric field line calculation
  - Circuit simulation data
  - Ohm's law demonstration data
- [ ] 5.4 Ensure all functions are independent (no context dependency)

## 6. Backend API Routes
- [ ] 6.1 Implement api/chat.py route group
  - POST /api/chat/message
  - GET /api/chat/context
- [ ] 6.2 Implement api/rag.py route group
  - POST /api/rag/toggle
  - POST /api/rag/upload
  - GET /api/rag/status
- [ ] 6.3 Implement api/visual.py route group
  - GET /api/visual/mechanics/force-analysis
  - GET /api/visual/mechanics/projectile
  - GET /api/visual/mechanics/newton
  - GET /api/visual/electromagnetism/electric-field
  - GET /api/visual/electromagnetism/circuit
  - GET /api/visual/electromagnetism/ohm

## 7. Backend Main Entry
- [ ] 7.1 Create main.py with FastAPI app initialization
- [ ] 7.2 Configure CORS for frontend communication
- [ ] 7.3 Include all route groups
- [ ] 7.4 Add startup event for configuration validation
- [ ] 7.5 Create uvicorn run script

## 8. Frontend Configuration
- [ ] 8.1 Create vite.config.js with a2ui compatibility
- [ ] 8.2 Configure environment variables (.env)
- [ ] 8.3 Set up path aliases for clean imports
- [ ] 8.4 Configure ECharts, p5.js, and MathJax imports

## 9. Frontend Routing
- [ ] 9.1 Create router.jsx with main routes
  - / (home with chat)
  - /visual (visualization home)
  - /visual/mechanics
  - /visual/electromagnetism
- [ ] 9.2 Create navigation bar component with links

## 10. Frontend State Management
- [ ] 10.1 Create store.js with Zustand or Context API
- [ ] 10.2 Define chat state (messages, context)
- [ ] 10.3 Define RAG state (enabled, knowledge base)
- [ ] 10.4 Define visualization state (current scene, parameters)

## 11. Frontend API Client
- [ ] 11.1 Create api.js with axios/fetch wrappers
- [ ] 11.2 Implement chat API calls
- [ ] 11.3 Implement RAG API calls
- [ ] 11.4 Implement visualization API calls (independent)

## 12. Frontend Components - Chat Module
- [ ] 12.1 Create ChatComponent.jsx with message list
- [ ] 12.2 Implement input field with send button
- [ ] 12.3 Add context display (last N messages)
- [ ] 12.4 Implement visualization suggestion button rendering
- [ ] 12.5 Add navigation to visualization from suggestions

## 13. Frontend Components - RAG Module
- [ ] 13.1 Create RagSwitch.jsx using a2ui switch component
- [ ] 13.2 Implement toggle state binding to backend
- [ ] 13.3 Create UploadComponent.jsx using a2ui upload
- [ ] 13.4 Implement file handling and validation

## 14. Frontend Components - Visualization Module
- [ ] 14.1 Create VisualHome.jsx with category selection
- [ ] 14.2 Create MechanicsVisual.jsx with scenario selector
- [ ] 14.3 Implement force analysis visualization (ECharts)
- [ ] 14.4 Implement projectile motion animation (p5.js)
- [ ] 14.5 Implement Newton's laws demonstration
- [ ] 14.6 Create ElectromagnetismVisual.jsx with scenario selector
- [ ] 14.7 Implement electric field line visualization
- [ ] 14.8 Implement circuit simulation with interactive controls
- [ ] 14.9 Implement Ohm's law demonstration
- [ ] 14.10 Add export buttons (image/data) for all visualizations

## 15. Frontend Layout
- [ ] 15.1 Create App.jsx with navigation and layout
- [ ] 15.2 Implement responsive design
- [ ] 15.3 Add MathJax configuration for formula rendering
- [ ] 15.4 Create main.jsx entry point

## 16. Testing - API Tests
- [ ] 16.1 Write test for /api/chat/message endpoint
- [ ] 16.2 Write test for /api/rag/toggle endpoint
- [ ] 16.3 Write test for visualization endpoints
- [ ] 16.4 Test with various parameter combinations

## 17. Testing - Functional Tests
- [ ] 17.1 Test scenario 1: Chat only (no RAG, no visualization)
- [ ] 17.2 Test scenario 2: Direct visualization access
- [ ] 17.3 Test scenario 3: Chat → visualization navigation
- [ ] 17.4 Test scenario 4: RAG enabled chat with knowledge base
- [ ] 17.5 Test scenario 5: Visualization parameter adjustment
- [ ] 17.6 Test scenario 6: Export visualization data

## 18. Documentation
- [ ] 18.1 Write README.md with project overview
- [ ] 18.2 Document local setup instructions
- [ ] 18.3 Document API endpoints with examples
- [ ] 18.4 Document cloud deployment strategy
- [ ] 18.5 Add inline code comments in Chinese

## 19. Deployment Configuration
- [ ] 19.1 Create backend Dockerfile
- [ ] 19.2 Create frontend build configuration
- [ ] 19.3 Add docker-compose for local development
- [ ] 19.4 Document cloud deployment steps

## Dependencies and Parallelization

### Can run in parallel:
- Tasks 2, 3, 4, 5 (Backend modules can be developed independently)
- Tasks 8, 9, 10, 11 (Frontend setup can be done in parallel with backend)
- Tasks 12, 13, 14 (Component development can be parallelized)

### Must run sequentially:
- 1 → (2-5) → 6 → 7 (Backend must follow this order)
- 8 → 9 → (10-11) → (12-14) → 15 → 16 → 17 (Frontend flow)
- Backend (1-7) and Frontend (8-15) can be developed in parallel
- Testing (16-17) requires implementation completion
- Documentation (18) can be done alongside development
