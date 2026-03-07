# Change: Add SSE Streaming Output + KaTeX Formula Rendering

## Why

当前对话模块采用同步请求-响应模式，用户需要等待 LLM 完整输出后才能看到回复。对于包含复杂物理公式（如微积分、矩阵）的回复，等待时间较长且体验不佳。同时，现有 MathJax 渲染在流式输出场景下存在公式截断问题，需要更精准的 LaTeX 渲染方案。

## What Changes

- **ADDED** Backend SSE (Server-Sent Events) streaming endpoint for chat responses
- **ADDED** Frontend SSE listener with buffer logic for incomplete LaTeX formulas
- **MODIFIED** Chat UI to display streaming text with progressive formula rendering
- **ADDED** KaTeX library for fast, accurate LaTeX rendering (replaces MathJax in chat)
- **ADDED** Formula fragment buffer to handle unclosed `$` symbols during streaming
- **ADDED** Keep-alive heartbeat (every 15s) to prevent gateway timeout

## Impact

- Affected specs:
  - `chat-module` - MODIFIED: Add streaming response capability
  - `visualization-module` - MODIFIED: Add streaming formula explanation to calculation steps
- Affected code:
  - Backend: `backend/api/chat.py`, `backend/core/llm_client.py`
  - Frontend: `frontend/src/api/index.js`, `frontend/src/store/index.js`, `frontend/src/components/ChatMessage.jsx`
  - New dependencies: KaTeX, rehype-katex, remark-gfm (if not already)
- **BREAKING**: `/api/chat/message` response format changes for streaming mode (backward compatible via `stream` flag)

## Key Technical Decisions

### 1. SSE vs WebSocket
- **Choice**: SSE (Server-Sent Events)
- **Rationale**: One-way streaming (server → client) is sufficient for chat responses; SSE has simpler browser API and automatic reconnection

### 2. KaTeX vs MathJax
- **Choice**: KaTeX for chat, keep MathJax for visualization modules
- **Rationale**: KaTeX is faster (no layout reflow), better for incremental rendering during streaming

### 3. Formula Buffer Strategy
- **Approach**: Detect unclosed `$` symbols, render as raw code until closed
- **Implementation**: Regex-based state machine tracking `$` and `$$` pairs

### 4. a2ui Integration
- **Container**: Use a2ui `Card` component for message bubbles
- **Layout**: `.a2-dsp-flexvert` for multi-line formula derivations
- **Classes**: Follow a2ui naming convention (`a2-*` prefixes)

## User Experience Flow

```
User sends message
    ↓
Frontend opens SSE connection
    ↓
Backend streams LLM chunks
    ↓
Frontend buffer accumulates text
    ↓
[Incomplete formula?] → Show as code
[Complete formula?] → Render with KaTeX
    ↓
Stream complete → Final message state
```

## Success Criteria

1. **Streaming**: Characters appear within 100ms of LLM generation
2. **Formula Integrity**: No broken LaTeX rendering during/after streaming
3. **Heartbeat**: Connection stays alive for messages > 30s
4. **a2ui Compliance**: All styles use a2ui class names
