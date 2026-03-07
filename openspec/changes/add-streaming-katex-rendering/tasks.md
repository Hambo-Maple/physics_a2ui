# Tasks: SSE Streaming + KaTeX Rendering Implementation

## 1. Backend - LLM Client Streaming Support
- [ ] 1.1 Add `chat_stream` async generator method to `backend/core/llm_client.py`
- [ ] 1.2 Implement chunk accumulation and context memory update during streaming
- [ ] 1.3 Add `stream=True` parameter to `chat` method for backward compatibility
- [ ] 1.4 Keep visualization suggestion parsing logic (defer to stream end)

## 2. Backend - SSE API Endpoint
- [ ] 2.1 Add `POST /api/chat/message/stream` endpoint to `backend/api/chat.py`
- [ ] 2.2 Implement `StreamingResponse` with `text/event-stream` media type
- [ ] 2.3 Add keep-alive heartbeat (send `:ping\n\n` every 15s)
- [ ] 2.4 Send `[DONE]` event when stream completes
- [ ] 2.5 Handle stream errors and send error events

## 3. Frontend - Dependencies
- [ ] 3.1 Install `katex@^0.16.11` package
- [ ] 3.2 Install `rehype-katex@^7.0.1` package
- [ ] 3.3 Install `remark-math@^6.0.0` package
- [ ] 3.4 Import KaTeX CSS in `frontend/src/main.jsx`

## 4. Frontend - State Management
- [ ] 4.1 Add `streaming: boolean` to `useChatStore`
- [ ] 4.2 Add `streamingContent: string` for accumulating chunks
- [ ] 4.3 Add `pendingFormula: boolean` flag for incomplete LaTeX detection
- [ ] 4.4 Add `startStreaming()` and `stopStreaming()` actions
- [ ] 4.5 Add `appendStreamChunk(chunk)` action

## 5. Frontend - API Layer
- [ ] 5.1 Add `sendMessageStream(message, useRag, onChunk, onComplete, onError)` to `frontend/src/api/index.js`
- [ ] 5.2 Implement EventSource connection with AbortController
- [ ] 5.3 Handle keep-alive ping events (ignore)
- [ ] 5.4 Handle `[DONE]` event to trigger completion callback
- [ ] 5.5 Handle error events and connection close

## 6. Frontend - Formula Buffer Utility
- [ ] 6.1 Create `frontend/src/utils/mathRender.js` with formula detection
- [ ] 6.2 Implement `checkFormulaComplete(text)` function with regex state machine
- [ ] 6.3 Implement `isPendingFormula(text)` helper
- [ ] 6.4 Configure KaTeX with `strict: false` for error tolerance
- [ ] 6.5 Add unit tests for formula edge cases (nested $$, escaped \$, etc.)

## 7. Frontend - ChatMessage Component
- [ ] 7.1 Refactor to use a2ui `Card` component as message container
- [ ] 7.2 Add a2ui class names: `.a2-dsp-flexvert`, `.a2-dsp-flexhor`, `.a2-gap-2`
- [ ] 7.3 Replace MathJax with KaTeX via react-markdown + rehype-katex
- [ ] 7.4 Implement conditional rendering:
  - `pendingFormula === true` → Show as code block with warning style
  - `streaming === true` → Show streaming cursor animation
  - `streaming === false` → Final rendered message
- [ ] 7.5 Add code comments explaining formula buffer logic

## 8. Frontend - HomePage Integration
- [ ] 8.1 Update `handleSendMessage` to use `chatAPI.sendMessageStream()`
- [ ] 8.2 Add "Stop Generating" button when `streaming === true`
- [ ] 8.3 Implement AbortController for manual stream cancellation
- [ ] 8.4 Update UI to show streaming indicator (animated dot or cursor)
- [ ] 8.5 Handle stream errors gracefully with retry option

## 9. Styling - KaTeX + a2ui Integration
- [ ] 9.1 Add `.a2-katex-block` class for centered block formulas
- [ ] 9.2 Add `.a2-katex-inline` class for inline formulas
- [ ] 9.3 Fix KaTeX margin conflicts with a2ui spacing
- [ ] 9.4 Ensure formula colors respect a2ui theme variables
- [ ] 9.5 Add `.a2-formula-pending` style for incomplete formulas

## 10. Testing - Unit Tests
- [ ] 10.1 Test `checkFormulaComplete()` with various LaTeX patterns
- [ ] 10.2 Test state machine for `$`, `$$`, and nested cases
- [ ] 10.3 Test edge cases: escaped `\$`, empty formulas, partial input

## 11. Testing - Integration Tests
- [ ] 11.1 Test SSE endpoint returns proper event-stream format
- [ ] 11.2 Test keep-alive heartbeat is sent every 15s
- [ ] 11.3 Test stream sends `[DONE]` event on completion
- [ ] 11.4 Test error handling when LLM service fails

## 12. Testing - E2E Tests
- [ ] 12.1 Test: User sends "推导平抛运动位移公式并解释微积分推导过程"
- [ ] 12.2 Verify: Streaming text appears progressively (<100ms per chunk)
- [ ] 12.3 Verify: Formulas render correctly when complete
- [ ] 12.4 Verify: Incomplete formulas show as code during streaming
- [ ] 12.5 Verify: "Stop Generating" button works and cleans up state
- [ ] 12.6 Verify: Network reconnect shows appropriate error

## 13. Documentation
- [ ] 13.1 Update README.md with streaming feature description
- [ ] 13.2 Document KaTeX vs MathJax usage (chat vs visualization)
- [ ] 13.3 Add inline code comments in Chinese for:
  - Formula buffer logic
  - a2ui class binding
  - SSE event handling

## 14. Cleanup and Optimization
- [ ] 14.1 Remove unused MathJax imports from chat components
- [ ] 14.2 Keep MathJax for visualization modules (unchanged)
- [ ] 14.3 Profile memory usage during long streaming sessions
- [ ] 14.4 Optimize regex performance in formula detection

## Dependencies and Parallelization

### Can run in parallel:
- Tasks 1-2 (Backend) AND Tasks 3-6 (Frontend foundation) AND Task 10 (Unit tests)
- Tasks 7-9 (UI components) can be developed independently once foundation is ready

### Must run sequentially:
- Backend: 1 → 2 → 11
- Frontend: 3 → 4 → 5 → 6 → 7 → 8 → 9 → 12
- Testing: 12 requires all implementation tasks
- Documentation: 13 can be done alongside development

### Critical Path:
1. Backend streaming (1-2) ← Blocks frontend integration
2. Formula buffer utility (6) ← Blocks ChatMessage component
3. ChatMessage component (7) ← Blocks HomePage integration
4. E2E testing (12) ← Requires all implementation
