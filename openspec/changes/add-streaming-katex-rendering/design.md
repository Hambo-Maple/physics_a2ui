# Design: SSE Streaming + KaTeX Rendering

## Context

物理学习助手当前使用同步 HTTP 请求获取 LLM 回复，用户体验存在延迟感。流式输出可以显著改善交互体验，但带来以下技术挑战：

1. **LaTeX 截断问题**: 流式输出可能在不完整的 `$...$` 处中断
2. **连接保活**: 长时间生成可能被反向代理断开
3. **状态管理**: 需要追踪流式状态和内容累积
4. **UI 渲染**: 需要渐进式更新 DOM 而非全量替换

## Goals / Non-Goals

### Goals
- 实现逐字符流式显示（<100ms 延迟）
- 正确处理不完整的 LaTeX 公式
- 支持 30s+ 长时间生成
- 遵循 a2ui 组件规范
- KaTeX 替代 MathJax 用于聊天模块

### Non-Goals
- 实时双向通信（WebSocket）
- 多消息并发流式输出
- 可视化模块内联流式（保持独立）

## Decisions

### Decision 1: Use FastAPI StreamingResponse with SSE

**What**: 使用 `StreamingResponse` 返回 `text/event-stream` 格式

**Why**:
- FastAPI 原生支持，无需额外依赖
- 浏览器 `EventSource` API 自动重连
- 比 WebSocket 简单（单向足够）

**Alternatives Considered**:
- WebSocket ❌ 过度复杂，双向非必需
- 轮询 ❌ 延迟高，服务器负担大

```python
# backend/api/chat.py
from fastapi.responses import StreamingResponse

@router.post("/message/stream")
async def send_message_stream(request: ChatMessageRequest):
    async def event_generator():
        async for chunk in llm_client.chat_stream(...):
            yield f"data: {chunk.json()}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream"
    )
```

### Decision 2: Formula Fragment Buffer with Regex State Machine

**What**: 前端维护缓冲区，检测 `$` 和 `$$` 配对状态

**Why**:
- LLM 输出 `$\int_0^x f(t)dt` 时，流式可能先输出 `$\int_0`
- 未闭合时显示源码，闭合后渲染公式
- 避免半截公式导致 KaTeX 解析错误

**Implementation**:

```javascript
// Formula buffer state machine
const checkFormulaComplete = (text) => {
  const blockMathPattern = /\$\$([\s\S]*?)\$\$/g;
  const inlineMathPattern = /\$([^$\n]*?)\$/g;

  // Check for unclosed $$
  const blockCount = (text.match(/\$\$/g) || []).length;
  if (blockCount % 2 !== 0) return { complete: false, pending: 'block' };

  // Check for unclosed $ (but not $$)
  const tempText = text.replace(/\$\$/g, '');
  const inlineCount = (tempText.match(/\$/g) || []).length;
  if (inlineCount % 2 !== 0) return { complete: false, pending: 'inline' };

  return { complete: true, pending: null };
};
```

### Decision 3: KaTeX with react-markdown + rehype-katex

**What**: 使用 KaTeX 替代 MathJax，集成到 react-markdown

**Why**:
- KaTeX 渲染速度快 10x+
- 字体更小，加载更快
- 更适合频繁更新（流式场景）

**Alternatives Considered**:
- MathJax ❌ 首次渲染慢，流式更新会闪烁
- 纯 KaTeX render ❌ 需要手动解析 Markdown

```javascript
import ReactMarkdown from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';

<ReactMarkdown
  remarkPlugins={[remarkMath]}
  rehypePlugins={[rehypeKatex]}
  components={{
    // Custom code block for pending formulas
    code: ({ inline, className, children }) => {
      if (isPendingFormula) {
        return <code className="a2-bg-n10 a2-c-n50">{children}</code>;
      }
      // ...existing code handling
    }
  }}
>
  {message.content}
</ReactMarkdown>
```

### Decision 4: a2ui Component Integration

**What**: 使用 a2ui `Card` 作为消息容器，遵循类名规范

**Why**:
- 项目已采用 a2ui，保持一致性
- Card 自带边框、阴影、圆角
- 响应式布局开箱即用

**Class Mapping**:
```jsx
// Message structure
<Card className="a2-p-4 a2-mb-4">
  {/* Header: avatar + role */}
  <div className="a2-dsp-flexhor a2-gap-2 a2-mb-2">
    ...
  </div>

  {/* Content: markdown + formulas */}
  <div className="a2-dsp-flexvert a2-gap-2">
    <ReactMarkdown>...</ReactMarkdown>
  </div>

  {/* Footer: timestamp */}
  <div className="a2-text-bs a2-c-n60 a2-mt-2">
    ...
  </div>
</Card>
```

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| **公式误判**: 复杂嵌套 `$` 可能误判 | 使用保守策略：不确定时显示源码 |
| **内存泄漏**: SSE 连接未正确关闭 | useEffect cleanup + AbortController |
| **浏览器兼容**: IE 不支持 EventSource | 文档标注现代浏览器要求 |
| **样式冲突**: KaTeX 与 a2ui | CSS isolation with scoped classes |

## Migration Plan

### Phase 1: Backend (无破坏性)
1. 新增 `/api/chat/message/stream` 端点
2. 保留现有 `/api/chat/message` 同步端点
3. `llm_client.py` 添加 `chat_stream` 方法

### Phase 2: Frontend API
1. 添加 `chatAPI.sendMessageStream()` 返回 EventSource
2. 保持 `chatAPI.sendMessage()` 向后兼容

### Phase 3: UI 更新
1. `ChatMessage.jsx` 添加流式状态渲染
2. `useChatStore` 添加 `streamingContent` 状态

### Phase 4: 样式
1. 引入 KaTeX CSS
2. 添加 `.a2-katex-*` 工具类

### Rollback
- 前端 `stream: false` 参数回退到同步模式
- 移除 KaTeX 依赖即可恢复 MathJax

## Open Questions

1. **Q**: 可视化模块的说明文字是否也需要流式？
   **A**: 暂不实现，保持静态。后续可独立提案。

2. **Q**: 如何处理流式中途用户点击"停止生成"？
   **A**: AbortController.abort() + 关闭 EventSource

3. **Q**: 网络断开重连后如何恢复？
   **A**: 简化方案：显示错误，提示重发（消息幂等性由后端上下文保证）

## Dependencies

```json
// frontend/package.json - new dependencies
{
  "katex": "^0.16.11",
  "rehype-katex": "^7.0.1",
  "remark-math": "^6.0.0"
}
```

```python
# backend/requirements.txt - no new deps (FastAPI built-in)
# zhipuai SDK already supports streaming
```

## Testing Strategy

1. **单元测试**: 公式检测逻辑 (`checkFormulaComplete`)
2. **集成测试**: SSE 端点返回正确格式
3. **E2E 测试**: 完整对话流程 "推导平抛运动公式并解释微积分"
