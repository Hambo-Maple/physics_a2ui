# Change: Add Physics Learning Assistant

## Why

构建一个集成 RAG 检索、独立可视化模块和智谱 AI 对话的物理学习助手，帮助学习者通过交互式可视化、上下文对话和知识库检索来深入理解力学和电磁学概念。

## What Changes

- **ADDED** Chat module with Zhipu AI integration and context memory (configurable, default 5 rounds)
- **ADDED** RAG module with manual toggle and knowledge base upload functionality
- **ADDED** Independent visualization module for mechanics and electromagnetism (decoupled from chat)
- **ADDED** Frontend routing and navigation for standalone visualization access
- **ADDED** Backend API layer with separate route groups for chat, RAG, and visualization
- **ADDED** Project configuration for local development with cloud deployment readiness

## Impact

- Affected specs: New capabilities added (chat-module, rag-module, visualization-module)
- Affected code:
  - Backend: Python/FastAPI application with modular structure (config, LLM client, RAG API, visual data generator, routes)
  - Frontend: React 18 + a2ui + Vite build system with independent routing
  - Visualization: ECharts + p5.js + MathJax for physics rendering
- New dependencies: FastAPI, Zhipu AI SDK, React 18, a2ui, ECharts, p5.js, MathJax

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (React + a2ui)                  │
├─────────────────────────────────────────────────────────────────┤
│  Navigation Bar                                                 │
│  ├─ Chat Module (/)                                            │
│  ├─ Visualization Module (/visual)                              │
│  └─ Knowledge Base Upload                                      │
├─────────────────────────────────────────────────────────────────┤
│  Route: /visual/mechanics        │  Route: /visual/electromag   │
│  ├─ Force Analysis               │  ├─ Electric Field Lines     │
│  ├─ Projectile Motion            │  ├─ Circuit Simulator        │
│  └─ Newton's Laws                │  └─ Ohm's Law                │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Backend API (FastAPI)                        │
├─────────────────────────────────────────────────────────────────┤
│  /api/chat          │  /api/rag         │  /api/visual          │
│  ├─ POST /message   │  ├─ POST /toggle  │  ├─ GET /mechanics/*   │
│  └─ GET /context    │  ├─ POST /upload  │  └─ GET /electromag/* │
│                     │  └─ GET /status   │                        │
├─────────────────────────────────────────────────────────────────┤
│  Business Logic Layer                                           │
│  ├─ LLM Client (Zhipu AI + Context Memory)                      │
│  ├─ RAG Interface (switchable, extensible)                      │
│  └─ Visual Data Generator (independent, parameter-driven)       │
├─────────────────────────────────────────────────────────────────┤
│  External Services                                              │
│  ├─ Zhipu AI API                                                │
│  └─ RAG Service (RESTful/gRPC ready)                            │
└─────────────────────────────────────────────────────────────────┘
```

## User Flows

### Flow 1: Chat Only
User Question → Chat Component → Chat API → LLM (±RAG) → Response Display

### Flow 2: Visualization Only
Click "Visualization Module" → Independent Page → Select Scenario → Visual API → Interactive Rendering

### Flow 3: Chat → Visualization
User Question → Chat API → LLM Response with Visualization Suggestion → Click Button → Navigate to Independent Visualization Page

## Key Design Decisions

1. **Independent Visualization Module**: Visualization is accessible via dedicated routes, not forced through chat. Users can directly access /visual/mechanics or /visual/electromagnetism.

2. **Modular Backend Structure**: Separate route groups (/api/chat, /api/rag, /api/visual) with independent business logic layers.

3. **Configurable Context Memory**: Default 5 rounds, configurable via config.py.

4. **Extensible RAG Interface**: Standardized interface layer ready for RESTful/gRPC integration.

5. **Local-First, Cloud-Ready**: Optimized for local development with deployment configuration included.
