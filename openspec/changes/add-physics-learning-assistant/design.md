# Design: Physics Learning Assistant

## Context

构建一个全栈物理学习助手，需要同时支持：
- 智谱 AI 对话（带上下文记忆）
- 可开关的 RAG 检索
- 独立的力学/电磁学可视化模块

**Constraints:**
- 前端必须使用 React + a2ui 框架
- 后端优先 Python/FastAPI
- 可视化模块必须可独立访问（不依赖对话触发）
- 优先本地可用，预留云部署适配

**Stakeholders:**
- 物理学习者（高中生、大学生）
- 需要直观理解物理概念的自学者

## Goals / Non-Goals

### Goals
- 提供独立可访问的可视化模块（/visual/* 路由）
- 实现可配置的对话上下文记忆（默认 5 轮）
- 封装可扩展的 RAG 接口层
- 支持力学和电磁学的多场景可视化
- 提供完整的本地开发配置

### Non-Goals
- 实现具体 RAG 算法（仅预留接口）
- 用户认证系统（初始版本）
- 多用户数据持久化（初始版本使用内存存储）
- 实时协作功能

## Decisions

### Decision 1: 独立可视化路由架构

**What:** 可视化模块通过独立路由访问（/visual/mechanics, /visual/electromagnetism），不依赖对话上下文。

**Why:**
- 用户可直接访问可视化，无需先对话
- 可分享可视化页面链接
- 便于 SEO 和独立测试
- 符合 RESTful 设计原则

**Alternatives considered:**
- 对话内嵌可视化：限制用户只能通过对话访问，体验受限
- 弹窗模式：不利于分享和深度交互

**Implementation:**
```javascript
// router.jsx
{
  path: '/visual',
  element: <VisualHome />,
  children: [
    { path: 'mechanics', element: <MechanicsVisual /> },
    { path: 'electromagnetism', element: <ElectromagnetismVisual /> }
  ]
}
```

### Decision 2: 后端模块化分层

**What:** 后端采用三层架构（接口层、业务逻辑层、工具层）。

**Why:**
- 职责分离，便于维护和测试
- 支持独立模块开发和部署
- 便于后续扩展（如新增光学可视化）

**Layer Structure:**
```
backend/
├── api/              # 接口层（路由）
│   ├── chat.py       # /api/chat 路由组
│   ├── rag.py        # /api/rag 路由组
│   └── visual.py     # /api/visual 路由组
├── core/             # 业务逻辑层
│   ├── llm_client.py # LLM 调用 + 上下文管理
│   ├── rag_service.py# RAG 服务
│   └── visual_gen.py # 可视化数据生成
├── config/           # 配置层
│   └── settings.py   # 统一配置
└── utils/            # 工具层
    ├── logger.py
    └── exceptions.py
```

### Decision 3: 前端技术栈选型

**What:** React 18.3.1 + @zhama/a2ui 0.13.0 + Vite 5.2.0 + ECharts + p5.js + MathJax

**Why:**
- React 18.3.1：最新稳定版，并发渲染优化
- @zhama/a2ui 0.13.0：A2UI Protocol React 实现（基于 Google A2UI），peerDependencies 要求 `^18.0.0`
- Vite 5.2.0：比 Webpack 更快的开发体验，兼容 React 18
- ECharts：图表渲染成熟稳定
- p5.js：动态交互和动画
- MathJax：物理公式渲染标准

**Alternatives considered:**
- Three.js：对于 2D 物理模拟过于复杂
- D3.js：学习曲线较陡，ECharts 更开箱即用

**Package Details:**
- @zhama/a2ui 依赖：@zhama/a2ui-core, lucide-react, react-markdown
- 仓库：https://github.com/zhama/a2ui

### Decision 4: 上下文内存存储策略

**What:** 使用 Python 字典存储对话上下文，默认保留最近 5 轮对话。

**Why:**
- 初始版本简单直接
- 避免数据库依赖
- 可配置记忆长度

**Alternatives considered:**
- Redis：需要额外依赖，初始版本过度设计
- SQLite：增加部署复杂度

**Future:** 可扩展到 Redis 或数据库存储。

### Decision 5: RAG 接口预留设计

**What:** 封装标准化 RAG 接口调用层，支持 RESTful/gRPC 切换。

**Why:**
- RAG 实现细节未定
- 需要支持多种接口类型
- 便于后续 A/B 测试不同 RAG 服务

**Interface Design:**
```python
class RAGInterface(ABC):
    @abstractmethod
    async def search(self, query: str, knowledge_base: List[str]) -> RAGResult:
        pass

class RESTfulRAG(RAGInterface):
    async def search(self, query: str, knowledge_base: List[str]) -> RAGResult:
        # HTTP POST to RAG service
        pass

class GrpcRAG(RAGInterface):
    async def search(self, query: str, knowledge_base: List[str]) -> RAGResult:
        # gRPC call to RAG service
        pass
```

## Risks / Trade-offs

### Risk 1: @zhama/a2ui 框架兼容性
- **Risk**: @zhama/a2ui 可能与某些依赖存在兼容性问题
- **Mitigation**: 使用经过验证的版本组合（React 18.3.1, @zhama/a2ui 0.13.0, Vite 5.2.0），参考官方文档 https://github.com/zhama/a2ui

### Risk 2: 智谱 API 稳定性
- **Risk**: API 限流或服务中断影响用户体验
- **Mitigation**: 实现请求重试机制，添加降级提示

### Risk 3: 可视化性能
- **Risk**: 复杂物理模拟可能导致前端卡顿
- **Mitigation**: 使用 Web Workers 处理计算，requestAnimationFrame 优化动画

### Trade-off 1: 简单 vs 扩展性
- **Choice**: 初始版本使用内存存储，牺牲多用户支持换取开发速度
- **Future Path**: 预留接口，可无缝切换到 Redis/数据库

### Trade-off 2: 功能完整 vs 交付速度
- **Choice**: RAG 模块先预留接口，不实现具体算法
- **Future Path**: 后续可快速接入任意 RAG 服务

## Migration Plan

### Phase 1: 基础架构搭建
1. 初始化后端 FastAPI 项目
2. 初始化前端 React + a2ui + Vite 项目
3. 配置本地开发环境

### Phase 2: 核心模块实现
1. 实现对话模块（LLM + 上下文）
2. 实现 RAG 开关逻辑（不包含具体 RAG）
3. 实现可视化数据生成接口

### Phase 3: 前端组件开发
1. 实现对话组件
2. 实现独立可视化路由和组件
3. 实现 RAG 开关和知识库上传组件

### Phase 4: 测试和优化
1. 编写测试用例
2. 性能优化
3. 文档完善

### Rollback Plan
- 每个阶段独立提交，便于回滚
- 使用 Git 分支隔离开发
- 关键配置通过环境变量控制

## Open Questions

### ✅ Resolved

1. **a2ui 框架版本**: 使用 a2ui v2.x
2. **智谱 AI API**: 用户将提供密钥，需要生成 .env.example
3. **RAG 服务**: 暂无，预留接口即可
4. **离线模式**: 需要，本地部署
5. **可视化导出**: 优先支持 JSON 格式

### Implementation Notes

- **本地部署优先**: 所有配置支持本地运行，无需云服务依赖
- **RAG 接口预留**: core/rag_interface.py 定义抽象接口，使用 Mock 实现占位
- **环境变量**: 通过 .env 管理敏感配置（智谱 API key、端口号等）
