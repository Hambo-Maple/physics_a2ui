# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

<!-- OPENSPEC:START -->
# OpenSpec Instructions

These instructions are for AI assistants working in this project.

Always open `@/openspec/AGENTS.md` when the request:
- Mentions planning or proposals (words like proposal, spec, change, plan)
- Introduces new capabilities, breaking changes, architecture shifts, or big performance/security work
- Sounds ambiguous and you need the authoritative spec before coding

Use `@/openspec/AGENTS.md` to learn:
- How to create and apply change proposals
- Spec format and conventions
- Project structure and guidelines

Keep this managed block so 'openspec update' can refresh the instructions.

<!-- OPENSPEC:END -->

## Project Overview

Physics Learning Assistant (物理学科学习助手) - A bilingual (Chinese/English) physics education platform combining AI-powered chat, RAG knowledge retrieval, and interactive physics visualizations.

**Tech Stack:**
- Backend: Python 3.10+, FastAPI, Zhipu AI SDK (智谱AI)
- Frontend: React 18, @zhama/a2ui (A2UI Protocol), Vite, ECharts, Zustand

## Development Commands

### Backend

```bash
cd backend

# Install dependencies
pip install -r requirements.txt

# Setup environment
cp .env.example .env
# Edit .env and add ZHIPU_API_KEY

# Run development server
python main.py
# Server runs at http://localhost:8000
# API docs at http://localhost:8000/docs
```

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Setup environment
cp .env.example .env

# Run development server
npm run dev
# Runs at http://localhost:5173

# Build for production
npm run build

# Lint
npm run lint
```

## Architecture

### Backend Structure

**Three-layer architecture:**
- `api/` - FastAPI route handlers (chat.py, rag.py, visual.py)
- `core/` - Business logic (llm_client.py, rag_service.py, visual_gen.py)
- `config/` - Settings and configuration management

**Key patterns:**
- `llm_client.py` manages Zhipu AI API calls with context memory (configurable, default 5 rounds)
- `rag_service.py` uses interface pattern (RAGInterface) for pluggable RAG implementations
- Streaming responses via Server-Sent Events (SSE) for chat
- Global exception handling with custom PhysicsAssistantException

### Frontend Structure

**State management with Zustand:**
- `useChatStore` - Chat messages, streaming state, context length
- `useRAGStore` - RAG toggle, file uploads, service availability
- `useVisualStore` - Visualization parameters, current scenario
- `useAppStore` - Global UI state (sidebar, theme)

**Routing:**
- `/` - HomePage (chat interface)
- `/visual` - VisualHome (visualization hub)
- `/visual/mechanics` - Mechanics visualizations (projectile, force analysis, Newton's laws)
- `/visual/electromagnetism` - EM visualizations (electric field, circuits, Ohm's law)
- `/visual/mechanics/force-interactive` - Interactive force analysis canvas

**A2UI Protocol:**
- Uses @zhama/a2ui for UI components
- NOT used as JSX runtime (uses default React JSX)
- Components follow A2UI design patterns

**Streaming chat:**
- SSE endpoint at `/api/chat/stream`
- `streamingContent` accumulates chunks in store
- `pendingFormula` detects unclosed LaTeX delimiters ($, $$) to buffer formula rendering
- KaTeX renders math via remark-math + rehype-katex

### Visualization Architecture

**Backend generates data, frontend renders:**
- Backend (`visual_gen.py`) computes physics data (trajectories, field lines, circuit values)
- Frontend uses ECharts for charts, custom Canvas/SVG for interactive demos
- Parameters passed via API, results cached in `useVisualStore`

**Visualization components:**
- Chart components (ProjectileChart, ForceChart, ElectricFieldChart, etc.)
- Interactive components (ForceCanvas, CustomForceDrawer)
- Control panels for parameter adjustment

## Key Configuration

### Backend (.env)

Required:
- `ZHIPU_API_KEY` - Zhipu AI API key (required for chat)
- `ZHIPU_MODEL` - Model name (default: glm-4-flash)

Important:
- `CONTEXT_MEMORY_LENGTH` - Chat context rounds (default: 5, range: 1-20)
- `RAG_ENABLED` - Enable RAG service (default: false)
- `HOST` / `PORT` - Server binding (default: 0.0.0.0:8000)

### Frontend (.env)

- `VITE_API_BASE_URL` - Backend API URL (default: http://localhost:8000/api)
- `VITE_ENABLE_RAG` - Show RAG UI controls (default: true)
- `VITE_ENABLE_VISUALIZATION` - Show visualization features (default: true)

## Important Patterns

### Streaming Chat Implementation

The chat uses SSE streaming with formula buffering:
1. Backend streams via `StreamingResponse` with `text/event-stream`
2. Frontend accumulates chunks in `streamingContent`
3. `_checkPendingFormula()` detects unclosed LaTeX delimiters
4. Rendering waits until formulas are complete to avoid KaTeX errors
5. `finalizeStreamingMessage()` commits to message history

### RAG Service Pattern

Uses interface abstraction for flexibility:
- `RAGInterface` defines contract (search, add_document, etc.)
- Current implementation is MockRAG (placeholder)
- To integrate real RAG: implement RAGInterface, update settings.py

### Path Aliases

Frontend uses Vite path aliases:
- `@/` → `src/`
- `@components/` → `src/components/`
- `@pages/` → `src/pages/`
- `@api/` → `src/api/`
- `@store/` → `src/store/`
- `@utils/` → `src/utils/`
- `@styles/` → `src/styles/`

## Testing & Debugging

- Backend API docs: http://localhost:8000/docs (Swagger UI)
- Health check: http://localhost:8000/health
- Frontend uses Zustand devtools (enabled in store/index.js)
- Backend logging via loguru (configured in utils/logger.py)

## Common Tasks

**Add new visualization scenario:**
1. Backend: Add data generation function in `core/visual_gen.py`
2. Backend: Add API endpoint in `api/visual.py`
3. Frontend: Create chart component in `components/visual/`
4. Frontend: Register in appropriate page (MechanicsVisual or ElectromagnetismVisual)
5. Frontend: Add route in `router.jsx` if needed

**Modify chat behavior:**
- Context length: `core/llm_client.py` (ContextMemory class)
- Streaming logic: `api/chat.py` (stream_message endpoint)
- Frontend streaming: `store/index.js` (useChatStore)

**Update RAG implementation:**
1. Implement `RAGInterface` in new file under `core/`
2. Update `config/settings.py` to configure service type
3. Modify `core/rag_service.py` to instantiate new implementation
